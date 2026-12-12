import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

interface ExtractScheduleBody {
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  referenceDateTime?: string;
}

interface ExtractedSchedule {
  title: string;
  start_datetime: string;
  end_datetime: string;
  location: string;
  description: string;
}

function normalizeDateTime(raw: string | undefined, fallback: string): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?/);
  if (match) {
    const [, datePart, timePart, secPart] = match;
    return `${datePart}T${timePart}:${secPart ?? '00'}`;
  }
  const dateOnly = trimmed.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (dateOnly) {
    return `${dateOnly[1]}T09:00:00`;
  }
  return fallback;
}

function addHoursToLocalIso(isoLocal: string, hours: number): string {
  const match = isoLocal.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return isoLocal;
  const [, y, m, d, hh, mm, ss] = match;
  const utcMs = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm),
    Number(ss),
  );
  const next = new Date(utcMs + hours * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}T${pad(next.getUTCHours())}:${pad(next.getUTCMinutes())}:${pad(next.getUTCSeconds())}`;
}

function getJakartaNowIso(): string {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  return formatter.format(now).replace(' ', 'T');
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const isTransient = status === 500 || status === 503 || status === 504;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * 2 ** attempt));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/extract-schedule', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum tersedia. Silakan atur API key di panel Settings > Secrets.',
      });
      return;
    }

    const body = (req.body ?? {}) as ExtractScheduleBody;
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType =
      typeof body.imageMimeType === 'string' ? body.imageMimeType.trim().toLowerCase() : '';

    if (!rawText && !rawImage) {
      res.status(400).json({
        error: 'Masukkan teks informasi acara atau unggah/tempel gambar poster terlebih dahulu.',
      });
      return;
    }

    const jakartaNow = getJakartaNowIso();
    const referenceDateTime =
      typeof body.referenceDateTime === 'string' && body.referenceDateTime.trim()
        ? body.referenceDateTime.trim()
        : jakartaNow;

    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (rawImage) {
      const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType || 'image/png';
      if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({
          error: 'Format gambar tidak didukung. Gunakan PNG, JPG, WEBP, atau GIF.',
        });
        return;
      }
      const base64Data = rawImage.includes(',') ? rawImage.split(',')[1] : rawImage;
      parts.push({
        inlineData: {
          mimeType: normalizedMime,
          data: base64Data,
        },
      });
    }

    const promptLines = [
      `Waktu referensi saat ini (Asia/Jakarta, WIB): ${referenceDateTime}.`,
      'Ekstrak detail jadwal acara dari input berikut menjadi JSON terstruktur.',
    ];
    if (rawText) {
      promptLines.push(`Teks input pengguna:\n"""\n${rawText}\n"""`);
    } else {
      promptLines.push('Baca seluruh teks, tanggal, jam, lokasi, dan catatan yang ada pada gambar poster di atas.');
    }

    parts.push({ text: promptLines.join('\n\n') });

    const systemInstruction = [
      'Anda adalah asisten pengekstrak jadwal acara yang presisi untuk pengguna di Indonesia (zona waktu utama Asia/Jakarta / WIB, UTC+7).',
      'Tugas Anda adalah mengekstrak tepat 5 field JSON: title, start_datetime, end_datetime, location, description.',
      'Aturan ekstraksi:',
      '1. title: Buat judul acara yang ringkas, jelas, dan informatif sesuai sumber.',
      '2. start_datetime & end_datetime: Gunakan format lokal YYYY-MM-DDTHH:mm:ss (tanpa sufiks Z atau offset) dalam zona waktu Asia/Jakarta (WIB).',
      '   - Jika sumber menggunakan WITA (UTC+8), kurangi 1 jam agar sesuai WIB. Jika WIT (UTC+9), kurangi 2 jam.',
      '   - Jika tahun tidak tercantum, gunakan tahun dari waktu referensi (atau tahun berikutnya jika tanggal sudah lewat jauh).',
      '   - Jika waktu relatif digunakan (misal "besok", "lusa", "Senin depan"), hitung berdasarkan waktu referensi Asia/Jakarta yang diberikan.',
      '   - Jika jam selesai tidak disebutkan, perkirakan durasi wajar (default +1 jam untuk rapat/panggilan, +2 jam untuk seminar/workshop/acara umum).',
      '   - Jika hanya tanggal tanpa jam, gunakan 09:00:00 sampai 11:00:00.',
      '3. location: Cantumkan nama tempat/gedung/alamat lengkap atau URL meeting online (Zoom/Google Meet). Jika tidak ada informasi lokasi, isi string kosong "".',
      '4. description: Rangkum agenda, pembicara, dress code, harga tiket, link pendaftaran, atau catatan penting lainnya secara rapi dan mudah dibaca.',
    ].join('\n');

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Judul singkat dan jelas acara atau kegiatan.',
                },
                start_datetime: {
                  type: Type.STRING,
                  description:
                    'Waktu mulai acara format YYYY-MM-DDTHH:mm:ss dalam zona waktu Asia/Jakarta.',
                },
                end_datetime: {
                  type: Type.STRING,
                  description:
                    'Waktu selesai acara format YYYY-MM-DDTHH:mm:ss dalam zona waktu Asia/Jakarta.',
                },
                location: {
                  type: Type.STRING,
                  description:
                    'Lokasi fisik acara atau tautan meeting online. String kosong jika tidak ada.',
                },
                description: {
                  type: Type.STRING,
                  description:
                    'Deskripsi lengkap acara, agenda, pembicara, atau catatan penting.',
                },
              },
              required: [
                'title',
                'start_datetime',
                'end_datetime',
                'location',
                'description',
              ],
            },
          },
        }),
      );

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as Partial<ExtractedSchedule>;

      const fallbackStart = addHoursToLocalIso(jakartaNow.slice(0, 14) + '00:00', 1);
      const startIso = normalizeDateTime(parsed.start_datetime, fallbackStart);
      const defaultEnd = addHoursToLocalIso(startIso, 1);
      let endIso = normalizeDateTime(parsed.end_datetime, defaultEnd);
      if (endIso <= startIso) {
        endIso = defaultEnd;
      }

      const result: ExtractedSchedule = {
        title: (parsed.title ?? '').trim() || 'Acara Tanpa Judul',
        start_datetime: startIso,
        end_datetime: endIso,
        location: (parsed.location ?? '').trim(),
        description: (parsed.description ?? '').trim(),
      };

      res.json({ schedule: result });
    } catch (error: unknown) {
      console.error('Gemini extraction error:', error);
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : 500;
      const message = error instanceof Error ? error.message : 'Unknown error';

      if (status === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(status === 403 ? 403 : 400).json({
          error: 'API key Gemini tidak valid atau belum memiliki izin. Periksa panel Settings > Secrets.',
        });
        return;
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Batas kuota permintaan Gemini API tercapai sementara. Coba lagi beberapa saat lagi.',
        });
        return;
      }
      res.status(500).json({
        error: 'Gagal mengekstrak jadwal dari Gemini AI. Pastikan input jelas lalu coba lagi.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CatatJadwal AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import {
  InputPanel,
  readImageFile,
  type UploadedPosterImage,
} from './components/InputPanel';
import { SchedulePreviewForm } from './components/SchedulePreviewForm';
import { HistorySection } from './components/HistorySection';
import { GuideSection } from './components/GuideSection';
import type { ScheduleData, ScheduleHistoryItem } from './types/schedule';
import {
  addMinutesToLocalIso,
  getCurrentJakartaLocalIso,
} from './utils/calendar';
import {
  createSamplePosterImage,
  SAMPLE_MEETING_TEXT,
} from './utils/sampleInputs';

const HISTORY_STORAGE_KEY = 'catatjadwal_history_v1';
const MAX_HISTORY_ITEMS = 12;

function loadHistory(): ScheduleHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScheduleHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [textInput, setTextInput] = useState('');
  const [posterImage, setPosterImage] = useState<UploadedPosterImage | null>(null);
  const [schedule, setSchedule] = useState<ScheduleData | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [history, setHistory] = useState<ScheduleHistoryItem[]>(() => loadHistory());

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  // Global clipboard image paste listener (Ctrl+V / Cmd+V anywhere on page)
  useEffect(() => {
    const onGlobalPaste = (event: globalThis.ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      // Textarea has its own paste handler so text pastes normally and image pastes attach
      if (target && target.tagName === 'TEXTAREA') {
        return;
      }
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void readImageFile(file)
              .then((parsed) => {
                setPosterImage(parsed);
                setExtractError(null);
              })
              .catch((err) => {
                setExtractError(
                  err instanceof Error ? err.message : 'Gagal membaca gambar dari clipboard.',
                );
              });
            return;
          }
        }
      }
    };

    window.addEventListener('paste', onGlobalPaste);
    return () => window.removeEventListener('paste', onGlobalPaste);
  }, []);

  const handleExtract = useCallback(async () => {
    if (!textInput.trim() && !posterImage) {
      setExtractError('Masukkan teks atau unggah/tempel gambar poster terlebih dahulu.');
      return;
    }

    setIsExtracting(true);
    setExtractError(null);

    try {
      const response = await fetch('/api/extract-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textInput,
          imageBase64: posterImage?.base64,
          imageMimeType: posterImage?.mimeType,
          referenceDateTime: getCurrentJakartaLocalIso(),
        }),
      });

      const payload = (await response.json()) as {
        schedule?: ScheduleData;
        error?: string;
      };

      if (!response.ok || !payload.schedule) {
        throw new Error(
          payload.error || 'Terjadi kesalahan saat mengekstrak jadwal dari Gemini AI.',
        );
      }

      setSchedule(payload.schedule);

      const sourceLabel =
        posterImage && textInput.trim()
          ? 'Teks + Poster'
          : posterImage
            ? `Poster (${posterImage.fileName})`
            : 'Input Teks';

      const newEntry: ScheduleHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        sourceLabel,
        schedule: payload.schedule,
      };

      setHistory((prev) => [newEntry, ...prev].slice(0, MAX_HISTORY_ITEMS));
    } catch (err) {
      setExtractError(
        err instanceof Error ? err.message : 'Gagal terhubung ke server ekstraksi.',
      );
    } finally {
      setIsExtracting(false);
    }
  }, [posterImage, textInput]);

  const handleLoadSampleText = () => {
    setTextInput(SAMPLE_MEETING_TEXT);
    setExtractError(null);
  };

  const handleLoadSamplePoster = async () => {
    try {
      const samplePoster = await createSamplePosterImage();
      setPosterImage(samplePoster);
      setExtractError(null);
    } catch {
      setExtractError('Gagal membuat contoh gambar poster.');
    }
  };

  const handleCreateManual = () => {
    const now = getCurrentJakartaLocalIso();
    const start = `${now.slice(0, 14)}00:00`;
    const nextStart = addMinutesToLocalIso(start, 60);
    const nextEnd = addMinutesToLocalIso(nextStart, 60);
    setExtractError(null);
    setSchedule({
      title: 'Acara Baru',
      start_datetime: nextStart,
      end_datetime: nextEnd,
      location: '',
      description: '',
    });
  };

  const handleReset = () => {
    setTextInput('');
    setPosterImage(null);
    setSchedule(null);
    setExtractError(null);
  };

  const handleLoadHistoryItem = (itemSchedule: ScheduleData) => {
    setSchedule({ ...itemSchedule });
    setExtractError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header historyCount={history.length} onReset={handleReset} />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
        {/* Hero Header */}
        <section id="ekstraktor" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h1
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Ubah teks pengumuman atau poster acara menjadi jadwal kalender siap simpan
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Ekstrak judul, tanggal, jam (WIB), lokasi, dan deskripsi secara otomatis dengan
              keluaran terstruktur, lalu sunting dan ekspor ke Google Calendar atau file{' '}
              <span className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-800">
                .ics
              </span>
              .
            </p>
          </div>

          {/* 2-Column Split Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <InputPanel
              textInput={textInput}
              posterImage={posterImage}
              isExtracting={isExtracting}
              onTextChange={setTextInput}
              onImageSelect={(img) => {
                setPosterImage(img);
                setExtractError(null);
              }}
              onLoadSampleText={handleLoadSampleText}
              onLoadSamplePoster={() => void handleLoadSamplePoster()}
              onExtract={() => void handleExtract()}
            />

            <SchedulePreviewForm
              schedule={schedule}
              isLoading={isExtracting}
              error={extractError}
              onChange={setSchedule}
              onCreateManual={handleCreateManual}
              onRetry={() => void handleExtract()}
            />
          </div>
        </section>

        <HistorySection
          items={history}
          onLoadItem={handleLoadHistoryItem}
          onRemoveItem={(id) =>
            setHistory((prev) => prev.filter((item) => item.id !== id))
          }
          onClearAll={() => setHistory([])}
        />

        <GuideSection />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>CatatJadwal AI · Zona waktu bawaan Asia/Jakarta (WIB)</span>
          <span>Format ekspor mendukung Google Calendar URL &amp; standar iCalendar (.ics)</span>
        </div>
      </footer>
    </div>
  );
}

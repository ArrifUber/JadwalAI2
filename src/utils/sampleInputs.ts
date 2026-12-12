export const SAMPLE_MEETING_TEXT = `Halo tim, mengingatkan besok Jumat 18 Desember 2026 kita ada Rapat Evaluasi Q4 & Rencana Roadmap Produk 2027.

Waktu: Pukul 14.00 - 16.30 WIB
Tempat: Ruang Meeting Merapi Lt. 5, Menara Sudirman Jakarta Selatan (atau join via https://meet.google.com/abc-defg-hij)

Agenda:
1. Review pencapaian OKR Q4
2. Presentasi riset pengguna
3. Finalisasi prioritas kuartal 1

Mohon bawa laptop dan laporan masing-masing divisi. Terima kasih.`;

export async function createSamplePosterImage(): Promise<{
  base64: string;
  mimeType: string;
  fileName: string;
  sizeLabel: string;
}> {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia');
  }

  // Clean editorial poster background
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle geometric header band
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, canvas.width, 22);

  // Inner poster frame
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 56, canvas.width - 96, canvas.height - 112);

  // Kicker
  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('WORKSHOP PRAKTIS & SESI NETWORKING', 88, 128);

  // Main Title
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 54px sans-serif';
  ctx.fillText('Membangun Produk Digital', 88, 210);
  ctx.fillText('dengan Automasi AI Modern', 88, 276);

  // Divider
  ctx.fillStyle = '#334155';
  ctx.fillRect(88, 326, canvas.width - 176, 2);

  // Date & Time block
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('HARI & TANGGAL', 88, 392);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px sans-serif';
  ctx.fillText('Sabtu, 19 Desember 2026', 88, 438);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('WAKTU PELAKSANAAN', 88, 514);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px sans-serif';
  ctx.fillText('09.30 - 12.30 WIB', 88, 560);

  // Location block
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('LOKASI ACARA', 88, 636);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('Auditorium Kreatif Gedung Blok M Hub', 88, 682);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 24px sans-serif';
  ctx.fillText('Jl. Iskandarsyah II No. 14, Jakarta Selatan', 88, 720);

  // Speakers & Notes
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(88, 774, canvas.width - 176, 210);

  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 20px sans-serif';
  ctx.fillText('PEMBICARA & CATATAN PESERTA', 120, 822);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '400 23px sans-serif';
  ctx.fillText('• Narasumber: Nadya Kusuma (Head of Product, KarsaLab)', 120, 868);
  ctx.fillText('• Materi: Studi kasus desain alur kerja & integrasi kalender', 120, 906);
  ctx.fillText('• Registrasi gratis & wajib membawa laptop pribadi', 120, 944);

  // Footer line
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px sans-serif';
  ctx.fillText('Pendaftaran: s.id/workshop-blokm-2026  ·  Kontak: panitia@karsalab.id', 88, 1036);

  const dataUrl = canvas.toDataURL('image/png');
  const approxBytes = Math.round((dataUrl.length * 3) / 4);
  const sizeKb = Math.max(1, Math.round(approxBytes / 1024));

  return {
    base64: dataUrl,
    mimeType: 'image/png',
    fileName: 'poster-workshop-jakarta.png',
    sizeLabel: `${sizeKb} KB`,
  };
}

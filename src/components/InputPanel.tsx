import { useRef, useState, type ChangeEvent, type DragEvent, type ClipboardEvent } from 'react';
import { ImagePlus, Loader2, Sparkles, Trash2, FileText } from 'lucide-react';

export interface UploadedPosterImage {
  base64: string;
  mimeType: string;
  fileName: string;
  sizeLabel: string;
}

interface InputPanelProps {
  textInput: string;
  posterImage: UploadedPosterImage | null;
  isExtracting: boolean;
  onTextChange: (value: string) => void;
  onImageSelect: (image: UploadedPosterImage | null) => void;
  onLoadSampleText: () => void;
  onLoadSamplePoster: () => void;
  onExtract: () => void;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function readImageFile(file: File): Promise<UploadedPosterImage> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    const mimeType = file.type.toLowerCase() || 'image/png';
    if (!allowed.includes(mimeType)) {
      reject(new Error('Format gambar harus PNG, JPG, WEBP, atau GIF.'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('Ukuran gambar maksimal 12 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Gagal membaca file gambar.'));
        return;
      }
      resolve({
        base64: reader.result,
        mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
        fileName: file.name || 'poster-acara.png',
        sizeLabel: formatFileSize(file.size),
      });
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export function InputPanel({
  textInput,
  posterImage,
  isExtracting,
  onTextChange,
  onImageSelect,
  onLoadSampleText,
  onLoadSamplePoster,
  onExtract,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const parsed = await readImageFile(file);
      onImageSelect(parsed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal memuat gambar.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleTextareaPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleFile(file);
          return;
        }
      }
    }
  };

  const canSubmit = !isExtracting && (textInput.trim().length > 0 || posterImage !== null);

  return (
    <section
      aria-labelledby="input-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="input-heading" className="text-lg font-semibold text-slate-900">
              01. Sumber Informasi Acara
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Tempel teks pengumuman, unggah poster, atau tekan Ctrl+V untuk menempel gambar.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSampleText}
              disabled={isExtracting}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Contoh Teks
            </button>
            <button
              type="button"
              onClick={onLoadSamplePoster}
              disabled={isExtracting}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Contoh Poster
            </button>
          </div>
        </div>

        {/* Text Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="event-source-text" className="text-sm font-medium text-slate-800">
              Teks Undangan atau Catatan Acara
            </label>
            {textInput.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onTextChange('')}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Bersihkan teks
              </button>
            )}
          </div>
          <textarea
            id="event-source-text"
            rows={6}
            value={textInput}
            onChange={(e) => onTextChange(e.target.value)}
            onPaste={handleTextareaPaste}
            placeholder="Contoh: Rapat Tim Produk besok Kamis jam 10.00 - 11.30 WIB di Ruang Rapat Lt. 3 atau Google Meet..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 resize-y min-h-[140px]"
          />
        </div>

        {/* Poster Image Upload / Paste Dropzone */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-800">
              Gambar Poster atau Tangkapan Layar
            </span>
            <span className="text-xs text-slate-500">Opsional · Mendukung Ctrl+V</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Pilih gambar poster acara"
          />

          {posterImage ? (
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-full sm:w-28 h-36 sm:h-28 rounded-md overflow-hidden border border-slate-200 bg-white shrink-0 flex items-center justify-center">
                <img
                  src={posterImage.base64}
                  alt="Pratinjau poster acara"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {posterImage.fileName}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <span>{posterImage.mimeType.replace('image/', '').toUpperCase()}</span>
                  <span aria-hidden="true">·</span>
                  <span>{posterImage.sizeLabel}</span>
                </div>
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isExtracting}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Ganti Gambar
                  </button>
                  <button
                    type="button"
                    onClick={() => onImageSelect(null)}
                    disabled={isExtracting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border border-dashed rounded-lg px-4 py-6 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                isDragging
                  ? 'border-blue-700 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-400'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600">
                  <ImagePlus className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-slate-800">
                    Klik untuk unggah poster, seret file, atau tempel gambar (Ctrl+V)
                  </p>
                  <p className="text-xs text-slate-500">
                    Mendukung PNG, JPG, WEBP, atau GIF hingga 12 MB
                  </p>
                </div>
              </div>
            </div>
          )}

          {uploadError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {uploadError}
            </p>
          )}
        </div>
      </div>

      {/* Primary Extraction Action */}
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          <span>Zona waktu otomatis disesuaikan ke WIB (Asia/Jakarta)</span>
        </div>

        <button
          type="button"
          onClick={onExtract}
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
        >
          {isExtracting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Mengekstrak Jadwal...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Ekstrak Jadwal</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}

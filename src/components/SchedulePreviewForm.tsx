import { useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  PenLine,
} from 'lucide-react';
import type { ScheduleData } from '../types/schedule';
import {
  addMinutesToLocalIso,
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatDurationLabel,
  formatIndonesianDateTime,
  fromDateTimeLocalInputValue,
  toDateTimeLocalInputValue,
} from '../utils/calendar';

interface SchedulePreviewFormProps {
  schedule: ScheduleData | null;
  isLoading: boolean;
  error: string | null;
  onChange: (updated: ScheduleData) => void;
  onCreateManual: () => void;
  onRetry: () => void;
}

export function SchedulePreviewForm({
  schedule,
  isLoading,
  error,
  onChange,
  onCreateManual,
  onRetry,
}: SchedulePreviewFormProps) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [icsDownloaded, setIcsDownloaded] = useState(false);

  const updateField = <K extends keyof ScheduleData>(key: K, value: ScheduleData[K]) => {
    if (!schedule) return;
    onChange({
      ...schedule,
      [key]: value,
    });
  };

  const applyDurationPreset = (minutes: number) => {
    if (!schedule || !schedule.start_datetime) return;
    updateField('end_datetime', addMinutesToLocalIso(schedule.start_datetime, minutes));
  };

  const handleCopy = async (text: string, kind: 'url' | 'json') => {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === 'url') {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1800);
      } else {
        setCopiedJson(true);
        setTimeout(() => setCopiedJson(false), 1800);
      }
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  };

  const handleDownloadIcs = () => {
    if (!schedule) return;
    downloadIcsFile(schedule);
    setIcsDownloaded(true);
    setTimeout(() => setIcsDownloaded(false), 2000);
  };

  // Loading State
  if (isLoading) {
    return (
      <section
        aria-busy="true"
        aria-label="Memproses ekstraksi jadwal"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-slate-100 pb-4 space-y-2">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-72 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="h-4 w-28 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-slate-100 rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
              <div className="h-10 w-full bg-slate-100 rounded-lg animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <div className="h-4 w-24 bg-slate-100 rounded animate-pulse" />
              <div className="h-10 w-full bg-slate-100 rounded-lg animate-pulse" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="h-4 w-28 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-slate-100 rounded-lg animate-pulse" />
          </div>
          <div className="space-y-1.5">
            <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
            <div className="h-28 w-full bg-slate-100 rounded-lg animate-pulse" />
          </div>
        </div>
        <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
          <div className="h-10 flex-1 bg-slate-200 rounded-lg animate-pulse" />
          <div className="h-10 w-36 bg-slate-100 rounded-lg animate-pulse" />
        </div>
      </section>
    );
  }

  // Error State
  if (error) {
    return (
      <section
        role="alert"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6"
      >
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              02. Preview &amp; Edit Jadwal
            </h2>
          </div>

          <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-red-900">Ekstraksi Jadwal Gagal</h3>
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Coba Ekstrak Lagi
          </button>
          <button
            type="button"
            onClick={onCreateManual}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Isi Form Manual
          </button>
        </div>
      </section>
    );
  }

  // Empty State
  if (!schedule) {
    return (
      <section
        aria-labelledby="preview-empty-heading"
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6"
      >
        <div className="space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 id="preview-empty-heading" className="text-lg font-semibold text-slate-900">
              02. Preview &amp; Edit Jadwal
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Hasil ekstraksi terstruktur dari Gemini AI akan muncul di sini dan siap Anda sunting.
            </p>
          </div>

          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-6 space-y-4">
            <p className="text-sm font-medium text-slate-800">
              Kolom jadwal yang akan terisi otomatis:
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                <dt className="text-xs font-medium text-slate-500">Judul Acara</dt>
                <dd className="text-slate-700 mt-0.5 font-mono text-xs">title</dd>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                <dt className="text-xs font-medium text-slate-500">Lokasi / Tautan</dt>
                <dd className="text-slate-700 mt-0.5 font-mono text-xs">location</dd>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                <dt className="text-xs font-medium text-slate-500">Waktu Mulai (WIB)</dt>
                <dd className="text-slate-700 mt-0.5 font-mono text-xs">start_datetime</dd>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
                <dt className="text-xs font-medium text-slate-500">Waktu Selesai (WIB)</dt>
                <dd className="text-slate-700 mt-0.5 font-mono text-xs">end_datetime</dd>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">Deskripsi &amp; Agenda</dt>
                <dd className="text-slate-700 mt-0.5 font-mono text-xs">description</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">Ingin langsung membuat jadwal tanpa AI?</span>
          <button
            type="button"
            onClick={onCreateManual}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Buat Form Manual</span>
          </button>
        </div>
      </section>
    );
  }

  // Populated & Editable Form State
  const durationLabel = formatDurationLabel(schedule.start_datetime, schedule.end_datetime);
  const isInvalidTimeRange =
    !schedule.start_datetime ||
    !schedule.end_datetime ||
    schedule.end_datetime <= schedule.start_datetime;
  const isTitleEmpty = schedule.title.trim().length === 0;
  const isExportReady = !isInvalidTimeRange && !isTitleEmpty;

  const googleCalendarUrl = buildGoogleCalendarUrl(schedule);
  const locationIsUrl = /^https?:\/\//i.test(schedule.location.trim());

  return (
    <section
      aria-labelledby="preview-form-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 id="preview-form-heading" className="text-lg font-semibold text-slate-900">
              02. Preview &amp; Edit Jadwal
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Periksa dan sesuaikan detail sebelum menyimpan ke kalender Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRawJson((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showRawJson ? 'Sembunyikan JSON' : 'Lihat JSON & URL'}</span>
          </button>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <label htmlFor="schedule-title" className="text-sm font-medium text-slate-800">
            Judul Acara
          </label>
          <input
            id="schedule-title"
            type="text"
            value={schedule.title}
            onChange={(e) => updateField('title', e.target.value)}
            placeholder="Masukkan judul acara"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        {/* Start & End Datetime */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="schedule-start" className="text-sm font-medium text-slate-800">
              Waktu Mulai (WIB)
            </label>
            <input
              id="schedule-start"
              type="datetime-local"
              value={toDateTimeLocalInputValue(schedule.start_datetime)}
              onChange={(e) =>
                updateField('start_datetime', fromDateTimeLocalInputValue(e.target.value))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
            <p className="text-xs text-slate-500 tabular-nums">
              {formatIndonesianDateTime(schedule.start_datetime)}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="schedule-end" className="text-sm font-medium text-slate-800">
                Waktu Selesai (WIB)
              </label>
              <div className="flex items-center gap-1">
                {[
                  { label: '+30m', mins: 30 },
                  { label: '+1j', mins: 60 },
                  { label: '+2j', mins: 120 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyDurationPreset(preset.mins)}
                    className="px-1.5 py-0.5 text-xs font-mono tabular-nums text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <input
              id="schedule-end"
              type="datetime-local"
              value={toDateTimeLocalInputValue(schedule.end_datetime)}
              onChange={(e) =>
                updateField('end_datetime', fromDateTimeLocalInputValue(e.target.value))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
            <p
              className={`text-xs tabular-nums ${
                isInvalidTimeRange ? 'text-red-700 font-medium' : 'text-slate-500'
              }`}
            >
              Durasi: {durationLabel}
            </p>
          </div>
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="schedule-location" className="text-sm font-medium text-slate-800">
              Lokasi atau Tautan Meeting
            </label>
            {locationIsUrl && (
              <a
                href={schedule.location.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
              >
                <span>Buka tautan</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
          <input
            id="schedule-location"
            type="text"
            value={schedule.location}
            onChange={(e) => updateField('location', e.target.value)}
            placeholder="Alamat gedung, ruang rapat, atau link Zoom / Google Meet"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label htmlFor="schedule-description" className="text-sm font-medium text-slate-800">
            Deskripsi &amp; Catatan
          </label>
          <textarea
            id="schedule-description"
            rows={4}
            value={schedule.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Agenda rapat, pembicara, dress code, atau tautan pendaftaran..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 resize-y min-h-[96px]"
          />
        </div>

        {/* Validation Warning */}
        {!isExportReady && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-amber-900"
          >
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              {isTitleEmpty
                ? 'Judul acara wajib diisi sebelum menyimpan ke kalender.'
                : 'Waktu selesai harus lebih lambat daripada waktu mulai.'}
            </span>
          </div>
        )}

        {/* Collapsible Structured JSON & URL Inspector */}
        {showRawJson && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Structured Output JSON
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(JSON.stringify(schedule, null, 2), 'json')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {copiedJson ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin JSON</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs font-mono text-slate-800 bg-white border border-slate-200 rounded p-2.5 overflow-x-auto leading-relaxed">
              {JSON.stringify(schedule, null, 2)}
            </pre>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-slate-700">
                Tautan Google Calendar
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(googleCalendarUrl, 'url')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin URL</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs font-mono text-slate-600 bg-white border border-slate-200 rounded p-2.5 break-all">
              {googleCalendarUrl}
            </p>
          </div>
        )}
      </div>

      {/* Primary & Secondary Calendar Export Actions */}
      <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {isExportReady ? (
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            <span>Simpan ke Google Calendar</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          </a>
        ) : (
          <span
            aria-disabled="true"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-500 bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-not-allowed"
          >
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            <span>Simpan ke Google Calendar</span>
          </span>
        )}

        <button
          type="button"
          onClick={handleDownloadIcs}
          disabled={!isExportReady}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          {icsDownloaded ? (
            <>
              <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Terunduh (.ics)</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download .ics</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}

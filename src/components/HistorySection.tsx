import { useState } from 'react';
import { CalendarPlus, Download, Search, Trash2 } from 'lucide-react';
import type { ScheduleData, ScheduleHistoryItem } from '../types/schedule';
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
  formatIndonesianDateTime,
} from '../utils/calendar';

interface HistorySectionProps {
  items: ScheduleHistoryItem[];
  onLoadItem: (schedule: ScheduleData) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

export function HistorySection({
  items,
  onLoadItem,
  onRemoveItem,
  onClearAll,
}: HistorySectionProps) {
  const [query, setQuery] = useState('');

  const filtered = items.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.schedule.title.toLowerCase().includes(q) ||
      item.schedule.location.toLowerCase().includes(q)
    );
  });

  return (
    <section id="riwayat" aria-labelledby="history-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 id="history-heading" className="text-lg font-semibold text-slate-900">
            Riwayat Ekstraksi Lokal
          </h2>
          <p className="text-sm text-slate-500">
            Jadwal yang baru diekstrak tersimpan otomatis di peramban Anda untuk dibuka kembali kapan saja.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari jadwal..."
                aria-label="Cari riwayat jadwal"
                className="pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 w-48 sm:w-56"
              />
            </div>
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hapus Semua
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">Belum ada riwayat jadwal</p>
          <p className="text-xs text-slate-500 mt-1">
            Setiap ekstraksi jadwal yang berhasil akan tercatat di daftar ini.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Tidak ada riwayat yang cocok dengan &ldquo;{query}&rdquo;
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Acara</th>
                  <th className="py-3 px-4 whitespace-nowrap">Waktu Mulai</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 max-w-xs">
                      <button
                        type="button"
                        onClick={() => onLoadItem(item.schedule)}
                        className="font-medium text-slate-900 hover:text-blue-700 text-left truncate block w-full cursor-pointer"
                      >
                        {item.schedule.title}
                      </button>
                      <span className="text-xs text-slate-500">{item.sourceLabel}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                      {formatIndonesianDateTime(item.schedule.start_datetime)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[220px] truncate">
                      {item.schedule.location || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadItem(item.schedule)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Sunting
                        </button>
                        <a
                          href={buildGoogleCalendarUrl(item.schedule)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Simpan ${item.schedule.title} ke Google Calendar`}
                          className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-md transition-colors shrink-0"
                        >
                          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => downloadIcsFile(item.schedule)}
                          aria-label={`Download .ics untuk ${item.schedule.title}`}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors shrink-0 cursor-pointer"
                        >
                          <Download className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Hapus ${item.schedule.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

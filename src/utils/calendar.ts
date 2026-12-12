import type { ScheduleData } from '../types/schedule';

/**
 * Normalizes a datetime string (YYYY-MM-DDTHH:mm or YYYY-MM-DDTHH:mm:ss)
 * into Google Calendar / iCalendar compact timestamp YYYYMMDDTHHmmss.
 */
export function toCompactCalendarDateTime(isoLocal: string): string {
  const match = isoLocal.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!match) {
    return '';
  }
  const [, y, m, d, hh, mm, ss] = match;
  return `${y}${m}${d}T${hh}${mm}${ss ?? '00'}`;
}

/**
 * Ensures input value for <input type="datetime-local"> uses YYYY-MM-DDTHH:mm.
 */
export function toDateTimeLocalInputValue(isoLocal: string): string {
  const match = isoLocal.trim().match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return match ? `${match[1]}T${match[2]}` : '';
}

/**
 * Converts <input type="datetime-local"> value back to YYYY-MM-DDTHH:mm:ss.
 */
export function fromDateTimeLocalInputValue(value: string): string {
  if (!value) return '';
  return value.length === 16 ? `${value}:00` : value;
}

/**
 * Adds minutes to a local ISO datetime string (YYYY-MM-DDTHH:mm[:ss]).
 */
export function addMinutesToLocalIso(isoLocal: string, minutes: number): string {
  const match = isoLocal.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return isoLocal;
  const [, y, m, d, hh, mm, ss] = match;
  const utcMs = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm),
    Number(ss ?? '0'),
  );
  const next = new Date(utcMs + minutes * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}T${pad(next.getUTCHours())}:${pad(next.getUTCMinutes())}:${pad(next.getUTCSeconds())}`;
}

/**
 * Computes human-readable Indonesian duration between two local ISO timestamps.
 */
export function formatDurationLabel(startIso: string, endIso: string): string {
  const parse = (s: string) => {
    const m = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return null;
    return Date.UTC(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      Number(m[4]),
      Number(m[5]),
      Number(m[6] ?? '0'),
    );
  };
  const a = parse(startIso);
  const b = parse(endIso);
  if (a === null || b === null) return '—';
  const diffMin = Math.round((b - a) / 60000);
  if (diffMin <= 0) return 'Waktu selesai harus setelah mulai';
  const days = Math.floor(diffMin / (60 * 24));
  const hours = Math.floor((diffMin % (60 * 24)) / 60);
  const mins = diffMin % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  if (mins > 0) parts.push(`${mins} menit`);
  return parts.join(' ');
}

/**
 * Formats YYYY-MM-DDTHH:mm[:ss] to readable Indonesian WIB label.
 */
export function formatIndonesianDateTime(isoLocal: string): string {
  const m = isoLocal.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return '—';
  const [, y, mo, d, hh, mm] = m;
  const dateObj = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), 12, 0, 0));
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dateObj);
  return `${formattedDate} · ${hh}:${mm} WIB`;
}

/**
 * Builds the exact Google Calendar template URL requested:
 * https://calendar.google.com/calendar/render?action=TEMPLATE&text=...&dates=YYYYMMDDTHHmmss/YYYYMMDDTHHmmss&details=...&location=...&ctz=Asia/Jakarta
 */
export function buildGoogleCalendarUrl(schedule: ScheduleData): string {
  const start = toCompactCalendarDateTime(schedule.start_datetime);
  const end = toCompactCalendarDateTime(schedule.end_datetime) || start;
  const queryParts = [
    'action=TEMPLATE',
    `text=${encodeURIComponent(schedule.title.trim())}`,
    `dates=${start}/${end}`,
    `details=${encodeURIComponent(schedule.description.trim())}`,
    `location=${encodeURIComponent(schedule.location.trim())}`,
    'ctz=Asia/Jakarta',
  ];
  return `https://calendar.google.com/calendar/render?${queryParts.join('&')}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function foldIcsLine(line: string): string {
  if (line.length <= 74) return line;
  const chunks: string[] = [];
  let idx = 0;
  chunks.push(line.slice(0, 74));
  idx = 74;
  while (idx < line.length) {
    chunks.push(' ' + line.slice(idx, idx + 73));
    idx += 73;
  }
  return chunks.join('\r\n');
}

/**
 * Builds an RFC 5545 compliant .ics file string with VTIMEZONE for Asia/Jakarta.
 */
export function buildIcsContent(schedule: ScheduleData): string {
  const dtStart = toCompactCalendarDateTime(schedule.start_datetime);
  const dtEnd = toCompactCalendarDateTime(schedule.end_datetime) || dtStart;
  const nowUtc = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
  const uid = `catatjadwal-${nowUtc}-${Math.random().toString(36).slice(2, 8)}@catatjadwal.ai`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CatatJadwal AI//Schedule Extractor//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Jakarta',
    'X-LIC-LOCATION:Asia/Jakarta',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0700',
    'TZOFFSETTO:+0700',
    'TZNAME:WIB',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART;TZID=Asia/Jakarta:${dtStart}`,
    `DTEND;TZID=Asia/Jakarta:${dtEnd}`,
    `SUMMARY:${escapeIcsText(schedule.title.trim() || 'Acara Tanpa Judul')}`,
    ...(schedule.location.trim()
      ? [`LOCATION:${escapeIcsText(schedule.location.trim())}`]
      : []),
    ...(schedule.description.trim()
      ? [`DESCRIPTION:${escapeIcsText(schedule.description.trim())}`]
      : []),
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.map(foldIcsLine).join('\r\n') + '\r\n';
}

/**
 * Triggers a browser download for the generated .ics file.
 */
export function downloadIcsFile(schedule: ScheduleData): void {
  const content = buildIcsContent(schedule);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug =
    schedule.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'jadwal-acara';

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getCurrentJakartaLocalIso(): string {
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
  return formatter.format(new Date()).replace(' ', 'T');
}

/**
 * ============================================================================
 * FEATURE: Date, Clock, and Duration Formatting Utilities (`src/utils/timeFormatting.ts`)
 * ============================================================================
 * What this feature is about:
 * Provides pure, timezone-safe date and time helpers used across the Date
 * Selector, Focus Timer display, Manual Quick-Log form, Analytics charts, and
 * Daily Session Ledger.
 *
 * Different Use Cases:
 * 1. Local Date Strings: Generates `YYYY-MM-DD` strings in the user's local
 *    timezone (preventing UTC midnight off-by-one date shifts) and steps days
 *    backward/forward cleanly.
 * 2. Tabular Timer Rendering: Formats elapsed/remaining seconds into aligned
 *    `MM:SS` or `HH:MM:SS` clock readouts.
 * 3. Human-Readable Durations: Converts integer minutes into concise strings
 *    such as `45m` or `1h 30m` for KPI cards and session rows.
 * 4. Timestamp Synthesis: Builds valid ISO-8601 `startTime` and `endTime`
 *    bounds from a Manual Quick-Log date, start time (`HH:MM`), and minutes.
 * ============================================================================
 */

import type { LanguageCode } from '../types/timeLog.ts';

export function getLocalTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return getLocalTodayDateString();
  }
  const date = new Date(year, month - 1, day + deltaDays);
  const nextYear = date.getFullYear();
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0');
  const nextDay = String(date.getDate()).padStart(2, '0');
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export function formatFriendlyDateLabel(
  dateStr: string,
  language: LanguageCode = 'en',
): string {
  const today = getLocalTodayDateString();
  const yesterday = shiftDateString(today, -1);
  const tomorrow = shiftDateString(today, 1);

  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) {
    return dateStr;
  }
  const date = new Date(year, month - 1, day);
  const locale = language === 'zh' ? 'zh-CN' : undefined;
  const formatted = date.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (dateStr === today) {
    return `${language === 'zh' ? '今天' : 'Today'} · ${formatted}`;
  }
  if (dateStr === yesterday) {
    return `${language === 'zh' ? '昨天' : 'Yesterday'} · ${formatted}`;
  }
  if (dateStr === tomorrow) {
    return `${language === 'zh' ? '明天' : 'Tomorrow'} · ${formatted}`;
  }
  return formatted;
}

export function formatClockDisplay(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    const hh = String(hours).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatDurationMinutes(
  minutes: number,
  language: LanguageCode = 'en',
): string {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;

  if (language === 'zh') {
    if (hours === 0) return `${mins}分钟`;
    if (mins === 0) return `${hours}小时`;
    return `${hours}小时${mins}分钟`;
  }

  if (hours === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}m`;
}

export function formatIsoTimeShort(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeRange(startIso: string, endIso: string): string {
  return `${formatIsoTimeShort(startIso)} – ${formatIsoTimeShort(endIso)}`;
}

export function getLocalTimeInputValue(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isoToLocalTimeInputValue(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return '09:00';
  }
  return getLocalTimeInputValue(date);
}

export function buildIsoRangeFromDateAndTime(
  entryDate: string,
  startTimeHHMM: string,
  durationMinutes: number,
): { startTime: string; endTime: string } {
  const [year, month, day] = entryDate.split('-').map(Number);
  const [hour, minute] = startTimeHHMM.split(':').map(Number);

  const start = new Date(
    year || new Date().getFullYear(),
    (month || 1) - 1,
    day || 1,
    Number.isFinite(hour) ? hour : 9,
    Number.isFinite(minute) ? minute : 0,
    0,
    0,
  );

  const end = new Date(start.getTime() + durationMinutes * 60_000);
  return {
    startTime: start.toISOString(),
    endTime: end.toISOString(),
  };
}

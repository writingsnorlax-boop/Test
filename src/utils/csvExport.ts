/**
 * ============================================================================
 * FEATURE: Daily Time Log CSV Exporter (`src/utils/csvExport.ts`)
 * ============================================================================
 * What this feature is about:
 * Converts the currently viewed day's logged sessions into an RFC-4180 compliant
 * CSV document with UTF-8 BOM encoding and formula-injection sanitization, then
 * triggers an immediate browser file download.
 *
 * Different Use Cases:
 * 1. Daily Timesheet Export: Triggered by the Header Bar's "Export CSV" button
 *    to download `daily-time-log-YYYY-MM-DD.csv` for external spreadsheets.
 * 2. Spreadsheet Safety: Neutralizes leading `=`, `+`, `-`, `@` characters in
 *    task names so Excel or Google Sheets cannot interpret notes as formulas.
 * ============================================================================
 */

import { APP_CONFIG } from '../../config.ts';
import type { TimeEntry } from '../types/timeLog.ts';
import { formatIsoTimeShort } from './timeFormatting.ts';

function sanitizeCsvCell(rawValue: string | number): string {
  let str = String(rawValue ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvContent(entries: TimeEntry[]): string {
  const headerRow = APP_CONFIG.csv.headers.map(sanitizeCsvCell).join(',');
  const dataRows = entries.map((entry) =>
    [
      entry.id,
      entry.entryDate,
      entry.category,
      entry.taskName,
      formatIsoTimeShort(entry.startTime),
      formatIsoTimeShort(entry.endTime),
      entry.durationMinutes,
      entry.source === 'timer' ? 'Focus Timer' : 'Manual Log',
    ]
      .map(sanitizeCsvCell)
      .join(','),
  );

  return `\uFEFF${[headerRow, ...dataRows].join('\r\n')}`;
}

export function exportEntriesToCsv(entries: TimeEntry[], dateStr: string): string {
  const csvContent = buildCsvContent(entries);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const filename = `${APP_CONFIG.csv.filePrefix}-${dateStr}.csv`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.setAttribute('download', filename);
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return filename;
}

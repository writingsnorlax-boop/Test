/**
 * ============================================================================
 * FEATURE: Time Log REST API Client (`src/services/timeLogApi.ts`)
 * ============================================================================
 * What this feature is about:
 * Encapsulates all client-side HTTP communication with the Express + SQLite
 * backend (`/api/entries`), normalizing error messages and response parsing.
 *
 * Different Use Cases:
 * 1. Date Change Loading: Fetches all entries for a chosen calendar date.
 * 2. Timer & Manual Persistence: Sends validated `CreateTimeEntryInput`
 *    payloads to store completed focus sessions and offline manual entries.
 * 3. Inline Edits & Deletions: Persists row edits (`PATCH`) and deletions
 *    (`DELETE`) directly in SQLite.
 * ============================================================================
 */

import { APP_CONFIG } from '../../config.ts';
import type {
  CreateTimeEntryInput,
  TimeEntry,
  UpdateTimeEntryInput,
} from '../types/timeLog.ts';

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}`);
  }
  return payload;
}

export async function fetchEntriesByDate(date: string): Promise<TimeEntry[]> {
  const response = await fetch(
    `${APP_CONFIG.apiBasePath}/entries?date=${encodeURIComponent(date)}`,
  );
  const data = await parseJsonResponse<{ entries: TimeEntry[] }>(response);
  return data.entries;
}

export async function fetchEntriesByDateRange(
  startDate: string,
  endDate: string,
): Promise<TimeEntry[]> {
  const response = await fetch(
    `${APP_CONFIG.apiBasePath}/entries/range?start=${encodeURIComponent(startDate)}&end=${encodeURIComponent(endDate)}`,
  );
  const data = await parseJsonResponse<{ entries: TimeEntry[] }>(response);
  return data.entries;
}

export async function createTimeEntry(input: CreateTimeEntryInput): Promise<TimeEntry> {
  const response = await fetch(`${APP_CONFIG.apiBasePath}/entries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await parseJsonResponse<{ entry: TimeEntry }>(response);
  return data.entry;
}

export async function updateTimeEntry(
  id: string,
  updates: UpdateTimeEntryInput,
): Promise<TimeEntry> {
  const response = await fetch(
    `${APP_CONFIG.apiBasePath}/entries/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    },
  );
  const data = await parseJsonResponse<{ entry: TimeEntry }>(response);
  return data.entry;
}

export async function deleteTimeEntry(id: string): Promise<void> {
  const response = await fetch(
    `${APP_CONFIG.apiBasePath}/entries/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
  );
  await parseJsonResponse<{ deleted: boolean }>(response);
}

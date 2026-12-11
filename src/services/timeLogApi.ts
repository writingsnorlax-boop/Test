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

import type {
  CreateTimeEntryInput,
  TimeEntry,
  UpdateTimeEntryInput,
} from '../types/timeLog.ts';

export const ENTRIES_STORAGE_KEY = 'daily_time_focus_entries_v1';

export function readStoredEntries(): TimeEntry[] {
  try {
    const raw = localStorage.getItem(ENTRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStoredEntries(entries: TimeEntry[]): void {
  localStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(entries));
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `entry_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function fetchEntriesByDate(date: string): Promise<TimeEntry[]> {
  const all = readStoredEntries();
  return all
    .filter((entry) => entry.entryDate === date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export async function fetchEntriesByDateRange(
  startDate: string,
  endDate: string,
): Promise<TimeEntry[]> {
  const all = readStoredEntries();
  return all
    .filter((entry) => entry.entryDate >= startDate && entry.entryDate <= endDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export async function createTimeEntry(input: CreateTimeEntryInput): Promise<TimeEntry> {
  const all = readStoredEntries();
  const newEntry: TimeEntry = {
    id: generateId(),
    entryDate: input.entryDate,
    category: input.category,
    taskName: input.taskName,
    startTime: input.startTime,
    endTime: input.endTime,
    durationMinutes: Math.max(1, Math.round(input.durationMinutes)),
    source: input.source,
    createdAt: new Date().toISOString(),
  };

  all.push(newEntry);
  writeStoredEntries(all);
  return newEntry;
}

export async function updateTimeEntry(
  id: string,
  updates: UpdateTimeEntryInput,
): Promise<TimeEntry> {
  const all = readStoredEntries();
  const index = all.findIndex((item) => item.id === id);

  if (index === -1) {
    throw new Error('Time entry not found.');
  }

  const updated: TimeEntry = {
    ...all[index],
    ...updates,
    durationMinutes:
      updates.durationMinutes !== undefined
        ? Math.max(1, Math.round(updates.durationMinutes))
        : all[index].durationMinutes,
  };

  all[index] = updated;
  writeStoredEntries(all);
  return updated;
}

export async function deleteTimeEntry(id: string): Promise<void> {
  const all = readStoredEntries();
  const filtered = all.filter((item) => item.id !== id);
  writeStoredEntries(filtered);
}


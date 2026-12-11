/**
 * ============================================================================
 * FEATURE: Daily Time Log Session Ledger (`src/components/TimeLogList.tsx`)
 * ============================================================================
 * What this feature is about:
 * Displays all Focus Timer and Manual Quick-Log sessions persisted for the
 * selected calendar date in both English and Chinese. Supports client-side
 * search, category filtering, inline editing (with 0-minute validation),
 * deletion, loading skeletons, and an actionable empty state.
 *
 * Different Use Cases:
 * 1. Chronological Audit: Reviews every task completed throughout the day
 *    with start/end timestamps, category, source (Timer vs. Manual), and
 *    tabular minute totals.
 * 2. Filtering & Search: Quickly narrows down entries by category tab or task
 *    keyword.
 * 3. Inline Corrections: Allows fixing a typo in a task description, adjusting
 *    start time, or correcting duration without deleting and re-entering.
 * ============================================================================
 */

import { AlertCircle, Check, Pencil, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { APP_CONFIG, getCategoryConfig } from '../../config.ts';
import { getDisplayCategoryName, type Translations } from '../i18n/translations.ts';
import type {
  CategoryItem,
  LanguageCode,
  TimeEntry,
  UpdateTimeEntryInput,
} from '../types/timeLog.ts';
import {
  buildIsoRangeFromDateAndTime,
  formatDurationMinutes,
  formatTimeRange,
  isoToLocalTimeInputValue,
} from '../utils/timeFormatting.ts';

interface TimeLogListProps {
  entries: TimeEntry[];
  categories: CategoryItem[];
  isLoading: boolean;
  isDark: boolean;
  language: LanguageCode;
  t: Translations;
  selectedDate: string;
  onUpdateEntry: (id: string, updates: UpdateTimeEntryInput) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
  onFocusQuickAction: () => void;
}

export function TimeLogList({
  entries,
  categories,
  isLoading,
  isDark,
  language,
  t,
  selectedDate,
  onUpdateEntry,
  onDeleteEntry,
  onFocusQuickAction,
}: TimeLogListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState('');
  const [editTaskName, setEditTaskName] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (categoryFilter !== 'All' && entry.category !== categoryFilter) {
        return false;
      }
      if (query && !entry.taskName.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [entries, categoryFilter, searchQuery]);

  const startEditing = (entry: TimeEntry) => {
    setEditingId(entry.id);
    setEditCategory(entry.category);
    setEditTaskName(entry.taskName);
    setEditStartTime(isoToLocalTimeInputValue(entry.startTime));
    setEditDuration(String(entry.durationMinutes));
    setEditError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError(null);
  };

  const saveEdit = async (entry: TimeEntry) => {
    const trimmedTask = editTaskName.trim();
    if (!trimmedTask) {
      setEditError(t.sessionLog.errTaskEmpty);
      return;
    }

    const parsedDuration = Number(editDuration);
    if (
      editDuration.trim() === '' ||
      Number.isNaN(parsedDuration) ||
      !Number.isInteger(parsedDuration) ||
      parsedDuration < APP_CONFIG.validation.minDurationMinutes
    ) {
      setEditError(t.sessionLog.errMinDuration);
      return;
    }

    if (parsedDuration > APP_CONFIG.validation.maxDurationMinutes) {
      setEditError(
        t.sessionLog.errMaxDuration(APP_CONFIG.validation.maxDurationMinutes),
      );
      return;
    }

    const { startTime, endTime } = buildIsoRangeFromDateAndTime(
      entry.entryDate,
      editStartTime,
      parsedDuration,
    );

    setBusyId(entry.id);
    try {
      await onUpdateEntry(entry.id, {
        category: editCategory,
        taskName: trimmedTask,
        startTime,
        endTime,
        durationMinutes: parsedDuration,
      });
      setEditingId(null);
      setEditError(null);
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : t.sessionLog.errUpdateFailed,
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await onDeleteEntry(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-labelledby="session-log-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-[#1E2E4A] dark:bg-[#111B2E]"
    >
      {/* Header & Search */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E2E4A]">
        <div>
          <h2
            id="session-log-heading"
            className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t.sessionLog.heading}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 tabular-nums dark:text-slate-400">
            {t.sessionLog.entriesCount(
              filteredEntries.length,
              entries.length,
              selectedDate,
            )}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label={t.sessionLog.searchAria}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.sessionLog.searchPlaceholder}
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:bg-white focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#60A5FA]"
          />
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        {['All', ...categories.map((c) => c.name)].map((catName) => {
          const isActive = categoryFilter === catName;
          const label =
            catName === 'All'
              ? t.sessionLog.allFilter
              : getDisplayCategoryName(catName, language);

          return (
            <button
              key={catName}
              type="button"
              onClick={() => setCategoryFilter(catName)}
              className={`h-9 shrink-0 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#1E3A8A] text-white dark:bg-[#FBBF24] dark:text-[#09101D]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-[#0A1120] dark:text-slate-400 dark:hover:bg-[#192844] dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Loading Skeletons */}
      {isLoading ? (
        <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E2E4A]">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center justify-between gap-4 py-3.5">
              <div className="space-y-2">
                <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-[#1E2E4A]" />
                <div className="h-3 w-32 animate-pulse rounded bg-slate-100 dark:bg-[#16233B]" />
              </div>
              <div className="h-5 w-16 animate-pulse rounded bg-slate-200 dark:bg-[#1E2E4A]" />
            </div>
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 px-4 py-10 text-center dark:border-[#243656]">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {entries.length === 0
              ? t.sessionLog.emptyDateTitle(selectedDate)
              : t.sessionLog.emptySearchTitle}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            {entries.length === 0
              ? t.sessionLog.emptyDateHint
              : t.sessionLog.emptySearchHint}
          </p>
          {entries.length === 0 && (
            <button
              type="button"
              onClick={onFocusQuickAction}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-[#1D4ED8] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              {t.sessionLog.logFirstEntry}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1E2E4A]">
          {filteredEntries.map((entry) => {
            const matchedCat = categories.find(
              (c) => c.name.toLowerCase() === entry.category.toLowerCase(),
            );
            const fallbackCfg = getCategoryConfig(entry.category);
            const accentLight = matchedCat ? matchedCat.lightColor : fallbackCfg.lightColor;
            const accentDark = matchedCat ? matchedCat.darkColor : fallbackCfg.darkColor;
            const isEditing = editingId === entry.id;
            const isBusy = busyId === entry.id;

            if (isEditing) {
              return (
                <div key={entry.id} className="space-y-3 py-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {t.sessionLog.editCategory}
                      </label>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {getDisplayCategoryName(c.name, language)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {t.sessionLog.editTask}
                      </label>
                      <input
                        type="text"
                        value={editTaskName}
                        onChange={(e) => setEditTaskName(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {t.sessionLog.editStart}
                      </label>
                      <input
                        type="time"
                        value={editStartTime}
                        onChange={(e) => setEditStartTime(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:[color-scheme:dark]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {t.sessionLog.editMinutes}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={APP_CONFIG.validation.maxDurationMinutes}
                        value={editDuration}
                        onChange={(e) => setEditDuration(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
                      />
                    </div>
                  </div>

                  {editError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 text-xs font-medium text-red-600 dark:text-red-400"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{editError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={isBusy}
                      className="inline-flex h-9 items-center gap-1 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-[#243656] dark:text-slate-300 dark:hover:bg-[#192844]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{t.sessionLog.cancel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveEdit(entry)}
                      disabled={isBusy}
                      className="inline-flex h-9 items-center gap-1 rounded-md bg-[#1D4ED8] px-3 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#F59E0B] dark:text-[#09101D]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.sessionLog.save}</span>
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-slate-50/70 sm:px-2 dark:hover:bg-[#0D1626]/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-1 shrink-0 rounded-full"
                      style={{
                        backgroundColor: isDark ? accentDark : accentLight,
                      }}
                    />
                    <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {entry.taskName}
                    </p>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-3.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {getDisplayCategoryName(entry.category, language)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTimeRange(entry.startTime, entry.endTime)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {entry.source === 'timer'
                        ? t.sessionLog.focusTimerSource
                        : t.sessionLog.manualLogSource}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-[#1E3A8A] tabular-nums dark:text-[#FBBF24]">
                      {formatDurationMinutes(entry.durationMinutes, language)}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {entry.durationMinutes} {t.sessionLog.minSuffix}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditing(entry)}
                      disabled={isBusy}
                      aria-label={`Edit ${entry.taskName}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:hover:bg-[#192844] dark:hover:text-[#60A5FA]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(entry.id)}
                      disabled={isBusy}
                      aria-label={`Delete ${entry.taskName}`}
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

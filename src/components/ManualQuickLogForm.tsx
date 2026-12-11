/**
 * ============================================================================
 * FEATURE: Manual Quick-Log Form (`src/components/ManualQuickLogForm.tsx`)
 * ============================================================================
 * What this feature is about:
 * Enables logging offline or retrospective activities (e.g., an afternoon
 * workout, sleep hours, or a reading block) directly into the daily time log
 * without running the live Focus Timer. Enforces strict validation preventing
 * 0-minute or blank entries.
 *
 * Different Use Cases:
 * 1. Offline Activity Capture: User logs a 45-minute Workout at 07:30 with
 *    one click on "Add Entry".
 * 2. Zero-Minute Validation: Entering `0` (or negative/empty values) in
 *    Duration triggers an accessible inline error banner and prevents submission.
 * 3. Active Date Synchronization: Defaults its Date input to the Header's
 *    currently selected date whenever the user switches days.
 * ============================================================================
 */

import { AlertCircle, Plus, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { APP_CONFIG } from '../../config.ts';
import type { CategoryItem, CreateTimeEntryInput } from '../types/timeLog.ts';
import {
  buildIsoRangeFromDateAndTime,
  getLocalTimeInputValue,
} from '../utils/timeFormatting.ts';

interface ManualQuickLogFormProps {
  selectedDate: string;
  categories: CategoryItem[];
  onAddEntry: (payload: CreateTimeEntryInput) => Promise<void>;
  onOpenCategoryManager: () => void;
}

export function ManualQuickLogForm({
  selectedDate,
  categories,
  onAddEntry,
  onOpenCategoryManager,
}: ManualQuickLogFormProps) {
  const [category, setCategory] = useState<string>(APP_CONFIG.defaults.category);
  const [taskName, setTaskName] = useState<string>('');
  const [entryDate, setEntryDate] = useState<string>(selectedDate);
  const [startTime, setStartTime] = useState<string>(() => getLocalTimeInputValue());
  const [durationInput, setDurationInput] = useState<string>(
    String(APP_CONFIG.defaults.manualDurationMinutes),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Sync form date when global Date Selector changes
  useEffect(() => {
    setEntryDate(selectedDate);
  }, [selectedDate]);

  // Keep selected category valid if categories change
  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.name === category)) {
      setCategory(categories[0].name);
    }
  }, [categories, category]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedTask = taskName.trim();
    if (!trimmedTask) {
      setErrorMessage('Please enter a task description before adding an entry.');
      return;
    }

    const parsedDuration = Number(durationInput);
    if (
      durationInput.trim() === '' ||
      Number.isNaN(parsedDuration) ||
      !Number.isInteger(parsedDuration) ||
      parsedDuration < APP_CONFIG.validation.minDurationMinutes
    ) {
      setErrorMessage(
        'Duration must be at least 1 minute. 0-minute entries are not allowed.',
      );
      return;
    }

    if (parsedDuration > APP_CONFIG.validation.maxDurationMinutes) {
      setErrorMessage(
        `Duration cannot exceed ${APP_CONFIG.validation.maxDurationMinutes} minutes (24 hours) per entry.`,
      );
      return;
    }

    if (!entryDate) {
      setErrorMessage('Please choose a valid date.');
      return;
    }

    const { startTime: startIso, endTime: endIso } = buildIsoRangeFromDateAndTime(
      entryDate,
      startTime,
      parsedDuration,
    );

    setIsSubmitting(true);
    try {
      await onAddEntry({
        entryDate,
        category,
        taskName: trimmedTask,
        startTime: startIso,
        endTime: endIso,
        durationMinutes: parsedDuration,
        source: 'manual',
      });
      setTaskName('');
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to save entry.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="manual-quick-log-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-[#1E2E4A] dark:bg-[#111B2E]"
    >
      <div className="border-b border-slate-100 pb-4 dark:border-[#1E2E4A]">
        <h2
          id="manual-quick-log-heading"
          className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
        >
          Manual Quick-Log
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Record offline workouts, sleep, meetings, or past sessions.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="manual-category"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Category
              </label>
              <button
                type="button"
                onClick={onOpenCategoryManager}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline dark:text-[#FBBF24]"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Manage</span>
              </button>
            </div>
            <select
              id="manual-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:focus:border-[#60A5FA]"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="manual-duration"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Duration (minutes)
            </label>
            <input
              id="manual-duration"
              type="number"
              min={1}
              max={APP_CONFIG.validation.maxDurationMinutes}
              step={1}
              value={durationInput}
              onChange={(e) => {
                setDurationInput(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="e.g., 45"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#60A5FA]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="manual-task-description"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Task Description
          </label>
          <input
            id="manual-task-description"
            type="text"
            maxLength={APP_CONFIG.validation.maxTaskLength}
            value={taskName}
            onChange={(e) => {
              setTaskName(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="e.g., Morning run, System design reading, Client sync"
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#60A5FA]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="manual-date"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Date
            </label>
            <input
              id="manual-date"
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-[#60A5FA]"
            />
          </div>

          <div>
            <label
              htmlFor="manual-start-time"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Start Time
            </label>
            <input
              id="manual-start-time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums text-slate-900 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-[#60A5FA]"
            />
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:bg-[#F59E0B] dark:text-[#09101D] dark:hover:bg-[#FBBF24]"
        >
          <Plus className="h-4 w-4" />
          <span>{isSubmitting ? 'Adding Entry...' : 'Add Entry'}</span>
        </button>
      </form>
    </section>
  );
}

/**
 * ============================================================================
 * FEATURE: Root Application Workspace (`src/App.tsx`)
 * ============================================================================
 * What this feature is about:
 * Coordinates the entire Daily Time & Focus Log user experience: manages the
 * active Date Selector (defaulting to today), loads custom categories and daily
 * target hours from SQLite, switches cleanly between Daily View (Target Hours
 * Bars, Daily Analytics, Session Log) and Weekly View (7-Day Comparison), and
 * connects the Focus Timer and Manual Quick-Log Form to persistent storage.
 *
 * Different Use Cases:
 * 1. Live Focus & Manual Logging: Automatically updates daily/weekly logs,
 *    Sleep/Workout target progress bars, and charts as sessions are saved.
 * 2. Custom Categories & Targets: Opens the Category & Targets Manager modal
 *    to add/edit categories and calibrate Sleep/Workout daily hour goals.
 * 3. 7-Day Weekly Comparison Tab: Compares total hours, Sleep averages, and
 *    Workout consistency across the trailing 7 days ending on `selectedDate`.
 * ============================================================================
 */

import { SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG, CATEGORIES } from '../config.ts';
import { CategoryManagerModal } from './components/CategoryManagerModal.tsx';
import { DailyAnalyticsPanel } from './components/DailyAnalyticsPanel.tsx';
import { FocusTimerCard } from './components/FocusTimerCard.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { ManualQuickLogForm } from './components/ManualQuickLogForm.tsx';
import { TargetProgressBars } from './components/TargetProgressBars.tsx';
import { TimeLogList } from './components/TimeLogList.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { WeeklyAnalyticsPanel } from './components/WeeklyAnalyticsPanel.tsx';
import { useFocusTimer } from './hooks/useFocusTimer.ts';
import { useTheme } from './hooks/useTheme.ts';
import { useToast } from './hooks/useToast.ts';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from './services/categoriesApi.ts';
import {
  createTimeEntry,
  deleteTimeEntry,
  fetchEntriesByDate,
  fetchEntriesByDateRange,
  updateTimeEntry,
} from './services/timeLogApi.ts';
import type {
  AnalyticsTab,
  CategoryItem,
  CreateCategoryInput,
  CreateTimeEntryInput,
  TimeEntry,
  UpdateCategoryInput,
  UpdateTimeEntryInput,
} from './types/timeLog.ts';
import { exportEntriesToCsv } from './utils/csvExport.ts';
import {
  formatDurationMinutes,
  getLocalTodayDateString,
  shiftDateString,
} from './utils/timeFormatting.ts';

const FALLBACK_CATEGORIES: CategoryItem[] = CATEGORIES.map((cat, idx) => ({
  id: cat.id,
  name: cat.label,
  description: cat.description,
  lightColor: cat.lightColor,
  darkColor: cat.darkColor,
  targetHours: cat.defaultTargetHours,
  isDefault: true,
  sortOrder: idx,
}));

export default function App() {
  const [selectedDate, setSelectedDate] = useState<string>(getLocalTodayDateString);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('daily');
  const [categories, setCategories] = useState<CategoryItem[]>(FALLBACK_CATEGORIES);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [weeklyEntries, setWeeklyEntries] = useState<TimeEntry[]>([]);
  const [isLoadingDaily, setIsLoadingDaily] = useState<boolean>(true);
  const [isLoadingWeekly, setIsLoadingWeekly] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);

  const { isDark, toggleTheme } = useTheme();
  const { toasts, showToast, dismissToast } = useToast();

  const loadCategories = useCallback(async () => {
    try {
      const loaded = await fetchCategories();
      if (loaded.length > 0) {
        setCategories(loaded);
      }
    } catch {
      // Keep fallback categories if initial fetch fails
    }
  }, []);

  const loadDailyEntries = useCallback(
    async (dateStr: string) => {
      setIsLoadingDaily(true);
      setLoadError(null);
      try {
        const loaded = await fetchEntriesByDate(dateStr);
        setEntries(loaded);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to load daily time logs.';
        setLoadError(message);
        showToast('Could not load logs', message, 'error');
      } finally {
        setIsLoadingDaily(false);
      }
    },
    [showToast],
  );

  const loadWeeklyEntries = useCallback(
    async (endDateStr: string) => {
      setIsLoadingWeekly(true);
      try {
        const startDateStr = shiftDateString(
          endDateStr,
          -(APP_CONFIG.defaults.weeklyComparisonDays - 1),
        );
        const loaded = await fetchEntriesByDateRange(startDateStr, endDateStr);
        setWeeklyEntries(loaded);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to load 7-day comparison.';
        showToast('Could not load weekly comparison', message, 'error');
      } finally {
        setIsLoadingWeekly(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadDailyEntries(selectedDate);
  }, [selectedDate, loadDailyEntries]);

  useEffect(() => {
    if (activeTab === 'weekly') {
      void loadWeeklyEntries(selectedDate);
    }
  }, [activeTab, selectedDate, loadWeeklyEntries]);

  const refreshVisibleLogs = useCallback(
    async (targetDate?: string) => {
      const dateMatchesSelected = !targetDate || targetDate === selectedDate;
      if (dateMatchesSelected) {
        await loadDailyEntries(selectedDate);
      }
      if (activeTab === 'weekly') {
        await loadWeeklyEntries(selectedDate);
      }
    },
    [activeTab, loadDailyEntries, loadWeeklyEntries, selectedDate],
  );

  const handleSaveEntry = useCallback(
    async (
      payload: CreateTimeEntryInput,
      options?: { completedAutomatically?: boolean },
    ) => {
      const created = await createTimeEntry(payload);

      if (created.entryDate === selectedDate) {
        setEntries((prev) =>
          [...prev, created].sort((a, b) => a.startTime.localeCompare(b.startTime)),
        );
      }
      if (activeTab === 'weekly') {
        void loadWeeklyEntries(selectedDate);
      }

      const formattedDur = formatDurationMinutes(created.durationMinutes);
      if (options?.completedAutomatically) {
        showToast(
          'Focus countdown complete',
          `Logged ${created.category} · ${created.taskName} (${formattedDur})`,
          'success',
        );
      } else {
        showToast(
          'Session logged',
          `${created.category} · ${created.taskName} (${formattedDur}) saved to ${created.entryDate}.`,
          'success',
        );
      }
    },
    [activeTab, loadWeeklyEntries, selectedDate, showToast],
  );

  const focusTimer = useFocusTimer({
    onCommitSession: async (payload, completedAutomatically) => {
      await handleSaveEntry(payload, { completedAutomatically });
    },
    onValidationError: (message) => {
      showToast('Unable to log session', message, 'error');
    },
  });

  // Ensure active timer category stays valid if user renames or deletes a category
  useEffect(() => {
    if (
      categories.length > 0 &&
      !categories.some((cat) => cat.name === focusTimer.category)
    ) {
      focusTimer.setCategory(categories[0].name);
    }
  }, [categories, focusTimer]);

  const handleManualAdd = useCallback(
    async (payload: CreateTimeEntryInput) => {
      await handleSaveEntry(payload);
    },
    [handleSaveEntry],
  );

  const handleUpdateEntry = useCallback(
    async (id: string, updates: UpdateTimeEntryInput) => {
      const updated = await updateTimeEntry(id, updates);
      setEntries((prev) =>
        prev
          .map((item) => (item.id === id ? updated : item))
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),
      );
      if (activeTab === 'weekly') {
        void loadWeeklyEntries(selectedDate);
      }
      showToast(
        'Entry updated',
        `${updated.category} · ${updated.taskName} (${formatDurationMinutes(updated.durationMinutes)})`,
        'success',
      );
    },
    [activeTab, loadWeeklyEntries, selectedDate, showToast],
  );

  const handleDeleteEntry = useCallback(
    async (id: string) => {
      const target = entries.find((item) => item.id === id);
      await deleteTimeEntry(id);
      setEntries((prev) => prev.filter((item) => item.id !== id));
      if (activeTab === 'weekly') {
        void loadWeeklyEntries(selectedDate);
      }
      showToast(
        'Entry removed',
        target ? `Removed "${target.taskName}".` : 'Session deleted from log.',
        'info',
      );
    },
    [activeTab, entries, loadWeeklyEntries, selectedDate, showToast],
  );

  const handleCreateCategory = useCallback(
    async (input: CreateCategoryInput) => {
      const created = await createCategory(input);
      setCategories((prev) => [...prev, created]);
      showToast('Category added', `"${created.name}" is now available.`, 'success');
    },
    [showToast],
  );

  const handleUpdateCategory = useCallback(
    async (id: string, updates: UpdateCategoryInput) => {
      const prevCategory = categories.find((c) => c.id === id);
      const updated = await updateCategory(id, updates);
      setCategories((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );

      // Refresh entries if category name changed so logs reflect the rename immediately
      if (prevCategory && prevCategory.name !== updated.name) {
        if (focusTimer.category === prevCategory.name) {
          focusTimer.setCategory(updated.name);
        }
        await refreshVisibleLogs();
      }

      showToast('Category updated', `Saved changes for "${updated.name}".`, 'success');
    },
    [categories, focusTimer, refreshVisibleLogs, showToast],
  );

  const handleDeleteCategory = useCallback(
    async (id: string) => {
      const target = categories.find((c) => c.id === id);
      await deleteCategory(id);
      setCategories((prev) => prev.filter((item) => item.id !== id));
      showToast(
        'Category removed',
        target ? `Removed "${target.name}".` : 'Category deleted.',
        'info',
      );
    },
    [categories, showToast],
  );

  const handleExportCsv = useCallback(() => {
    if (entries.length === 0) {
      showToast('Nothing to export', `No logged sessions found for ${selectedDate}.`, 'info');
      return;
    }
    const filename = exportEntriesToCsv(entries, selectedDate);
    showToast('CSV exported', `Downloaded ${filename} (${entries.length} entries).`, 'success');
  }, [entries, selectedDate, showToast]);

  const scrollToQuickLog = useCallback(() => {
    const input = document.getElementById('manual-task-description');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  }, []);

  const handleSelectDayFromWeeklyChart = useCallback((dateStr: string) => {
    setSelectedDate(dateStr);
    setActiveTab('daily');
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors dark:bg-[#09101D] dark:text-[#F8FAFC]">
      <HeaderBar
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onExportCsv={handleExportCsv}
        hasEntries={entries.length > 0}
      />

      <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
        {loadError && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadDailyEntries(selectedDate)}
              className="shrink-0 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Focus Timer + Manual Quick-Log */}
          <div className="space-y-6 lg:col-span-5">
            <FocusTimerCard
              mode={focusTimer.mode}
              category={focusTimer.category}
              categories={categories}
              taskName={focusTimer.taskName}
              countdownMinutes={focusTimer.countdownMinutes}
              isRunning={focusTimer.isRunning}
              hasActiveProgress={focusTimer.hasActiveProgress}
              isLogging={focusTimer.isLogging}
              elapsedSeconds={focusTimer.elapsedSeconds}
              displaySeconds={focusTimer.displaySeconds}
              progressRatio={focusTimer.progressRatio}
              startedAtIso={focusTimer.startedAtIso}
              onChangeMode={focusTimer.setMode}
              onChangeCategory={focusTimer.setCategory}
              onChangeTaskName={focusTimer.setTaskName}
              onChangeCountdownMinutes={focusTimer.setCountdownMinutes}
              onStart={focusTimer.start}
              onPause={focusTimer.pause}
              onEndAndLog={focusTimer.endAndLog}
              onDiscard={focusTimer.discardSession}
              onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
            />

            <ManualQuickLogForm
              selectedDate={selectedDate}
              categories={categories}
              onAddEntry={handleManualAdd}
              onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
            />
          </div>

          {/* Right Column: View Switcher + Daily / Weekly Analytics + Session Log */}
          <div className="space-y-6 lg:col-span-7">
            {/* Workspace Tab Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-[#1E2E4A] dark:bg-[#111B2E]">
              <div
                role="tablist"
                aria-label="Analytics view mode"
                className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-[#0A1120]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'daily'}
                  onClick={() => setActiveTab('daily')}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'daily'
                      ? 'bg-white text-[#1E3A8A] shadow-xs dark:bg-[#1E3A8A] dark:text-[#F8FAFC]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Daily View
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'weekly'}
                  onClick={() => setActiveTab('weekly')}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === 'weekly'
                      ? 'bg-white text-[#1E3A8A] shadow-xs dark:bg-[#1E3A8A] dark:text-[#F8FAFC]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Weekly View (7 Days)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#1D4ED8] whitespace-nowrap dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-200 dark:hover:bg-[#192844] dark:hover:text-[#FBBF24]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Categories & Targets</span>
              </button>
            </div>

            {activeTab === 'daily' ? (
              <>
                <TargetProgressBars
                  entries={entries}
                  categories={categories}
                  isDark={isDark}
                  onUpdateCategoryTarget={handleUpdateCategory}
                  onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
                />

                <DailyAnalyticsPanel
                  entries={entries}
                  categories={categories}
                  isDark={isDark}
                  isLoading={isLoadingDaily}
                />

                <TimeLogList
                  entries={entries}
                  categories={categories}
                  isLoading={isLoadingDaily}
                  isDark={isDark}
                  selectedDate={selectedDate}
                  onUpdateEntry={handleUpdateEntry}
                  onDeleteEntry={handleDeleteEntry}
                  onFocusQuickAction={scrollToQuickLog}
                />
              </>
            ) : (
              <WeeklyAnalyticsPanel
                selectedDate={selectedDate}
                entries={weeklyEntries}
                categories={categories}
                isDark={isDark}
                isLoading={isLoadingWeekly}
                onSelectDayFromChart={handleSelectDayFromWeeklyChart}
              />
            )}
          </div>
        </div>
      </main>

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        isDark={isDark}
        categories={categories}
        onClose={() => setIsCategoryModalOpen(false)}
        onCreateCategory={handleCreateCategory}
        onUpdateCategory={handleUpdateCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

/**
 * ============================================================================
 * FEATURE: Interactive Focus Timer Card (`src/components/FocusTimerCard.tsx`)
 * ============================================================================
 * What this feature is about:
 * Renders the primary Focus Timer interface styled in Gold, Blue, and White
 * with full English and Chinese localization. Lets the user choose an activity
 * Category, type a specific Task Name, toggle between Count-Up Stopwatch and
 * Countdown Timer (25m Pomodoro or custom minutes with a Web Audio completion
 * chime), and control execution via Start, Pause, and End & Log buttons.
 *
 * Different Use Cases:
 * 1. Structured Pomodoro Focus: User selects a category, enters a task name,
 *    chooses 25m Countdown, clicks Start, and hears an audio chime + sees the
 *    session auto-logged on completion.
 * 2. Open-Ended Stopwatch Tracking: User switches to Stopwatch tab to track
 *    an open-ended workout or study block, then clicks "End & Log" to persist
 *    elapsed minutes and start/end timestamps.
 * 3. Custom Duration & Chime Preview: User enters any custom minute value
 *    (1–480) or tests the chime tone before starting.
 * ============================================================================
 */

import { CheckCircle2, Pause, Play, RotateCcw, SlidersHorizontal, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { APP_CONFIG } from '../../config.ts';
import { getDisplayCategoryName, type Translations } from '../i18n/translations.ts';
import type { CategoryItem, LanguageCode, TimerMode } from '../types/timeLog.ts';
import { playCompletionChime, unlockAudioContext } from '../utils/audioChime.ts';
import { formatClockDisplay, formatIsoTimeShort } from '../utils/timeFormatting.ts';

interface FocusTimerCardProps {
  mode: TimerMode;
  category: string;
  categories: CategoryItem[];
  language: LanguageCode;
  t: Translations;
  taskName: string;
  countdownMinutes: number;
  isRunning: boolean;
  hasActiveProgress: boolean;
  isLogging: boolean;
  elapsedSeconds: number;
  displaySeconds: number;
  progressRatio: number;
  startedAtIso?: string | null;
  onChangeMode: (mode: TimerMode) => void;
  onChangeCategory: (category: string) => void;
  onChangeTaskName: (taskName: string) => void;
  onChangeCountdownMinutes: (minutes: number) => void;
  onStart: () => void;
  onPause: () => void;
  onEndAndLog: () => Promise<boolean>;
  onDiscard: () => void;
  onOpenCategoryManager: () => void;
}

export function FocusTimerCard({
  mode,
  category,
  categories,
  language,
  t,
  taskName,
  countdownMinutes,
  isRunning,
  hasActiveProgress,
  isLogging,
  elapsedSeconds,
  displaySeconds,
  progressRatio,
  startedAtIso,
  onChangeMode,
  onChangeCategory,
  onChangeTaskName,
  onChangeCountdownMinutes,
  onStart,
  onPause,
  onEndAndLog,
  onDiscard,
  onOpenCategoryManager,
}: FocusTimerCardProps) {
  const [customMinutesDraft, setCustomMinutesDraft] = useState<string>(String(countdownMinutes));

  const handlePresetClick = (minutes: number) => {
    setCustomMinutesDraft(String(minutes));
    onChangeCountdownMinutes(minutes);
  };

  const handleCustomMinutesCommit = () => {
    const parsed = Number(customMinutesDraft);
    if (!Number.isFinite(parsed) || parsed < APP_CONFIG.timer.minCustomMinutes) {
      setCustomMinutesDraft(String(countdownMinutes));
      return;
    }
    const clamped = Math.min(APP_CONFIG.timer.maxCustomMinutes, Math.round(parsed));
    setCustomMinutesDraft(String(clamped));
    onChangeCountdownMinutes(clamped);
  };

  const displayCategory = getDisplayCategoryName(category, language);

  const statusText = isRunning
    ? startedAtIso
      ? t.timer.activeStartedAt(formatIsoTimeShort(startedAtIso))
      : t.timer.sessionRunning
    : hasActiveProgress
      ? t.timer.pausedElapsed(formatClockDisplay(elapsedSeconds))
      : mode === 'countdown'
        ? t.timer.readyCountdown(countdownMinutes)
        : t.timer.readyStopwatch;

  return (
    <section
      aria-labelledby="focus-timer-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-[#1E2E4A] dark:bg-[#111B2E]"
    >
      {/* Card Header + Mode Toggle Tabs */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E2E4A]">
        <div>
          <h2
            id="focus-timer-heading"
            className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t.timer.heading}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t.timer.subheading}
          </p>
        </div>

        {/* Segmented Mode Tabs */}
        <div
          role="tablist"
          aria-label="Timer mode"
          className="inline-flex w-full rounded-lg bg-slate-100 p-1 sm:w-auto dark:bg-[#0A1120]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'countdown'}
            onClick={() => onChangeMode('countdown')}
            disabled={isRunning}
            className={`flex-1 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:flex-initial disabled:cursor-not-allowed disabled:opacity-60 ${
              mode === 'countdown'
                ? 'bg-white text-[#1E3A8A] shadow-xs dark:bg-[#1E3A8A] dark:text-[#F8FAFC]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.timer.countdownTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'stopwatch'}
            onClick={() => onChangeMode('stopwatch')}
            disabled={isRunning}
            className={`flex-1 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:flex-initial disabled:cursor-not-allowed disabled:opacity-60 ${
              mode === 'stopwatch'
                ? 'bg-white text-[#1E3A8A] shadow-xs dark:bg-[#1E3A8A] dark:text-[#F8FAFC]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.timer.stopwatchTab}
          </button>
        </div>
      </div>

      {/* Category & Task Inputs */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="timer-category"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              {t.timer.categoryLabel}
            </label>
            <button
              type="button"
              onClick={onOpenCategoryManager}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline dark:text-[#FBBF24]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>{t.timer.manage}</span>
            </button>
          </div>
          <select
            id="timer-category"
            value={category}
            onChange={(e) => onChangeCategory(e.target.value)}
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:focus:border-[#60A5FA]"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {getDisplayCategoryName(cat.name, language)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-8">
          <label
            htmlFor="timer-task-name"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {t.timer.taskNameLabel}
          </label>
          <input
            id="timer-task-name"
            type="text"
            maxLength={APP_CONFIG.validation.maxTaskLength}
            value={taskName}
            onChange={(e) => onChangeTaskName(e.target.value)}
            placeholder={t.timer.taskPlaceholder(displayCategory)}
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#60A5FA]"
          />
        </div>
      </div>

      {/* Countdown Duration Presets & Custom Minutes */}
      {mode === 'countdown' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5 dark:border-[#1E2E4A]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.timer.durationPrefix}
            </span>
            {APP_CONFIG.timer.countdownPresetsMinutes.map((preset) => {
              const isSelected = countdownMinutes === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={hasActiveProgress}
                  onClick={() => handlePresetClick(preset)}
                  className={`h-9 rounded-md px-3 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? 'bg-[#FEF3C7] text-[#B45309] ring-1 ring-[#D97706]/40 dark:bg-[#FBBF24]/20 dark:text-[#FCD34D] dark:ring-[#FBBF24]/40'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#0A1120] dark:text-slate-300 dark:hover:bg-[#192844]'
                  }`}
                >
                  {preset}{t.units.minShort}
                </button>
              );
            })}

            <div className="flex items-center gap-1.5">
              <label htmlFor="custom-countdown-minutes" className="sr-only">
                {t.timer.durationPrefix}
              </label>
              <input
                id="custom-countdown-minutes"
                type="number"
                min={APP_CONFIG.timer.minCustomMinutes}
                max={APP_CONFIG.timer.maxCustomMinutes}
                disabled={hasActiveProgress}
                value={customMinutesDraft}
                onChange={(e) => setCustomMinutesDraft(e.target.value)}
                onBlur={handleCustomMinutesCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCustomMinutesCommit();
                  }
                }}
                className="h-9 w-20 rounded-md border border-slate-200 bg-white px-2.5 text-center font-mono text-xs font-semibold tabular-nums text-slate-800 focus:border-[#1D4ED8] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-100"
              />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t.timer.minUnit}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              unlockAudioContext();
              playCompletionChime();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#1D4ED8] whitespace-nowrap dark:text-slate-400 dark:hover:bg-[#192844] dark:hover:text-[#FBBF24]"
            title={t.timer.testChimeTitle}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{t.timer.testChime}</span>
          </button>
        </div>
      )}

      {/* Large Clock Display & Progress Track */}
      <div className="my-6 flex flex-col items-center text-center">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {statusText}
        </div>

        <div
          aria-live="off"
          className={`mt-2 font-mono text-5xl font-bold tracking-tight tabular-nums sm:text-6xl ${
            isRunning
              ? 'text-[#1E3A8A] dark:text-[#FBBF24]'
              : 'text-[#0F172A] dark:text-[#F8FAFC]'
          }`}
        >
          {formatClockDisplay(displaySeconds)}
        </div>

        {/* Clean Progress Track (Gold & Royal Blue) */}
        <div className="mt-4 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-100 dark:bg-[#0A1120]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#D97706] transition-transform duration-300 dark:from-[#3B82F6] dark:to-[#FBBF24]"
            style={{
              width: '100%',
              transform: `scaleX(${hasActiveProgress ? Math.max(0.015, progressRatio) : 0})`,
              transformOrigin: 'left center',
            }}
          />
        </div>
      </div>

      {/* Transport Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {!isRunning ? (
          <button
            type="button"
            onClick={onStart}
            disabled={isLogging}
            className="inline-flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{hasActiveProgress ? t.timer.resume : t.timer.start}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPause}
            disabled={isLogging}
            className="inline-flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-lg bg-[#D97706] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#B45309] disabled:opacity-60 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] dark:bg-[#F59E0B] dark:text-[#09101D] dark:hover:bg-[#FBBF24]"
          >
            <Pause className="h-4 w-4 fill-current" />
            <span>{t.timer.pause}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void onEndAndLog()}
          disabled={isLogging}
          className="inline-flex h-11 min-w-[144px] items-center justify-center gap-2 rounded-lg border border-[#D97706]/50 bg-[#FEF3C7]/70 px-5 text-sm font-semibold text-[#92400E] transition-colors hover:bg-[#FDE68A]/80 disabled:opacity-60 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] dark:border-[#FBBF24]/50 dark:bg-[#FBBF24]/15 dark:text-[#FDE68A] dark:hover:bg-[#FBBF24]/25"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{isLogging ? t.timer.saving : t.timer.endAndLog}</span>
        </button>

        {hasActiveProgress && (
          <button
            type="button"
            onClick={onDiscard}
            disabled={isLogging}
            aria-label={t.timer.reset}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-300 dark:hover:bg-[#192844]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t.timer.reset}</span>
          </button>
        )}
      </div>
    </section>
  );
}

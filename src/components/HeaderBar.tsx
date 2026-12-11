/**
 * ============================================================================
 * FEATURE: Application Header & Global Controls (`src/components/HeaderBar.tsx`)
 * ============================================================================
 * What this feature is about:
 * Renders the top navigation bar of Daily Time & Focus Log containing the
 * localized brand title ("Daily Time & Focus Log" / "每日时间与专注记录"),
 * the interactive Date Selector (defaulting to today with day stepping), a
 * Chinese / English language toggle button, the Light / Dark Mode toggle
 * switch, and the "Export CSV" action button.
 *
 * Different Use Cases:
 * 1. Daily Navigation: Lets users inspect any past or future date via the
 *    native date picker or previous/next day buttons, with a one-click "Today"
 *    reset when viewing another day.
 * 2. Bilingual Switching: Provides a one-click toggle button between Chinese
 *    and English on both mobile and desktop layouts.
 * 3. Theme Switching: Provides an accessible `role="switch"` Light / Dark
 *    toggle styled in Gold, Blue, and White.
 * 4. CSV Download: Triggers RFC-4180 CSV export for the currently selected day.
 * ============================================================================
 */

import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Languages,
  Moon,
  Sun,
} from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';
import type { LanguageCode } from '../types/timeLog.ts';
import {
  formatFriendlyDateLabel,
  getLocalTodayDateString,
  shiftDateString,
} from '../utils/timeFormatting.ts';

interface HeaderBarProps {
  selectedDate: string;
  onSelectDate: (nextDate: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  language: LanguageCode;
  onToggleLanguage: () => void;
  t: Translations;
  onExportCsv: () => void;
  hasEntries: boolean;
}

export function HeaderBar({
  selectedDate,
  onSelectDate,
  isDark,
  onToggleTheme,
  language,
  onToggleLanguage,
  t,
  onExportCsv,
  hasEntries,
}: HeaderBarProps) {
  const today = getLocalTodayDateString();
  const isToday = selectedDate === today;

  return (
    <header className="border-b border-slate-200 bg-white dark:border-[#1E2E4A] dark:bg-[#0E1729]">
      <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] text-[#FBBF24] dark:bg-[#1D4ED8] dark:text-[#FDE68A]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15.5 14" />
              </svg>
            </span>
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap dark:text-[#F8FAFC] sm:text-xl">
              {t.appName}
            </h1>
          </div>

          {/* Mobile quick language & theme toggles */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={t.header.languageToggleLabel}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:border-[#243656] dark:bg-[#131F36] dark:text-[#F8FAFC] dark:hover:bg-[#1A2945]"
            >
              <Languages className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>{t.header.languageButtonText}</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label={isDark ? t.header.switchToLight : t.header.switchToDark}
              onClick={onToggleTheme}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:border-[#243656] dark:bg-[#131F36] dark:text-[#FBBF24] dark:hover:bg-[#1A2945]"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Zone 2 & 3: Date Selector + Language + Theme Switch + Export CSV */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
          {/* Date Selector Group */}
          <div className="flex flex-1 items-center gap-1.5 sm:flex-initial">
            <button
              type="button"
              onClick={() => onSelectDate(shiftDateString(selectedDate, -1))}
              aria-label={t.header.prevDay}
              className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#1D4ED8]/40 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:border-[#243656] dark:bg-[#131F36] dark:text-slate-300 dark:hover:border-[#60A5FA]/50 dark:hover:text-[#F8FAFC]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <label className="relative flex h-11 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 transition-colors focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/15 sm:flex-initial dark:border-[#243656] dark:bg-[#131F36] dark:text-slate-100 dark:focus-within:border-[#60A5FA]">
              <Calendar className="h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
              <input
                type="date"
                aria-label={t.header.selectDate}
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onSelectDate(e.target.value);
                }}
                className="w-full min-w-[126px] cursor-pointer bg-transparent font-mono text-sm tabular-nums outline-none dark:[color-scheme:dark]"
              />
            </label>

            <button
              type="button"
              onClick={() => onSelectDate(shiftDateString(selectedDate, 1))}
              aria-label={t.header.nextDay}
              className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#1D4ED8]/40 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:border-[#243656] dark:bg-[#131F36] dark:text-slate-300 dark:hover:border-[#60A5FA]/50 dark:hover:text-[#F8FAFC]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(today)}
                className="h-11 shrink-0 rounded-lg border border-[#D97706]/40 bg-[#FEF3C7]/60 px-3 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FDE68A]/70 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] dark:border-[#FBBF24]/40 dark:bg-[#FBBF24]/15 dark:text-[#FCD34D] dark:hover:bg-[#FBBF24]/25"
              >
                {t.header.today}
              </button>
            )}
          </div>

          <span className="hidden text-xs font-medium text-slate-500 xl:inline dark:text-slate-400">
            {formatFriendlyDateLabel(selectedDate, language)}
          </span>

          {/* Desktop Language Switch (Chinese / English) */}
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.header.languageToggleLabel}
            className="hidden h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] lg:inline-flex dark:border-[#243656] dark:bg-[#131F36] dark:text-slate-200 dark:hover:bg-[#1A2945]"
          >
            <Languages className="h-4 w-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>{t.header.languageButtonText}</span>
          </button>

          {/* Desktop Light / Dark Mode Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label={isDark ? t.header.switchToLight : t.header.switchToDark}
            onClick={onToggleTheme}
            className="hidden h-11 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] lg:inline-flex dark:border-[#243656] dark:bg-[#131F36] dark:text-slate-200 dark:hover:bg-[#1A2945]"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-[#FBBF24]" />
                <span>{t.header.lightMode}</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#1D4ED8]" />
                <span>{t.header.darkMode}</span>
              </>
            )}
          </button>

          {/* Primary Action: Export CSV */}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!hasEntries}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
          >
            <Download className="h-4 w-4" />
            <span>{t.header.exportCsv}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * ============================================================================
 * FEATURE: 7-Day Weekly Comparison Analytics (`src/components/WeeklyAnalyticsPanel.tsx`)
 * ============================================================================
 * What this feature is about:
 * Compares time logged across the trailing 7 calendar days ending on the
 * currently selected date (`selectedDate - 6 days` through `selectedDate`) in
 * both English and Chinese. Includes a 4-column weekly KPI strip (including
 * Sleep and Workout 7-day summaries), an interactive stacked SVG 7-day
 * comparison bar chart, and a category-by-category weekly breakdown table.
 *
 * Different Use Cases:
 * 1. Day-to-Day Trend Comparison: Visually compare how total hours and category
 *    mix shift across the last 7 days.
 * 2. Sleep & Workout Consistency: Tracks 7-day average Sleep hours against
 *    the Sleep target and total Workout hours / active days out of 7.
 * 3. Drill-Down Navigation: Clicking any of the 7 day bars switches the app's
 *    selected date to that day and opens its Daily View.
 * ============================================================================
 */

import { useMemo, useState } from 'react';
import { APP_CONFIG, getCategoryConfig } from '../../config.ts';
import { getDisplayCategoryName, type Translations } from '../i18n/translations.ts';
import type {
  CategoryItem,
  DailyComparisonBucket,
  LanguageCode,
  TimeEntry,
} from '../types/timeLog.ts';
import {
  formatDurationMinutes,
  shiftDateString,
} from '../utils/timeFormatting.ts';

interface WeeklyAnalyticsPanelProps {
  selectedDate: string;
  entries: TimeEntry[];
  categories: CategoryItem[];
  isDark: boolean;
  isLoading: boolean;
  language: LanguageCode;
  t: Translations;
  onSelectDayFromChart: (dateStr: string) => void;
}

function getCategoryColor(
  categoryName: string,
  categories: CategoryItem[],
  isDark: boolean,
): string {
  const found = categories.find(
    (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
  );
  if (found) {
    return isDark ? found.darkColor : found.lightColor;
  }
  const fallback = getCategoryConfig(categoryName);
  return isDark ? fallback.darkColor : fallback.lightColor;
}

function formatDayAxisLabels(
  dateStr: string,
  language: LanguageCode,
): {
  shortWeekday: string;
  shortDate: string;
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  return {
    shortWeekday: dt.toLocaleDateString(language === 'zh' ? 'zh-CN' : undefined, {
      weekday: 'short',
    }),
    shortDate: `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}`,
  };
}

export function WeeklyAnalyticsPanel({
  selectedDate,
  entries,
  categories,
  isDark,
  isLoading,
  language,
  t,
  onSelectDayFromChart,
}: WeeklyAnalyticsPanelProps) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const dayList = useMemo(() => {
    const count = APP_CONFIG.defaults.weeklyComparisonDays;
    return Array.from({ length: count }, (_, idx) =>
      shiftDateString(selectedDate, idx - (count - 1)),
    );
  }, [selectedDate]);

  const weeklyStats = useMemo(() => {
    const bucketMap = new Map<string, DailyComparisonBucket>();
    for (const dateStr of dayList) {
      const labels = formatDayAxisLabels(dateStr, language);
      bucketMap.set(dateStr, {
        date: dateStr,
        shortWeekday: labels.shortWeekday,
        shortDate: labels.shortDate,
        totalMinutes: 0,
        byCategory: {},
      });
    }

    const categoryTotals = new Map<string, { minutes: number; activeDays: Set<string> }>();
    let totalMinutes = 0;

    for (const entry of entries) {
      totalMinutes += entry.durationMinutes;

      const dayBucket = bucketMap.get(entry.entryDate);
      if (dayBucket) {
        dayBucket.totalMinutes += entry.durationMinutes;
        dayBucket.byCategory[entry.category] =
          (dayBucket.byCategory[entry.category] ?? 0) + entry.durationMinutes;
      }

      const catEntry = categoryTotals.get(entry.category) ?? {
        minutes: 0,
        activeDays: new Set<string>(),
      };
      catEntry.minutes += entry.durationMinutes;
      catEntry.activeDays.add(entry.entryDate);
      categoryTotals.set(entry.category, catEntry);
    }

    const buckets = Array.from(bucketMap.values());
    const maxDayMinutes = Math.max(
      240,
      ...buckets.map((bucket) => bucket.totalMinutes),
    );
    const maxHoursCeil = Math.max(4, Math.ceil(maxDayMinutes / 60));

    const sleepCat = categories.find((c) => c.name.toLowerCase() === 'sleep');
    const workoutCat = categories.find((c) => c.name.toLowerCase() === 'workout');

    const sleepMinutes = sleepCat
      ? (categoryTotals.get(sleepCat.name)?.minutes ?? 0)
      : (categoryTotals.get('Sleep')?.minutes ?? 0);
    const workoutStats = workoutCat
      ? categoryTotals.get(workoutCat.name)
      : categoryTotals.get('Workout');
    const workoutMinutes = workoutStats?.minutes ?? 0;
    const workoutActiveDays = workoutStats?.activeDays.size ?? 0;

    const rowSet = new Set<string>(Array.from(categoryTotals.keys()));
    for (const cat of categories) {
      if (cat.targetHours !== null && cat.targetHours > 0) {
        rowSet.add(cat.name);
      }
    }

    const categoryRows = Array.from(rowSet)
      .map((catName) => {
        const stats = categoryTotals.get(catName);
        const minutes = stats?.minutes ?? 0;
        const activeDays = stats?.activeDays.size ?? 0;
        const catMeta = categories.find(
          (c) => c.name.toLowerCase() === catName.toLowerCase(),
        );
        const dailyAvgMinutes = Math.round(minutes / dayList.length);
        const sharePct =
          totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0;
        const targetHours = catMeta?.targetHours ?? null;
        const targetPct =
          targetHours && targetHours > 0
            ? Math.round((dailyAvgMinutes / (targetHours * 60)) * 100)
            : null;

        return {
          category: catName,
          minutes,
          dailyAvgMinutes,
          activeDays,
          sharePct,
          targetHours,
          targetPct,
          color: getCategoryColor(catName, categories, isDark),
        };
      })
      .sort((a, b) => b.minutes - a.minutes);

    return {
      buckets,
      totalMinutes,
      dailyAvgMinutes: Math.round(totalMinutes / dayList.length),
      sleepAvgHours: Math.round((sleepMinutes / 60 / dayList.length) * 10) / 10,
      sleepTargetHours: sleepCat?.targetHours ?? 8,
      workoutMinutes,
      workoutActiveDays,
      workoutTargetHours: workoutCat?.targetHours ?? 1,
      maxHoursCeil,
      categoryRows,
    };
  }, [dayList, entries, categories, isDark, language]);

  const hoveredBucket = hoveredDate
    ? weeklyStats.buckets.find((b) => b.date === hoveredDate) ?? null
    : null;

  const startDate = dayList[0];
  const endDate = dayList[dayList.length - 1];

  return (
    <section
      aria-labelledby="weekly-analytics-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-[#1E2E4A] dark:bg-[#111B2E]"
    >
      <div className="flex flex-col gap-1 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-[#1E2E4A]">
        <div>
          <h2
            id="weekly-analytics-heading"
            className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t.weeklyAnalytics.heading}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t.weeklyAnalytics.subheading}
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {startDate} – {endDate}
        </span>
      </div>

      {/* 4-Column Weekly KPI Strip */}
      {isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-100 pb-5 lg:grid-cols-4 dark:border-[#1E2E4A]">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="space-y-2 py-1">
              <div className="h-3 w-20 animate-pulse rounded bg-slate-200 dark:bg-[#1E2E4A]" />
              <div className="h-7 w-24 animate-pulse rounded bg-slate-200 dark:bg-[#1E2E4A]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-b border-slate-100 pb-5 lg:grid-cols-4 dark:border-[#1E2E4A]">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.weeklyAnalytics.total7Day}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1E3A8A] tabular-nums dark:text-[#FBBF24]">
              {formatDurationMinutes(weeklyStats.totalMinutes, language)}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.weeklyAnalytics.sessionsLogged(entries.length)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.weeklyAnalytics.dailyAverage}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
              {formatDurationMinutes(weeklyStats.dailyAvgMinutes, language)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.weeklyAnalytics.perDayOver7}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.weeklyAnalytics.sleepAvg}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
              {weeklyStats.sleepAvgHours}{t.units.hourShort}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.weeklyAnalytics.vsDailyTarget(weeklyStats.sleepTargetHours)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.weeklyAnalytics.workouts7Day}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#D97706] tabular-nums dark:text-[#38BDF8]">
              {formatDurationMinutes(weeklyStats.workoutMinutes, language)}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.weeklyAnalytics.daysActive(weeklyStats.workoutActiveDays)}
            </p>
          </div>
        </div>
      )}

      {/* 7-Day Stacked Comparison Bar Chart */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {t.weeklyAnalytics.dailyTotalsComparison}
          </h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {hoveredBucket
              ? `${hoveredBucket.shortWeekday} ${hoveredBucket.shortDate} · ${formatDurationMinutes(hoveredBucket.totalMinutes, language)}`
              : t.weeklyAnalytics.clickDayHint}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 560 220"
            role="img"
            aria-label={t.weeklyAnalytics.dailyTotalsComparison}
            className="h-auto min-w-[420px] w-full"
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((fraction) => {
              const y = 172 - fraction * 140;
              const hoursLabel = Math.round(weeklyStats.maxHoursCeil * fraction);
              return (
                <g key={fraction}>
                  <line
                    x1={38}
                    y1={y}
                    x2={548}
                    y2={y}
                    stroke={isDark ? '#1E2E4A' : '#E2E8F0'}
                    strokeDasharray={fraction === 0 ? undefined : '3 3'}
                    strokeWidth={1}
                  />
                  <text
                    x={32}
                    y={y + 3.5}
                    textAnchor="end"
                    fill={isDark ? '#94A3B8' : '#64748B'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {hoursLabel}{t.units.hourShort}
                  </text>
                </g>
              );
            })}

            {/* 7 Day Stacked Columns */}
            {weeklyStats.buckets.map((bucket, idx) => {
              const slotWidth = 504 / 7;
              const barWidth = 34;
              const x = 44 + idx * slotWidth + (slotWidth - barWidth) / 2;
              const maxMinutes = weeklyStats.maxHoursCeil * 60;
              const isSelected = bucket.date === selectedDate;
              const isHovered = hoveredDate === bucket.date;

              const segments = Object.entries(bucket.byCategory).sort(
                (a, b) => b[1] - a[1],
              );

              let currentBottomY = 172;
              const renderedSegments = segments.map(([catName, mins]) => {
                const segHeight = Math.max(2, (mins / maxMinutes) * 140);
                const segY = currentBottomY - segHeight;
                currentBottomY = segY;
                return {
                  catName,
                  y: segY,
                  height: segHeight,
                  color: getCategoryColor(catName, categories, isDark),
                };
              });

              return (
                <g
                  key={bucket.date}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDate(bucket.date)}
                  onMouseLeave={() => setHoveredDate(null)}
                  onClick={() => onSelectDayFromChart(bucket.date)}
                >
                  <rect
                    x={x - 10}
                    y={24}
                    width={barWidth + 20}
                    height={186}
                    fill="transparent"
                  />

                  {(isSelected || isHovered) && (
                    <rect
                      x={x - 5}
                      y={28}
                      width={barWidth + 10}
                      height={146}
                      rx={6}
                      fill={
                        isDark
                          ? 'rgba(251, 191, 36, 0.08)'
                          : 'rgba(29, 78, 216, 0.06)'
                      }
                    />
                  )}

                  {bucket.totalMinutes === 0 ? (
                    <rect
                      x={x}
                      y={169}
                      width={barWidth}
                      height={3}
                      rx={1.5}
                      fill={isDark ? '#1E2E4A' : '#CBD5E1'}
                    />
                  ) : (
                    renderedSegments.map((seg) => (
                      <rect
                        key={seg.catName}
                        x={x}
                        y={seg.y}
                        width={barWidth}
                        height={seg.height}
                        rx={2}
                        fill={seg.color}
                        opacity={
                          hoveredDate !== null && !isHovered ? 0.55 : 1
                        }
                      />
                    ))
                  )}

                  <text
                    x={x + barWidth / 2}
                    y={190}
                    textAnchor="middle"
                    fill={
                      isSelected
                        ? isDark
                          ? '#FBBF24'
                          : '#1D4ED8'
                        : isDark
                          ? '#CBD5E1'
                          : '#334155'
                    }
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '500'}
                    fontFamily="DM Sans, sans-serif"
                  >
                    {bucket.shortWeekday}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={205}
                    textAnchor="middle"
                    fill={isDark ? '#94A3B8' : '#64748B'}
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {bucket.shortDate}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Category Comparison Table (7 Days) */}
      <div className="mt-6 border-t border-slate-100 pt-5 dark:border-[#1E2E4A]">
        <h3 className="mb-3 font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {t.weeklyAnalytics.categoryComparisonTitle}
        </h3>

        {weeklyStats.categoryRows.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.weeklyAnalytics.emptyWindow}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-[#1E2E4A] dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">{t.weeklyAnalytics.colCategory}</th>
                  <th className="pb-2.5 text-right font-semibold">{t.weeklyAnalytics.colTotal}</th>
                  <th className="pb-2.5 text-right font-semibold">{t.weeklyAnalytics.colDailyAvg}</th>
                  <th className="pb-2.5 text-right font-semibold">{t.weeklyAnalytics.colShare}</th>
                  <th className="pb-2.5 text-right font-semibold">{t.weeklyAnalytics.colTargetAvg}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E2E4A]">
                {weeklyStats.categoryRows.map((row) => (
                  <tr key={row.category} className="hover:bg-slate-50/70 dark:hover:bg-[#0D1626]/60">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-xs"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {getDisplayCategoryName(row.category, language)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold text-[#1E3A8A] tabular-nums dark:text-[#FBBF24]">
                      {formatDurationMinutes(row.minutes, language)}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300">
                      {formatDurationMinutes(row.dailyAvgMinutes, language)}{t.weeklyAnalytics.perDaySuffix}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-600 tabular-nums dark:text-slate-400">
                      {row.sharePct}%
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {row.targetHours !== null ? (
                        <span
                          className={
                            (row.targetPct ?? 0) >= 100
                              ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {t.weeklyAnalytics.ofTarget(row.targetPct ?? 0, row.targetHours)}
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

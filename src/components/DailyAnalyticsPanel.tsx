/**
 * ============================================================================
 * FEATURE: Daily Analytics & Charts (`src/components/DailyAnalyticsPanel.tsx`)
 * ============================================================================
 * What this feature is about:
 * Computes and visualizes daily time-tracking analytics for the selected date
 * in both English and Chinese. Features a 4-column KPI summary strip, an
 * interactive SVG Category Breakdown Donut Chart, and a responsive Hourly
 * Activity Distribution Bar Chart styled in the Gold, Blue, and White palette.
 *
 * Different Use Cases:
 * 1. Daily Summary Metrics: Shows Total Logged Time, Focus vs. Manual session
 *    count, Top Category, and daily focus target coverage.
 * 2. Category Balance Inspection: Hovering or tapping a category slice or row
 *    highlights that category's exact share and total minutes.
 * 3. Hourly Rhythm Analysis: Distributes each logged session across the hours
 *    it spans so users can spot morning vs. afternoon vs. evening patterns.
 * ============================================================================
 */

import { useMemo, useState } from 'react';
import { APP_CONFIG, getCategoryConfig } from '../../config.ts';
import { getDisplayCategoryName, type Translations } from '../i18n/translations.ts';
import type {
  CategoryBreakdownItem,
  CategoryItem,
  HourlyBucket,
  LanguageCode,
  TimeEntry,
} from '../types/timeLog.ts';
import { formatDurationMinutes } from '../utils/timeFormatting.ts';

interface DailyAnalyticsPanelProps {
  entries: TimeEntry[];
  categories: CategoryItem[];
  isDark: boolean;
  isLoading: boolean;
  language: LanguageCode;
  t: Translations;
}

function resolveCategoryColors(
  categoryName: string,
  categories: CategoryItem[],
): { lightColor: string; darkColor: string } {
  const found = categories.find(
    (cat) => cat.name.toLowerCase() === categoryName.toLowerCase(),
  );
  if (found) {
    return { lightColor: found.lightColor, darkColor: found.darkColor };
  }
  const fallback = getCategoryConfig(categoryName);
  return { lightColor: fallback.lightColor, darkColor: fallback.darkColor };
}

function computeHourlyDistribution(entries: TimeEntry[]): HourlyBucket[] {
  const buckets: HourlyBucket[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}`,
    totalMinutes: 0,
    byCategory: {},
  }));

  for (const entry of entries) {
    const startMs = Date.parse(entry.startTime);
    const duration = Math.max(1, entry.durationMinutes);
    if (Number.isNaN(startMs)) continue;

    let remaining = duration;
    let cursorMs = startMs;
    let safetySteps = 0;
    while (remaining > 0 && safetySteps < 26) {
      const cursorDate = new Date(cursorMs);
      const hour = cursorDate.getHours();
      const minsLeftInHour = 60 - cursorDate.getMinutes();
      const slice = Math.min(remaining, minsLeftInHour);

      buckets[hour].totalMinutes += slice;
      buckets[hour].byCategory[entry.category] =
        (buckets[hour].byCategory[entry.category] ?? 0) + slice;

      remaining -= slice;
      cursorMs += slice * 60_000;
      safetySteps += 1;
    }
  }

  return buckets;
}

export function DailyAnalyticsPanel({
  entries,
  categories,
  isDark,
  isLoading,
  language,
  t,
}: DailyAnalyticsPanelProps) {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const analytics = useMemo(() => {
    const totalMinutes = entries.reduce((sum, item) => sum + item.durationMinutes, 0);
    const timerCount = entries.filter((item) => item.source === 'timer').length;
    const manualCount = entries.length - timerCount;

    const byCategoryMap = new Map<string, { minutes: number; sessionCount: number }>();
    for (const entry of entries) {
      const existing = byCategoryMap.get(entry.category) ?? { minutes: 0, sessionCount: 0 };
      existing.minutes += entry.durationMinutes;
      existing.sessionCount += 1;
      byCategoryMap.set(entry.category, existing);
    }

    const breakdown: CategoryBreakdownItem[] = Array.from(byCategoryMap.entries())
      .map(([category, stats]) => {
        const cfg = resolveCategoryColors(category, categories);
        return {
          category,
          minutes: stats.minutes,
          percentage: totalMinutes > 0 ? Math.round((stats.minutes / totalMinutes) * 100) : 0,
          sessionCount: stats.sessionCount,
          lightColor: cfg.lightColor,
          darkColor: cfg.darkColor,
        };
      })
      .sort((a, b) => b.minutes - a.minutes);

    const topCategory = breakdown[0] ?? null;
    const targetMinutes = APP_CONFIG.defaults.dailyTargetHours * 60;
    const focusTargetPct = Math.min(100, Math.round((totalMinutes / targetMinutes) * 100));
    const hourlyBuckets = computeHourlyDistribution(entries);
    const maxHourMinutes = Math.max(
      60,
      ...hourlyBuckets.map((bucket) => bucket.totalMinutes),
    );

    return {
      totalMinutes,
      timerCount,
      manualCount,
      breakdown,
      topCategory,
      focusTargetPct,
      hourlyBuckets,
      maxHourMinutes,
    };
  }, [entries, categories]);

  const donutSize = 200;
  const center = donutSize / 2;
  const radius = 74;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    let accumulatedOffset = 0;
    return analytics.breakdown.map((item) => {
      const fraction =
        analytics.totalMinutes > 0 ? item.minutes / analytics.totalMinutes : 0;
      const dashLength = fraction * circumference;
      const segment = {
        ...item,
        dashLength,
        dashOffset: -accumulatedOffset,
      };
      accumulatedOffset += dashLength;
      return segment;
    });
  }, [analytics.breakdown, analytics.totalMinutes, circumference]);

  const activeCategoryDetail = hoveredCategory
    ? analytics.breakdown.find((item) => item.category === hoveredCategory) ?? null
    : null;

  const activeHourDetail =
    hoveredHour !== null ? analytics.hourlyBuckets[hoveredHour] : null;

  return (
    <section
      aria-labelledby="daily-analytics-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-[#1E2E4A] dark:bg-[#111B2E]"
    >
      <div className="flex flex-col gap-1 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-[#1E2E4A]">
        <div>
          <h2
            id="daily-analytics-heading"
            className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t.dailyAnalytics.heading}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t.dailyAnalytics.subheading}
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
          {t.dailyAnalytics.targetBenchmark(APP_CONFIG.defaults.dailyTargetHours)}
        </span>
      </div>

      {/* 4-Column KPI Strip */}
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
              {t.dailyAnalytics.totalLoggedTime}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1E3A8A] tabular-nums dark:text-[#FBBF24]">
              {formatDurationMinutes(analytics.totalMinutes, language)}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.dailyAnalytics.minutesTotal(analytics.totalMinutes)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.dailyAnalytics.loggedSessions}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
              {entries.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.dailyAnalytics.timerVsManual(analytics.timerCount, analytics.manualCount)}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.dailyAnalytics.topCategory}
            </p>
            <p className="mt-1 truncate font-display text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {analytics.topCategory
                ? getDisplayCategoryName(analytics.topCategory.category, language)
                : '—'}
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {analytics.topCategory
                ? `${formatDurationMinutes(analytics.topCategory.minutes, language)} (${analytics.topCategory.percentage}%)`
                : t.dailyAnalytics.noEntriesYet}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.dailyAnalytics.dailyFocusGoal}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#D97706] tabular-nums dark:text-[#60A5FA]">
              {analytics.focusTargetPct}%
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {t.dailyAnalytics.ofDailyTarget(APP_CONFIG.defaults.dailyTargetHours)}
            </p>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      {entries.length === 0 && !isLoading ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {t.dailyAnalytics.emptyTitle}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.dailyAnalytics.emptyHint}
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Category Breakdown Donut Chart */}
          <div className="lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {t.dailyAnalytics.categoryBreakdown}
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {t.dailyAnalytics.activeCount(analytics.breakdown.length)}
              </span>
            </div>

            <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
              <div className="relative shrink-0">
                <svg
                  width={donutSize}
                  height={donutSize}
                  viewBox={`0 0 ${donutSize} ${donutSize}`}
                  role="img"
                  aria-label={t.dailyAnalytics.categoryBreakdown}
                  className="-rotate-90"
                >
                  <circle
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={isDark ? '#0A1120' : '#F1F5F9'}
                    strokeWidth={strokeWidth}
                  />
                  {donutSegments.map((seg) => {
                    const isDimmed =
                      hoveredCategory !== null && hoveredCategory !== seg.category;
                    return (
                      <circle
                        key={seg.category}
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="none"
                        stroke={isDark ? seg.darkColor : seg.lightColor}
                        strokeWidth={
                          hoveredCategory === seg.category ? strokeWidth + 4 : strokeWidth
                        }
                        strokeDasharray={`${seg.dashLength} ${circumference}`}
                        strokeDashoffset={seg.dashOffset}
                        strokeLinecap="butt"
                        opacity={isDimmed ? 0.32 : 1}
                        className="cursor-pointer transition-opacity duration-150"
                        onMouseEnter={() => setHoveredCategory(seg.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                    );
                  })}
                </svg>

                {/* Center Readout */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {activeCategoryDetail
                      ? getDisplayCategoryName(activeCategoryDetail.category, language)
                      : t.dailyAnalytics.totalLabel}
                  </span>
                  <span className="font-mono text-lg font-bold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
                    {activeCategoryDetail
                      ? formatDurationMinutes(activeCategoryDetail.minutes, language)
                      : formatDurationMinutes(analytics.totalMinutes, language)}
                  </span>
                  {activeCategoryDetail && (
                    <span className="font-mono text-[11px] font-semibold text-[#D97706] tabular-nums dark:text-[#FBBF24]">
                      {activeCategoryDetail.percentage}%
                    </span>
                  )}
                </div>
              </div>

              {/* Clean Tabular Legend */}
              <ul className="w-full min-w-0 divide-y divide-slate-100 dark:divide-[#1E2E4A]">
                {analytics.breakdown.map((item) => (
                  <li
                    key={item.category}
                    onMouseEnter={() => setHoveredCategory(item.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    className={`flex cursor-pointer items-center justify-between gap-3 py-2 text-xs transition-colors ${
                      hoveredCategory === item.category
                        ? 'text-[#1D4ED8] dark:text-[#FBBF24]'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{
                          backgroundColor: isDark ? item.darkColor : item.lightColor,
                        }}
                      />
                      <span className="truncate font-medium">
                        {getDisplayCategoryName(item.category, language)}
                      </span>
                    </div>
                    <div className="shrink-0 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      <span>{formatDurationMinutes(item.minutes, language)}</span>
                      <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                      <span className="font-semibold">{item.percentage}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Hourly Activity Distribution Chart */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {t.dailyAnalytics.hourlyDistribution}
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {activeHourDetail
                  ? t.dailyAnalytics.hourLoggedSummary(
                      activeHourDetail.label,
                      activeHourDetail.totalMinutes,
                    )
                  : t.dailyAnalytics.hoverHourHint}
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 560 190"
                role="img"
                aria-label={t.dailyAnalytics.hourlyDistribution}
                className="h-auto min-w-[420px] w-full"
              >
                {/* Horizontal grid guidelines */}
                {[0, 0.5, 1].map((fraction) => {
                  const y = 152 - fraction * 124;
                  const labelVal = Math.round(analytics.maxHourMinutes * fraction);
                  return (
                    <g key={fraction}>
                      <line
                        x1={34}
                        y1={y}
                        x2={550}
                        y2={y}
                        stroke={isDark ? '#1E2E4A' : '#E2E8F0'}
                        strokeDasharray={fraction === 0 ? undefined : '3 3'}
                        strokeWidth={1}
                      />
                      <text
                        x={28}
                        y={y + 3.5}
                        textAnchor="end"
                        fill={isDark ? '#94A3B8' : '#64748B'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {labelVal}{t.units.minShort}
                      </text>
                    </g>
                  );
                })}

                {/* 24 Hour Bars */}
                {analytics.hourlyBuckets.map((bucket, idx) => {
                  const barSlotWidth = 512 / 24;
                  const barWidth = 13;
                  const x = 38 + idx * barSlotWidth + (barSlotWidth - barWidth) / 2;
                  const height =
                    bucket.totalMinutes > 0
                      ? Math.max(4, (bucket.totalMinutes / analytics.maxHourMinutes) * 124)
                      : 2;
                  const y = 152 - height;
                  const isHovered = hoveredHour === bucket.hour;

                  let fillColor = isDark ? '#1A2742' : '#E2E8F0';
                  if (bucket.totalMinutes > 0) {
                    const topCat = Object.entries(bucket.byCategory).sort(
                      (a, b) => b[1] - a[1],
                    )[0]?.[0];
                    const cfg = topCat ? resolveCategoryColors(topCat, categories) : null;
                    fillColor = cfg
                      ? isDark
                        ? cfg.darkColor
                        : cfg.lightColor
                      : isDark
                        ? '#3B82F6'
                        : '#1D4ED8';
                  }

                  return (
                    <g
                      key={bucket.hour}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredHour(bucket.hour)}
                      onMouseLeave={() => setHoveredHour(null)}
                    >
                      <rect
                        x={x - 3}
                        y={20}
                        width={barWidth + 6}
                        height={140}
                        fill="transparent"
                      />
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={height}
                        rx={3}
                        fill={fillColor}
                        opacity={
                          hoveredHour !== null && !isHovered && bucket.totalMinutes > 0
                            ? 0.45
                            : 1
                        }
                      />
                      {idx % 3 === 0 && (
                        <text
                          x={x + barWidth / 2}
                          y={172}
                          textAnchor="middle"
                          fill={isDark ? '#94A3B8' : '#64748B'}
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {bucket.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

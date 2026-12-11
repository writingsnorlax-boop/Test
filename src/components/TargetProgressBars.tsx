/**
 * ============================================================================
 * FEATURE: Daily Target Hours Progress Bars (`src/components/TargetProgressBars.tsx`)
 * ============================================================================
 * What this feature is about:
 * Displays interactive daily target progress bars—highlighting Sleep and
 * Workouts (as well as any other category configured with a daily target
 * hours goal)—comparing logged minutes for the selected date against the user's
 * configured target hours in both English and Chinese.
 *
 * Different Use Cases:
 * 1. Sleep & Workout Goal Tracking: Shows real-time progress with completion
 *    percentage and clear "Target met" / "已达标" indicator when 100% is reached.
 * 2. Quick Target Calibration: Allows inline editing of a category's daily
 *    target hours directly on the progress bar.
 * 3. Custom Category Targets: Automatically surfaces any custom category to
 *    which the user assigns daily target hours.
 * ============================================================================
 */

import { Check, CheckCircle2, SlidersHorizontal, Target, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { APP_CONFIG } from '../../config.ts';
import { getDisplayCategoryName, type Translations } from '../i18n/translations.ts';
import type {
  CategoryItem,
  LanguageCode,
  TimeEntry,
  UpdateCategoryInput,
} from '../types/timeLog.ts';
import { formatDurationMinutes } from '../utils/timeFormatting.ts';

interface TargetProgressBarsProps {
  entries: TimeEntry[];
  categories: CategoryItem[];
  isDark: boolean;
  language: LanguageCode;
  t: Translations;
  onUpdateCategoryTarget: (id: string, updates: UpdateCategoryInput) => Promise<void>;
  onOpenCategoryManager: () => void;
}

function formatHoursDecimal(minutes: number, hourUnit: string): string {
  const hours = minutes / 60;
  return `${Math.round(hours * 10) / 10}${hourUnit}`;
}

export function TargetProgressBars({
  entries,
  categories,
  isDark,
  language,
  t,
  onUpdateCategoryTarget,
  onOpenCategoryManager,
}: TargetProgressBarsProps) {
  const [editingTargetId, setEditingTargetId] = useState<string | null>(null);
  const [draftHours, setDraftHours] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const trackedTargets = useMemo(() => {
    const minutesByCategory = new Map<string, number>();
    for (const entry of entries) {
      minutesByCategory.set(
        entry.category,
        (minutesByCategory.get(entry.category) ?? 0) + entry.durationMinutes,
      );
    }

    const withTargets = categories.filter(
      (cat) => cat.targetHours !== null && cat.targetHours > 0,
    );
    const priorityOrder = (name: string) => {
      const lower = name.toLowerCase();
      if (lower === 'sleep') return 0;
      if (lower === 'workout') return 1;
      return 2;
    };

    return withTargets
      .sort((a, b) => priorityOrder(a.name) - priorityOrder(b.name))
      .map((cat) => {
        const loggedMinutes = minutesByCategory.get(cat.name) ?? 0;
        const targetMinutes = Math.round((cat.targetHours ?? 1) * 60);
        const pct =
          targetMinutes > 0 ? Math.round((loggedMinutes / targetMinutes) * 100) : 0;
        return {
          category: cat,
          loggedMinutes,
          targetHours: cat.targetHours ?? 1,
          targetMinutes,
          percentage: pct,
          barFillRatio: Math.min(1, loggedMinutes / Math.max(1, targetMinutes)),
          isMet: loggedMinutes >= targetMinutes,
        };
      });
  }, [categories, entries]);

  const startInlineEdit = (cat: CategoryItem) => {
    setEditingTargetId(cat.id);
    setDraftHours(cat.targetHours !== null ? String(cat.targetHours) : '1');
  };

  const commitInlineEdit = async (cat: CategoryItem) => {
    const num = Number(draftHours);
    if (!Number.isFinite(num) || num <= 0 || num > APP_CONFIG.validation.maxTargetHours) {
      setEditingTargetId(null);
      return;
    }
    const rounded = Math.round(num * 100) / 100;
    setSavingId(cat.id);
    try {
      await onUpdateCategoryTarget(cat.id, { targetHours: rounded });
      setEditingTargetId(null);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section
      aria-labelledby="daily-targets-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-[#1E2E4A] dark:bg-[#111B2E]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-[#1E2E4A]">
        <div>
          <h3
            id="daily-targets-heading"
            className="font-display text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {t.targets.heading}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.targets.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCategoryManager}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#1D4ED8] whitespace-nowrap dark:border-[#243656] dark:bg-[#0D1626] dark:text-slate-200 dark:hover:bg-[#192844] dark:hover:text-[#FBBF24]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{t.targets.editTargets}</span>
        </button>
      </div>

      {trackedTargets.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t.targets.emptyTitle}
          </p>
          <button
            type="button"
            onClick={onOpenCategoryManager}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#F59E0B] dark:text-[#09101D]"
          >
            <Target className="h-3.5 w-3.5" />
            <span>{t.targets.setTargetHours}</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {trackedTargets.map((item) => {
            const barColor = isDark
              ? item.category.darkColor
              : item.category.lightColor;
            const isEditing = editingTargetId === item.category.id;
            const isSaving = savingId === item.category.id;
            const displayCatName = getDisplayCategoryName(item.category.name, language);

            return (
              <div key={item.category.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-xs"
                      style={{ backgroundColor: barColor }}
                    />
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {displayCatName}
                    </span>
                    {item.isMet && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t.targets.targetMet}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          aria-label={displayCatName}
                          step="0.25"
                          min="0.25"
                          max={APP_CONFIG.validation.maxTargetHours}
                          value={draftHours}
                          onChange={(e) => setDraftHours(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void commitInlineEdit(item.category);
                            } else if (e.key === 'Escape') {
                              setEditingTargetId(null);
                            }
                          }}
                          className="h-8 w-20 rounded-md border border-[#1D4ED8] bg-white px-2 text-center font-mono text-xs tabular-nums text-slate-900 focus:outline-none dark:border-[#FBBF24] dark:bg-[#0D1626] dark:text-slate-100"
                        />
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {t.targets.hourUnit}
                        </span>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void commitInlineEdit(item.category)}
                          aria-label={t.targets.saveTarget}
                          className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF] dark:bg-[#F59E0B] dark:text-[#09101D]"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTargetId(null)}
                          aria-label={t.targets.cancelEdit}
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-[#243656] dark:text-slate-300"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startInlineEdit(item.category)}
                        title={t.targets.clickToAdjust}
                        className="rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#1D4ED8] dark:text-slate-200 dark:hover:bg-[#192844] dark:hover:text-[#FBBF24]"
                      >
                        {formatDurationMinutes(item.loggedMinutes, language)} ({formatHoursDecimal(item.loggedMinutes, t.units.hourShort)}) / {item.targetHours}{t.units.hourShort} · {item.percentage}%
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Bar Track */}
                <div
                  role="progressbar"
                  aria-label={displayCatName}
                  aria-valuenow={item.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0A1120]"
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, item.barFillRatio * 100)}%`,
                      backgroundColor: item.isMet
                        ? isDark
                          ? '#34D399'
                          : '#15803D'
                        : barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

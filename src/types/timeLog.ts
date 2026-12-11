/**
 * ============================================================================
 * FEATURE: Shared Time Log Domain Types (`src/types/timeLog.ts`)
 * ============================================================================
 * What this feature is about:
 * Defines the canonical TypeScript interfaces and union types shared across the
 * SQLite persistence layer, Express REST API, Focus Timer engine, Manual
 * Quick-Log form, Custom Category & Target Hours manager, Daily & Weekly
 * Analytics charts, and Toast notification system.
 *
 * Different Use Cases:
 * 1. API Contract Safety: Guarantees that payloads sent from `timeLogApi.ts`
 *    and `categoriesApi.ts` match the validated records stored in SQLite.
 * 2. Custom Categories & Targets: Models dynamic user-managed categories with
 *    theme-aware colors and configurable daily target hours (e.g. Sleep, Workout).
 * 3. Weekly View Comparison: Shapes 7-day date-range analytics and stacked daily
 *    bar buckets.
 * ============================================================================
 */

export type EntrySource = 'timer' | 'manual';

export type TimerMode = 'stopwatch' | 'countdown';

export type AnalyticsTab = 'daily' | 'weekly';

export type LanguageCode = 'en' | 'zh';

export interface CategoryItem {
  id: string;
  name: string;
  description: string;
  lightColor: string;
  darkColor: string;
  targetHours: number | null;
  isDefault: boolean;
  sortOrder: number;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
  lightColor: string;
  darkColor: string;
  targetHours?: number | null;
}

export interface UpdateCategoryInput {
  name?: string;
  description?: string;
  lightColor?: string;
  darkColor?: string;
  targetHours?: number | null;
}

export interface TimeEntry {
  id: string;
  entryDate: string; // YYYY-MM-DD
  category: string;
  taskName: string;
  startTime: string; // ISO-8601 timestamp
  endTime: string; // ISO-8601 timestamp
  durationMinutes: number; // Always >= 1
  source: EntrySource;
  createdAt: string; // ISO-8601 timestamp
}

export interface CreateTimeEntryInput {
  entryDate: string;
  category: string;
  taskName: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  source: EntrySource;
}

export interface UpdateTimeEntryInput {
  category?: string;
  taskName?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
}

export interface CategoryBreakdownItem {
  category: string;
  minutes: number;
  percentage: number;
  sessionCount: number;
  lightColor: string;
  darkColor: string;
}

export interface HourlyBucket {
  hour: number; // 0..23
  label: string;
  totalMinutes: number;
  byCategory: Record<string, number>;
}

export interface DailyComparisonBucket {
  date: string; // YYYY-MM-DD
  shortWeekday: string;
  shortDate: string;
  totalMinutes: number;
  byCategory: Record<string, number>;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

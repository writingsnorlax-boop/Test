/**
 * ============================================================================
 * FEATURE: Centralized Application Configuration (`config.ts`)
 * ============================================================================
 * What this feature is about:
 * This module serves as the single source of truth for all configurable values
 * across both the client frontend and the Express/SQLite backend of the Daily
 * Time & Focus Log application. Keeping constants, category palettes, timer
 * defaults, target-hour defaults, validation thresholds, server runtime
 * settings, and environment variable references in one centralized file
 * eliminates magic strings and scattered configuration across components.
 *
 * Different Use Cases:
 * 1. Timer Defaults & Presets: Supplies the default Pomodoro countdown
 *    duration (25 minutes), quick-select preset chips (15, 25, 45, 60 minutes),
 *    and minimum/maximum custom minute bounds.
 * 2. Category Taxonomy & Gold/Blue/White Palette: Defines the initial seed list
 *    of activity categories (Work, Learning, Workout, Sleep, Recreation,
 *    Personal) along with default daily target hours for Sleep (8h) and Workout
 *    (1h), plus curated color swatches for user-created custom categories.
 * 3. Analytics & Weekly Comparison Window: Configures the 7-day rolling window
 *    and daily focus target benchmark.
 * 4. Validation Rules: Enforces consistent minimum duration (1 minute, strictly
 *    preventing 0-minute entries) and maximum single-entry duration across both
 *    client forms and server SQLite API validation.
 * 5. Server & Environment Configuration: Provides server port (3000), SQLite
 *    database file path, and optional environment-backed integration keys
 *    (read safely on the server via `getServerRuntimeConfig()`).
 * ============================================================================
 */

export interface CategoryConfig {
  id: string;
  label: string;
  description: string;
  /** Primary chart fill color in light mode (Gold, Blue, and Deep Indigo/Amber tones) */
  lightColor: string;
  /** Primary chart fill color in dark mode */
  darkColor: string;
  /** Optional daily target hours (e.g. 8 for Sleep, 1 for Workout) */
  defaultTargetHours: number | null;
}

export interface CategoryColorSwatch {
  id: string;
  label: string;
  lightColor: string;
  darkColor: string;
}

export const CATEGORY_COLOR_PALETTE: readonly CategoryColorSwatch[] = [
  { id: 'royal-blue', label: 'Royal Blue', lightColor: '#1D4ED8', darkColor: '#3B82F6' },
  { id: 'burnished-gold', label: 'Burnished Gold', lightColor: '#D97706', darkColor: '#FBBF24' },
  { id: 'cerulean', label: 'Cerulean Blue', lightColor: '#0284C7', darkColor: '#38BDF8' },
  { id: 'midnight-navy', label: 'Midnight Navy', lightColor: '#1E3A8A', darkColor: '#6366F1' },
  { id: 'deep-amber', label: 'Deep Amber', lightColor: '#B45309', darkColor: '#F59E0B' },
  { id: 'teal-slate', label: 'Ocean Teal', lightColor: '#0F766E', darkColor: '#2DD4BF' },
  { id: 'emerald', label: 'Sage Emerald', lightColor: '#15803D', darkColor: '#34D399' },
  { id: 'cool-slate', label: 'Cool Slate', lightColor: '#64748B', darkColor: '#94A3B8' },
] as const;

export const APP_CONFIG = {
  appName: 'Daily Time & Focus Log',
  appTagline: 'Intentional focus tracking and daily time analytics',
  apiBasePath: '/api',
  storageKeys: {
    theme: 'dtfl_theme',
    language: 'dtfl_language',
    activeTimerSession: 'dtfl_active_timer_v1',
  },
  timer: {
    defaultCountdownMinutes: 25,
    countdownPresetsMinutes: [15, 25, 45, 60] as const,
    minCustomMinutes: 1,
    maxCustomMinutes: 480,
    tickIntervalMs: 250,
  },
  validation: {
    minDurationMinutes: 1,
    maxDurationMinutes: 1440,
    maxTaskLength: 160,
    maxCategoryNameLength: 40,
    maxTargetHours: 24,
  },
  csv: {
    filePrefix: 'daily-time-log',
    headers: [
      'ID',
      'Date',
      'Category',
      'Task Description',
      'Start Time',
      'End Time',
      'Duration (Minutes)',
      'Source',
    ] as const,
  },
  defaults: {
    theme: 'dark' as const,
    language: 'en' as const,
    category: 'Work',
    manualDurationMinutes: 30,
    dailyTargetHours: 8,
    weeklyComparisonDays: 7,
  },
  /** Centralized AI model configuration placeholder (unused unless AI features are enabled) */
  ai: {
    defaultModelName: 'gemini-2.5-flash',
  },
} as const;

export const CATEGORIES: readonly CategoryConfig[] = [
  {
    id: 'Work',
    label: 'Work',
    description: 'Deep work, meetings, engineering, and core projects',
    lightColor: '#1D4ED8',
    darkColor: '#3B82F6',
    defaultTargetHours: null,
  },
  {
    id: 'Learning',
    label: 'Learning',
    description: 'Reading, courses, research, and skill practice',
    lightColor: '#D97706',
    darkColor: '#FBBF24',
    defaultTargetHours: null,
  },
  {
    id: 'Workout',
    label: 'Workout',
    description: 'Strength training, cardio, mobility, and sports',
    lightColor: '#0284C7',
    darkColor: '#38BDF8',
    defaultTargetHours: 1,
  },
  {
    id: 'Sleep',
    label: 'Sleep',
    description: 'Overnight rest and recovery naps',
    lightColor: '#1E3A8A',
    darkColor: '#6366F1',
    defaultTargetHours: 8,
  },
  {
    id: 'Recreation',
    label: 'Recreation',
    description: 'Hobbies, social time, entertainment, and recharge',
    lightColor: '#B45309',
    darkColor: '#F59E0B',
    defaultTargetHours: null,
  },
  {
    id: 'Personal',
    label: 'Personal',
    description: 'Errands, meals, household routines, and planning',
    lightColor: '#64748B',
    darkColor: '#94A3B8',
    defaultTargetHours: null,
  },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export function getCategoryConfig(categoryId: string): CategoryConfig {
  return (
    CATEGORIES.find((cat) => cat.id === categoryId) ?? {
      id: categoryId,
      label: categoryId,
      description: 'Custom activity',
      lightColor: '#475569',
      darkColor: '#94A3B8',
      defaultTargetHours: null,
    }
  );
}

/**
 * Server-only runtime configuration reader.
 * Keeps environment variable access encapsulated so private server secrets
 * are never bundled or exposed to the browser client.
 */
export function getServerRuntimeConfig() {
  const env = typeof process !== 'undefined' ? process.env : {};
  return {
    port: Number(env.PORT) || 3000,
    nodeEnv: env.NODE_ENV || 'development',
    sqliteDbPath: env.SQLITE_DB_PATH || './data/time_log.sqlite',
    geminiApiKey: env.GEMINI_API_KEY || '',
    appUrl: env.APP_URL || '',
  };
}

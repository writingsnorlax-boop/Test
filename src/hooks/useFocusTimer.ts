/**
 * ============================================================================
 * FEATURE: Dual-Mode Focus Timer Engine Hook (`src/hooks/useFocusTimer.ts`)
 * ============================================================================
 * What this feature is about:
 * Powers the interactive Focus Timer card with wall-clock accurate timing for
 * both Count-Up Stopwatch (open-ended tracking) and Countdown Timer (Pomodoro
 * or custom minute targets with an audio chime upon completion). Persists the
 * active timer session in `localStorage` so accidental refreshes preserve
 * running or paused progress.
 *
 * Different Use Cases:
 * 1. Open-Ended Stopwatch: Counts up from `00:00` until the user pauses or
 *    clicks "End & Log", capturing exact start/end timestamps and elapsed minutes.
 * 2. Pomodoro / Custom Countdown: Counts down from 25 minutes (or a custom
 *    duration), plays a Web Audio chime when reaching `00:00`, and automatically
 *    logs the completed session to SQLite before resetting.
 * 3. Zero-Minute Protection: Prevents logging an unstarted 0-second session
 *    while ensuring any started session (>= 1 second) records at least 1
 *    minute cleanly.
 * ============================================================================
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '../../config.ts';
import type { CreateTimeEntryInput, TimerMode } from '../types/timeLog.ts';
import { playCompletionChime, unlockAudioContext } from '../utils/audioChime.ts';
import { getLocalTodayDateString } from '../utils/timeFormatting.ts';

interface PersistedTimerState {
  mode: TimerMode;
  category: string;
  taskName: string;
  countdownMinutes: number;
  isRunning: boolean;
  accumulatedMs: number;
  runningSinceMs: number | null;
  startedAtIso: string | null;
}

const DEFAULT_PERSISTED_STATE: PersistedTimerState = {
  mode: 'countdown',
  category: APP_CONFIG.defaults.category,
  taskName: '',
  countdownMinutes: APP_CONFIG.timer.defaultCountdownMinutes,
  isRunning: false,
  accumulatedMs: 0,
  runningSinceMs: null,
  startedAtIso: null,
};

function loadPersistedState(): PersistedTimerState {
  if (typeof window === 'undefined') {
    return DEFAULT_PERSISTED_STATE;
  }
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKeys.activeTimerSession);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    return {
      mode: parsed.mode === 'stopwatch' ? 'stopwatch' : 'countdown',
      category:
        typeof parsed.category === 'string' && parsed.category.trim()
          ? parsed.category
          : APP_CONFIG.defaults.category,
      taskName: typeof parsed.taskName === 'string' ? parsed.taskName : '',
      countdownMinutes:
        typeof parsed.countdownMinutes === 'number' &&
        parsed.countdownMinutes >= APP_CONFIG.timer.minCustomMinutes &&
        parsed.countdownMinutes <= APP_CONFIG.timer.maxCustomMinutes
          ? parsed.countdownMinutes
          : APP_CONFIG.timer.defaultCountdownMinutes,
      isRunning: Boolean(parsed.isRunning),
      accumulatedMs: typeof parsed.accumulatedMs === 'number' ? Math.max(0, parsed.accumulatedMs) : 0,
      runningSinceMs: typeof parsed.runningSinceMs === 'number' ? parsed.runningSinceMs : null,
      startedAtIso: typeof parsed.startedAtIso === 'string' ? parsed.startedAtIso : null,
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

function getLocalDateFromIso(isoStr: string): string {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) {
    return getLocalTodayDateString();
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface UseFocusTimerOptions {
  onCommitSession: (payload: CreateTimeEntryInput, completedAutomatically: boolean) => Promise<void>;
  onValidationError: (message: string) => void;
  zeroSecondErrorMessage?: string;
  buildFallbackTaskName?: (category: string) => string;
}

export function useFocusTimer({
  onCommitSession,
  onValidationError,
  zeroSecondErrorMessage,
  buildFallbackTaskName,
}: UseFocusTimerOptions) {
  const [state, setState] = useState<PersistedTimerState>(loadPersistedState);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isLogging, setIsLogging] = useState(false);

  const completingRef = useRef(false);
  const onCommitRef = useRef(onCommitSession);
  onCommitRef.current = onCommitSession;
  const fallbackTaskRef = useRef(buildFallbackTaskName);
  fallbackTaskRef.current = buildFallbackTaskName;
  const zeroErrRef = useRef(zeroSecondErrorMessage);
  zeroErrRef.current = zeroSecondErrorMessage;

  // Persist timer state changes
  useEffect(() => {
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.activeTimerSession, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }
  }, [state]);

  // High-frequency tick while running so display stays crisp and responsive
  useEffect(() => {
    if (!state.isRunning) return;
    setNowMs(Date.now());
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, APP_CONFIG.timer.tickIntervalMs);
    return () => window.clearInterval(intervalId);
  }, [state.isRunning]);

  const elapsedMs =
    state.accumulatedMs +
    (state.isRunning && state.runningSinceMs !== null ? Math.max(0, nowMs - state.runningSinceMs) : 0);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const targetSeconds = state.countdownMinutes * 60;
  const remainingSeconds = Math.max(0, targetSeconds - elapsedSeconds);

  const hasActiveProgress = state.isRunning || elapsedMs > 0;

  const resetTimerState = useCallback((preserveMeta = true) => {
    setState((prev) => ({
      mode: prev.mode,
      category: preserveMeta ? prev.category : APP_CONFIG.defaults.category,
      taskName: preserveMeta ? '' : '',
      countdownMinutes: prev.countdownMinutes,
      isRunning: false,
      accumulatedMs: 0,
      runningSinceMs: null,
      startedAtIso: null,
    }));
  }, []);

  // Auto-complete countdown when remaining seconds hit 0
  useEffect(() => {
    if (
      state.mode !== 'countdown' ||
      !state.isRunning ||
      remainingSeconds > 0 ||
      completingRef.current
    ) {
      return;
    }

    completingRef.current = true;
    playCompletionChime();

    const endIso = new Date().toISOString();
    const startIso =
      state.startedAtIso ??
      new Date(Date.now() - state.countdownMinutes * 60_000).toISOString();

    const payload: CreateTimeEntryInput = {
      entryDate: getLocalDateFromIso(startIso),
      category: state.category,
      taskName:
        state.taskName.trim() ||
        (fallbackTaskRef.current
          ? fallbackTaskRef.current(state.category)
          : `${state.category} Focus Session`),
      startTime: startIso,
      endTime: endIso,
      durationMinutes: Math.max(1, state.countdownMinutes),
      source: 'timer',
    };

    setIsLogging(true);
    void onCommitRef
      .current(payload, true)
      .then(() => {
        resetTimerState(true);
      })
      .finally(() => {
        setIsLogging(false);
        completingRef.current = false;
      });
  }, [
    state.mode,
    state.isRunning,
    state.startedAtIso,
    state.countdownMinutes,
    state.category,
    state.taskName,
    remainingSeconds,
    resetTimerState,
  ]);

  const start = useCallback(() => {
    unlockAudioContext();
    const timestamp = Date.now();
    setNowMs(timestamp);
    setState((prev) => {
      if (prev.isRunning) return prev;
      return {
        ...prev,
        isRunning: true,
        runningSinceMs: timestamp,
        startedAtIso: prev.startedAtIso ?? new Date(timestamp).toISOString(),
      };
    });
  }, []);

  const pause = useCallback(() => {
    const timestamp = Date.now();
    setNowMs(timestamp);
    setState((prev) => {
      if (!prev.isRunning) return prev;
      const delta = prev.runningSinceMs !== null ? Math.max(0, timestamp - prev.runningSinceMs) : 0;
      return {
        ...prev,
        isRunning: false,
        accumulatedMs: prev.accumulatedMs + delta,
        runningSinceMs: null,
      };
    });
  }, []);

  const setMode = useCallback((nextMode: TimerMode) => {
    setState((prev) => {
      if (prev.mode === nextMode) return prev;
      return {
        ...prev,
        mode: nextMode,
        isRunning: false,
        accumulatedMs: 0,
        runningSinceMs: null,
        startedAtIso: null,
      };
    });
  }, []);

  const setCategory = useCallback((category: string) => {
    setState((prev) => ({ ...prev, category }));
  }, []);

  const setTaskName = useCallback((taskName: string) => {
    setState((prev) => ({ ...prev, taskName }));
  }, []);

  const setCountdownMinutes = useCallback((minutes: number) => {
    const clamped = Math.max(
      APP_CONFIG.timer.minCustomMinutes,
      Math.min(APP_CONFIG.timer.maxCustomMinutes, Math.round(minutes)),
    );
    setState((prev) => ({
      ...prev,
      countdownMinutes: clamped,
      isRunning: false,
      accumulatedMs: 0,
      runningSinceMs: null,
      startedAtIso: null,
    }));
  }, []);

  const endAndLog = useCallback(async (): Promise<boolean> => {
    const currentMs = Date.now();
    const totalMs =
      state.accumulatedMs +
      (state.isRunning && state.runningSinceMs !== null
        ? Math.max(0, currentMs - state.runningSinceMs)
        : 0);
    const totalSeconds = Math.floor(totalMs / 1000);

    if (totalSeconds < 1) {
      onValidationError(
        zeroErrRef.current ||
          'Start the timer before logging — 0-minute entries cannot be saved.',
      );
      return false;
    }

    const durationMinutes = Math.max(1, Math.round(totalSeconds / 60));
    const endIso = new Date(currentMs).toISOString();
    const startIso = state.startedAtIso ?? new Date(currentMs - totalMs).toISOString();

    const payload: CreateTimeEntryInput = {
      entryDate: getLocalDateFromIso(startIso),
      category: state.category,
      taskName:
        state.taskName.trim() ||
        (fallbackTaskRef.current
          ? fallbackTaskRef.current(state.category)
          : `${state.category} Focus Session`),
      startTime: startIso,
      endTime: endIso,
      durationMinutes,
      source: 'timer',
    };

    setIsLogging(true);
    try {
      await onCommitRef.current(payload, false);
      resetTimerState(true);
      return true;
    } finally {
      setIsLogging(false);
    }
  }, [
    state.accumulatedMs,
    state.isRunning,
    state.runningSinceMs,
    state.startedAtIso,
    state.category,
    state.taskName,
    onValidationError,
    resetTimerState,
  ]);

  const discardSession = useCallback(() => {
    resetTimerState(true);
  }, [resetTimerState]);

  const displaySeconds = state.mode === 'countdown' ? remainingSeconds : elapsedSeconds;
  const progressRatio =
    state.mode === 'countdown' && targetSeconds > 0
      ? Math.min(1, Math.max(0, elapsedSeconds / targetSeconds))
      : Math.min(1, (elapsedSeconds % 3600) / 3600);

  return {
    mode: state.mode,
    category: state.category,
    taskName: state.taskName,
    countdownMinutes: state.countdownMinutes,
    isRunning: state.isRunning,
    hasActiveProgress,
    isLogging,
    elapsedSeconds,
    remainingSeconds,
    displaySeconds,
    progressRatio,
    startedAtIso: state.startedAtIso,
    start,
    pause,
    endAndLog,
    discardSession,
    setMode,
    setCategory,
    setTaskName,
    setCountdownMinutes,
  };
}

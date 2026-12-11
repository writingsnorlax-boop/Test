/**
 * ============================================================================
 * FEATURE: Confirmation & Validation Toast Hook (`src/hooks/useToast.ts`)
 * ============================================================================
 * What this feature is about:
 * Provides a lightweight, non-blocking notification queue for displaying
 * confirmation messages when sessions are logged, edited, deleted, or exported,
 * as well as validation alerts (such as preventing 0-minute entries).
 *
 * Different Use Cases:
 * 1. Session Logged Confirmation: Displays a gold/blue toast summarizing the
 *    category, task name, and logged duration immediately after saving.
 * 2. Validation Feedback: Notifies the user cleanly if an action is blocked
 *    (e.g., attempting to End & Log a 0-second unstarted timer).
 * 3. Auto-Dismissal: Automatically clears toasts after 4.2 seconds while also
 *    supporting manual dismissal.
 * ============================================================================
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ToastMessage, ToastVariant } from '../types/timeLog.ts';

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastVariant = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const nextToast: ToastMessage = { id, title, description, variant };

      setToasts((prev) => [...prev.slice(-3), nextToast]);

      const timeoutId = window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
      timersRef.current.set(id, timeoutId);
    },
    [dismissToast],
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      for (const timerId of map.values()) {
        window.clearTimeout(timerId);
      }
      map.clear();
    };
  }, []);

  return {
    toasts,
    showToast,
    dismissToast,
  };
}

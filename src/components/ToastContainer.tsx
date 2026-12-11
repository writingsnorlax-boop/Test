/**
 * ============================================================================
 * FEATURE: Confirmation & Feedback Toast Stack (`src/components/ToastContainer.tsx`)
 * ============================================================================
 * What this feature is about:
 * Renders accessible floating toast notifications in the bottom-right corner
 * (centered on mobile viewports) whenever a focus session or manual entry is
 * logged, updated, deleted, exported, or blocked by validation rules.
 *
 * Different Use Cases:
 * 1. Session Logged Confirmation: Displays success icon, title, and session
 *    summary (`Work · 25m`).
 * 2. Validation / Error Alert: Communicates 0-minute entry prevention or
 *    network failures with an explicit icon and close affordance.
 * ============================================================================
 */

import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/timeLog.ts';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-stretch gap-2.5 sm:left-auto sm:w-96"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        const isInfo = toast.variant === 'info';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${
              isError
                ? 'border-red-200 bg-white text-slate-900 dark:border-red-900/70 dark:bg-[#131F36] dark:text-slate-100'
                : isInfo
                  ? 'border-[#1D4ED8]/30 bg-white text-slate-900 dark:border-[#3B82F6]/40 dark:bg-[#131F36] dark:text-slate-100'
                  : 'border-[#D97706]/40 bg-white text-slate-900 dark:border-[#FBBF24]/40 dark:bg-[#131F36] dark:text-slate-100'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isError ? (
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              ) : isInfo ? (
                <Info className="h-5 w-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-[#D97706] dark:text-[#FBBF24]" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {toast.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2E4A] dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

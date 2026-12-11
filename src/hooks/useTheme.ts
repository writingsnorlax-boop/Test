/**
 * ============================================================================
 * FEATURE: Light / Dark Theme Manager Hook (`src/hooks/useTheme.ts`)
 * ============================================================================
 * What this feature is about:
 * Manages the application's Light / Dark visual mode, synchronizing the `.dark`
 * class on `document.documentElement` (paired with Tailwind v4's
 * `@custom-variant dark`) and persisting the user's choice in `localStorage`.
 *
 * Different Use Cases:
 * 1. Theme Toggle Switch: Allows the user to switch effortlessly between the
 *    Crisp White / Royal Blue / Burnished Gold light theme and the Deep Navy /
 *    Luminous Gold dark theme from the Header Bar.
 * 2. Reload Persistence: Remembers the chosen mode across browser reloads.
 * ============================================================================
 */

import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from '../../config.ts';

export type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }
  return APP_CONFIG.defaults.theme;
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.theme, theme);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}

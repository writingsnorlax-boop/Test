/**
 * ============================================================================
 * FEATURE: Bilingual Language State Hook (`src/hooks/useLanguage.ts`)
 * ============================================================================
 * What this feature is about:
 * Manages the active UI language (`'en'` for English, `'zh'` for Simplified
 * Chinese), synchronizes `<html lang="...">`, persists the selection in
 * `localStorage`, and provides the strongly typed `t` translation dictionary.
 *
 * Different Use Cases:
 * 1. One-Click Language Toggle: Instantly switches all labels, analytics,
 *    date formatting, and confirmation toasts between Chinese and English.
 * 2. Persistent Preference: Restores the user's chosen language across reloads.
 * ============================================================================
 */

import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from '../../config.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { LanguageCode } from '../types/timeLog.ts';

function getInitialLanguage(): LanguageCode {
  if (typeof window === 'undefined') {
    return APP_CONFIG.defaults.language;
  }
  try {
    const saved = localStorage.getItem(APP_CONFIG.storageKeys.language);
    if (saved === 'zh' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return APP_CONFIG.defaults.language;
}

export function useLanguage() {
  const [language, setLanguage] = useState<LanguageCode>(getInitialLanguage);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    }
    try {
      localStorage.setItem(APP_CONFIG.storageKeys.language, language);
    } catch {
      // Ignore storage write errors
    }
  }, [language]);

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'en' ? 'zh' : 'en'));
  }, []);

  return {
    language,
    isChinese: language === 'zh',
    setLanguage,
    toggleLanguage,
    t: TRANSLATIONS[language],
  };
}

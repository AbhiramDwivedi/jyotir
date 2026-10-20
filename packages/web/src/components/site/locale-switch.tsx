'use client';

import { useState } from 'react';
import { getLocale, LOCALES, setLocale, t, type Locale } from '../../i18n';

const NAMES: Readonly<Record<Locale, string>> = { en: 'English' };

/**
 * Language picker. Hidden until a second complete catalog exists (Hindi next); the
 * Devanagari font is already wired and loads only when Devanagari text appears.
 */
export function LocaleSwitch() {
  const locales = Object.keys(LOCALES) as Locale[];
  const [locale, set] = useState<Locale>(getLocale());
  if (locales.length < 2) return null;
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">{t('nav.language')}</span>
      <select
        value={locale}
        className="h-8 rounded-md border border-input bg-card px-2"
        onChange={(e) => {
          const l = e.target.value as Locale;
          setLocale(l);
          set(l);
          document.documentElement.lang = l;
        }}
      >
        {locales.map((l) => (
          <option key={l} value={l}>
            {NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
}

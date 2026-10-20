/**
 * A tiny typed message catalog (no i18n library). Every user-facing UI string lives in
 * `en.json` as a flat key -> message map; `{name}` placeholders are filled from `vars`.
 * Hindi will be another JSON file with the same keys; until it exists the locale switch
 * stays hidden (LOCALES has one entry). Missing keys in a locale fall back to English.
 */
import en from './en.json';

export type MessageKey = keyof typeof en;
export type Messages = Readonly<Record<MessageKey, string>>;
export type Locale = 'en';

/** The locales that have a complete catalog. Add 'hi' here when hi.json exists. */
export const LOCALES: Readonly<Record<Locale, Partial<Messages>>> = { en };

export const DEFAULT_LOCALE: Locale = 'en';

let current: Locale = DEFAULT_LOCALE;

export const getLocale = (): Locale => current;

export function setLocale(locale: Locale): void {
  current = locale;
}

/** The message for `key` in the current locale, with `{var}` placeholders filled. */
export function t(key: MessageKey, vars?: Readonly<Record<string, string | number>>): string {
  const msg = LOCALES[current][key] ?? en[key];
  if (vars === undefined) return msg;
  return msg.replace(/\{(\w+)\}/g, (m, k: string) => {
    const v = vars[k];
    return v === undefined ? m : String(v);
  });
}

/** Plural pick: `${key}.one` when n === 1, else `${key}.other`, with {n} filled. */
export function tn(
  key: string,
  n: number,
  vars?: Readonly<Record<string, string | number>>,
): string {
  const k = `${key}.${n === 1 ? 'one' : 'other'}`;
  if (!(k in en)) throw new Error(`missing plural message ${k}`);
  return t(k as MessageKey, { n, ...vars });
}

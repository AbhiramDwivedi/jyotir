import { GeistSans } from 'geist/font/sans';
import localFont from 'next/font/local';

/** Self-hosted fonts (OFL): Geist (UI), Lora (headings), Noto Sans Devanagari (Hindi, later). */
export const sans = GeistSans;

export const lora = localFont({
  src: '../../node_modules/@fontsource-variable/lora/files/lora-latin-wght-normal.woff2',
  variable: '--font-lora',
  weight: '400 700',
  display: 'swap',
});

/** Not preloaded: the browser fetches it only when Devanagari text appears (unicode-range). */
export const devanagari = localFont({
  src: '../../node_modules/@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-wght-normal.woff2',
  variable: '--font-devanagari',
  weight: '100 900',
  display: 'swap',
  preload: false,
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF',
    },
  ],
});

/** The GitHub Pages project path ('/horoscope'), or '' for a root deploy. Inlined at build time. */
export const BASE_PATH: string = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** An absolute URL path to a static asset under public/, respecting the base path. */
export const assetPath = (p: string): string => `${BASE_PATH}/${p.replace(/^\/+/, '')}`;

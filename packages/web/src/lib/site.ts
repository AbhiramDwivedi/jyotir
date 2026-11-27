/** Fixed site facts shown in the footer and on /about. */
export const SOURCE_URL = 'https://github.com/AbhiramDwivedi/horoscope';
export const GEONAMES_URL = 'https://www.geonames.org';
export const CC_BY_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const CC_BY_SA_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';
export const AGPL_URL = 'https://www.gnu.org/licenses/agpl-3.0.html';
export const SWISSEPH_URL = 'https://www.astro.com/swisseph/';

/** Canonical production origin (no trailing slash). The one place the public URL lives. */
export const SITE_URL = 'https://kundli.agentic-engineering.work';

/** Public, indexable routes (trailing slash: next.config trailingSlash). '/' is the home page. */
export const INDEXABLE_PATHS = ['/', '/generate/', '/compatibility/', '/about/'] as const;

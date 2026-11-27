import type { MetadataRoute } from 'next';
import { BASE_PATH } from '../lib/base-path';
import { INDEXABLE_PATHS, SITE_URL } from '../lib/site';

export const dynamic = 'force-static';

/**
 * Locale is a client-side preference (LocaleSwitch), not part of the URL, so there are no
 * locale variants to list. /people/ (device-local data) and /report/ (query-string driven,
 * empty without a chart) are excluded.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_PATHS.map((p) => ({ url: `${SITE_URL}${BASE_PATH}${p}` }));
}

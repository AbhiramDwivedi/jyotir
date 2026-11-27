import type { MetadataRoute } from 'next';
import { BASE_PATH } from '../lib/base-path';
import { SITE_URL } from '../lib/site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${SITE_URL}${BASE_PATH}/sitemap.xml` };
}

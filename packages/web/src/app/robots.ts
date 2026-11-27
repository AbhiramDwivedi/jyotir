import type { MetadataRoute } from 'next';
import { BASE_PATH } from '../lib/base-path';
import { SITE_URL } from '../lib/site';

export const dynamic = 'force-static';

/**
 * Everything public is crawlable. AI search, answer and training crawlers are named explicitly
 * so the stance is on record: the content is CC BY-SA and the code AGPL, so being read, quoted
 * and cited is the point. /people/ and /report/ are not blocked here; they carry a noindex meta
 * instead, which a crawler only sees if it may fetch the page.
 */
const AI_CRAWLERS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      { userAgent: AI_CRAWLERS, allow: '/' },
    ],
    sitemap: `${SITE_URL}${BASE_PATH}/sitemap.xml`,
  };
}

import { t } from '../../i18n';
import { absoluteUrl } from '../../lib/seo';
import { SOURCE_URL } from '../../lib/site';

export const dynamic = 'force-static';

/**
 * /llms.txt (llmstxt.org): a short Markdown map of the site for language models. Built from
 * the same catalog strings as the pages, so the two cannot drift apart.
 */
export function GET(): Response {
  const link = (title: string, path: string, note: string): string =>
    `- [${title}](${absoluteUrl(path)}): ${note}`;
  const body = [
    `# ${t('site.name')}`,
    '',
    `> ${t('seo.app.description')}`,
    '',
    t('about.method.1'),
    '',
    t('about.method.4'),
    '',
    t('about.sources.1'),
    '',
    t('about.disclaimer.1'),
    '',
    '## Tools',
    '',
    link(t('seo.generate.title'), '/generate/', t('seo.generate.description')),
    link(t('seo.compat.title'), '/compatibility/', t('seo.compat.description')),
    '',
    '## Reference',
    '',
    link(t('about.title'), '/about/', t('seo.about.description')),
    '',
    '## Optional',
    '',
    `- [${t('about.lic.sourceLink')}](${SOURCE_URL}): ${t('about.lic.code')} ${t('about.lic.content')}`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '../components/ui/button';
import { t } from '../i18n';
import { jsonLdText, pageMetadata, siteJsonLd } from '../lib/seo';

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: t('seo.home.title'),
  description: t('seo.home.description'),
  absoluteTitle: true,
});

export default function Home() {
  return (
    <div className="flex flex-col gap-12 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdText(siteJsonLd()) }}
      />
      <section className="flex flex-col items-start gap-5">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">
          {t('home.overline')}
        </p>
        <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          {t('home.title1')}
          <br />
          {t('home.title2')}
        </h1>
        <p className="max-w-2xl text-lg">{t('home.lead')}</p>
        <Button asChild size="lg">
          <Link href="/generate/">{t('home.cta')}</Link>
        </Button>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          [t('home.private'), t('home.private.text')],
          [t('home.careful'), t('home.careful.text')],
          [t('home.sourced'), t('home.sourced.text')],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-1 font-serif text-lg font-semibold">{t}</h2>
            <p className="text-sm">{d}</p>
          </div>
        ))}
      </section>
      <section aria-labelledby="tools" className="flex flex-col gap-4">
        <h2 id="tools" className="font-serif text-2xl font-semibold">
          {t('home.tools')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ['/generate/', t('home.tool.chart'), t('home.tool.chart.text')],
            ['/compatibility/', t('home.tool.match'), t('home.tool.match.text')],
          ].map(([href, title, text]) => (
            <div key={href} className="rounded-xl border border-border bg-card p-5">
              <h3 className="mb-1 font-serif text-lg font-semibold">
                <Link href={href ?? '/'} className="hover:text-primary hover:underline">
                  {title}
                </Link>
              </h3>
              <p className="text-sm">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

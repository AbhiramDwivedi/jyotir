import type { Metadata } from 'next';
import { t } from '../i18n';
import { assetPath, BASE_PATH } from './base-path';
import { AGPL_URL, SITE_URL, SOURCE_URL } from './site';

/** Absolute URL of a site path ('/generate/'), respecting the base path. */
export const absoluteUrl = (path: string): string => `${SITE_URL}${BASE_PATH}${path}`;

/** The social card (public/og-image.png, made by scripts/make-og-image.mjs). */
export const OG_IMAGE = {
  url: assetPath('og-image.png'),
  width: 1200,
  height: 630,
  alt: t('seo.ogAlt'),
  type: 'image/png',
};

/**
 * Per-page metadata for an indexable page: title, description, canonical and Open Graph.
 * Next replaces (not merges) a layout's `openGraph` when a page sets one, so every page builds
 * the full object here, image included.
 */
export function pageMetadata(opts: {
  path: string;
  title: string;
  description: string;
  absoluteTitle?: boolean;
}): Metadata {
  const { path, title, description, absoluteTitle = false } = opts;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: `${BASE_PATH}${path}` },
    openGraph: {
      type: 'website',
      siteName: t('site.name'),
      locale: 'en',
      url: `${BASE_PATH}${path}`,
      title,
      description,
      images: [OG_IMAGE],
    },
  };
}

/** Pages that exist for the app but carry no indexable content (device-local or link-driven). */
export const NOINDEX: Metadata['robots'] = { index: false, follow: true };

/**
 * Structured data for the home page: the site, its publisher and the web app. Only facts the
 * site states elsewhere (free, no sign-up, open source, runs in the browser); no ratings.
 */
export function siteJsonLd(): Record<string, unknown> {
  const home = absoluteUrl('/');
  const org = `${home}#organization`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': org,
        name: t('site.name'),
        url: home,
        logo: absoluteUrl('/icon.svg'),
        sameAs: [SOURCE_URL],
      },
      {
        '@type': 'WebSite',
        '@id': `${home}#website`,
        name: t('site.name'),
        alternateName: t('site.title'),
        url: home,
        description: t('seo.home.description'),
        inLanguage: 'en',
        publisher: { '@id': org },
      },
      {
        '@type': 'WebApplication',
        '@id': `${home}#app`,
        name: t('site.name'),
        url: home,
        description: t('seo.app.description'),
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript and WebAssembly',
        inLanguage: 'en',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        license: AGPL_URL,
        featureList: [
          t('seo.feature.charts'),
          t('seo.feature.planets'),
          t('seo.feature.dasha'),
          t('seo.feature.panchang'),
          t('seo.feature.matching'),
          t('seo.feature.mangal'),
        ],
        potentialAction: [
          { '@type': 'UseAction', target: absoluteUrl('/generate/') },
          { '@type': 'UseAction', target: absoluteUrl('/compatibility/') },
        ],
        publisher: { '@id': org },
      },
    ],
  };
}

/** JSON for an inline ld+json script: '<' escaped so the text can never close the tag. */
export const jsonLdText = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');

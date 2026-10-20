import type { NextConfig } from 'next';

interface WebpackConfig {
  module?: { rules?: unknown[] };
  resolve?: {
    extensionAlias?: Record<string, string[]>;
    fallback?: Record<string, string | false>;
  };
}

/**
 * Static export only (ADR 0001): no server features, no image optimisation, no analytics.
 * NEXT_PUBLIC_BASE_PATH is the GitHub Pages project path ('/horoscope'); empty for a root deploy.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath, assetPrefix: basePath } : {}),
  poweredByHeader: false,
  reactStrictMode: true,
  // Workspace packages ship TypeScript sources.
  transpilePackages: [
    '@jyotir/places',
    '@jyotir/predict',
    '@jyotir/engine',
    '@jyotir/swe-wasm',
    '@jyotir/tzdata',
  ],
  // Built with webpack (`next build --webpack`): the workspace packages use NodeNext-style
  // '.js' specifiers for '.ts' files, which needs resolve.extensionAlias (not in Turbopack).
  webpack: (cfg: WebpackConfig, { isServer }: { isServer: boolean }) => {
    cfg.resolve ??= {};
    cfg.resolve.extensionAlias = { '.js': ['.ts', '.tsx', '.js'], '.mjs': ['.mts', '.mjs'] };
    // The worker passes locateFile, so the WASM is served from public/swe/ (scripts/copy-assets.mjs);
    // do not also emit the copy the glue's `new URL('swe.wasm', import.meta.url)` would create.
    cfg.module ??= {};
    (cfg.module.rules ??= []).push({
      test: /swe\.wasm$/,
      type: 'asset/resource',
      generator: { emit: false },
    });
    // predict and engine sources are pure modules (no import-time side effects the app relies
    // on): marking them lets webpack drop the facade's re-exports a page does not use, so the
    // report rules, catalogues and provenance stay in the worker and lazy chunks.
    cfg.module.rules.push({
      test: /packages[\\/](predict|engine)[\\/]src[\\/].*\.ts$/,
      sideEffects: false,
    });
    if (!isServer) {
      // The Emscripten glue (swe.mjs) has Node-only branches that never run in a browser.
      cfg.resolve.fallback = {
        ...cfg.resolve.fallback,
        fs: false,
        path: false,
        url: false,
        module: false,
      };
    }
    return cfg;
  },
};

export default config;

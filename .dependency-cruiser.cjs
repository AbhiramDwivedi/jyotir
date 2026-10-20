/** Layering: swe-wasm <- engine <- predict <- web. No reverse or skip-level imports. */
const PKG = (n) => `^packages/${n}/`;
const forbid = (name, from, to) => ({
  name,
  severity: 'error',
  from: { path: PKG(from) },
  to: { path: to },
});

module.exports = {
  forbidden: [
    // swe-wasm imports nothing from sibling packages
    forbid('swe-wasm-no-upward', 'swe-wasm', '^packages/(engine|predict|web|tzdata)/'),
    // engine may use swe-wasm (and tzdata) only
    forbid('engine-no-upward', 'engine', '^packages/(predict|web)/'),
    // predict may use engine only: no skip-level to swe-wasm
    forbid('predict-no-upward', 'predict', '^packages/web/'),
    forbid('predict-no-skip-level', 'predict', '^packages/swe-wasm/'),
    // web may use predict only: no skip-level to engine or swe-wasm. One exception: the
    // engine worker's composition root (packages/web/src/worker/load-swe.ts) instantiates the
    // swe-wasm artifact and hands it to predict's createJyotishWorkerApi; nothing else in web
    // may import swe-wasm (engine already exports no loader, and predict may not import it).
    forbid('web-no-skip-level', 'web', '^packages/engine/'),
    {
      name: 'web-swe-wasm-only-in-composition-root',
      severity: 'error',
      from: { path: '^packages/web/', pathNot: '^packages/web/src/worker/load-swe\\.ts$' },
      to: { path: '^packages/swe-wasm/' },
    },
    // tzdata is a build-step data package: it imports no other workspace package
    forbid('tzdata-isolated', 'tzdata', '^packages/(swe-wasm|engine|predict|web)/'),
    // places is a build-step data package: it imports no other workspace package (web may import it)
    forbid('places-isolated', 'places', '^packages/(swe-wasm|engine|predict|web|tzdata)/'),
    {
      name: 'no-ui-in-core',
      comment: 'engine, predict and swe-wasm must not import react/next',
      severity: 'error',
      from: { path: '^packages/(engine|predict|swe-wasm)/' },
      to: { path: '(^|/)node_modules/(react|react-dom|next)(/|$)' },
    },
    {
      name: 'no-ui-in-core-pkg',
      severity: 'error',
      from: { path: '^packages/(engine|predict|swe-wasm)/' },
      to: { path: '^(react|react-dom|react/.*|next|next/.*)$' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.base.json' },
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|\\.next|out|coverage)/' },
  },
};

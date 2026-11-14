# ADR 0014: Engine semver

Status: Accepted (after M5)

## Context

Every Facts object carries `provenance.engineVersion`, and the report footer shows it. Until now it was a hand-written label, `0.1.0-m2a`, in `packages/engine/src/chart/facts.ts`. Nobody bumped it after M2a, so it no longer told a reader which engine computed a chart. Every `package.json` in the workspace said `0.0.0`.

The engine is a computation engine. Its contract is the values it computes, not only its API. A plain "PATCH means a bug fix" rule does not fit it. A bug fix in a computation changes output. The Shadbala abda and masa fix (`8ad2c4c`) is an example: it changed no type or function, yet the abda and masa lords, the kala bala totals and some `meetsMinimum` verdicts changed for real charts. A reader comparing two reports needs to know that, and the version is how they find out.

Content (the report catalog's `contentVersion`, a `0.4.1-rN` series in `packages/predict/content/en/report.json`) and each domain's `tableVersion` (for example `marriage@0.3.0-draft`) version different things. They keep their own schemes.

## Decision

1. **Single source.** The engine version is `"version"` in `packages/engine/package.json`, now `0.5.0` (M5 has landed). `packages/engine/src/version.ts` imports it as a JSON module (`resolveJsonModule` in `tsconfig.base.json`), and `ENGINE_VERSION` is re-exported from `chart/facts.ts` as before. Vitest, the Next static export and the web worker all bundle the JSON, so nothing reads the file at run time and the engine still imports no DOM or Node API. We chose this over a generated file because it needs no extra build step that `pnpm verify` and the web build would both have to run, and so it cannot go stale. The other workspace packages stay at `0.0.0`. They are private and unpublished, and none of their versions reaches a reader, so a number there would be one more thing to keep in step for no gain.
2. **Pre-1.0 semver, adapted to a computation engine.** The engine stays at `0.y.z` until public launch.
   - **MINOR** (`0.5.0` to `0.6.0`): any change to a computed value, including a bug fix, and any new fact set. A change is "computed" if any field of `Facts` or `FullFacts` can differ for some input.
   - **PATCH** (`0.5.0` to `0.5.1`): a change that alters no output for any input. Refactors and performance work are PATCH. Changes to tests or documentation alone need no bump.
   - **MAJOR**: `1.0.0` at public launch. After that, any change to the fixed conventions in `CLAUDE.md` is MAJOR: the Lahiri ayanamsa, the mean node, whole-sign houses and the North Indian tables. These define what a chart means, so a change to them is a different engine, not a correction.
3. **Same commit.** A change that needs a bump makes it in the same commit as the change, so every commit's facts carry the version that produced them. `packages/engine/test/version.test.ts` reads `package.json` from disk and checks that `ENGINE_VERSION` equals it, that it is semver and still `0.y.z`, and that both fact builders stamp it into provenance and the fingerprint. `pnpm verify` runs it, which matters because there is no CI.
4. **Separate axes.** Content and rule data keep their own `-rN` scheme and `tableVersion`s. The footer shows the engine and the content version side by side ("Engine 0.5.0 · Content 0.4.1-r5"), so a reader can tell a change in the computation from a change in the wording.
5. **The engine version stays in the fingerprint.** ADR 0010 and `contracts.ts` define the fingerprint as the memo key: a hash of the normalised input and every version in provenance. We kept `engineVersion` in it. We checked every consumer of `fingerprint` in `packages/`. Nothing persists it today. The web's memo (`packages/web/src/lib/engine-client.ts`) is an in-memory map keyed on the canonical input and lasts one page session. Saved people (`packages/web/src/lib/people.ts`, localStorage) store only the share-link payload and recompute facts when opened. Share links carry the input, not facts. The service worker's cache is keyed on the build id. Apart from tests, the fingerprint is only shown in the footer and pinned in the review snapshots. So today the choice costs nothing either way. It matters as soon as anything memoises facts across sessions. A MINOR bump means output changed, and stale facts must then miss. A PATCH bump also changes the fingerprint, which costs only a cache miss. Dropping the version would make a stale hit possible whenever someone forgets to also change some other key, so we keep it.

## Consequences

The footer and every Facts object now say which engine computed them, and the number means something. Each output-changing commit also changes every fingerprint and the pinned review snapshots (`packages/predict/test/review/facts/*.json`), which must be regenerated with `pnpm --filter @jyotir/predict review`. Each such commit therefore shows its scope in the diff. Agents and reviewers have one more thing to check: whether a change alters output and bumped MINOR. `docs/handoff/engine-version.md` states the rule in short, and `CLAUDE.md` points here.

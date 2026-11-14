# Engine version

The engine version is `"version"` in `packages/engine/package.json`. It is semver, pre-1.0, and the rules are in ADR 0014 (`docs/adr/0014-engine-semver.md`).

A change that alters any computed value, including a bug fix, or that adds a new fact set, bumps MINOR in `packages/engine/package.json` in the same commit. A change that alters no output bumps PATCH. A change to the fixed conventions in `CLAUDE.md` (Lahiri, mean node, whole-sign houses, the North Indian tables) is MAJOR. The engine goes to `1.0.0` at public launch.

The version feeds every fact fingerprint, so a bump changes the pinned review snapshots. Regenerate them with `pnpm --filter @jyotir/predict review` and commit `packages/predict/test/review/facts/` and `__out__/` together. Do not edit the hashes by hand.

The content version (`contentVersion` in `packages/predict/content/en/report.json`, a `-rN` series) and each domain's `tableVersion` are separate and follow their own rules. The content version covers all predict-layer output (ADR 0033): catalogue text, domain tables and rules, the yoga catalog (which conditions fire and how they read) and the descriptive readings. Any change that alters a report for some chart, including a change to yoga detection or text, bumps the `-rN` suffix in the same commit and updates the version line in the review snapshots. `packages/engine/test/version.test.ts` fails in `pnpm verify` if `ENGINE_VERSION` and `package.json` disagree.

# M0a handoff: repository structure

Branch `m0a/structure` (not merged, no PR).

## What changed

- Python engine moved with `git mv` to `reference/python/` (`horoscope/`, `tests/`, `pyproject.toml`, `uv.lock`, `.python-version`). `pyswisseph` pinned `==2.10.3.2` and re-locked. `ROOT` in `place.py`/`cli.py` is `parent.parent` of the package, so `data/` and `charts/` now resolve to `reference/python/` with no code change. 35 tests pass.
- pnpm workspace: root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json` (strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitOverride, verbatimModuleSyntax), ESLint flat config (typescript-eslint strictTypeChecked; `no-explicit-any` and `no-non-null-assertion` are errors), Prettier, vitest, dependency-cruiser.
- Stubs `packages/{swe-wasm,engine,predict,tzdata,web}` (`@jyotir/<pkg>`, `PACKAGE` export, one test each). `web` has no Next.js.
- `pnpm verify` and `scripts/verify.sh`.
- `LICENSE` (AGPL-3.0), `LICENSE-CONTENT.md` (CC BY-SA 4.0), `docs/adr/0001..0012`, `CLAUDE.md` updated, `.gitignore` additions.

## Environment

| Tool   | Version                                                                               |
| ------ | ------------------------------------------------------------------------------------- |
| node   | v22.22.0                                                                              |
| pnpm   | 10.18.3 (corepack, pinned)                                                            |
| python | system 3.11.17; uv-managed CPython 3.12.3 runs the project (`requires-python >=3.12`) |
| uv     | 0.11.32                                                                               |

emsdk is not installed (M1).

## Run verify

`pnpm install && pnpm verify` or `scripts/verify.sh`. Steps: prettier check, eslint, `tsc` per package, depcruise, vitest, pytest in `reference/python`.

## Surprising / not as specified

- **`main.py` did not exist** in the repo, so nothing was moved for it.
- **LICENSE source**: `www.gnu.org` is blocked by the sandbox egress proxy (403). The text was fetched instead from the SPDX `license-list-data` repo (`AGPL-3.0-only.txt`, GitHub raw). It is the full licence (preamble through "How to Apply"), but paragraphs are reflowed to single lines compared with gnu.org's wrapped text. Replace with the gnu.org file if byte-exactness matters.
- **Depcruise rules were negative-tested** (temporary violating files, since removed): skip-level, reverse, react/next imports, and `any`/`!` in ESLint all failed as intended. Rule layout: `tzdata` is treated as isolated (imports no other workspace package); the plan did not specify tzdata's place in the layering. Say so if it should be importable by `engine`.
- **DOM globals**: enforced via tsconfig (`lib: ES2023`, `types: []`), so `document`/`window` fail typecheck. `packages/web` will need its own `lib` override (DOM) in M4.
- `tsconfig` sets `moduleResolution: Bundler`; package `main`/`types` point at `src/index.ts` (no build step yet).
- `.prettierignore` skips `reference/`, `docs/plan.md`, `docs/spec` (owned by another agent), `LICENSE`. Prettier did reformat a few existing markdown files (CLAUDE.md spacing only).
- pnpm reported ignored build scripts (esbuild); not needed, everything runs.
- The Python oracle still implements "no cancellations" for matching; CLAUDE.md now says the TS port follows Muhurta Chintamani exceptions.
- No GitHub Actions workflows were created.

## Verify tail

```
 ✓ packages/predict/src/index.test.ts (1 test) 3ms

 Test Files  5 passed (5)
      Tests  5 passed (5)
   Start at  02:43:34
   Duration  659ms (transform 154ms, setup 0ms, collect 173ms, tests 14ms, environment 1ms, prepare 387ms)


==> pytest
warning: The `UV_NATIVE_TLS` environment variable is deprecated and will be removed in a future release. Use `UV_SYSTEM_CERTS` instead.
...................................                                      [100%]
35 passed in 0.66s

verify: OK
```

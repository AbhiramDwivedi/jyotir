# horoscope

Vedic (Jyotish) birth-chart engine, migrating to a static TypeScript site (see `docs/plan.md`). The Python engine is frozen under `reference/python/` as an implementation-fidelity oracle.

## Commands

- Merge gate: `pnpm verify` (format check + lint + typecheck + dependency-cruiser + vitest + Python tests). `scripts/verify.sh` does the same for agents. No GitHub Actions; the merge gate is `pnpm verify`.
- Python (from `reference/python/`): `uv run horoscope chart ... [--style north|south] [--pdf]` / `uv run horoscope match GROOM BRIDE [--pdf]` / `uv run horoscope pdf SLUG [--style ...] [-o PATH]`. Tests: `cd reference/python && uv run pytest -q`.
- TypeScript: `pnpm test` (vitest), `pnpm lint`, `pnpm typecheck`, `pnpm depcruise`, `pnpm format`.
- Engine version: semver in `packages/engine/package.json` (ADR 0014, `docs/handoff/engine-version.md`). A commit that changes any computed value bumps MINOR in the same commit; a no-output change bumps PATCH; a convention change is MAJOR.
- MCP server: `pnpm --filter @jyotir/mcp dev | cf-deploy` (Cloudflare Worker, ADR 0033, `packages/mcp/README.md`). Stateless: never store or log tool arguments (they are birth details).
- Web: `pnpm --filter @jyotir/web dev | build | serve | budget | e2e` (static export to `packages/web/out/`; `pnpm verify` includes build + bundle budget; e2e is separate, see `docs/handoff/M4a1.md`).

## Conventions (fixed; do not change without asking)

- Sidereal zodiac, Lahiri (Chitrapaksha) ayanamsa: `swe.set_sid_mode(swe.SIDM_LAHIRI)`, flags `FLG_SIDEREAL | FLG_SPEED | FLG_MOSEPH` (built-in Moshier ephemeris, no data files).
- Rahu = mean node by default (`--true-node` for the true node). Ketu = Rahu + 180.
- Lahiri and the mean node stay the defaults but can be chosen on the MCP server (`ayanamsa`, `node`); the website offers no choice. See ADR 0034 (`docs/adr/0034-selectable-ayanamsa-and-node-on-mcp.md`).
- Houses: whole-sign from the lagna (ascendant sign = house 1). Ascendant via `swe.houses_ex(jd, lat, lon, b'W', swe.FLG_SIDEREAL)`.
- Planets: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu (no outer planets).
- Time zones: historically correct offset from `zoneinfo` (needs `tzdata` on Windows). `--tz` accepts an IANA name, a fixed offset like `+05:30`, or `LMT` (longitude/15 h).
- North Indian conventions throughout: Ashtakoota Guna Milan with the standard North Indian tables; classical mangal dosha per BPHS 80.47 = Mars in houses 1, 4, 7, 8, 12 from the lagna (North Indian set, no house 2), cancelled by a benefic's aspect or conjunction; both partners having it cancels it (BPHS 80.49); counting from the Moon and Venus is shown separately as popular tradition. Matching applies the Ashtakoota exceptions stated in Muhurta Chintamani; non-classical items are labelled 'popular tradition'. (The frozen Python oracle still implements no cancellations; the TypeScript port follows this rule.)
- Chart style is presentation only and independent of the conventions above: North Indian diamond is the default, South Indian grid is available (`--style south`).
- Python outputs go to `reference/python/charts/`, the geocode cache to `reference/python/data/places.json` (both git-ignored).

## Layout

- `packages/` pnpm workspace, `@jyotir/*`, dependencies one-way and enforced by dependency-cruiser: `swe-wasm` <- `engine` <- `predict` <- `web`; `tzdata` is a build-step data package. `engine`, `predict` and `swe-wasm` may not import react/next or DOM globals. `web` (Next.js 16 static export, webpack build) imports only `@jyotir/predict` (the engine facade `src/api.ts`), except `web/src/worker/load-swe.ts`, the worker's composition root, which may load `@jyotir/swe-wasm`. `mcp` (the MCP server) sits beside `web` and imports `predict`, `places` and `tzdata`; only `mcp/src/worker.ts` loads the WASM.
- `reference/python/` the frozen Python engine (below). `docs/spec/` specs (owned by the spec agent), `docs/adr/` ADRs 0001-0012, `docs/plan.md` the plan, `docs/handoff/` per-milestone handoffs.
- Licences: code AGPL-3.0 (`LICENSE`); rule content catalogs and translations CC BY-SA 4.0 (`LICENSE-CONTENT.md`).

### reference/python

- `horoscope/place.py` geocoding + timezone; `chart.py` computation; `match.py` Ashtakoota Guna Milan; `cli.py` entry point.
- Presentation works only on the saved chart dict and the guna_milan result dict, never on chart.py/place.py/swisseph (a test enforces this): `signs.py` pure name constants; `view.py` shared formatting (rows, labels, placements); `styles/` the `ChartStyle` interface (`base.py`) with `north.py` / `south.py` implementations and the registry `get_style()` - each owns its geometry, Markdown form and PDF drawing, so no style branches elsewhere; `render.py` Markdown.
- `export/` exporter registry (`export(kind, fmt, data, path, **opts)`): `markdown.py`, `pdf/` (reportlab, imported lazily: `theme.py` fonts/colours/footer, `document.py` assembly).
- Tests check against independent facts (published charts, textbook tables), never the code's own output.

## Testing rules

- Differential tests against `reference/python` are 'fidelity' tests for ported features only and never count as correctness evidence; correctness tests use independent facts.
- Never push to `main`; work on branches. No GitHub Actions workflows.

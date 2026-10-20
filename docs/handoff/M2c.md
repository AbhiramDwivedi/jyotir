# M2c handoff: birth-time uncertainty in `packages/engine`

Date: 2026-10-20. Branch `m2c/uncertainty` (from `main` at 1a3b128). Scope:
`packages/engine/src/uncertainty/**`, `packages/engine/src/facts.ts`, additive exports in
`src/index.ts`, `test/uncertainty.test.ts`. Not touched: `src/{panchang,avakhada,match}/**` (sibling
agent), `docs/spec/**` (spec agent).

## 1. What was built

| Item                    | Where                        | What                                                                                                                                                                                                 |
| ----------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Top-level entry         | `src/facts.ts`               | `computeFacts(input: BirthInput, deps) -> Result<CoreFacts>`; `computeFactsWith(input, {swe, loader})` loads the zone                                                                                |
| Motion bounds           | `src/uncertainty/bounds.ts`  | measured speed/acceleration bounds per body; ascendant-rate bound by latitude                                                                                                                        |
| Sampler                 | `src/uncertainty/sampler.ts` | cached swe-wasm positions on the UTC-seconds axis, with exactly the calls of `chart/positions.ts`                                                                                                    |
| Bracket scan            | `src/uncertainty/scan.ts`    | `scanField` (step + exclusion test + bisection to 1 ms), `debounce`                                                                                                                                  |
| Fields                  | `src/uncertainty/fields.ts`  | 59 discrete fields (62 with a lagna): sign, pada, D9, D10, dignity per graha; Moon nakshatra; retro (Mars..Saturn); combustion (6 grahas); lagna sign/D9/D10; dasha MD/AD at birth; MD/AD/PD at asOf |
| Segmentation            | `src/uncertainty/segment.ts` | `segmentChartFacts`: Segmented facts, `BoundaryEvent`s, dasha ranges, time-sensitive margins, stats                                                                                                  |
| Dasha helper (additive) | `src/dasha/vimshottari.ts`   | `dashaAt()`: MD/AD/PD at one instant, same arithmetic as `vimshottari()` + `currentAt()`                                                                                                             |
| Contracts (additive)    | `src/contracts.ts`           | `BoundaryKind` += `dasha-current`, `planet-nakshatra`, `retrograde`, `combustion`, `dignity`                                                                                                         |

`CoreFacts = Omit<Facts, 'panchang' | 'avakhada' | 'paksha'>` plus `rashiDrishti` (segmented),
`margins` and `ascendantRate` at the stated instant, `uncertainty` (window, local window, duration,
dasha-balance range over the window, time-sensitive facts, stats) and `extensions`.

### Behaviour (plan section 7)

- **Window** comes from `resolveBirthTime` (M1b): exact -> `[t, t]`; `window` (±N) -> `[t-N, t+N]`
  in physical time; unknown -> first instant at or after local 00:00 to first instant at or after
  the next local 00:00, so a DST day is 23 h or 25 h (tested: New York 2021-03-14 = 82,800 s,
  2021-11-07 = 90,000 s; event `atLocal` uses the offset in force at each event, EST before 07:00Z
  and EDT after).
- **Unknown time:** `lagnaFrame` is absent, every `VargaChart.lagnaSign` and `margins.Lagna` is
  absent, no lagna fields are scanned, `margins`/`ascendantRate` are absent, `TIME_UNKNOWN` (info).
  Nothing is evaluated "at noon": the noon anchor in `Resolved.utc` is only used by M1b to anchor
  the window and is not read here.
- **Fold/gap:** `TZ_AMBIGUOUS` / `TZ_GAP` without `ambiguityChoice` is returned as the failure,
  unchanged from `resolveBirthTime`. `asOf` earlier than the window end is `ASOF_BEFORE_BIRTH`.
- **Segments:** every family takes its edges from the crossings of the fields it depends on:

  | Family                                    | Fields                                                                                    |
  | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
  | `planets.X`                               | X sign, pada (so nakshatra), retro, combust, dignity                                      |
  | `lagnaFrame`                              | lagna sign, lagna D9 (= pada, so nakshatra), every graha's sign (occupants, planetHouses) |
  | `vargas.D1` / `D9` / `D10`                | all signs / all D9 + all signs (vargottama) / all D10                                     |
  | `aspects`, `rashiDrishti`, `conjunctions` | every graha's sign                                                                        |
  | `dasha.balance`, `dasha.periods`          | Moon nakshatra (MD lord at birth)                                                         |
  | `dasha.currentAsOf`                       | MD/AD/PD at asOf                                                                          |

  `computeChartFacts` is evaluated once per elementary interval (between consecutive edges of all
  non-dasha fields: ~9 per unknown day), at its midpoint; a family segment takes the value of the
  elementary interval holding its midpoint. Discrete content is constant across the segment;
  continuous content (longitudes, speeds, margins) is that of the representative instant.
  Adjacent segments with equal discrete content are merged (e.g. `conjunctions` when the Moon moves
  between two empty signs), so adjacent segments always differ. Segment edges are the first
  instant (ms resolution) verified to carry the new value; ISO strings carry milliseconds only when
  non-zero, so the outer edges equal `Resolved.window` exactly.

- **Dasha ranges:** `balance` segments report `yearsMin`/`yearsMax` from the Moon at both ends of
  each segment (the balance decreases monotonically within a nakshatra); `uncertainty.dashaBalance`
  is the range over the whole window with the lords seen. `Period` `TimeBounds` are evaluated at
  both ends of each segment (dates move monotonically with the birth instant).
- **BoundaryEvents:** one per change, sorted, with `atUtc`/`atLocal` to 1 ms, `from`/`to` as names
  ("Leo", "Pushya-3", "MD/AD Ketu/Venus", "retrograde"). Example (Delhi, unknown time, 2000-01-15):
  `moon-nakshatra Moon 2000-01-15T18:33:24.916 Ashwini->Bharani` together with
  `dasha-lord MD/AD Ketu/Mercury->MD/AD Venus/Venus` at the same instant. A UI string such as
  "lagna changes from Leo to Virgo at 06:12" is `kind`, `from`, `to` and `atLocal`.
  `dasha-current` events are included (they define `currentAsOf` edges); a full unknown day has
  ~110 of them, so the UI should filter by kind.
- **Exact time:** one segment per fact (`fromUtc == toUtc`), `changes = []`, margins kept;
  `uncertainty.timeSensitive` lists every (point, boundary kind) whose margin at the stated instant
  is under `profile.timeSensitiveMinutes` (5 min), and the `BOUNDARY_NEAR` warnings of
  `computeChartFacts` are passed through. For a ± window the same is reported for the stated time.
- **Diagnostics:** `FACT_SEGMENTED` (info) per family with more than one segment; a warning
  `FACT_SEGMENTED` if any bracket could not be settled within the budget (never seen);
  `HIGH_LATITUDE` beyond ±66° (no ascendant bound, see below).

### Extension point (for panchang / avakhada)

`deps.extensions: FactsExtension[]`. An extension may add `FactField`s (key, label, scan step,
exclusion test; `maxTravel` and the shared `Sampler` are exported), says via `dependsOn(fieldId)`
which crossings (core ids such as `Moon.nakshatra`, `Moon.sign`, or its own) start a new segment,
evaluates its value at a representative instant (`ExtensionInstant` carries the chart facts there)
and gives a discrete projection. Its fields' events land in `changes` and its segments in
`CoreFacts.extensions[id]`. The test "extension point" builds a tithi field this way
(`kind: 'tithi'`, elongation/12°) and checks its events ±1 s independently. Once panchang and
avakhada exist, `facts.ts` should lift them from `extensions` into `Facts.panchang`/`avakhada`.

## 2. Algorithm and why it does not miss changes

Each field is scanned separately over `[t0, t1]`:

1. Cut the window into steps (below). Each bracket `[a, b]` is
   - **proved change-free** if the keys at `a` and `b` are equal **and** the field's exclusion
     test holds, or
   - **bisected** until proved change-free or no wider than 1 ms. A 1 ms bracket with different
     keys is a crossing (`before` carries the old value, `after` the new).
2. **Exclusion test (positional fields).** A change needs the point to go from its position at `a`
   to a boundary and from there to its position at `b`: an arc of at least `d(a) + d(b)` (distance
   to the nearest boundary of that field). The most it can travel in `dt` is
   `min(vmax·dt, (|v(a)|+|v(b)|)/2·dt + amax·dt²/2)` (the second form keeps brackets cheap near
   stations). If `d(a)+d(b)` exceeds that, no crossing — not even a cross-and-return at a station
   — fits in the bracket. Combustion uses the separation from the Sun (travel of both bodies) and
   additionally requires no station in the bracket; retro uses `|v(a)|+|v(b)| > amax·dt`.
   MD/AD/PD at asOf is monotone in the birth instant (see `fields.ts`), so equal keys suffice for
   brackets under 4 days.
3. So completeness rests on the motion bounds, not on the step: the step only sets the work.

### Motion bounds (measured with swe-wasm, Moshier, Lahiri, 1800-01-01..2101-01-01)

| Body      | max \|v\| measured (°/day)           | bound | max \|a\| measured (°/day²) | bound |
| --------- | ------------------------------------ | ----- | --------------------------- | ----- |
| Sun       | 1.0198                               | 1.1   | 0.00066                     | 0.002 |
| Moon      | 15.395 (min 11.76: never retrograde) | 16    | 0.516                       | 0.8   |
| Mercury   | 2.2027                               | 2.5   | 0.1984                      | 0.3   |
| Venus     | 1.2594                               | 1.4   | 0.0424                      | 0.08  |
| Mars      | 0.7913                               | 0.9   | 0.0152                      | 0.03  |
| Jupiter   | 0.2424                               | 0.3   | 0.0044                      | 0.01  |
| Saturn    | 0.1306                               | 0.15  | 0.0258                      | 0.05  |
| Mean node | 0.0530                               | 0.06  | ~0                          | 0.001 |
| True node | 0.2555                               | 0.5   | 0.0629                      | 0.2   |

Speeds at 1-day steps (Moon and true node 1-hour), acceleration as the largest difference of
consecutive speeds. Ascendant rate (`housesEx` 'W', 15-s steps over four sidereal days at 1800,
1900, 2000, 2100), max °/min: lat 10: 0.296, 30: 0.365, 45: 0.483, 55: 0.719, 60: 1.102, 62: 1.489,
64: 2.487, 65: 3.961, 66: 10.96. The bound is 1.5 × the value at the next tabulated latitude.
Beyond 66° the rate is unbounded (polar circle); a working 60°/min is used with `HIGH_LATITUDE`.

**The true node has stations as close as 2 hours apart** (10,782 sign changes of its speed in
1900-2100 at 2-h sampling). A step-size argument alone ("step smaller than the time between
stations") is therefore impossible for it; this is why the exclusion test is used for every field.

### Step sizes (initial bracket width = smallest boundary spacing / vmax)

| Field                 | Spacing                               | Step at the bound                                                               |
| --------------------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| Lagna sign / D9 / D10 | 30° / 3°20′ / 3°                      | at lat 28.6°: 30/788, 3.33/788, 3/788 day = 55, 6.1, 5.5 min (lagna ≈ 1°/4 min) |
| Moon pada, D9         | 3°20′                                 | 3.33 / 16 day = 5.0 h                                                           |
| Moon D10, dignity     | 3°                                    | 4.5 h                                                                           |
| Moon MD/AD at birth   | 0°40′ (Sun AD = 6/120 of a nakshatra) | 0.667 / 16 day = 1.0 h                                                          |
| MD/AD/PD at asOf      | monotone                              | 1 h (the shortest PD, 5.5 days, is crossed every ≥ 54 s of birth time)          |
| Planet sign/pada/D10  | 3°–30°                                | Mercury pada: 3.33 / 2.5 day = 32 h (window-capped)                             |
| Retro                 | stations                              | min(1 day, 0.05/amax)                                                           |
| Combustion            | 2 × smaller orb                       | Moon: 24 / 17.1 day = 34 h                                                      |

With these steps a bracket normally holds at most one crossing per field (the Moon moves at most
0.33° in an hour), so most brackets are settled with one test; double crossings (stations, true
node wobble) are still found because of the exclusion test (unit test: a function that crosses an
integer and comes back inside one 4,000-s step is found twice, each to 2 ms).

### Numerical noise at stations

The Moshier speed is numerically differentiated. Near a station its sign flickers: Saturn
1970-01-03 flips 81 times within 2 s. Measured at 30 stations per planet: largest residual from a
straight line over ±30 s 4.6e-7 °/day (Mercury), 5.1e-7 (Venus), 3.4e-7 (Mars), 4.7e-8 (Jupiter),
3.8e-8 (Saturn); flicker within 2.1 s of the station. Inside that band the acceleration bound does
not hold, so the scan may find only some flips. Handling:

- crossings of one field closer than 5 s are merged (`debounce`; a run that returns to its start
  is dropped; stats `debounced`);
- the station is placed at the zero of a least-squares line through the speed over ±30 s
  (`settle`), i.e. the noise-free station, not wherever bisection stopped;
- `SPEED_NOISE` (5 × the residuals above) is exported; the tests check the retro flag only outside
  `|speed| < SPEED_NOISE`. The instantaneous `retro` of `computeChartFacts` inside that band is
  noise and the segments do not try to reproduce it.

## 3. Results

`pnpm verify` passes: format, lint, typecheck, dependency-cruiser, vitest **227 tests in 19 files**
(17 new in `test/uncertainty.test.ts`), pytest 35.

| Label       | Test                                                                                                                                                                                   | Result |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| property    | segments cover the window, contiguous, ordered, adjacent differ (25 runs)                                                                                                              | pass   |
| property    | values constant: `computeChartFacts` at each segment's midpoint and first instant equals the segment's discrete content (12 runs, ≤ 8 segments per family per run)                     | pass   |
| property    | events accurate to 1 s: old value at t−1 s, new at t+1 s (12 runs, > 50 events; stations checked at the edge of the noise band)                                                        | pass   |
| property    | no missed crossings: direct swe sampling every 2 min (Moon pada) and 15 s (lagna pada) agrees with the segments (15 runs)                                                              | pass   |
| fixture     | unknown time: no lagna/houses/lordship/varga lagna; window = whole local day                                                                                                           | pass   |
| fixture     | unknown time on the first day from 2000-01-01 with a Moon nakshatra change (found by computation): ≥ 2 nakshatra segments, event within 1 s of an independent scan, 2 balance segments | pass   |
| fixture     | ±15 min around a lagna change (Delhi 2010-06-21, found by a 1-min scan + bisection): one `lagna-sign` event within 1 s, IST `atLocal`, house 1 follows the lagna                       | pass   |
| fixture     | exact time 2 min after that change: one segment each, Lagna sign margin 1.5–2.5 min in `timeSensitive`, `BOUNDARY_NEAR`                                                                | pass   |
| fixture     | dasha balance range inside one nakshatra (±60 min): one segment, `yearsMax − yearsMin` = years(lord) × Moon arc / 13°20′ to 1e-9, > 0.1 y; MD start bounds widen by the same           | pass   |
| fixture     | DST: 23 h and 25 h unknown-time days; event local offsets switch at 07:00Z                                                                                                             | pass   |
| fixture     | fold / gap without a choice -> `TZ_AMBIGUOUS` / `TZ_GAP`; with a choice it resolves                                                                                                    | pass   |
| fixture     | `asOf` before the window end -> `ASOF_BEFORE_BIRTH`                                                                                                                                    | pass   |
| fixture     | extension point: a tithi field is scanned, segmented and its events check ±1 s                                                                                                         | pass   |
| unit        | `scanField` finds a double crossing inside one step; a step-only scan would not                                                                                                        | pass   |
| performance | unknown-time day timing (reported)                                                                                                                                                     | below  |

Before committing, the four property tests were also run with 40 runs each under seeds 101, 202,
303, 404, 505, 606, 707, 808 (not committed). Seeds 7 and 101/404 first exposed the station noise
(Saturn 1970-01-03, Jupiter 2073-02-24, Mercury 1911-05-18), which led to section 2's handling;
afterwards all passed. The widest station noise band met in those checks was 14.5 s (the span
where |speed| < `SPEED_NOISE`, not the flicker itself).

### Timings (Node 22, this container; reported, not gated)

| Case                                    | Time                                             | Work                                                                      |
| --------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------- |
| Unknown time, full day (Delhi, 10 days) | **median 68.7 ms, max 103 ms** (target < 200 ms) | ~2,200 ephemeris samples, ~9 chart evaluations, ~110 currentAsOf segments |
| ±30 min window                          | 31.6 ms                                          | 532 samples                                                               |
| Exact time                              | ~5 ms                                            | 1 chart evaluation                                                        |

Cost per call measured: `calcUt` ~23 µs, `housesEx` ~10 µs, `computeChartFacts` ~2.3 ms (mostly
the ~900 dasha spans), hence `dashaAt()` for the scan.

## 4. Open issues

1. **docs/spec/contracts.ts** (spec agent's snapshot) does not yet have the five new
   `BoundaryKind`s; the spec owner should copy them.
2. **`dasha-current` events are numerous** (~110 per unknown day). They are in `changes` because
   the contract says segment edges come from events. The UI should filter by kind; the contracts
   owner may prefer a separate list.
3. **Station accuracy.** Retro stations are located to the fitted zero of the speed, not to
   "1 s of the instantaneous flag", which is noise within ~2 s of the station. Combustion orbs
   switch with the retro flag (Mercury 14°/12°, Venus 10°/8°), so a combustion flag can flicker
   at a station when the separation lies between the two orbs; not seen in testing, not handled.
4. **Motion bounds are empirical** (1800–2100, Moshier). Outside that range `computeChartFacts`
   already warns `DATE_OUT_OF_RANGE`; the bounds carry 1.5–3× margins. If the ephemeris or range
   changes, re-measure them as described under the table in section 2.
5. **Polar latitudes** (|lat| > 66°): no ascendant bound; `HIGH_LATITUDE` warns that lagna changes
   may be missed. The scan budget (200,000 bracket tests per field) caps the work.
6. **Continuous values in segments** (longitudes, margins, `PlanetFact.margin`) are those of one
   representative instant, not ranges. Only dasha dates and the balance carry ranges, as the
   contracts specify.
7. **Unknown-time anchor:** M1b anchors `Resolved.utc` at local noon (or the window midpoint when
   noon is ambiguous). `computeFacts` never uses it; consumers should not either.
8. **`Facts.paksha`, `panchang`, `avakhada`** are not produced here (sibling agent); `CoreFacts`
   omits them and `extensions` is where they plug in.

## 5. Re-run

```bash
corepack enable && pnpm install && pnpm verify
pnpm exec vitest run packages/engine/test/uncertainty.test.ts   # M2c tests only (~9 s)
```

# M2a handoff: chart facts in `packages/engine`

Date: 2026-10-20. Branch `m2a/chart-facts`. Scope: the chart, varga and dasha facts computed from
a resolved instant (JD UT plus latitude and longitude). Resolving local time belongs to the
time module, which a sibling agent is building in parallel. This leg did not touch
`packages/engine/src/time/**` or `packages/tzdata/**`.

## 1. What was built

| Item                    | Where                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Convention profile      | `packages/engine/src/profile/north-indian.ts` (`NORTH_INDIAN_V1`, type `ConventionProfile`)                                   |
| Shared Parashari tables | `src/chart/tables.ts`: sign lords, nakshatras, EXALT, MOOLATRIKONA, EXALT_RANGE, FRIENDS/ENEMIES, Vimshottari order and years |
| Python float semantics  | `src/chart/pymath.ts`: `pyMod` and `pyFloorDiv` (CPython `float_floor_div`), so exact boundaries match chart.py bit for bit   |
| Sign, nakshatra, pada   | `src/chart/zodiac.ts`, using chart.py's `lon*3//10` pada-unit trick                                                           |
| Dignity                 | `src/chart/dignity.ts`, ported exactly from chart.py `dignity()`                                                              |
| Combustion, retrograde  | `src/chart/combustion.ts`: orbs come from the profile, strict `<`, nodes always retrograde                                    |
| Aspects                 | `src/chart/aspects.ts`: graha drishti, rashi drishti (`RASHI_DRISHTI` table) and conjunctions, kept separate                  |
| Margins                 | `src/chart/margin.ts`: per point, sign / nakshatra / pada / navamsa / dasamsa margins in degrees and birth-time minutes       |
| Positions               | `src/chart/positions.ts`: swe-wasm calls flag-for-flag as chart.py; the ascendant rate from two extra `housesEx` calls        |
| Facts assembly          | `src/chart/facts.ts`: `computeChartFacts(input, profile, swe)` returns `Result<ChartFacts>`                                   |
| Vargas                  | `src/varga/varga.ts`: D1, D9 (as chart.py), D10 (BPHS 6.13) and `vargaChart` with vargottama and margins                      |
| Vimshottari             | `src/dasha/vimshottari.ts`: MD/AD/PD on the JD UT axis, balance, `currentAt`                                                  |
| V2 fixture generator    | `tools/fixtures/gen_chart_fixtures.py` writes `fixtures/v2/chart.json` (300 cases, seed 20261020)                             |
| Tests                   | `packages/engine/test/{correctness, dignity, varga, dasha, facts, fidelity}.test.ts`                                          |

`computeChartFacts(input, profile, swe)` is pure apart from the Swiss Ephemeris handle, which the
caller passes in; there is no global. The input is `{ jdUt, lat, lon, asOf, node?, timeKnown?,
tzdbVersion? }`. It returns:

- the `Facts` parts this leg owns: `provenance`, `lagnaFrame`, `planets`, `vargas` (D1, D9, D10),
  `aspects` (graha drishti), `conjunctions` and `dasha` (balance, periods, currentAsOf)
- `utc`
- three extras that are not in `contracts.ts`: `rashiDrishti`, `margins` (the per-kind detail)
  and `ascendantRate`

Every `Segmented` fact has exactly one segment `[utc, utc]`, because this leg handles exact time
only (see open issues).

**No convention branches.** Every convention that can differ between traditions is read from the
profile:

- ayanamsa id and default node
- whole-sign houses and the mangal set {1, 4, 7, 8, 12}
- Vimshottari year (365.25 days) and UTC arithmetic
- node exaltation, combustion orbs and graha drishti per graha
- the time-sensitive threshold (5 min) and the station threshold (1′/day)

Tests confirm that changing the profile changes behaviour for the node exaltation, the year
length, the time-sensitive threshold and the station threshold. The mangal set is stored in the
profile but not yet used: mangal dosha belongs to the matching leg.

## 2. Decisions, including editorial choices

1. **Node graha drishti: 7th only. This is editorial.** BPHS 26.4 says "पूर्णं च सप्तमं सर्वे"
   ("all fully aspect the 7th"). I searched the whole e-text (regex over राहु/तमस/केतु/सर्प near
   पश्य/दृष्टि/दृक्/ईक्ष) and found no verse giving the nodes their own aspects. The popular
   5th/9th aspect for Rahu is therefore not implemented. Reading "सर्वे" as including the nodes
   is our choice; it lives in `profile.grahaDrishti` and can be changed there.
2. **Graha drishti is counted whole-sign.** The count is inclusive from the graha's sign
   (7 = the 7th sign), with no degree orbs. That is consistent with whole-sign houses. Each
   aspect emits one sign target, plus one graha target for each occupant of that sign.
   BPHS 26.5–12 also give _sphuta_ (degree-graded) drishti. That is not implemented here; it
   belongs with Shadbala (M5).
3. **How I read rashi drishti (BPHS 8.2–5):**
   - A movable sign aspects the fixed signs except the adjacent one, which is the _next_ sign
     (Aries does not aspect Taurus).
   - A fixed sign aspects the movable signs except the adjacent one, which is the _previous_
     sign (Taurus does not aspect Aries).
   - A dual sign aspects the other three dual signs. No dual sign is adjacent to another, so
     "निकटस्थं विना" (v. 5) has nothing to exclude there.
   - The table is mutual, and a test checks that.
4. **D10 rule verified in the e-text** (BPHS 6.13): "दशमांशाः स्वतश्चौजे युग्म तन्नवमात्
   स्मृताः". In an odd sign the count starts from the sign itself; in an even sign it starts
   from that sign's 9th. Aries (index 0) is odd. Exact 3° boundaries fall in the later
   division.
5. **D9** is chart.py's `int(lon*3//10) % 12`. A property test checks that it equals the rule in
   BPHS 6.12 ("नवांशेशाश्चरे तस्मात्स्थिरे तन्नवमादितः उभये तत्पञ्चमादे": movable signs count from
   themselves, fixed signs from their 9th, dual signs from their 5th).
6. **Dasha arithmetic is in UTC, not naive local time.** This deliberately fixes
   `reference/python/horoscope/chart.py:210-241`.
   - Boundaries are JD UT values, and intervals are half-open `[start, end)`.
   - The first MD keeps its theoretical start, which is before birth. MDs are generated until
     one starts at or after birth + 120 y, as chart.py does, but they are not clipped.
     Consumers clip for display.
   - The last child of each parent is snapped to the parent's end, so children partition their
     parent exactly.
   - Output `Period` bounds are `IsoUtc` strings at millisecond resolution.
7. **`asOf`.** An `IsoDate` is read as 00:00 UTC of that date; an `IsoUtc` is used as given.
   `asOf` earlier than birth (compared at millisecond resolution) fails with `ASOF_BEFORE_BIRTH`.
   `asOf` beyond the generated periods fails with `DATE_OUT_OF_RANGE`.
8. **Margins.**
   - **Direction.** Each distance is to the nearest boundary in _either_ direction, as
     `contracts.ts` `Margin` says.
   - **Minutes.** Minutes = deg / |speed| × 1440. When the speed is exactly 0 the result is
     `Infinity`.
   - **Placement margin.** `PlanetFact.margin` and the lagna margin take the pada distance,
     because pada boundaries include every nakshatra and sign boundary. The label is the
     coarsest kind on that boundary: sign, then nakshatra, then pada.
   - **Other kinds.** The navamsa margin equals the pada margin. The full detail, including
     dasamsa, is in `ChartFacts.margins`. Each `VargaChart.margins` holds its own varga's
     boundary.
   - **Lagna rate.** The ascendant rate is a central difference of `housesEx` 'W' at
     jd ± 1 min.
9. **Diagnostics.** Warnings (none of them fail the call):
   - `BOUNDARY_NEAR` when a margin is under `profile.timeSensitiveMinutes`
   - `PLANET_STATIONARY` when |speed| < 1′/day (nodes excluded)
   - `HIGH_LATITUDE` beyond ±60°, the V2-tested band
   - `DATE_OUT_OF_RANGE` outside 1800–2100

   Swiss Ephemeris diagnostics pass through unchanged.

10. **Minimal `contracts.ts` change.** I added `'SE_ERROR' | 'SE_WARNING'` to `DiagnosticCode`.
    The swe-wasm wrapper already emits them (M1a open issue 3), so without them its
    diagnostics could not be passed on without being discarded or relabelled. Nothing else in
    `contracts.ts` changed. `RashiAspect`, `MarginDetail`, `ChartFacts` and `ConventionProfile`
    live in the engine modules. Whether `Facts` should adopt `rashiDrishti` and `margins` is
    for the contracts owner.
11. **Python float edge cases.** `norm()` follows Python's `%`. Python's `-1e-20 % 360.0` rounds
    to `360.0`, which would give sign 12 and crash chart.py. The port folds that case to 0.
    Swiss Ephemeris output never reaches it.
12. **Time unknown (`timeKnown: false`).** There is no lagna frame, no `ascendantRate`, no
    varga lagnas and no lagna margins. Moon facts are still evaluated at the given instant. The
    whole-day segmentation is not done (open issues).

## 3. Verse locators actually read

E-text: https://github.com/sanskrit/raw_etexts, commit `1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91`,
file `jyotiSham/parashara_hora_shastra.md`. Line numbers are in that file.

| Locator                                                              | Lines     | Used for                                                                                                                         |
| -------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| BPHS 6.12 (षोडशवर्गाध्यायः)                                          | 406–407   | Navamsa rule (D9 equivalence property)                                                                                           |
| BPHS 6.13                                                            | 408–409   | Dashamsha rule (D10)                                                                                                             |
| BPHS 8.1–9 (राशिदृष्टिकथनाध्यायः)                                    | 605–625   | Rashi drishti (vv. 2–5); vv. 6–9 describe the drishti chakra layout, which is not needed                                         |
| BPHS 26.1–13 (ग्रहस्फुटदृष्टिकथनाध्यायः, numbered २६ in this e-text) | 1919–1952 | Graha drishti, vv. 3–4 (full 7th for all; special aspects of Saturn, Jupiter and Mars); vv. 5–12 sphuta drishti, not implemented |

No other verse was consulted. The dignity tables, combustion orbs and friendships are ported
from chart.py as instructed. They are V3-tested against the standard tables, but I did not
re-verify them against a verse in this leg.

## 4. Test results

`pnpm verify` passes: format, lint, typecheck, dependency-cruiser, vitest (174 tests, 151 of
them in the engine) and pytest (35).

| File                  | Tests | Contract                          | What                                                                                                                                                                                                                                                                 |
| --------------------- | ----- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `correctness.test.ts` | 21    | V1 (Nehru) + V3 tables            | Nehru 1889-11-14 23:30 LMT Allahabad: UTC 18:02:36, Cancer lagna, Moon in Cancer. Nakshatra/pada boundaries (0, 13°20′, 90.0, 359.9, 360−1e-12, 360). Vimshottari order and years. Rashi and graha drishti tables                                                    |
| `dignity.test.ts`     | 67    | V3-TAB + mutation-friendly unit   | Every branch of dignity, relationship, combustion and retrograde, with both sides of each boundary                                                                                                                                                                   |
| `varga.test.ts`       | 26    | V3                                | Navamsa table (0 Aries→Aries, 3.5→Taurus, 0 Taurus→Capricorn, 0 Gemini→Libra, 0 Cancer→Cancer, …); D10 cases; all 120 exact 3° boundaries; fast-check equivalence with the BPHS 6.12/6.13 rules                                                                      |
| `dasha.test.ts`       | 11    | V3 + properties                   | Moon at 0° gives a full 7 y of Ketu; MD order; MD partition and 120 y per cycle; AD within MD and PD within AD (proportional, no gaps or overlaps); half-open boundaries; profile year length                                                                        |
| `facts.test.ts`       | 22    | properties + structure            | Exactly one nakshatra/pada per longitude (2,000 runs); houses 1..12; Ketu = Rahu + 180; lordship covers each house once; motion by 0.9 × margin never changes sign/nakshatra/pada for the lagna or Moon, and 1.1 × crosses in one direction; provenance; diagnostics |
| `fidelity.test.ts`    | 3     | **V2 fidelity (not correctness)** | 300 seeded instants, 1800–2100, latitude ±60, every 4th case with the true node                                                                                                                                                                                      |

**Maximum V2 deviations** (TS against reference/python on 300 cases):

| Quantity                                                                                                                   | Max                                                             | Contract   |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------- |
| Sun..Saturn and mean-node longitude                                                                                        | 1.48e-11°                                                       | 1e-9°      |
| True-node longitude                                                                                                        | 7.07e-9°                                                        | 1e-7°      |
| Lagna longitude                                                                                                            | 2.27e-13°                                                       | 1e-9°      |
| Speeds                                                                                                                     | 3.76e-8°/day                                                    | 1e-6°/day  |
| Discrete facts (sign, nakshatra, pada, dignity, combustion, retrograde, house, navamsa; lagna sign/nakshatra/pada/navamsa) | 21,600 compared, 0 differ                                       | exact      |
| Dasha MD/AD dates                                                                                                          | 55,200 compared, 0 differ                                       | exact      |
| Dasha balance                                                                                                              | 5.0e-5 y, which is chart.py's 4-decimal rounding of the balance | ≤ rounding |

**What the dasha comparison covers.** chart.py adds timedeltas to the _naive local_ birth
datetime. That matches UTC arithmetic only when local time equals UTC, so the generator calls
chart.py with local = UTC, and only that case is compared.

- **Resolution.** The comparison is at chart.py's resolution: calendar dates, with periods
  clipped to [birth, birth + 120 y).
- **Moon longitude.** It feeds the 6-decimal Moon longitude that chart.py itself uses (chart.py
  passes its rounded value). So it tests the dasha arithmetic, not the Moon position.
- **Not compared.** Real time zones would expose the chart.py bug this leg fixes, so they are
  not compared, and neither are PDs (chart.py has none).
- **V2-DISC resolution.** V2-DISC asks for 1-second ISO resolution, which the oracle cannot
  provide. The comparison is at day resolution, as noted above.

## 5. Open issues

1. **Uncertainty windows are not done.** Windows, the whole-day evaluation for unknown time,
   `BoundaryEvent` bisection and the dasha-balance range need the time module's window. Every
   `Segmented` fact is one segment here. The margins needed for the bisection are in place.
2. **Merge-conflict risk with the time-module leg.** This leg changed `packages/engine/package.json`
   (dependency on `@jyotir/swe-wasm`; dev dependencies `@types/node` and `fast-check`; the
   typecheck script now runs `tsconfig.src.json` then `tsconfig.json`). It also added
   `tsconfig.src.json`, changed `tsconfig.json` (Node types, `test/`), and touched
   `src/index.ts` (re-exports), `src/contracts.ts` (two diagnostic codes) and `pnpm-lock.yaml`.
   Resolve any lockfile conflict with `pnpm install`, never by hand.
3. **Node aspects** (decision 1) and the **node exaltation** convention (Taurus/Scorpio, from
   chart.py) are editorial or contested. The owner should confirm them or point to a verse.
4. **Contracts.** Decide whether `Facts` adopts `rashiDrishti`, the per-kind `margins` and
   `ascendantRate`, and whether the `Period` bounds should drop the milliseconds.
5. **Mutation testing** (StrykerJS, ≥ 80% on dignity) was not run: Stryker is not installed,
   and the plan schedules it nightly. The dignity and combustion tests are written to kill
   boundary and branch mutants (both sides of every `<` / `<=`).
6. **The Nehru V1 test asserts only the published facts named in the brief** (lagna sign, Moon
   sign). More published charts would strengthen V1 for the lagna.
7. **D10 and rashi drishti have no V2 fixtures,** because chart.py has neither. That follows the
   rule that features with no Python equivalent get no V2 fixtures.
8. **`HIGH_LATITUDE` threshold.** It is set at ±60°, the V2-tested band. The real instability is
   at the polar circles, so the owner may want 66.5°.
9. **Fixture generation date.** `fixtures/v2/chart.json` includes a `generated` date, so
   re-running the generator changes that one field even when the content is identical.

## 6. Re-run

```bash
corepack enable && pnpm install && pnpm verify
uv run --project reference/python python tools/fixtures/gen_chart_fixtures.py   # regenerate V2
pnpm exec vitest run packages/engine                                          # engine tests only
```

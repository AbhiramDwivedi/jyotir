# M2 review fixes (branch `m2/review-fixes`)

Independent-review fixes to the M2 engine. `pnpm verify` passes: 24 vitest files, 318 tests (315 before this branch), 35 Python tests. `packages/predict/**` untouched.

| # | Fix | Proving test | Fails before? |
|---|-----|--------------|---------------|
| 1 | `facts.ts` raises `BOUNDARY_NEAR` for D9 and D10 margins (lagna and every graha) below `profile.timeSensitiveMinutes`, path `/vargas/<id>/margins/<key>`. `uncertainty.timeSensitive` already included the navamsa/dasamsa margins but with a `/planets/..` path; it now uses the same `/vargas/..` paths as the diagnostics. | `facts.test.ts` "flags D9 and D10 margins under the threshold" (120-minute scan: diagnostics set == margins < 5 min, both D9 and D10 hit); `uncertainty.test.ts` "exact time 2 min after the change" (timeSensitive and diagnostics both carry D9/D10 Lagna paths) | yes (both) |
| 2 | Generator emits `dasha.balanceExact` (unrounded, chart.py's own formula and helpers, fed `moonLonUsed`); `fixtures/v2/chart.json` regenerated (all other fields identical, checked); balance compared at 1e-9 y (elapsed fraction too). | `fidelity.test.ts` "reproduces the dasha balance..." | n/a (tolerance was 5e-5; fixture lacked the field) |
| 3 | `sidMode` option on swe-wasm `calcUt`/`housesEx`/`solcrossUt`/`mooncrossUt`, second arg on `ayanamsaExUt`; default `SE_SIDM_LAHIRI`, set inside each call. Engine positions, uncertainty `Sampler` and panchang pass `profile.ayanamsa.seSidMode` (type widened from `1` to `number`). The fact fingerprint now includes the sid mode (before, a Raman chart would have shared a memo key with Lahiri). `profile.houses` is documented as fixed (whole-sign is hard-coded, field is informational). `match/mangal.ts` reads `profile.mangalHouses` (already tested in `mangal.test.ts`, `{...P, mangalHouses: [2]}`). | `swe-wasm/test/wrapper.test.ts` "sidMode: Raman shifts..."; `engine/test/facts.test.ts` "ayanamsa wiring" (all grahas and lagna shift by the ayanamsa difference; default is bit-identical and restored after a Raman call) | yes (option did not exist) |
| 4 | `dasamsaSign` uses `pyFloorDiv(l, 3)` instead of `Math.trunc(l / 3)`. | `varga.test.ts` "exact 3-degree multiples ... one ulp below" (all 119 multiples) | **no**: a 5M-sample random search and all multiples +-4 ulp found no input where the two differ, so this is a consistency change plus a regression guard, not a behaviour fix |
| 5 | Tautological D10 tests replaced by literal hand-written 12x10 table (BPHS 6.13); the D9 property test, which also restated the formula, by a literal 12x9 table (BPHS 6.12). | `varga.test.ts` "matches the hand-written BPHS 6.13 / 6.12 table" | n/a |
| 6 | New `ASOF_BEYOND_DASHA` diagnostic code (`contracts.ts`; used in `facts.ts` and `segment.ts`). `DATE_OUT_OF_RANGE` stays the 1800-2100 warning. `docs/spec/contracts.ts` (spec snapshot) not edited: add the code there at the next spec review. | `facts.test.ts` "{ asOf: '2200-01-01' } fails with ASOF_BEYOND_DASHA" | yes |
| 7 | Documented in `dasha/vimshottari.ts`: Period ISO bounds are ms-rounded, `currentAt` decides on raw JD. | (documentation) | n/a |

## Measured numbers

- Fix 2: max |balance years - oracle unrounded| over 300 cases = **0.00e+0** (bit-identical; the TS port and chart.py perform the same double operations on the same input). 1e-9 is attainable, so no ADR 0013 was written. Elapsed fraction is also gated at 1e-9. Other V2 deviations unchanged: lon 1.48e-11 deg, true-node 7.07e-9 deg, lagna 2.27e-13 deg, speed 3.76e-8 deg/day.
- Raman vs Lahiri, 2024-01-01 0h UT (JD 2460310.5): shift = ayanamsa difference to < 1e-9 deg (planets via `calcUt`).

## Notes

- The default-mode fingerprint string changes (sidMode added to the hashed input); no test or fixture pins fingerprints.
- Varga margins for navamsa coincide with pada margins, so a point near a D9 boundary now yields two diagnostics (pada at `/planets/<g>/margin`, navamsa at `/vargas/D9/margins/<g>`), as asked.

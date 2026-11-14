# M6b: transits and Sade Sati (engine + predict facade)

## What was built

`packages/engine/src/transit/` adds transits as pure functions over the injected `Swe`, with no UI.

- `search.ts` finds sign ingresses and stations for the Sun, Mars, Mercury, Jupiter, Venus, Saturn, Rahu and Ketu. The Moon is skipped. It samples a coarse grid, refines each station and inserts it as a sample so every stretch is monotonic, then refines each boundary crossing with safeguarded Newton steps, using the speed that `calcUt` already returns. Ingresses are accurate to under 20 seconds and stations to under 10 minutes. The steps are 10, 4, 8, 10, 15 and 20 days for the Sun, Mercury, Venus, Mars, Jupiter and Saturn, and 20 days for the mean node. Each step is far shorter than the planet's shortest retrograde run, so a back-and-forth crossing cannot hide inside one step. The reasoning is in the `STEP_DAYS` comment. Ketu reuses Rahu's crossings, six signs on.
- `transits.ts` holds `computeTransits`, `computeTransitsWith`, `defaultTransitWindow` and `transitNatalFromFacts`.

The predict facade (`packages/predict/src/api.ts`) re-exports these names and types. It also adds a `transits(input, facts, window?)` method to `JyotishWorkerApi`.

## API for the web leg

```ts
// in the worker, after facts:
const f = await api.facts(input);
const t = await api.transits(input, f.value); // Result<TransitReport>
// t.value.window             { fromUtc, toUtc }   1 Jan asOf-year .. 1 Jan asOf-year+2, local midnight
// t.value.natal              { moonSign, lagnaSign?, birthUtc, moonSignVaries, lagnaSignVaries }
// t.value.planets.Saturn     SignSegment[]: { sign, fromUtc, toUtc, houseFromLagna?, houseFromMoon,
//                                             startsBeforeWindow, endsAfterWindow }
// t.value.ingresses          SignIngress[] in the window: { graha, atUtc, from, to, retrograde, houses }
// t.value.stations           Station[] in the window: { graha, atUtc, kind: 'retrograde'|'direct', sign, lon }
// t.value.saturn.inWindow    SaturnMoonSpan[] overlapping the window
// t.value.saturn.lifetime    SaturnMoonSpan[] from birth to birth + 100 years
//   SaturnMoonSpan = { kind: 'sade-sati'|'kantaka'|'ashtama', fromUtc, toUtc,
//                      segments: { phase: 'rising'|'peak'|'setting'|'whole', houseFromMoon, sign, fromUtc, toUtc }[],
//                      phases?: { rising?, peak?, setting? } }  // first entry .. last exit
```

For a Moon in Aquarius, the report's Sade Sati span starts on 2020-01-24 (Saturn into Capricorn). Its stays run 12th, 1st, back to 12th (the retrograde of July 2022), 1st, then 2nd from 2025-03-29.

## Decisions

- Segment `fromUtc` and `toUtc` are the true ingress instants. They are not clipped to the window, so the UI can say "Saturn in Pisces since 29 March 2025". Two flags, `startsBeforeWindow` and `endsAfterWindow`, say when a segment runs past the window. Each body is searched with a pad that is longer than its longest stay in one sign.
- Stays of the same kind are merged into one span when they are less than 3 years apart, which covers retrograde excursions. Every stay is kept in `segments`. The `phases` field runs from first entry to last exit, so two phases can overlap when Saturn re-enters a sign.
- The natal Moon and lagna signs are taken at the stated instant, or at local noon when the time is unknown. The `moonSignVaries` and `lagnaSignVaries` flags show when the birth-time window spans more than one sign.
- The node comes from the facts' provenance, so it matches the chart. The window's end is exclusive, at 00:00 local on 1 January two years later.
- Transits are not part of `FullFacts` and add no new diagnostic codes. That leaves the fingerprint, segmentation and contracts unchanged.

## Verification

`test/transit.test.ts` checks the results against widely published panchang dates, within one day:

| Event                                    | Computed (UTC)            |
| ---------------------------------------- | ------------------------- |
| Saturn enters Aquarius                   | 2022-04-29 02:23          |
| Saturn retrogrades back into Capricorn   | 2022-07-12 09:17          |
| Saturn re-enters Aquarius                | 2023-01-17 12:34          |
| Saturn enters Pisces                     | 2025-03-29 16:14          |
| Jupiter enters Gemini                    | 2025-05-14 17:06          |
| Jupiter enters Cancer                    | 2025-10-18 14:17          |
| Jupiter retrogrades back into Gemini     | 2025-12-05 11:55          |
| Rahu enters Aquarius and Ketu enters Leo | 2025-05-18 14:04          |
| Saturn enters Capricorn                  | 2020-01-24                |
| Saturn turns retrograde and direct       | 2025-07-13 and 2025-11-28 |

The tests also cover these points:

- A dense brute-force scan, which is a different algorithm, finds the same crossings.
- At one minute either side of each ingress, the sign is the old one before and the new one after.
- The segments partition the window.
- Rahu and Ketu are always exactly opposite.
- Sade Sati and dhaiya stays match the Moon-relative houses and the ephemeris, and the periods recur every Saturn cycle.

One report takes about 56 ms in node, including the 100-year lifetime list, and about 31 ms without it.

## Open issues

1. The web layer does not call this yet. The worker (`packages/web/src/worker/engine.worker.ts`) has to call `a.transits(input, result.value)` and post the result to the page.
2. These periods are popular North Indian usage, not BPHS rules. No rule content, provenance or reading text exists for them yet.
3. The true-node option is not the default. The true node can turn forward for less than one grid step, so instead of relying on stations the search halves any step whose start lies within reach of a sign boundary, down to one minute. Opposite crossings less than 10 minutes apart are Moshier jitter of about 0.00001 degrees, and they are dropped as a pair. A test covers a real back-and-forth crossing in January 1960 (JD 2437058). A report with the true node takes about 110 ms, against about 51 ms with the mean node. Node stations are never reported.
4. When the natal Moon or lagna sign varies inside the birth-time window, `computeTransits` returns a `FACT_SEGMENTED` warning. The warning says that the houses and the Saturn periods assume the sign at the stated time.
5. Predict has no test of its own for the facade. The engine's `computeTransitsWith` test covers the same path.

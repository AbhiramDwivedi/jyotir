# BPHS group A: integration

`computeFacts` now computes the BPHS modules of group A (ADRs 0015-0020) for every chart. It segments them over the birth-time window in the same way as panchang and Shadbala. The predict facade exports the new facts, and the web report shows them in a new card called "Divisional charts and Jaimini". The engine version is 0.6.0 (ADR 0014, MINOR), because the facts gained new fields.

## What was added

`FullFacts.bphs` holds four segmented families. The code is `packages/engine/src/bphs-extensions.ts`. Each family is a `FactsExtension` (`uncertainty/extension.ts`).

| Family               | Value                | Contents                                                                                                                                          | Needs a birth time                  |
| -------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `bphs.shodashavarga` | `ShodashavargaValue` | The twelve vargas outside `Facts.vargas` as `VargaChart`s, Vimshopaka in all four schemes, and the shashtyamsha deity of each graha and the lagna | no (no lagna without one)           |
| `bphs.jaimini`       | `JaiminiValue`       | The seven-karaka chara karakas, the karakamsha, the arudha padas with AL and UL, and argala on the lagna                                          | no (no padas or argala without one) |
| `bphs.aprakasha`     | `AprakashaGrahas`    | Dhuma, Vyatipata, Parivesha, Indrachapa and Upaketu                                                                                               | no                                  |
| `bphs.birth`         | `BirthBphsValue`     | Bhava bala, the avasthas, ishta and kashta phala, the three special lagnas, Gulika and Mandi, and Ashtakavarga shodhana with its applications     | yes (absent otherwise)              |

`VargaId` and `vargaSign` now cover all sixteen vargas. `Margin.boundary` gained one kind per new division, and `BoundaryKind` gained `varga-sign`, `bphs-day`, `baladi` and `chara-karaka`. `Facts.vargas` still holds only D1, D7, D9 and D10 (`CoreVargaId`), so the review snapshots and the existing report are unchanged apart from the version and fingerprint lines.

The new scan fields carry a flag called `ownSegmentsOnly`. Their crossings split only their own family, not the elementary intervals that other families use for their representative instants. Without it, the frequent D60 and ghati crossings moved the representative instant of the existing chart segments, and continuous values such as longitudes and margins changed in `synthetic-a-window.json`. With the flag, the regenerated snapshots differ only in `engineVersion` and `fingerprint`.

The web report shows the sign of the lagna and each graha in all sixteen vargas, Vimshopaka totals and grades, the chara karakas with the karakamsha, AL and UL, and, with a birth time, bhava bala in rupas, the three special lagnas, Gulika and Mandi. The card shows the values at the stated instant and warns when they change within the window. It shows nothing about death, longevity or illness timing, and the avasthas, ishta and kashta are not displayed. The uncertainty panel no longer lists `varga-sign` and `bphs-day` events one by one. It gives their count instead, as it already did for `dasha-current`, because a lagna D60 sign lasts about two minutes.

## Inputs the integrator derives

The modules take their inputs as plain numbers. The integrator derives them from the chart as follows.

- The MC for bhava bala comes from `housesEx` at the representative instant.
- The ghatis since sunrise use the sunrise that starts the vara day (`varaSunrise`), so a birth before sunrise counts from the previous day's sunrise.
- The numeric ayanamsa for ishta phala comes from `ayanamsaExUt`.
- The Sun at sunrise for the special lagnas comes from `calcUt(Body.SUN)` at that sunrise (BPHS 5.3, 5.5 and 5.8).
- Sunset and the next sunrise come from `nextSunEvent`. They decide day or night for Gulika and Mandi and the birth period of bhava bala.
- The weekday for Gulika is `lmtWeekday` at the vara sunrise.
- Gulika and Mandi rise at an instant other than the birth, so they get an `ascendantAt` callback built on `housesEx`.
- The Jupiter fifth-house drop of Ashtakavarga shodhana applies to the grahas whose `dignity.state` is `enemy` or `debilitated`.
- The lagna rate for the varga margins is a central difference of `housesEx` at plus and minus one minute.

## Deferred, and why

- The shayanadi sub-state is not wired. It needs the first syllable of the native's name, and the engine has no input for it.
- `kakshyaTransit` is not wired. It needs transit longitudes, which belong to the transit report rather than to the birth facts.
- Bhava occupancy inside bhava bala uses Sripati bhava spans, not signs, so no scan field tracks it. It is taken at the representative instant.
- The degree test that picks the stronger co-lord of Scorpio or Aquarius for the arudha padas is not a scan field either. It is also taken at the representative instant.
- The aprakasha signs are not scan fields. The family splits only when the Sun changes sign, and the longitudes are taken at the representative instant.
- The chara karaka key is the degree order of the seven grahas. Ties to the arc second are not keyed, because such a tie lasts under two seconds.

## Unchecked citations in ADRs 0015-0020

- ADR 0018 takes the Mandi table from a secondary source. It uses the Kerala ghati rule as M. Ramakrishna Bhat reports it in "Fundamentals of Astrology", and nobody has checked the Kerala verse.
- ADR 0017 gives no source for the co-lord test order. BPHS 29.7 says to take the stronger lord and gives no test, so the order is the project's choice.
- ADR 0017 found no published worked example of the upapada by the BPHS rule. The UL test applies the two examples of BPHS 29.5.
- ADR 0016 found no verifiable published worked example for the avasthas. They are tested on cases built from the verses.
- ADR 0015 could not read Charak's printed tables for D24, D40, D45 and D60 cleanly. Those vargas are tested on cases taken from the verses.
- ADR 0019 chose the twilight span of one ghati, because BPHS 27.31 does not define it.

## Proposed change to docs/spec/contracts.ts

No spec agent exists, so this mirror diff is proposed here and not applied.

```diff
-export type VargaId = 'D1' | 'D7' | 'D9' | 'D10';
+export type VargaId =
+  | 'D1' | 'D2' | 'D3' | 'D4' | 'D7' | 'D9' | 'D10' | 'D12'
+  | 'D16' | 'D20' | 'D24' | 'D27' | 'D30' | 'D40' | 'D45' | 'D60';
@@ interface Margin
-  readonly boundary: 'sign' | 'nakshatra' | 'pada' | 'navamsa' | 'saptamsa' | 'dasamsa' | 'house';
+  readonly boundary:
+    | 'sign' | 'nakshatra' | 'pada' | 'navamsa' | 'saptamsa' | 'dasamsa' | 'house'
+    // the other shodashavarga divisions
+    | 'hora' | 'drekkana' | 'chaturthamsa' | 'dvadasamsa' | 'shodasamsa' | 'vimsamsa'
+    | 'siddhamsa' | 'bhamsa' | 'trimsamsa' | 'khavedamsa' | 'akshavedamsa' | 'shashtyamsa';
@@ type BoundaryKind
-  | 'shadbala-minimum';   // PlanetShadbala.meetsMinimum of a graha (M5)
+  | 'shadbala-minimum'    // PlanetShadbala.meetsMinimum of a graha (M5)
+  | 'varga-sign'          // a sign in one of the twelve vargas outside D1, D7, D9, D10
+  | 'bphs-day'            // ghati, special lagna sign, day/night or twilight of the vara day
+  | 'baladi'              // a graha's baladi avastha (6 deg bands)
+  | 'chara-karaka';       // the chara karaka order (BPHS 32)
```

`Facts.vargas` stays `Partial<Record<VargaId, ...>>` and is filled for D1, D7, D9 and D10 only. The other twelve vargas live in `FullFacts.bphs.shodashavarga`, which is an engine type outside the spec.

## Tests

- `packages/engine/test/bphs-wiring.test.ts` checks that `computeFacts` fills every family on a Delhi fixture with an exact time and leaves out the birth-time facts with an unknown time.
- `packages/engine/test/uncertainty.test.ts` gained oracle cases for the four new boundary kinds, so its property test also covers the new fields.
- `packages/web/src/components/report/bphs-section.test.tsx` renders the card for Nehru with and without a birth time.

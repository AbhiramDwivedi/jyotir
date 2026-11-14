# M6c: classical yogas

The predict package now detects a standalone list of classical yogas. The web report can show it later as "Yogas in your chart". Nothing in the web package changed.

## API

The facade `packages/predict/src/api.ts` exports these:

```ts
yogaReport(facts: FactsSource): Result<YogaReport>   // FullFacts satisfies FactsSource
detectYogas(view: FactsView): YogaFinding[]           // one time segment
YOGA_DEFINITIONS: readonly YogaDefinition[]
yogaDefinition(id: YogaId): YogaDefinition
```

`YogaReport` has three lists. `found` holds the yogas present over the whole possible birth-time range. `timeDependent` holds those present for part of it only. `checked` holds every definition with a status of `evaluated`, `partial` or `not-evaluated`. Each `YogaFinding` carries an id, a unique key, the English and Sanskrit names, the frame (lagna, Moon or Sun), the grahas, their houses counted from that frame, the lordships from the lagna for lord-based yogas, the satisfied clauses (`via`), a one-sentence meaning, a source and a `classical` or `popular` label.

`yogaReport` never fails. When the birth time is unknown, it skips every yoga counted from the lagna, evaluates neecha bhanga from the Moon only, and adds a `TIME_UNKNOWN` info diagnostic. When a yoga holds for only part of the time window, it adds a `FACT_SEGMENTED` warning.

The code is in `packages/predict/src/yogas/` (`types.ts`, `catalog.ts`, `detect.ts`, `index.ts`). The tests are in `packages/predict/test/yogas.test.ts`.

## Yogas, conditions and sources

All houses are whole-sign. Aspects are the engine's graha drishti (BPHS 26.3-4). "The five" means Mars, Mercury, Jupiter, Venus and Saturn.

| Id                                      | Condition implemented                                                                                                                                               | Source                | Label     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | --------- |
| ruchaka, bhadra, hamsa, malavya, shasha | Mars, Mercury, Jupiter, Venus or Saturn in its own or exaltation sign in house 1, 4, 7 or 10 from the lagna                                                         | BPHS ch. 75           | classical |
| *-from-moon                             | The same, counted from the Moon's sign                                                                                                                              | BPHS ch. 75, extended | popular   |
| gajakesari                              | Simple form only: Jupiter in house 1, 4, 7 or 10 from the Moon                                                                                                      | Phaladipika ch. 6     | classical |
| sunapha / anapha / durudhara            | One of the five in the 2nd from the Moon only / the 12th only / both                                                                                                | BPHS ch. 37           | classical |
| kemadruma                               | None of the five in the 2nd or 12th from the Moon or in the Moon's own sign                                                                                         | BPHS ch. 37           | classical |
| kemadruma-cancelled                     | Kemadruma, and one of the five in a kendra from the Moon                                                                                                            | common practice       | popular   |
| vesi / vasi / ubhayachari               | One of the five in the 2nd from the Sun only / the 12th only / both                                                                                                 | BPHS ch. 38           | classical |
| raja-yoga                               | A kendra lord (1, 4, 7, 10) and a different trikona lord (1, 5, 9) in one sign, in mutual aspect, or in each other's signs, unless either owns the 6th, 8th or 12th | BPHS 34.11-12, 34.15  | classical |
| yogakaraka                              | One graha owns a kendra (4, 7, 10) and a trikona (5, 9)                                                                                                             | BPHS 34.13            | classical |
| node-yogakaraka                         | Rahu or Ketu in a kendra joined with or aspected by a trikona lord, or in a trikona joined with or aspected by a kendra lord                                        | BPHS 34.17            | classical |
| dhana-yoga                              | A 2nd or 11th lord in the same sign as a different 5th or 9th lord                                                                                                  | BPHS 41.16            | classical |
| dhana-yoga-extended                     | A 2nd or 11th lord with a 1st, 5th or 9th lord by mutual aspect or exchange, or in one sign with the lagna lord                                                     | BPHS 41.16, extended  | popular   |
| maha / khala / dainya-parivartana       | Two grahas in each other's signs. Dainya if either sign is house 6, 8 or 12; otherwise khala if either is house 3; otherwise maha                                   | Phaladipika ch. 6     | classical |
| harsha / sarala / vimala                | The 6th / 8th / 12th lord in house 6, 8 or 12                                                                                                                       | Phaladipika ch. 6     | classical |
| neecha-bhanga                           | A graha in its debilitation sign, and the lord of that sign or of its exaltation sign in a kendra from the lagna or the Moon                                        | Phaladipika 7.26      | classical |
| neecha-bhanga-popular                   | A debilitated graha, and the graha exalted in that sign in a kendra from the lagna or the Moon, or the sign lord joining or aspecting it                            | common practice       | popular   |

## Choices where the texts differ

1. The raja yoga follows BPHS 34.11-12, which the repo already quotes in `docs/spec/functional-nature.md`. I implemented conjunction, mutual full aspect and sign exchange (each in the other's sign). The code reports each satisfied clause in `via`.
2. I applied BPHS 34.15 strictly. A pair gives no raja yoga when either lord also owns the 6th, 8th or 12th. This includes a lagna lord that owns the 8th (Aries and Libra lagnas). Many modern authors ignore 34.15, so this removes yogas that other software reports.
3. The yogakaraka counts on lordship alone. 34.13 says the planet is "especially" a yogakaraka when placed in a kendra or trikona. The finding notes the placement in `via` but does not require it.
4. Gajakesari uses the simple condition, Jupiter in a kendra from the Moon. The stricter BPHS variant, which also counts from the lagna and asks for a benefic aspect and no debilitation, combustion or enemy sign, is not implemented.
5. Sunapha, Anapha, Vesi and Vasi are exclusive. When both sides are occupied, only Durudhara or Ubhayachari is reported.
6. Kemadruma. The texts differ on what prevents it. Everyone agrees that a graha in the 2nd or 12th from the Moon does. Some texts also count a graha in the Moon's own sign. This code uses that reading: a graha other than the Sun, Rahu and Ketu in the Moon's sign prevents Kemadruma. Kemadruma cancellation has no verse I could cite with confidence, so it is labelled popular.
7. Harsha, Sarala and Vimala come from Phaladipika, which is a classical text but not BPHS. The project's labels are only `classical` and `popular`, so they are labelled `classical` with the Phaladipika source. This replaces the earlier popular label, which contradicted their meaning text.
8. For neecha bhanga, the Moon is not counted from itself. Otherwise every Mars in Cancer would be cancelled automatically, because its dispositor is the Moon. For Mercury in Pisces, the lord of its exaltation sign is Mercury itself, and the code applies the condition literally.
9. Debilitation and own and exaltation signs are sign-level and come from the engine's `EXALT` and `SIGN_LORDS` tables. Degree-based dignity is not used.
10. Rahu and Ketu take part only in the BPHS 34.17 node yogakaraka.
11. The lagna is both a kendra and a trikona, so the lagna lord paired with a kendra lord (the 7th lord, say) counts as a raja yoga, as in the verse's own wording. Two non-lagna kendra lords (4th, 7th, 10th) alone give no raja yoga.
12. Dhana yoga needs two different grahas. A single graha owning both a 2nd/11th and a 5th/9th house is not reported, because the verse describes two lords joining and one graha cannot join itself.
13. A yoga present in every time segment but with different details (houses, lordships or clauses, because the lagna changes) stays in `found` and carries `detailsVary: true`. Its other fields show the first segment's details.
14. Every finding's `source.locatorChecked` is exposed. A `false` value means the citation is unverified and a UI should say so.

## Citations that still need checking

Only BPHS 34.11-13, 34.15, 34.17 and 41.16 have been checked against the repo's e-text research, and those carry `locatorChecked: true`. The other locators are BPHS chapters 37, 38 and 75, Phaladipika chapter 6 and Phaladipika 7.26. I took them from memory of the standard translations and could not fetch the e-text, because the project's hook blocks GitHub. The brief gave chapters 38, 39, 41 and 42 for the Chandra, Surya, raja and dhana yogas. The repo's e-text has the dhana yogas in chapter 41, so the brief's numbers look one too high, and I used 37 and 38. The spec agent should confirm every unchecked locator before any of this text reaches users.

## Tests

`packages/predict/test/yogas.test.ts` has 48 tests. They use hand-built placements where the expected result follows from the textbook condition, including near-misses that must not trigger. They also use the Nehru review fixture, which the test comment works out by hand: Malavya in both frames, Sunapha, Ubhayachari, Mars as yogakaraka and Harsha, and nothing else. I broke two conditions on purpose, the 34.15 exclusion and the Moon-from-itself rule, and the tests caught both.

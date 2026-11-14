# BPHS group C: more classical yogas

The yoga list now includes 71 more definitions from BPHS, in five new groups. They reach the web report through the existing `yogaReport` and the yogas section. The decisions are in ADR 0027, and the readings of each verse are in ADRs 0024 to 0026.

## What was added

| Group           | Definitions | Source                                       | Module                 | ADR  |
| --------------- | ----------- | -------------------------------------------- | ---------------------- | ---- |
| `nabhasa`       | 32          | BPHS 35 (Ardhachandra from Brihat Jataka 12) | `nabhasa.ts`           | 0024 |
| `raja-extended` | 22          | BPHS 39-40                                   | `raja-extended.ts`     | 0025 |
| `adhi`          | 2           | BPHS 37.5, Phaladipika 6.42                  | `raja-extended.ts`     | 0025 |
| `pravrajya`     | 4           | BPHS 79                                      | `pravrajya-daridra.ts` | 0026 |
| `daridra`       | 11          | BPHS 42                                      | `pravrajya-daridra.ts` | 0026 |

The code is in `packages/predict/src/yogas/`. `types.ts` holds the widened `YogaId`, `YogaGroup` and `YogaSource` types, and the new optional `YogaDefinition.common` flag. `catalog.ts` registers the definitions after the M6c ones and sets `common` from `COMMON_COMBINATIONS`. `detect.ts` calls `detectRajaExtended`, `detectNabhasa`, `detectPravrajya` and `detectDaridra` after the M6c checks. The findings have the M6c shape, so `yogaReport` and the web needed no new types.

The web section (`packages/web/src/components/report/yogas-section.tsx`) now shows the yogas under a heading per group, in catalog order. The headings and notes are in `packages/web/src/i18n/en.json` under `yogas.group.*`, `yogas.groupNote.*` and `yogas.common.*`. Pravrajya and daridra carry a note that they describe leanings, not fixed outcomes. Findings of yogas marked common come last, under "Common combinations".

No version was bumped. Yogas are computed in `predict` and are not part of Facts, so the engine version and the fact fingerprints do not change. Their strings are not in `report.json`, so `contentVersion` does not change either. M6c set this precedent. The review snapshots do not render the yoga list, and regenerating them produced no diff.

## Overlap and common yogas

No entries were merged, because no two entries share both a condition and a verse. The overlaps are narrower rules with their own verse and result, and ADR 0027 item 2 lists them: 40.13 with maha parivartana, 40.15 and 39.36-38 with the 34.x raja yoga, 42.2-3 with dainya parivartana, and Gola with the main pravrajya yoga.

These yogas are marked common and shown last: raja 39.30-31, 39.33-34 and 39.41, daridra 42.8 and 42.9, and all seven sankhya nabhasa yogas. The threshold is about one chart in seven, from a sample of 3,000 random charts (ADR 0027). Raja 40.15 was flagged as broad but appeared in only 6% of the sample, so it is not marked.

On the review fixtures, group C adds these findings. Nehru has Damini. Indira Gandhi has Damini and one daridra 42.9. M. Gandhi has Pasha. Tagore has Pasha and raja 39.21. Tendulkar has Pasha, two raja 39.30-31 findings and the Moon-sign pravrajya yoga. The synthetic charts add between zero and five, and `synthetic-a-window` has nine time-dependent ones.

## Excluded

- **Arishta (BPHS 9-10)** is excluded entirely, with its cancellations. Its results are early death and longevity, which STYLE.md section 2 forbids (ADR 0026 item 1).
- **Raja yogas that need Jaimini karakas, arudha padas or special lagnas**: 39.3-11, 39.13, 39.16, 39.22-27, 39.29b, and 40.1 and 40.3-12. 39.12 and 39.24 need the hora, ghati and kala lagnas. 40.15's karaka half is left out (ADR 0025).
- **Raja yogas that need strength or degrees**: 39.15 (drekkana), 39.40 (birth near midday or midnight) and 39.42 (a strong Moon). 39.44-46 count exaltation only, without moolatrikona (ADR 0025).
- **Raja yogas too loose to report**: 39.21b and 39.31b, benefics in kendras with no count (ADR 0025).
- **Adhi yoga grades**: the grade by strength is not evaluated (ADR 0025 item 15).
- **Daridra and pravrajya verses outside D1 signs, lordship and drishti**: 42.10-11 and 79.8 need navamsa or drekkana lords. 42.13 and 79.10-13 are dasha results. 42.14-15 need the Jaimini karaka. 79.9 is planetary war (ADR 0026 item 9).
- **The wealth halves of 42.16-18**, where Mercury's or Saturn's aspect turns the second-house verses to wealth, are not reported (ADR 0026 item 8).
- No nabhasa yoga was excluded. Their meanings leave out the long-life, family-loss and named-illness clauses (ADR 0024, Content).

## Unchecked citations

Every BPHS locator in the three modules was read against the enjoylearningsanskrit.com e-text, and Phaladipika 6.42 against wisdomlib, so each of those carries `locatorChecked: true`. These remain unchecked:

1. Ardhachandra's condition, from Brihat Jataka chapter 12, is from memory. Its definition has `locatorChecked: false`, so the web shows "reference not yet verified" on it (ADR 0024 item 9).
2. The Varahamihira ranking of ashraya, dala and akriti yogas was not checked, so all three are reported side by side (ADR 0024 item 1).
3. Varahamihira's narrower form of Vapi was not checked or used (ADR 0024 item 8).
4. Saravali's form of Adhi yoga was not checked (ADR 0025 item 15).
5. Raman's "Three Hundred Important Combinations" was not available for the raja yogas, and no published example chart was checked (ADR 0025, Consequences; ADR 0024, Consequences).
6. ADR 0026 relies on Raman's "Three Hundred Important Combinations" (combinations 148-157) for the maraka-lord reading of BPHS 42 and for 42.4 and 42.8. ADR 0025 says that book was not available in this session, so treat those Raman locators as unchecked.
7. Brihat Jataka chapter 15 and Saravali are named as related pravrajya sources, but were not read (ADR 0026 item 2).

## Tests

`packages/predict/test/yogas.test.ts` has one wiring test: a hand-built Aries-lagna chart that yields a finding from each new group. The Nehru test now checks the M6c groups exactly, and Damini separately. The Rahu and Ketu test is limited to the M6c groups, because 39.17 and 42.4 count the nodes by their verses. `packages/web/src/components/report/yogas-section.test.tsx` has one test for the group headings and the common block. The module tests (`nabhasa.test.ts`, `raja-extended.test.ts`, `pravrajya-daridra.test.ts`) cover the conditions.

# BPHS group D: descriptive readings

The report now has a "Your placements" section. It gives what the classical texts say of each placement on its own: the panchang at birth, each planet in its sign, each planet in its house, each house ruler in its house and, for a woman's chart, the stri jataka readings of BPHS 80. The decisions on each module are in ADRs 0028 to 0032.

## What was added

| Module          | Entries                              | Source                                             | Code                | ADR  |
| --------------- | ------------------------------------ | -------------------------------------------------- | ------------------- | ---- |
| `panchangBirth` | 54 (16 tithis, 27 yogas, 11 karanas) | Jatakabharanam, tithiphala, yogaphala, karanaphala | `panchang-birth.ts` | 0032 |
| `grahaInSign`   | 84                                   | Brihat Jataka 17-18                                | `graha-in-sign.ts`  | 0029 |
| `grahaInHouse`  | 107 (no Moon in the 8th)             | Phaladipika 8; BPHS 18 for three 7th-house cases   | `graha-in-house.ts` | 0030 |
| `lordInHouse`   | 142 (no 7.3 or 8.8)                  | BPHS 24                                            | `lord-in-house.ts`  | 0028 |
| `striJataka`    | 19                                   | BPHS 80                                            | `stri-jataka.ts`    | 0031 |

The panchang readings come from Jatakabharanam because BPHS has no per-limb birth readings. Its chapters on the tithi, yoga and karana at birth (85 to 89) only prescribe shanti remedies. The code is in `packages/predict/src/descriptive/`. `types.ts` holds the one shared `DescriptiveEntry` and `DescriptiveSource` type, whose `text` is `'BPHS' | 'Brihat Jataka' | 'Phaladipika' | 'Jatakabharanam'`. `index.ts` exports `describeChart(facts, view, opts)`, which returns the readings grouped by module. The panchang module reads `facts.panchang` over the whole birth-time window, and the other four read the one segment in `view`.

The texts stay in `packages/predict/content/en/descriptive/<module>.json`, as flat maps of id to text. `content-registry.ts` turns each file into catalogue entries, so they load through `catalog(locale)` and `render()` like every other entry, and a translation adds one file per module. The content lint in `test/content.test.ts` now runs over them too.

`buildReport` adds `placements` to the `AssembledReport` (`placementsReport` in `report/build.ts`). It runs `describeChart` on every segment of the birth-time window and keeps only the readings every segment gives. When it drops any, the section says so (`label.placements.timeNote`). Without a birth time the house and house-ruler readings are absent, and the section says that they need the birth time. Each reading carries its placement in plain words ("Mars in your tenth house", "The ruler of your seventh house in your fourth house"), because the texts do not name it, and its verse in the technical layer. If any reading in the section mentions health, the section carries `label.careNote.health` once.

`renderReportText` prints the section after the popular block, with the verses behind a "Sources" chevron. The web shows it as its own card after the yogas section (`packages/web/src/components/report/placements-section.tsx`), with each verse in small type under its reading, as the yogas section shows its sources. It sits outside the impact-first readings, because its placement labels name houses and rulers on purpose. The page-wide line about medical, financial and legal decisions is unchanged.

## Stri jataka gating

`BirthInput` already carries an optional `gender` ('male', 'female' or 'unspecified'), and the web form already has a control for it, which defaults to "unspecified". No new field or control was needed. `describeChart` reads stri jataka only when `opts.gender` is `'female'`, and `buildReport` passes `ReportOptions.gender` through. For any other value, or none, the module is not run and the section has no stri jataka group. `test/descriptive.test.ts` checks both cases.

## Versions

The content version went from `en@0.4.1-r6` to `en@0.4.1-r7`, because the report gained new catalogue text and the descriptive texts joined the catalogue. The engine version did not change, because no computed engine value changed. The review facts snapshots now keep `panchang`, which `buildReport` reads, so each facts file gained that field. Their fingerprints did not change. The regenerated review outputs differ only in the new section and the content version line.

## Excluded and omitted material

Each module's ADR lists what it leaves out and why. In short, death, lifespan and widowhood are never rendered, and those clauses are dropped with nothing in their place. Body parts, named diseases and stigmatising verdicts are left out under STYLE.md. A spouse's health follows the STYLE.md rule for BPHS 18.2 and 18.5 and is read as strain in married life. Childlessness and late or no marriage are said plainly, in the hedged register.

This pass made these content changes, each recorded in its module's ADR.

- Graha-in-house texts no longer say "X here is read as <nouns>". They now say the placement "is linked with", "gives", "makes" or "points to" what the verse names.
- `graha-in-house.moon.8` and `lord-in-house.7.3` now have no entry, like `lord-in-house.8.8`. Phaladipika 8.7 speaks only of illness and lifespan. BPHS 24.75 speaks only of the loss of children, which is a child's death.
- Substitutes the verse does not support were deleted with nothing in their place. Examples are "conduct may need watching" (including `graha-in-sign.mars.cancer`), "stern in command", "a liking for company", the "fool" renderings and the "patience in married life" stand-ins for the spouse's character.
- Childlessness and late or no marriage are now said plainly, as "difficulty or delay in having children", "children may be few" and "marriage may come late or not at all".
- `lord-in-house.7.6` and `7.8` keep strain in married life, and their `omitted` notes cite the BPHS 18.2 and 18.5 rule.
- Plain renderings of the verse's own meaning were kept, such as imprisonment as restriction and "cruel" as a harsh streak. So were the renderings that a STYLE.md rule covers, such as separation as time apart.

Several of these calls rested on recall of the verse. The follow-up below checked them.

## Follow-up: conflict audit, verse check and ADR 0033

The content version is now `en@0.4.1-r8`. ADR 0033 makes the content version cover all predict-layer output, the yoga catalog and descriptive readings included. Group C's 71 yogas shipped without a bump, and group D's `r7` is taken to cover them. `docs/handoff/engine-version.md` states the rule.

**Conflict audit.** Each descriptive entry that speaks to a report domain now carries a domain code and a direction in `packages/predict/src/descriptive/domains.ts` (289 of 406 entries, `DescriptiveEntry.domains`). `describeChart` attaches them. When a reading's direction disagrees with that domain's state at the stated instant, `placementsReport` adds `label.placements.precedence` after it. The line says the overall reading for the domain weighs this placement with the rest of the chart and takes precedence. The text renderer prints it indented under the reading, and the web prints it in muted type under the reading (`data-testid="placement-precedence"`). No verdict changed. On the nine review fixtures, 14 readings disagree and carry 15 lines.

| Fixture     | Reading                      | Domain      | Verdict          |
| ----------- | ---------------------------- | ----------- | ---------------- |
| nehru       | Saturn in Leo                | personality | favourable side  |
| nehru       | Saturn in Leo                | children    | favourable side  |
| nehru       | Sun in the 5th               | children    | favourable side  |
| synthetic-a | Mars in the 12th             | marriage    | favourable side  |
| synthetic-a | ruler of the 1st in the 1st  | personality | challenging side |
| synthetic-a | ruler of the 2nd in the 8th  | marriage    | favourable side  |
| synthetic-a | ruler of the 5th in the 12th | children    | favourable side  |
| synthetic-b | Saturn in Gemini             | children    | favourable side  |
| synthetic-b | Sun in the 12th              | children    | favourable side  |
| synthetic-b | ruler of the 5th in the 12th | children    | favourable side  |
| tagore      | Saturn in Leo                | children    | favourable side  |
| tagore      | Sun in the 2nd               | education   | favourable side  |
| tagore      | Jupiter in the 5th           | children    | favourable side  |
| tagore      | Rahu in the 10th             | children    | favourable side  |
| tagore      | ruler of the 11th in the 6th | health      | favourable side  |

"Favourable side" means `favourable` or `leans-favourable`, and "challenging side" the mirror. The rule applied in every case is the same, because the descriptive modules evaluate no cancellations, so no named bhanga applies. Decision tables section 2 decides by precedence, not counting, and section 4 lets only the decision table combine evidence. A single placement read on its own is one input the table has already weighed, so the domain verdict wins. The spec does not cover descriptive readings, so ADR 0033 records the rule. The domain codes are editorial, from the English text, and a reader may want to review them.

**Proposed spec diff** (for the user to decide; there is no spec agent). Add to `docs/spec/decision-tables.md`, after section 4:

> ### 4.1 Descriptive readings against a domain verdict
>
> A descriptive reading (one placement read on its own, ADRs 0028 to 0032) is not a family and never changes a domain state. When its text points one way for a domain and the domain's state at the stated instant points the other way (`favourable` or `leans-favourable` against `challenging` or `leans-challenging`), the report says, right after the reading, that the domain reading takes precedence, because it weighs that placement with the rest of the chart. `mixed`, `insufficient` and `no-indication` never count as a disagreement.

**Verse check.** We checked BPHS 24.48, 24.75 and 24.88 against https://enjoylearningsanskrit.com/scriptures/parashara/chapter-24, whose numbering matches Santhanam's. We checked Phaladipika 8.4 and 8.32 against the English of Subrahmanya Sastri's 1950 second edition on archive.org (OCR text of item `Phaladeepika2ndEd.1950ByVSubrahmanyaSastri`), because the OCR garbles the Sanskrit.

- `lord-in-house.7.3` (24.75) reads _mṛtāpatyo … kadācij jāyate putrī yatnāt putro'pi jīvati_: children who die, sometimes a daughter, and a son who survives only with effort. Every clause is about a child's death or survival, so the entry stays removed.
- `lord-in-house.8.4` (24.88) has the mother's loss, no comfort from home and land, and betraying friends. The call stands.
- `lord-in-house.4.12` (24.48): "drive may come slowly" was a soft stand-in for _sadā ālasya_, constant idleness. It now says "you tend towards idleness".
- `graha-in-house.ketu.10` (8.32): "obstacles to the performance of good acts" is in the verse, so the clause removed in group D was restored ("though good works may meet obstacles"). "Impure" and "vile acts" stay out.
- `graha-in-house.sun.12` (8.4): the father, wealth and children clauses are all in the edition, and the call stands. The `omitted` note now says "without children", as the edition does.

All five keep `locatorChecked: true`, which is now backed by a check.

**Content changes.** Advice that no verse gives was rephrased as the verse's trait or dropped, in 17 `lord-in-house` entries, `graha-in-house.moon.1` and `panchang-birth.karana.kimstughna`. For example, "a quick temper may need care" now says "you may be quick to anger". ADRs 0028, 0030 and 0032 list them. Plain health tendencies ("your health may need some care") and the STYLE.md 18.2 and 18.5 strain in married life were kept. The regenerated review snapshots differ only in the precedence lines, these content changes and the version line.

`test/descriptive.test.ts` checks that every coded id is a catalogue entry, and that on Tagore's chart the ruler of the 11th in the 6th carries the health precedence line while the health verdict leans favourable.

## Tests

`packages/predict/test/descriptive.test.ts` has the two wiring tests. One checks that `describeChart` fills every module on the Indira Gandhi review chart, and the other that stri jataka is absent unless the chart is marked a woman's. `test/r2.test.ts` now leaves the placement labels out of its jargon check, and `test/semantic-health.test.ts` counts the care note once more when the placements section carries it. The module tests (`descriptive-*.test.ts`) cover the readings.

## Left for later

The graha-in-sign and panchang texts already name their placement ("With the Sun in Leo, ..."), so the label beside them repeats it. Trimming that opening from the texts is a content change left for a later pass.

# R1a handoff: pre-release fixes to the readings

Date: 2026-10-20. Branch `r1a/predict-fixes` from `origin/main` @1d53ab2. Scope: `packages/predict/**`, `docs/spec/provenance.schema.json`, `packages/web/src/components/readings/why.tsx` and its new test, this file. Source of the work list: the final editorial review of the built site (items B1, S1-S6, S8, S10, S11, S14, N5, N6). `pnpm verify` passes; `pnpm --filter @jyotir/web e2e` passes (24/24, Chromium). Review outputs regenerated (`pnpm --filter @jyotir/predict review`). Content version `en@0.3.0-r1a`.

## 0. Counts

| Item                      | Before (M3e) | After | New                                                                                                       |
| ------------------------- | ------------ | ----- | --------------------------------------------------------------------------------------------------------- |
| `packages/predict` vitest | 1661         | 1876  | `test/r1a.test.ts` (46), B1 block in `test/provenance.test.ts` (3 x 37 records + 4), content placeholders |
| `packages/web` vitest     | 101          | 110   | `components/readings/why.test.tsx` (9)                                                                    |
| `packages/web` e2e        | 24           | 24    | one assertion follows the new lower-rung label                                                            |
| Whole repo `pnpm test`    | 2111         | 2335  |                                                                                                           |

Sizes (`pnpm web:budget`): `/report` 185.0 KB initial JS (M3e 185.1 KB); worker chunk 58.7 KB (M3e 54.4 KB: the period reasons, bridge and summary code, and the larger glossary). The Why? records are now 38 reader chunks generated from `provenance-reader/`; `grep` of `packages/web/out/` finds no `"interpretation"`, and none of "kills the husband", "several wives", "fear of death" or "long-lived".

**Tests that fail before.** The new tests were run against `origin/main` @1d53ab2 in a scratch worktree, with two no-op shims (`functionalClass`, `functionalRule`) so `r1a.test.ts` loads: **49 of the 55 tests in `r1a.test.ts` and `why.test.tsx` fail there**. `provenance.test.ts` fails to collect there (no `provenance-reader/`). Six S8 tests pass before. They guard catalogue entries that already used the gender select correctly, and the rendered sweep. The S8 defect was in the reader notes, and the notes test fails before.

## 1. Item table

| #   | Item                                                | Fix                                                                                                                                                                                                                                                                                                                  | Proving test                                                                                                 | Commit               |
| --- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------- |
| B1  | Out-of-policy verse text in Why?                    | `translationShownEn` (only the clause the rule uses) + `omitted: true` per source; reader subset in `provenance-reader/`, which `loadProvenance` loads, so full translations never reach the web; `why.tsx` shows the clause and "(The rest of the verse is not used here.)"; sensitive lint on shown text and notes | `why.test.tsx` (9); `provenance.test.ts` "what the Why? panel shows (R1a B1)"                                | `748613b`            |
| N6  | "One promise of the verse is left out on principle" | removed; the omission line covers it                                                                                                                                                                                                                                                                                 | `provenance.test.ts` hint lint (`on principle`, `left out`)                                                  | `748613b`            |
| S1  | Weak period rulers read "more supported"            | strength lean for every ruler (debilitated, enemy, combust); natural malefic (not a node) in the 7th leans against; the line names its reasons for and against                                                                                                                                                       | `r1a.test.ts` S1 (Tendulkar Mercury, Delhi 1974 Saturn, sweep)                                               | `d1d3936`            |
| S2  | Stock lordship reasons                              | actual houses ("Mars, ruler of your third and eighth houses"); the functional rule for the lagna (kendradhipati, trishadaya, 8th lord, ...); a lagna lord is never a functional malefic (Taurus Venus: mixed)                                                                                                        | `r1a.test.ts` S2 (all 12 lagnas against `docs/spec/functional-nature.json`, Tendulkar Jupiter, Taurus Venus) | `d1d3936`            |
| S6  | Combust Venus opens BPHS 32.34                      | a period line's locator is the first verse it cites, from the timing rule whose record holds it (`TimingRule.cites`)                                                                                                                                                                                                 | `r1a.test.ts` S6; `report.test.ts` locator test                                                              | `d1d3936`            |
| N5  | Periods assume the reader is unmarried              | "care in marriage matters", "No periods for marriage matters ..."                                                                                                                                                                                                                                                    | `r1a.test.ts` N5                                                                                             | `d1d3936`            |
| S3  | Summaries citing findings not shown                 | clauses built from the deciding lines shown (`shownInputs`); the karakas named by planet unless both agree                                                                                                                                                                                                           | `r1a.test.ts` S3 (Tendulkar; every part over every chart)                                                    | `7e746ce`            |
| S4  | Adjacent contradictions                             | bridging clause on the waning-Moon / Mercury-in-malefic-company line; 12.5 line no longer calls such a Mercury "a natural benefic"; combust or debilitated benefic cancelling mangal dosha named                                                                                                                     | `r1a.test.ts` S4                                                                                             | `7e746ce`            |
| S5  | Dignity wording                                     | BJ 20.11 grades checked against GRETIL `brhajj_u.htm` (full, three-quarters, half; little, none); moolatrikona in a varga reads as own sign; a 7th lord in its own house is not also listed as a benefic occupant                                                                                                    | `r1a.test.ts` S5                                                                                             | `7e746ce`            |
| S10 | Labels                                              | "Already outweighed by the finding above."; "Depends on your exact birth time" + `FamilyReport.stateNote`                                                                                                                                                                                                            | `r1a.test.ts` S10; `review.test.ts` S1 and M3e item 3 updated                                                | `7e746ce`            |
| S11 | Boilerplate                                         | BPHS 11.14 / 12.1 stock sentence removed; Varahamihira's grading said in full once per report; functional rule once per ruler per Periods section; alternative findings differing only in the planet said once                                                                                                       | `r1a.test.ts` S11; `review.test.ts` S2 updated                                                               | `7e746ce`, `d1d3936` |
| S8  | Gendered notes                                      | notes say "spouse"; every gendered catalogue entry rendered in all three genders                                                                                                                                                                                                                                     | `r1a.test.ts` S8                                                                                             | `748613b`, `161c85b` |
| S14 | Glossary                                            | mangal dosha, Rahu and Ketu, nakshatra, retrograde (vakri), dignity, waxing/waning (shukla/krishna paksha); one entry per numbered house; Sanskrit/Hindi field Sanskrit or Hindi only                                                                                                                                | `r1a.test.ts` S14; `review.test.ts` M3e item 6 updated                                                       | `161c85b`            |
| -   | Review outputs                                      | regenerated                                                                                                                                                                                                                                                                                                          | -                                                                                                            | `2b82ed0`            |

## 2. Each item, before and after

### B1 Why? panel

- `scripts/provenance/verses.mjs` `SHOWN` (verse level) and `records.mjs` `shown` (record level, used for BPHS 12.1, which holds two rules) give the shown clause. `gen-provenance.mjs` writes `translationShownEn`/`omitted` into each record and the reader subset (`rule`, per source `text`, `locator`, `verseSa`, `translationShownEn`, `omitted`; `noteEn`, `popularTradition`, `review.status`) into `provenance-reader/<rule>.json`, the M0b example included (its shown clause comes from `verses.mjs`, the example itself is unchanged). `--check` covers both directories.
- Schema: `translationShownEn` (string) and `omitted` (const true) are optional, with `dependentRequired: omitted -> translationShownEn`. They are optional only so that the spec example (owned by the spec agent) stays valid. The predict test requires them on every generated record. `validate_provenance.py` still passes.
- `api.ts`: `ProvenanceSource` is `{ text, locator, verseSa, translationShownEn, omitted? }`, and `ProvenanceRecord` has no `interpretation`. New `PROVENANCE_OMITTED_EN`. `loadProvenance` imports `../provenance-reader/`.

| Verse         | Before (shown)                                                                                                      | After (shown)                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| BPHS 80.47    | "… without the aspect or company of a benefic, [the girl] kills the husband, no doubt."                             | "With Mars in the lagna, the 12th, the 4th, the 7th or the 8th, and without the aspect or company of a benefic, … (The rest of the verse is not used here.)" |
| BPHS 48.5     | "… trouble concerning the wife and fear of death; in the period of the 8th lord, fear of death and loss of wealth." | "In the ripening [period] of the 7th lord, trouble concerning the wife … (The rest …)"                                                                       |
| BPHS 18.5     | "… his wife too is sickly, and the man may have several wives."                                                     | "When the lord of the 7th is in debilitation, in an enemy’s house, or set (combust), or without strength, … (The rest …)"                                    |
| BPHS 18.2     | "… makes the wife sickly; …"                                                                                        | "The lord of the 7th placed in the 12th, 6th or 8th, unless in its own sign, or likewise unless in exaltation and the like, … (The rest …)"                  |
| BPHS 48.18-20 | "… [so too] of those in the maraka places or joined with maraka lords; …"                                           | the 3rd/6th/11th and 8th clauses and the closing line only, `omitted`                                                                                        |
| BPHS 12.5     | "… is long-lived, wealthy, intelligent and dear to the king."                                                       | "… is wealthy, intelligent and dear to the king. (The rest …)"                                                                                               |
| BPHS 12.3     | "… the person has no bodily happiness."                                                                             | the condition only, "… (The rest …)"                                                                                                                         |

Notes: "The verse is quoted for its definition only; what it says of the husband is not taken up here." (popular mangal), "Where the verse speaks of harm to the wife, …" (18.16 records), "Where the verses speak of harsher outcomes, …" (48 record) and "One promise of the verse is left out on principle; …" (12.5, N6) are gone. "Parashara says the wife is also read …" is now "the spouse".

Lint (`test/provenance.test.ts`): `sensitiveProblems` bans death/die/dead/kill/widow/longevity/long-lived/lifespan/fatal/maraka/destroy, "sickly", "several/many wives", "fear of", "no bodily happiness". For notes it also bans the hint phrases ("what it says of the husband", "harm to the wife", "harsher outcomes", "on principle", "left out") and "wife"/"husband". It checks every reader file, checks that a shown clause clearly shorter than the verse is flagged `omitted`, and has a self-test on the review's quotes.

### S1, S2, S6, N5 Periods (`src/timing/marriage.ts`, `report.json` `timing.marriage.*`)

New leans: (e) strength for every ruler (BPHS 18.5 for the 7th lord, 60.1 for Venus, BJ 20.11 otherwise); (f) a natural malefic other than the nodes in the 7th (18.16; the nodes give the results of the house they occupy, 34.16). `functionalClass` never returns `malefic` for a lagna lord (lean 0, "mixed by rulership"). `functionalRule` names the rule from the houses ruled and the spec's class. `TimingReading` gains `functionalRule`, `ruledHouses`, `joinedHouses`, `weak` (replaces `weakKaraka`), `reasons {for, against}` and `evenBenefic`.

Before (Tendulkar, Mercury AD 2033-2036):

> … read as more supported. Mercury sits in your seventh house; it is a functional benefic for your rising sign: it rules good houses whatever its nature.

After:

> … read as both supported and asking more patience. Mercury sits in your seventh house. For your rising sign it is a functional benefic: it rules your lagna and your tenth house, and Parashara counts the lagna as especially good. In its favour: its role as a functional benefic and its place in your seventh house, a kendra. Against it: its debilitation, which Varahamihira grades as giving none of its good (Brihat Jataka 20.11).

Before (Delhi 1974-12-03 09:18, synthetic-b, Saturn AD): "… read as more supported. Saturn sits in your seventh house; it is neither benefic nor malefic by rulership for your rising sign." After: "… read as both supported and asking more patience. … In its favour: its place in your seventh house, a kendra. Against it: a natural malefic in your seventh house, which the texts read as strain in marriage matters."

Before (Tendulkar Jupiter): "it is a functional malefic for your rising sign: it rules difficult houses whatever its nature. It shares a sign with Mars, ruler of your third, sixth or eleventh house, …". After: "For your rising sign it is a functional malefic: a natural benefic, it rules angles, your fourth and seventh houses, and Parashara says a benefic ruling an angle does not give good results. In its favour: its place in your fifth house, a trikona. Against it: its role as a functional malefic; the company of Mars, ruler of your third and eighth houses; and its debilitation, which Parashara counts as a weakness of the seventh lord (BPHS 18.5)."

S6: Tendulkar's combust-Venus lines: locator `BPHS 32.34` before, `BPHS 60.1` after, rule `marriage.karaka.dasha-of-venus@1`. The 7th-lord timing record gains BPHS 18.5, 18.16 and BJ 20.11 as sources; the Venus record gains BJ 20.11.

### S3 Summaries

Before (Tendulkar): "The two karakas (the Sun and the Moon) speak well of your constitution; …". Only the Sun had a finding. After: "The Sun (karaka of the self) speaks well of your constitution; your lagna lord is under strain; your lagna pulls both ways." `shownInputs` reads the shown `counted` lines per part. The table's inputs are used only when no line is shown at all.

### S4 Bridging

Nehru, before: "The Moon occupies your lagna; the Moon, waning at your birth, counts as a malefic here (BPHS 3.11). Parashara reads …". After: "… counts as a malefic here (BPHS 3.11), though, as lord of your lagna in its own sign, it also counts in favour. Parashara reads …". Synthetic-b popular block, added: "The rule asks only for a benefic's company or aspect, so this holds though Venus is combust."

### S5 Dignity

BJ 20.11 in GRETIL (`brhajj_u.htm` line 1322-1324, re-fetched 2026-10-20): "ucca-trikoṇa-sva-suhṛc-chatru-nīca-gṛha-arkagaiḥ / śubhaṃ sampūrṇa-pādona-dala-pāda-alpa-niṣphalam". That gives exaltation complete, moolatrikona three-quarters, own sign half, a friend's sign a quarter, an enemy's sign little, and debilitation or combustion nothing. Before: "Varahamihira grades a planet so placed as giving much of its good" for own sign. After: "… giving half of its good", "three-quarters of its good" for moolatrikona, "its full good" for exaltation; "giving little" / "giving none" for an enemy's sign / debilitation. Indira Gandhi before: "is in its moolatrikona in your navamsa"; after: "is in its own sign in your navamsa". M. Gandhi D9 seventh house before: three Venus lines (benefic occupant, lord in its own house, then the lord's own sign under the next heading). After: the occupant line is dropped, and the lord's own-house line and the lord's dignity remain, one per heading.

### S10 Labels

"Counted for less: a stronger finding above settles this group" -> "Already outweighed by the finding above." Family label before: "Favourable, or challenging or no deciding finding, depending on your exact birth time". After: "Depends on your exact birth time", with `stateNote` "At the time you gave: favourable. At another time within your birth-time range: challenging or no deciding finding."

### S11 Boilerplate

MAR-99 / PER-99 lose "Parashara weighs each factor on its own (BPHS 11.14): expect support where …". The `-99` length floor in `content.test.ts` drops from 40 to 25 words. The second and later BJ 20.11 grading lines read "By the same grading of Varahamihira, it gives half of its good (Brihat Jataka 20.11)". Synthetic-a-window D9 before: five separate "At another time …, the Sun / Rahu / Mars / Saturn / Ketu occupies …" lines. After: "At another time within your birth-time range, the Sun, Rahu, Mars, Saturn or Ketu occupies the seventh house of your navamsa. …" (`FindingLine.alternatives`).

### S8, S14

Gender: `textFor` walks every ICU branch reachable for each gender. "other" may not reach "wife"/"husband", "male" may not reach "husband", and "female" may not reach "wife". Glossary: new entries listed in the table. `glossary.house` now marks nothing (match `[]`, still listed on /about). `glossary.house-1` … `house-12` mark "<ordinal> house" ("The seventh house governs marriage and partnership, and dealings with others."; the eighth names no longevity). Sanskrit fields: functional "kendradhipati dosha (केन्द्राधिपति दोष), yogakaraka (योगकारक)"; friend-enemy and BPHS gain Devanagari.

## 3. Decisions worth checking

1. **Strength and the malefic occupant change period directions.** Many periods that read "more supported" now read "both supported and asking more patience". One independent fixture (`fixtures/v3/rules-independent2/marriage.bhava.dasha-of-7th-lord-or-occupant.json` positive-1, Mars debilitated in Capricorn) now expects `mixed`, and its `derivedFrom` says why. The nodes are exempt from the malefic-occupant lean, so fixture positive-2 (Rahu in the 7th) still expects `supports`.
2. **Taurus Venus** (and the other non-benefic lagna lords: Gemini Mercury, Libra Venus, Scorpio Mars, Sagittarius Jupiter) lean 0 in periods. Taurus Venus was -1 before.
3. **Shown clauses ending in "…"** (12.3, 18.2, 18.5, 18.16, 80.47) give the condition only, because the verse's result is out of policy. The omission line says the rest is not used, although the rule does use the direction of the result.
4. **"Parashara counts the lagna as especially good"** and the other functional rule phrases carry no verse number (the intro cites BPHS 34.2), so a period's Why? opens the verse its reasons cite (18.5, 60.1, BJ 20.11, 48.5).
5. **The 7th lord in its own house** drops the benefic-occupant line in the report only; the family verdict data still holds both matches (same rung, same direction, so the state is unchanged).

## 4. Outside the stated scope (please review)

- `packages/web/src/components/readings/readings.test.tsx` (two assertions) and `packages/web/e2e/readings.spec.ts` (one assertion) check predict's wording. They now expect "Already outweighed by the finding above" and "No periods for marriage matters are read without". This was needed to keep `pnpm verify` and e2e green; it changes strings only. No other session or branch was reachable to coordinate with.
- `fixtures/v3/rules-independent2/...dasha-of-7th-lord-or-occupant.json`: one expectation (see 3.1).

## 5. For the web agent

- `FamilyReport.stateNote` (S10): when set, `stateLabel` is "Depends on your exact birth time" and the note gives the alternatives. The web's family header should show it under the label; `renderReportText` does.
- `ProvenanceRecord` lost `interpretation` and `uncertainReadings`, and `ProvenanceSource.translationEn` became `translationShownEn` (+ `omitted`); `why.tsx` is updated.
- `glossary.house` marks nothing now; the numbered-house entries do.

## 6. Open issues

- `buildReport` without `asOf` still warns (`INVALID_INPUT`).
- The spec example (`docs/spec/examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json`) has no `translationShownEn`; its reader file takes the shown clause from `verses.mjs`. The spec agent may add it to the example (the predict test requires the copy to equal the example).
- `noteEn` and `translationShownEn` exist in English only.

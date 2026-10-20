# M3e handoff: reader-facing polish in predict before the first public release

Date: 2026-10-20. Branch `m3e/reader-polish` from `origin/main` @6d40098. Scope: `packages/predict/**`, the matching small changes in `packages/web/**` where the web consumes a changed shape, the provenance schema and its spec example (`docs/spec/`), this file. Source of the work list: `docs/handoff/M4b.md` section 7, items 1-6. `pnpm verify` passes; `pnpm --filter @jyotir/web e2e` passes (24 tests). Review outputs regenerated (`pnpm --filter @jyotir/predict review`).

## 0. Counts

| Item                      | Before | After | New                                                                                                                  |
| ------------------------- | ------ | ----- | -------------------------------------------------------------------------------------------------------------------- |
| `packages/predict` vitest | 1571   | 1661  | noteEn and translation lint (2 x 37 records + 1), n/a labels (3), timing (1), absent popular (1), glossary terms (3) |
| `packages/web` vitest     | 99     | 101   | popular block text; `segmentsOf` replaces the `markTerms` test                                                       |
| `packages/web` e2e        | 23     | 24    | a period line's Why? opens to Devanagari                                                                             |
| Whole repo `pnpm test`    | 2020   | 2111  |                                                                                                                      |

Sizes (`pnpm web:budget`): `/report` 185.1 KB initial JS (M4b 185.5 KB), worker chunk 54.4 KB (M4b 53.6 KB: the term marking now runs in the worker, where the patterns already were). All pages within the 250 KB gate.

## 1. Item table

| #   | M4b section 7 issue                            | Fix                                                                                                                                                                                                    | Commit    |
| --- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| 1   | `interpretation` is not reader text            | `noteEn` per provenance record (schema-required), generated from `records.mjs`; Why? shows it instead of `interpretation` and the uncertain-reading notes; lint over every `noteEn`                    | `2299e94` |
| 2   | Translations use "the native"                  | BPHS 12.3, 12.5, 18.4 reworded; process asides removed from the 11.8 and 80.47 translations; STYLE.md section 2 says translations and notes follow the voice rules; lint on `translationEn`            | `2299e94` |
| 3   | 'n/a' family state renders as "Silent"         | `label.state` gains `na` "No deciding finding" and `countedelsewhere` "Counted elsewhere" (n/a with a counted-under line or a note); `other` is "No deciding finding"                                  | `cb54d70` |
| 4   | `TimingLine` has no locator                    | `TimingLine.ruleKey` and `.locator`; the web Periods list shows a Why? per period                                                                                                                      | `d716c5a` |
| 5   | No catalogue text for an absent popular mangal | `popular.mangal.absent` (with a variant when the lagna is not known); `PopularBlock.text` is always set; the web's `readings.popularAbsent` is gone                                                    | `8f4dfb4` |
| 6   | Glossary patterns broad; web re-runs them      | `Text.terms` (id + offsets) at each term's first use per part of the report; `AssembledReport.glossary` is their union; narrower house, lord and BPHS patterns; the web splits text at predict's terms | `bd0ea66` |
| -   | Review outputs                                 | regenerated                                                                                                                                                                                            | `5135214` |

## 2. Each item, before and after

### 2.1 Reader's note (`noteEn`)

`scripts/provenance/records.mjs` carries `noteEn` beside `interpretation` for each of the 36 generated records; `gen-provenance.mjs` writes it after `interpretation`. The hand-edited M0b example (`marriage.bhavesh.7th-lord-own-or-exalted@1`) and its spec copy `docs/spec/examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json` got one by hand (they stay identical, as the test requires). `docs/spec/provenance.schema.json`: `noteEn` required, non-empty string; `docs/spec/provenance.md` field table row; `docs/spec/tools/validate_provenance.py` has two new negative cases (no `noteEn`, empty `noteEn`; "twenty negative cases" now).

Before (Why? on `marriage.bhavesh.7th-lord-with-benefic@1`, "How the verse becomes a rule:"):

> Aspect-rung 'supports' when the 7th lord shares a sign with a natural benefic or receives a benefic's graha drishti, and is strong (18.4 …). Strength (bala) is not computed before M5; until then 'strong' is satisfied only by own sign, moolatrikona or exaltation (decision-tables.md OQ-DT-5). Malefic and benefic per BPHS 3.11 (FactsView.nature) … (krishna paksha, profile north-indian@1) …

plus "Uncertain readings of the verse: … The rule reads it as a further condition (decision-tables.md OQ-DT-5)".

After ("Our note:"):

> The verse can be read two ways: the lord joined or aspected by benefics, or else strong; or joined or aspected by benefics and also strong. We follow the second reading, and since planetary strength is not yet weighed, we count the lord as strong only in its own sign, moolatrikona or exaltation.

Other examples: vargottama ("… We do not count it in favour when the planet is debilitated or in an enemy's sign in the birth chart, because that would contradict the weakness already counted; this is our choice and is open to review."), the 18.18 yoga ("The verse does not say whether the twelfth is counted from the lagna or from the seventh house; we count it from the lagna."), the popular mangal record ("The verse is quoted for its definition only; what it says of the husband is not taken up here.").

Web: `ProvenanceRecord.noteEn` in `src/api.ts`; `why.tsx` shows "Our note:" (`data-testid="why-note"`) and no longer shows `interpretation` or the `uncertainReadings` list (both are developer text with OQ ids and file names; each uncertain reading a reader needs is now said in the note). i18n: `why.interpretation` and `why.uncertain` replaced by `why.note`.

Lint (`test/provenance.test.ts`, "reader text of the Why? panel"): every `noteEn` has one to three sentences, passes `lintProblems` (STYLE section 4), and has none of the process terms FactsView, profile, rung, match, OQ-, decision-tables, engine, a file name (`*.md|ts|mjs|json|py`), frame, D1/D9/D10, varga, exceptionOf/overriddenBy, base fact, fixture, schema, handoff, "plan section"/"section N", "finding F…", milestone ids, `@<n>`, computed/algorithm/software/code. A self-test proves the list catches the M4b examples.

### 2.2 Translations

| Verse      | Before                                                       | After                                                      |
| ---------- | ------------------------------------------------------------ | ---------------------------------------------------------- |
| BPHS 12.3  | "… the native has no bodily happiness."                      | "… the person has no bodily happiness."                    |
| BPHS 12.5  | "… the native is long-lived, wealthy, …"                     | "… one born with this placement is long-lived, wealthy, …" |
| BPHS 18.4  | "… then the native is wealthy, honoured, …"                  | "… then the person is wealthy, honoured, …"                |
| BPHS 11.8  | "… (Only the marriage sense is used; plan section 2.)"       | aside removed (the record's note says what is used)        |
| BPHS 80.47 | "… (Translated literally for the record; … plan section 2.)" | aside removed; the popular record's note covers it         |

STYLE.md section 2 gains a bullet: translations and notes follow the same voice rules. The lint bans "the native" and the process terms in every `translationEn`.

### 2.3 Family state 'n/a'

`report.json` `label.state`: `… na {No deciding finding} countedelsewhere {Counted elsewhere} other {No deciding finding}}`. `build.ts` `familyReport` passes `countedelsewhere` when the state is `n/a` and the family has a counted-under line (same graha or vargottama) or a note.

| Chart (review output)             | Before                                  | After                                                |
| --------------------------------- | --------------------------------------- | ---------------------------------------------------- |
| Nehru, Sun and Moon, birth chart  | `Silent`                                | `Counted elsewhere`                                  |
| M. Gandhi, Venus in the navamsa   | `Silent`                                | `Counted elsewhere` (vargottama)                     |
| synthetic-a-window, 7th from Moon | `Silent, or favourable, depending on …` | `No deciding finding, or favourable, depending on …` |

Tests (`review.test.ts`): every n/a family over the review charts reads one of the two labels by the rule above and no label says "Silent"; Nehru's Sun and Moon is "Counted elsewhere"; Nehru's seventh house (no finding at all) is "No deciding finding".

### 2.4 Why? for periods

`TimingLine.ruleKey` is the period's first rule id (`marriage.bhava.dasha-of-7th-lord-or-occupant@1` when the lord owns or occupies the 7th, else `marriage.karaka.dasha-of-venus@1`); `TimingLine.locator` is that timing rule's `provenanceRef.locator` (BPHS 48.1 or 32.34). Nehru's first period: `marriage.bhava.dasha-of-7th-lord-or-occupant@1 | BPHS 48.1 (etext:sanskrit/raw_etexts@1ee0342b)`. The web renders `<Why ruleKey locator />` under each period's reason; the source line reads "Parashara, BPHS 48.1". Tests: `report.test.ts` (ruleKey and locator per period, never in the reader text), `readings.test.tsx` (every period has a source line), e2e `a period line has a Why? that opens to the verse in Devanagari`.

### 2.5 Absent popular mangal

New entry `popular.mangal.absent`:

- lagna known: "Mars is not in the first, fourth, seventh, eighth or twelfth house counted from your lagna, your Moon or Venus, so neither Parashara's classical rule (BPHS 80.47) nor the popular reckoning finds mangal dosha in your chart."
- lagna unknown: "Mars is not in the first, fourth, seventh, eighth or twelfth house counted from your Moon or Venus, so the popular reckoning does not find mangal dosha in your chart. Parashara counts from the lagna only, which needs the birth time (BPHS 80.47)."

`popularText` now always returns a Text, `PopularBlock.text` is required, and `renderReportText` always prints the block (the synthetic-c and tendulkar review outputs gained it). Web: `readings.popularAbsent` removed; the block shows predict's text (`data-testid="popular-text"`). The compatibility page's own `mangal.popularAbsent` is a different view (the pair's mangal match) and is unchanged. Tests: `review.test.ts` over the 240-chart sweep (every absent block is the catalogue line, the right variant, lint-clean), `content.test.ts` (entry exists, placeholders), `readings.test.tsx`.

### 2.6 Glossary terms from predict

- `Text.terms?: TermUse[]` (`{ id, start, end }`), set by `buildReport` on every text a reader sees: per domain in reading order (time note, summary, merge note, time-needed note, then each family's deciding lines, notes, and "More detail" lines), the periods (intro, no-period line, each line and reason), the popular block. A term is marked at its first use in that part; within a text the earliest occurrence wins, and of two starting together the longer one, so "lord of your seventh house" is one term rather than "seventh house" inside it. `content.ts termUses` does the marking; `glossaryIdsIn` is gone.
- `AssembledReport.glossary` is the union of the marked ids, in glossary order.
- The family reading order (`isLowerLine`, `familyLineOrder`) moved from the web into `src/report/order.ts` (types only) and is exported from `api.ts`; the web's `familyLines` delegates to it, so both sides use one order.
- Narrower patterns: house `\b(first|…|twelfth) house\b` (was `\bhouses?\b`); lord `\blord of (your|the|its) (<ordinal> )?house\b`, `\blagna lord\b`, `\b<ordinal> lord\b` (was `\blord\b`); BPHS `\bBPHS\b` (was also `\bParashara\b`).
- Web: `segmentsOf(text, glossary)` splits a Text at its terms; `markTerms` and the per-card pattern passes are gone.

Example, Nehru's marriage summary: `terms = [lord 82-108 "lord of your seventh house", navamsa 118-125, bphs 185-189]` (before, the web underlined "lord" alone).

Report glossary lists are the same length on the review charts (15-18 entries; the terms do occur), but each text now carries exact positions and the web runs no patterns. Tests (`review.test.ts`, over the review charts and 60 sweep charts): each marked span matches its entry's pattern in full, each id is marked once per part, no earlier text of the part has a free occurrence, every reader text carries `terms`, `glossary` equals the union; pattern checks for house, lord and BPHS. Web: `readings-model.test.ts` tests `segmentsOf`.

## 3. Decisions worth checking

1. **Uncertain readings are no longer shown in Why?.** They are developer notes ("decision-tables.md OQ-DT-5", "plan section 2"); each record's note now says in plain words what a reader needs (18.4's two readings, 12.1's alternatives, 18.18's counting point). The field stays in the records.
2. **The 80.47 translation still says "kills the husband"** in the popular block's Why?, as M4b had it; only the process aside went. The note says the verse is quoted for its definition only. A reviewer may prefer to show 80.47 in Sanskrit only there.
3. **12.5's "long-lived" stays in its translation** (fidelity); the note says one promise of the verse is left out on principle. The death and longevity lint is not applied to translations.
4. **Counted elsewhere** also applies when a family's lines were replaced by a note (the Moon ruling its own sign); that case does not occur in the review outputs.
5. **Marking order equals display order.** If the web changes its display order, it should keep using `familyLineOrder` or the first underline can land after an unmarked use.

## 4. Open issues

- `buildReport` without `asOf` still pushes an `INVALID_INPUT` warning (M4b section 7 item 7, not in scope).
- `noteEn` exists only in English; a second locale needs `note<Locale>` or a per-locale note table.

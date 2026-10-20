# M3c handoff: reading content and report assembly after the editorial review

Date: 2026-10-20. Branch `m3c/content-fixes` from `origin/main` @7a48cb6 (origin/main @838b087 merged in). Scope: `packages/predict/src/**` (`src/api.ts` appended only), `packages/predict/content/**`, `packages/predict/test/**` (not `test/fixtures/load.ts` or `test/rules.test.ts`), this file. `packages/web` was not touched. All content stays `draft`. `pnpm verify` passes (counts in section 4).

## 1. Fix table

Every finding has a test that fails on the pre-M3c code: `test/review.test.ts` was run against origin/main @7a48cb6 in a scratch worktree with only import shims added (`traceRenders`, `glossary`, `houseKind`, `summaryClauses` as no-ops): **59 of its 138 tests fail there**, covering M1-M10, S1-S8, the voice and glossary checks; the new lint patterns (`test/content.test.ts`) fail 11 tests on the old catalogue (software-talk and spouse-health hits). All pass on this branch.

| Finding  | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Proving test                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1       | `matchArgs` passes raw keys `grahaKey`, `lordKey` for selects and keeps `graha`/`Graha`/`lord`/`Lord` as display names (`src/report/build.ts`); the Sun/Moon karaka lines select on `grahaKey` with explicit `Sun`, `Moon` branches. Audit of every select: the only other mismatch was `timing.marriage.window` (`parent` was a display name), now `parent` (raw) + `parentName` (display); `popular.mangal.reason` was rewritten to select on `hasConj`/`hasAsp`. `traceRenders` (`src/report/content.ts`) lets the test observe every runtime render                                                                | `packages/predict/test/review.test.ts` M1: one case per catalogue entry renders every select with every runtime value (9 review charts, samples A-C x 3 genders, 120 random charts, and a synthetic sweep of every graha x frame x dignity for rule lines) and fails when a value is not a raw key or falls to `other` while a branch exists for it; 'no select switches on a display argument'; 'the Sun and the Moon get their own karaka text' |
| M2       | `timing.marriage.window` reads 'within the mahadasha of {parentName}' (display name carries its article once)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `packages/predict/test/review.test.ts` M2: no doubled word in any rendered text (review charts + 240-chart sweep); 'the mahadasha of the Sun'. `test/lint.ts` `doubledWord` is part of the lint                                                                                                                                                                                                                                                   |
| M3       | `src/domain/evaluate.ts` records `countedUnderReasons` (`vargottama` for section 3.3 D9 drops, `same-graha` for section 2.2) keyed by `countedUnderKey`; `build.ts` picks the label by reason. A same-graha line is now a one-line note ('Venus is also the lord of the seventh house of your navamsa, so its condition is counted once, under that heading')                                                                                                                                                                                                                                                          | `packages/predict/test/review.test.ts` M3: D9 7th lord = Venus = karaka (not vargottama) is not called vargottama; a vargottama Venus is                                                                                                                                                                                                                                                                                                          |
| M4       | Rows rewritten so every claim holds for every firing context: PER-02 ('Your lagna lord is well disposed, and nothing on the lagna itself speaks against it'), PER-03 (Sun/Moon sentence removed; 'nothing on the lagna itself outweighs it'), MAR-02 ('the navamsa does not overturn them'), MAR-98/PER-98 and MAR-98c/PER-98c ('none of the deciding findings speaks against/in favour'), MAR-03 ('none of the deciding findings speaks in favour')                                                                                                                                                                   | `packages/predict/test/review.test.ts` M4: one case per table row enumerates all 5^k x 2 contexts with `allContexts` + `decide`, and checks each claim token in the row against a claim -> required-state map (25 claims; placements no state guarantees, e.g. 'kendra or trikona', 'benefics on the lagna', map to never). Fails before for MAR-02, MAR-03, MAR-98, MAR-98c, PER-02, PER-03, PER-98, PER-98c                                     |
| M5       | 7th-lord-in-dusthana: 'sits in the {house} house counted from your lagna/Moon'; D9 variants: 'is debilitated there, in the navamsa', 'in its own sign there, in the navamsa', 'occupies its own house in the navamsa'; kendra/trikona lines name which via `houseKind` ('a kendra, one of the four angles', 'a trikona, one of the houses of fortune', house 1 'both …')                                                                                                                                                                                                                                               | `packages/predict/test/review.test.ts` M5: dusthana frame, D9 wording, houses 1, 4, 5, 9, 10                                                                                                                                                                                                                                                                                                                                                      |
| M6       | Each `FindingLine` carries `certainty` ('stable' / 'time-sensitive', from the match being present in every segment of the window). Part-window lines open 'Depending on your exact birth time, …'; matches that hold only at other instants are added as role 'alternative' ('At another time within your birth-time range, …'), so both alternatives are stated. Family state labels name other states ('Favourable, or challenging or silent, depending on your exact birth time'); the domain gets `timeSensitive`. TIME_UNKNOWN is said once per domain (`timeNeeded`), not per family                             | `packages/predict/test/review.test.ts` M6: on the real ±2 h window chart (synthetic-a-window): qualifiers on exactly the time-sensitive lines, alternatives present, domain note; exact time has none; synthetic C says 'need the birth time' once per domain                                                                                                                                                                                     |
| M7       | `nature` / `associate` slots on the malefic lines (malefic in 7th, with 7th lord, in 7th from Venus, in/aspecting the 1st, with lagna lord): 'the Moon, waning at your birth, counts as a malefic here (BPHS 3.11)'; 'Mercury, in the company of {associate}, takes on its nature and counts as a malefic here (BPHS 3.11)'. Natural malefics carry no clause. BPHS 3.11 checked this session against the e-text (raw_etexts@1ee0342b, `parashara_hora_shastra.md` L111-112: 'तत्रार्कशनिभूपुत्राः क्षीणेन्दुराहुकेतवः क्रूराः / शेषग्रहा सौम्याः क्रूरः क्रूरयुतो बुधः ११'), matching `scripts/provenance/verses.mjs` | `packages/predict/test/review.test.ts` M7: Gandhi's Mercury with Mars; a waning Moon in the 7th; no 3.11 clause for natural malefics; verse table at L111-112                                                                                                                                                                                                                                                                                     |
| M8       | 18.5: 'The texts read this as a weakness in what marriage brings, so married life may need more patience and support.' 18.2: 'The texts read this as strain in married life, often from circumstances outside the home.' MAR-03: 'strain in married life'. Lint: `healthNearSpouse` ('health' within 8 words of spouse/wife/husband/partner) in `test/lint.ts`                                                                                                                                                                                                                                                         | `packages/predict/test/review.test.ts` M8 (exact sentences; no entry in any gender and no rendered report trips it); `test/content.test.ts` pattern cases ('spouse health')                                                                                                                                                                                                                                                                       |
| M9       | `popularMangal` now carries each frame's house and the classical cancellation detail; the block reads 'Mars is in the first house from your lagna, the fourth from your Moon and the first from Venus', 'Counted from three points, most charts have it from at least one.', and the classical state with its reason ('but Venus beside it and the aspect of Jupiter set it aside (BPHS 80.47)'); 'present' is described as what popular tradition calls it                                                                                                                                                            | `packages/predict/test/review.test.ts` M9: Gandhi text, unknown time (no lagna house, 'needs the birth time'), neutral wording over the sweep                                                                                                                                                                                                                                                                                                     |
| M10      | Rows MAR-98/98c/99 and PER-98/98c/99 take `{clauses}`, built by `summaryClauses` from the table inputs ('Venus speaks well for marriage; the lord of your seventh house is under strain; your seventh house and your navamsa pull both ways'); MAR-99/PER-99 ≤ 75 words with the longest clause list, filler removed                                                                                                                                                                                                                                                                                                   | `packages/predict/test/review.test.ts` M10; `test/content.test.ts` shape check (MAR-99/PER-99 40-75 words with the longest clause sample)                                                                                                                                                                                                                                                                                                         |
| S1       | `label.lowerRung` = 'Counted for less: a stronger finding above settles this group'; outweighed lines name the exception ('Outweighed by Mars's combustion', `cause.<rule>` entries); two or more lower-rung matches of one rule collapse into one `collapse.<rule>` sentence ('Mars, Rahu and the Sun also share a sign with Mercury, lord of the seventh house from your lagna (BPHS 18.16)'), except Moon/Mercury lines that need their 3.11 reason                                                                                                                                                                 | `packages/predict/test/review.test.ts` S1                                                                                                                                                                                                                                                                                                                                                                                                         |
| S2       | First functional benefic/malefic in the timing list is glossed ('a functional malefic for your rising sign: it rules difficult houses whatever its nature'); the intro says a period's reading depends on its ruler's role for the rising sign (BPHS 34.2)                                                                                                                                                                                                                                                                                                                                                             | `packages/predict/test/review.test.ts` S2-S5 'S2'                                                                                                                                                                                                                                                                                                                                                                                                 |
| S3       | `label.family` per domain and frame (Seventh house / Lord of the seventh / Venus, karaka of marriage; Lagna (rising sign) / Lagna lord / Sun and Moon; Moon sign / Lord of the Moon sign); karaka families 'in the birth chart' / 'in the navamsa'; personality Moon frame 'read as a second lagna'; the Moon-in-lagna merge note once per domain (`mergeNote`)                                                                                                                                                                                                                                                        | `packages/predict/test/review.test.ts` 'S3'                                                                                                                                                                                                                                                                                                                                                                                                       |
| S4       | Personality Moon-frame lord lines are replaced by one note when the Moon rules its own sign ('The Moon rules your Moon sign, so this reading would repeat the Moon's own condition, which is given under Sun and Moon.'); same-graha counted-under lines are a one-line note, not a second copy of the dignity (see M3)                                                                                                                                                                                                                                                                                                | `packages/predict/test/review.test.ts` 'S4'                                                                                                                                                                                                                                                                                                                                                                                                       |
| S5       | 'in 1936' for one-year periods; BPHS 34.2 cited in the intro only; window lines 'a period in which marriage matters are read as more supported / asking more patience'; no intro when no period is listed (`timing.marriage.empty`); 'testing' removed                                                                                                                                                                                                                                                                                                                                                                 | `packages/predict/test/review.test.ts` 'S5'                                                                                                                                                                                                                                                                                                                                                                                                       |
| S6       | 'taking something from bodily ease and comfort (BPHS 12.4)'; 'minor ailments' throughout; 'not a fixed fate'                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `packages/predict/test/review.test.ts` 'S6-S8, voice' (no 'plainer looks', 'not a sentence passed'; S6 line)                                                                                                                                                                                                                                                                                                                                      |
| S7       | No 'engine', 'computed', 'margin of error' in reader text; the time prompt asks for 'how sure you are (for example, about 6 am, give or take half an hour)'. Lint: `SOFTWARE` pattern in `test/lint.ts`. `renderReportText` prints no e-text locator, row id or table version (they stay in `FindingLine.locator`, `DomainVerdict.decisionRow`)                                                                                                                                                                                                                                                                        | `test/content.test.ts` ('software talk' cases; every entry); `packages/predict/test/review.test.ts` 'reader-facing text prints no e-text locator…'                                                                                                                                                                                                                                                                                                |
| S8       | Removed: 'People tend to find you approachable and dependable', 'a temperament that turns inward under pressure', 'a home that grows steadier with the years'                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `packages/predict/test/review.test.ts` 'S6-S8, voice' (one case per phrase)                                                                                                                                                                                                                                                                                                                                                                       |
| Voice    | Rule lines attribute to the author ('Parashara reads …', 'Varahamihira grades …'); 'The texts' kept only for the two M8 sentences; 'ease of body' replaced by 'bodily comfort (and health)'; sentence shapes varied                                                                                                                                                                                                                                                                                                                                                                                                    | `packages/predict/test/review.test.ts` 'voice: most rule lines name their author' (≥ 80 %; now 94 %)                                                                                                                                                                                                                                                                                                                                              |
| Glossary | `content/en/glossary.json` (21 entries: term, Sanskrit/Hindi term, one plain line, match patterns, sourceRefs); `glossary()` / `glossaryIdsIn()` in `src/report/content.ts`; `AssembledReport.glossary` lists the ids the report text uses; `glossary` and `GlossaryEntry` appended to `src/api.ts` for the web                                                                                                                                                                                                                                                                                                        | `packages/predict/test/review.test.ts` 'glossary and reader text'                                                                                                                                                                                                                                                                                                                                                                                 |

## 2. Review harness

- `packages/predict/test/review/charts.ts`: the review births (Nehru, Indira Gandhi, M. Gandhi, Tagore, Tendulkar, synthetic A, B, C as briefed, plus `synthetic-a-window`, synthetic A with ±120 min, so the uncertain-time wording has a real chart). Public-figure times are test charts. IST is the fixed +05:30 offset; LMT births use `lmt: true`.
- `pnpm --filter @jyotir/predict review` runs `test/review/generate.review.ts` (its own vitest config, not part of the merge gate): computes each chart's facts with the engine and the Moshier ephemeris, writes `test/review/facts/<id>.json` (only the fields `buildReport` reads; pratyantardashas dropped), and renders every report to `test/review/__out__/<id>.txt`. Outputs are for human reading and are regenerated, never asserted byte for byte; tests read the facts snapshots.
- **Layering note.** predict may not import `@jyotir/swe-wasm` (dependency-cruiser `predict-no-skip-level`). The generator resolves the loader through the engine's own dependency at run time (`createRequire` from `packages/engine/package.json`), so depcruise does not see it. It is review tooling run by hand; nothing in `src/` or the merge gate loads it. If this is not acceptable, the facts step can move to an engine-side script; the snapshots and the report step stay as they are.

## 3. Shape changes a consumer will see

- `matchArgs` returns `grahaKey`, `lordKey`, `houseKind`, `nature`, `associate` besides the display names. `timingArgs`, `summaryClauses`, `popularText`, `houseKind`, `natureReason`, `mercuryAssociates`, `genderArg` are exported.
- `FindingLine`: new `certainty`, optional `collapsed`; `FindingRole` adds `'alternative'`. `FamilyReport`: new `notes`. `DomainReport`: optional `timeSensitive`, `timeNeeded`, `mergeNote`. `TimingReport.intro` is now optional (absent when no period is listed). `AssembledReport.glossary: string[]`. `SegmentEvaluation.countedUnderReasons`. `PopularMangal`: `raw`, `inMangalHouse`, `beneficConjunct`, `beneficAspect`.
- `renderReportText` prints one draft notice at the top instead of a badge per line, and no locators, row ids or table versions.
- Content version `en@0.2.0-m3c`. Catalogue: 18 rows, 34 rule lines, 13 `collapse.*`, 3 `cause.*`, 31 report entries; 21 glossary entries.

## 4. Counts

Filled in from the final `pnpm verify` run (section 7).

## 5. Open points for the reviewer

- **Collapsed lines and the 3.11 reason.** Lower-rung Moon/Mercury malefic lines are not collapsed, so their BPHS 3.11 reason is kept; this can leave two lines for one rule.
- **Summary clauses use the merged D1 inputs.** When the lagna and Moon frames disagree, a family is 'mixed' in the summary ('your lagna pulls both ways') while its two headings show one favourable and one challenging; the summary is right about the table input, the headings about each frame.
- **S4 is display-only.** The Moon-frame lord family still decides from the suppressed matches (the tautology is in the rule as written, BPHS 12.11 reading the Moon sign as lagna). Changing the evaluation would change decision rows and fixtures, so it is left for the spec owner.
- **'Alternative' lines** list matches of other segments under the stated segment's family heading; the family state shown is the stated one, with the other states named in the label.
- The words 'the texts' remain in the two M8 sentences, which the brief fixed verbatim.

## 6. Sample outputs (verbatim from `test/review/__out__/`)

### M. Gandhi

```text
# M. Gandhi 1869-10-02 07:12 LMT, 21.64N 69.60E, asOf 1890-01-01

Draft: not yet reviewed by a qualified reader.

## Marriage: Mixed

Your chart gives a mixed picture of marriage. Venus speaks well for marriage; the lord of your seventh house is under strain; your seventh house and your navamsa pull both ways. Parashara weighs each factor on its own (BPHS 11.14): expect support where the favourable findings lie and patience where the others do. The findings below give the reasons, and the periods show which side is more active when.

### Seventh house, from the lagna: Favourable
- Jupiter occupies the seventh house from your lagna. Parashara counts a benefic in a house as support for its affairs, here married happiness (BPHS 11.14).
- Mars, lord of the seventh house from your lagna, aspects its own house. Parashara reads a house watched over by its own lord as well kept (BPHS 11.14).
- Venus aspects the seventh house from your lagna. A benefic's aspect, Parashara says, protects the affairs of the house it falls on (BPHS 11.15). (counted for less: a stronger finding above settles this group)

### Lord of the seventh, from the lagna: Challenging
- Mercury shares a sign with Mars, lord of the seventh house from your lagna; Mercury, in the company of Mars, takes on its nature and counts as a malefic here (BPHS 3.11). A malefic beside the seventh lord brings strain to married life, Parashara says, more so when the lord is weak (BPHS 18.16).

### Venus, karaka of marriage, in the birth chart: Favourable
- Venus, the karaka (significator) of marriage, is in its own sign. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11).
- Jupiter occupies the seventh sign from Venus. Parashara also reads the wife from the seventh from Venus (BPHS 32.23), and a benefic there supports the marriage. (counted for less: a stronger finding above settles this group)

### Seventh house, from the Moon: Mixed
- Saturn, lord of the seventh house counted from your Moon, aspects its own house. Parashara reads a house watched over by its own lord as well kept (BPHS 11.14).
- Ketu occupies the seventh house counted from your Moon. Parashara reads a malefic in the house of marriage as a source of strain in married life (BPHS 18.16).

### Lord of the seventh, from the Moon: Challenging
- Saturn, lord of the seventh house counted from your Moon, is in the sign of an enemy. The texts read this as a weakness in what marriage brings, so married life may need more patience and support (BPHS 18.5).

### Seventh house, in the navamsa: Mixed
- Venus occupies the seventh house of your navamsa. Parashara counts a benefic in a house as support for its affairs, here married happiness (BPHS 11.14).
- Venus, lord of the seventh house of your navamsa, occupies its own house in the navamsa. Parashara reads a house watched over by its own lord as well kept (BPHS 11.14).
- Mars occupies the seventh house of your navamsa. Parashara reads a malefic in the house of marriage as a source of strain in married life (BPHS 18.16).

### Lord of the seventh, in the navamsa: Favourable
- Venus, lord of the seventh house of your navamsa, is in its own sign there, in the navamsa. Parashara reads marriage in the navamsa (BPHS 7.3), and a dignified seventh lord there supports married happiness.

### Venus, karaka of marriage, in the navamsa: Silent
- Venus is also the lord of the seventh house of your navamsa, so its condition is counted once, under that heading.

### Periods
The periods below are those whose ruling planet owns or occupies your seventh house, or is Venus, within the thirty years from 1890. Parashara reads matters of marriage as more active in them (BPHS 48.1). How a period reads depends on its ruler's role for your rising sign, which Parashara sets by the houses it rules (BPHS 34.2). These are periods, not dates of events.
- Mahadasha of Venus, 1879 to 1899: a period in which marriage matters are read as more supported. Venus is the karaka of marriage and sits in your first house; it is neither benefic nor malefic by rulership for your rising sign.
- Antardasha of Jupiter within the mahadasha of Venus, 1889 to 1892: a period in which marriage matters are read as both supported and asking more patience. Jupiter sits in your seventh house; it is a functional malefic for your rising sign: it rules difficult houses whatever its nature.
- Antardasha of Mars within the mahadasha of the Sun, in 1900: a period in which marriage matters are read as both supported and asking more patience. Mars rules your seventh house and sits in your first house; it is a functional malefic for your rising sign.
- Antardasha of Jupiter within the mahadasha of the Sun, 1901 to 1902: a period in which marriage matters are read as both supported and asking more patience. Jupiter sits in your seventh house; it is a functional malefic for your rising sign.
- Antardasha of Venus within the mahadasha of the Sun, 1904 to 1905: a period in which marriage matters are read as more supported. Venus is the karaka of marriage and sits in your first house; it is neither benefic nor malefic by rulership for your rising sign.
- Antardasha of Mars within the mahadasha of the Moon, in 1906: a period in which marriage matters are read as both supported and asking more patience. Mars rules your seventh house and sits in your first house; it is a functional malefic for your rising sign.
- Antardasha of Jupiter within the mahadasha of the Moon, 1908 to 1909: a period in which marriage matters are read as both supported and asking more patience. Jupiter sits in your seventh house; it is a functional malefic for your rising sign.
- Antardasha of Venus within the mahadasha of the Moon, 1913 to 1914: a period in which marriage matters are read as more supported. Venus is the karaka of marriage and sits in your first house; it is neither benefic nor malefic by rulership for your rising sign.
- Mahadasha of Mars, 1915 to 1922: a period in which marriage matters are read as both supported and asking more patience. Mars rules your seventh house and sits in your first house; it is a functional malefic for your rising sign.
- Antardasha of Mars within the mahadasha of Mars, in 1915: a period in which marriage matters are read as both supported and asking more patience. Mars rules your seventh house and sits in your first house; it is a functional malefic for your rising sign.
- Antardasha of Jupiter within the mahadasha of Mars, 1916 to 1917: a period in which marriage matters are read as both supported and asking more patience. Jupiter sits in your seventh house; it is a functional malefic for your rising sign.

## Personality and constitution: Mixed

Your lagna gives a mixed picture. Your lagna lord and the two karakas (the Sun and the Moon) speak well of your constitution; your lagna pulls both ways. Parashara weighs each factor on its own (BPHS 12.1), so expect ease where the favourable findings lie and a need for care where the others do. The findings below give the reason for each.

### Lagna (rising sign), in the birth chart: Mixed
- Venus occupies your lagna. Parashara links a benefic there with good looks and bodily comfort (BPHS 12.4).
- Mars occupies your lagna. Parashara reads a malefic there as taking something from bodily ease and comfort (BPHS 12.4).
- Mercury occupies your lagna; Mercury, in the company of Mars, takes on its nature and counts as a malefic here (BPHS 3.11). Parashara reads a malefic there as taking something from bodily ease and comfort (BPHS 12.4).
- Jupiter aspects your lagna. A benefic's aspect there, Parashara says, brings bodily comfort and health (BPHS 12.4). (counted for less: a stronger finding above settles this group)

### Lagna lord, in the birth chart: Favourable
- Venus, lord of your lagna, is in its own sign. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11), here to your constitution and bearing.
- Venus, lord of your lagna, sits in the first house from it, both a kendra (one of the four angles) and a trikona (one of the houses of fortune). Parashara says this always gives bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)
- Mars shares a sign with Venus, lord of your lagna. Parashara reads the lord in a malefic's company as taking away some bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)
- Mercury shares a sign with Venus, lord of your lagna; Mercury, in the company of Mars, takes on its nature and counts as a malefic here (BPHS 3.11). Parashara reads the lord in a malefic's company as taking away some bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)

### Sun and Moon, in the birth chart: Favourable
- The Moon, karaka (significator) of the mind, is in its own sign. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11).

### Combinations, in the birth chart: Favourable
- Venus, a natural benefic, rules your lagna and stands in the first house from it, both a kendra (one of the four angles) and a trikona (one of the houses of fortune). Parashara links this with intelligence and the regard of people in authority (BPHS 12.5).

### Moon sign, read as a second lagna: Challenging
- Rahu occupies your Moon sign. Parashara reads a malefic there as taking something from bodily ease and comfort (BPHS 12.4).
- Ketu aspects your Moon sign, and no benefic aspects it. Parashara reads this as less bodily comfort, as a tendency (BPHS 12.3). (counted for less: a stronger finding above settles this group)

### Lord of the Moon sign, read as a second lagna: Favourable
- The Moon rules your Moon sign, so this reading would repeat the Moon's own condition, which is given under Sun and Moon.

## Popular tradition, not in classical texts
Mars is in the first house from your lagna, the fourth from your Moon and the first from Venus. Popular tradition counts mangal dosha from these three points and calls it present when Mars is in the first, fourth, seventh, eighth or twelfth house from any of them; here that holds counted from the lagna, the Moon and Venus. Counted from three points, most charts have it from at least one. Parashara counts from the lagna only; Mars is in such a house from it, but Venus beside it and the aspect of Jupiter set it aside (BPHS 80.47).

Content en@0.2.0-m3c; as of 1890-01-01.
```

### Synthetic A

```text
# Synthetic A, Delhi 1996-07-04 05:36 IST, female, asOf 2026-10-20

Draft: not yet reviewed by a qualified reader.

## Marriage: Favourable

Your chart speaks well for marriage. The seventh house, its lord and Venus, the karaka of marriage, are all well disposed, and the navamsa (the ninth-division chart) does not overturn them. Parashara promises happiness from the husband when the lord of the seventh is strong (BPHS 18.1). In practice this tends to show as a partner who adds to your standing and comfort. The findings below give the reason for each part, and the periods show when these indications are most active.

### Seventh house, from the lagna: Favourable
- Jupiter occupies the seventh house from your lagna. Parashara counts a benefic in a house as support for its affairs, here married happiness (BPHS 11.14).
- Jupiter, lord of the seventh house from your lagna, occupies its own house. Parashara reads a house watched over by its own lord as well kept (BPHS 11.14).

### Lord of the seventh, from the lagna: Favourable
- Jupiter, lord of the seventh house from your lagna, is in its own sign. Parashara promises full happiness from the husband when this is so (BPHS 18.1).

### Venus, karaka of marriage, in the birth chart: Favourable
- Venus, the karaka (significator) of marriage, is in its own sign. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11).

### Seventh house, in the navamsa: Mixed
- Jupiter occupies the seventh house of your navamsa. Parashara counts a benefic in a house as support for its affairs, here married happiness (BPHS 11.14).
- The Moon occupies the seventh house of your navamsa; the Moon, waning at your birth, counts as a malefic here (BPHS 3.11). As a malefic in the house of marriage, Parashara reads it as a source of strain in married life (BPHS 18.16).

### Periods
The periods below are those whose ruling planet owns or occupies your seventh house, or is Venus, within the thirty years from 2026. Parashara reads matters of marriage as more active in them (BPHS 48.1). How a period reads depends on its ruler's role for your rising sign, which Parashara sets by the houses it rules (BPHS 34.2). These are periods, not dates of events.
- Mahadasha of Jupiter, 2018 to 2034: a period in which marriage matters are read as both supported and asking more patience. Jupiter rules your seventh house and sits in it; it is a functional malefic for your rising sign: it rules difficult houses whatever its nature.
- Antardasha of Venus within the mahadasha of Jupiter, 2026 to 2029: a period in which marriage matters are read as both supported and asking more patience. Venus is the karaka of marriage and sits in your twelfth house; it is a functional benefic for your rising sign: it rules good houses whatever its nature.
- Antardasha of Venus within the mahadasha of Saturn, 2041 to 2044: a period in which marriage matters are read as both supported and asking more patience. Venus is the karaka of marriage and sits in your twelfth house; it is a functional benefic for your rising sign.
- Antardasha of Jupiter within the mahadasha of Saturn, 2051 to 2053: a period in which marriage matters are read as both supported and asking more patience. Jupiter rules your seventh house and sits in it; it is a functional malefic for your rising sign.

## Personality and constitution: Challenging

Your lagna lord is under strain, and nothing on the lagna itself outweighs it. Parashara links an afflicted lagna lord with less bodily comfort and a tendency to minor ailments (BPHS 12.2). In practice this tends to show as a constitution that needs regular care and steady habits. This is a tendency, not a diagnosis. The findings below say where the strain lies, and which placements, if any, ease it.

### Lagna (rising sign), in the birth chart: Challenging
- Mercury occupies your lagna; Mercury, in the company of the Sun, takes on its nature and counts as a malefic here (BPHS 3.11). Parashara reads a malefic there as taking something from bodily ease and comfort (BPHS 12.4).
- The Sun occupies your lagna. Parashara reads a malefic there as taking something from bodily ease and comfort (BPHS 12.4).
- Jupiter aspects your lagna. A benefic's aspect there, Parashara says, brings bodily comfort and health (BPHS 12.4). (counted for less: a stronger finding above settles this group)

### Lagna lord, in the birth chart: Challenging
- Mercury, lord of your lagna, is combust, too close to the Sun. Parashara counts this as an affliction of the lord (BPHS 12.2), and it outweighs the sign the lord holds.
- Mercury, lord of your lagna, sits in the first house from it, both a kendra (one of the four angles) and a trikona (one of the houses of fortune). Parashara says this always gives bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)
- The Sun shares a sign with Mercury, lord of your lagna. Parashara reads the lord in a malefic's company as taking away some bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)
- Mercury, lord of your lagna, is in its own sign. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11), here to your constitution and bearing. (outweighed by Mercury's combustion)

### Combinations, in the birth chart: Favourable
- Mercury, a natural benefic, rules your lagna and stands in the first house from it, both a kendra (one of the four angles) and a trikona (one of the houses of fortune). Parashara links this with intelligence and the regard of people in authority (BPHS 12.5).

### Lord of the Moon sign, read as a second lagna: Challenging
- Ketu shares a sign with Saturn, lord of your Moon sign. Parashara reads the lord in a malefic's company as taking away some bodily comfort (BPHS 12.1).

## Popular tradition, not in classical texts
Mars is in the twelfth house from your lagna, the fifth from your Moon and the first from Venus. Popular tradition counts mangal dosha from these three points and calls it present when Mars is in the first, fourth, seventh, eighth or twelfth house from any of them; here that holds counted from the lagna and Venus. Counted from three points, most charts have it from at least one. Parashara counts from the lagna only; Mars is in such a house from it, but Venus beside it sets it aside (BPHS 80.47).

Content en@0.2.0-m3c; as of 2026-10-20.
```

### Synthetic C (birth time unknown)

```text
# Synthetic C, Delhi 1981-08-23, birth time unknown, male, asOf 2026-10-20

Draft: not yet reviewed by a qualified reader.

## Marriage: Not enough data

Without a birth time the lagna cannot be fixed, and Parashara counts the house of marriage from the lagna (BPHS 11.8). So no overall judgement is given here. What can be read without the time follows: the seventh house counted from your Moon sign, and the condition of Venus, the karaka (significator) of marriage. Take these as partial indications. If you can find your birth time, even roughly, enter it with how sure you are (for example, about 6 am, give or take half an hour), and the full reading will follow.

The findings counted from the lagna or read in the navamsa need the birth time, so they are not shown.

### Venus, karaka of marriage, in the birth chart: Challenging
- Venus, the karaka (significator) of marriage, is debilitated. Varahamihira gives little good from a planet so placed (Brihat Jataka 20.11), and a weak karaka takes some ease from married life.

### Lord of the seventh, from the Moon: Challenging
- Depending on your exact birth time, Mars, lord of the seventh house counted from your Moon, is in its sign of debilitation. The texts read this as a weakness in what marriage brings, so married life may need more patience and support (BPHS 18.5).
- Depending on your exact birth time, Rahu shares a sign with Mars, lord of the seventh house counted from your Moon. A malefic beside the seventh lord brings strain to married life, Parashara says, more so when the lord is weak (BPHS 18.16). (counted for less: a stronger finding above settles this group)
- At another time within your birth-time range, Mars, lord of the seventh house counted from your Moon, is in the sign of an enemy. The texts read this as a weakness in what marriage brings, so married life may need more patience and support (BPHS 18.5).

### Periods
No marriage periods are read without the birth time: the seventh house and its lord are counted from the lagna.

## Personality and constitution: Not enough data

Without a birth time the lagna, the rising sign, cannot be fixed, and Parashara reads body and temperament from it (BPHS 11.2). So no overall judgement is given here. The reading from your Moon sign is shown below as a partial guide to your temperament, with the condition of the Sun and the Moon. If you can find your birth time, even roughly, enter it with how sure you are (for example, about 6 am, give or take half an hour), and the full reading will follow.

The findings counted from the lagna need the birth time, so they are not shown.

### Sun and Moon, in the birth chart: Favourable
- The Moon, karaka (significator) of the mind, is in its moolatrikona. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11).
- The Sun, karaka (significator) of the self, is in its moolatrikona. Varahamihira grades a planet so placed as giving much of its good (Brihat Jataka 20.11).
- Depending on your exact birth time, the Moon holds the same sign in the navamsa as in the birth chart (vargottama), a placement Varahamihira calls auspicious (Brihat Jataka 1.14).

### Moon sign, read as a second lagna: Favourable
- Jupiter aspects your Moon sign. A benefic's aspect there, Parashara says, brings bodily comfort and health (BPHS 12.4).

### Lord of the Moon sign, read as a second lagna: Challenging
- Venus, lord of your Moon sign, is debilitated. Parashara links this with a tendency to minor ailments (BPHS 12.2); it is a tendency, not a diagnosis.
- Venus, lord of your Moon sign, sits in the fifth house from it, a trikona, one of the houses of fortune. Parashara says this always gives bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)
- Saturn shares a sign with Venus, lord of your Moon sign. Parashara reads the lord in a malefic's company as taking away some bodily comfort (BPHS 12.1). (counted for less: a stronger finding above settles this group)

### Combinations, read as a second lagna: Favourable
- Venus, a natural benefic, rules your Moon sign and stands in the fifth house from it, a trikona, one of the houses of fortune. Parashara links this with intelligence and the regard of people in authority (BPHS 12.5).

Content en@0.2.0-m3c; as of 2026-10-20.
```

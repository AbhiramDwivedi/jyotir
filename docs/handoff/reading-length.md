# Reading length: the longer impact layer

The user decided (2026-11) that the plain readings were too thin. "What this means for you" is now one real paragraph of about 90 to 180 words. Each When line runs two to three lines and names the period's planet. Marriage is written in full at the new length. The other five domains have the new When and Now lines, but their rule and row impacts are still the old one-sentence ones. Each later leg rewrites one domain to match marriage. Content version `0.4.1-r12`.

## Where each domain's impact text lives

| Domain      | Rule impacts                          | Row impacts                       | When and Now lines (`timing.<d>.window`, `.now`) |
| ----------- | ------------------------------------- | --------------------------------- | ------------------------------------------------ |
| marriage    | `rules.json` `rule.marriage.*` (done) | `rows.json` `row.MAR-*` (done)    | `report.json` (done)                             |
| personality | `rules.json` `rule.personality.*`     | `rows.json` `row.PER-*`           | no timing                                        |
| career      | `career/rules.json`                   | `career/rows.json` `row.CAR-*`    | `career/report.json` (done)                      |
| wealth      | `wealth/rules.json`                   | `wealth/rows.json` `row.WLT-*`    | `wealth/report.json` (done)                      |
| health      | `health/rules.json`                   | `health/rows.json` `row.HLT-*`    | `health/report.json` (done)                      |
| education   | `education/rules.json`                | `education/rows.json` `row.EDU-*` | `education/report.json` (done)                   |
| children    | `children/rules.json`                 | `children/rows.json` `row.CHI-*`  | `children/report.json` (done)                    |

All paths are under `packages/predict/content/en/`.

## How the paragraph is assembled

`domainImpact` in `packages/predict/src/report/build.ts` builds the paragraph. It takes up to `IMPACT_MAX_FINDINGS` (3) deciding findings, the supporting ones first and then those that need care, and says each text once. The row's `impact` closes the paragraph. A finding that holds over only part of the birth-time window opens "Depending on your exact birth time, ". When every finding is like that, one lead sentence covers them all.

The When and Now lines take extra args from `whenRuler`:

| Arg              | Meaning                                          |
| ---------------- | ------------------------------------------------ |
| `lord`, `Lord`   | the planet's name                                |
| `grahaKey`       | the planet's raw key                             |
| `level`          | the period level                                 |
| `parentName`     | the parent mahadasha's planet                    |
| `sameParent`     | whether the parent is the same planet            |
| `role`           | `owns`, `occupies` or `karaka`                   |
| `roleHouse`      | `second`, `eleventh`, `both` or `none`           |
| `karakaToo`      | whether the planet is also the karaka            |
| `more`, `others` | merged lines whose later part has another planet |

The templates are written by one script per domain shape, so all six read alike. Each says the period, then what its planet governs, sits in or stands for, then `<direction head>: <what it tends to bring>.`

## The writing rules (STYLE.md section 6)

- **Rule impact.** Two or three sentences, about 30 to 40 words:
  1. the plain claim;
  2. where in the chart it comes from, in life words ("the planet that governs partnership in your chart", "Venus, the planet of love", "the finer chart that astrologers read for marriage");
  3. what it tends to look like, or what helps.
- **Row impact.** The paragraph's closing passage, two to four sentences, about 40 to 50 words. It gives the verdict, how firm it is, and what it means in practice. It claims only what the row guarantees (see `docs/spec/decision-tables.md`).
- **Sentence length.** At most 35 words per sentence. The paragraph is checked at 90 to 220 words on the review charts. Keep three findings plus the row under about 180.
- **Kept from before.**
  - No technical words; planet names are allowed.
  - No fate words: "always" fails the lint.
  - No death, longevity or widowhood, and no separation.
  - Nothing about a spouse's health.
  - Health only as a tendency.
  - "Supports" impacts never speak of strain, patience or effort.
  - "Afflicts" impacts say may, asks, tends or need.
- **No filler.** Each sentence adds something new. Vary the subject phrase between rules so that two findings in one paragraph do not both start "The planet that governs partnership".

## The lint

`packages/predict/test/lint.ts`:

| Name                               | Value          | What it checks                                  |
| ---------------------------------- | -------------- | ----------------------------------------------- |
| `IMPACT_MAX_WORDS`                 | 35             | words per sentence                              |
| `LONG_IMPACT_DOMAINS`              | `['marriage']` | domains held to the paragraph length            |
| `IMPACT_MIN_WORDS`                 | 90             | shortest paragraph, for those domains           |
| `IMPACT_MAX_PARAGRAPH_WORDS`       | 220            | longest paragraph, for those domains            |
| `WHEN_MIN_WORDS`, `WHEN_MAX_WORDS` | 30, 75         | words per When line, across every select branch |

When a domain is rewritten, add it to `LONG_IMPACT_DOMAINS`. The paragraph test is in `test/r2.test.ts`, and the per-entry sentence counts are in `test/content.test.ts`.

## The example to imitate (synthetic-a, marriage)

> Your married life is well looked after. The planet that governs partnership in your chart keeps watch over its own ground, so marriage tends to get steady attention, and the care you give it tends to repay you. Your partner is likely to be a real source of happiness to you. The planet of partnership in your chart is at full strength, and respect between you tends to come easily. There may be some friction at home, which patience on both sides eases. A harder planet sits where your chart speaks of partnership, so words may come out sharper than meant. Listening first tends to keep the peace. Taken together, married life is likely to bring you steadiness and comfort. The main signs for marriage in your chart point the same way, so this is a settled reading. It tends to show as a partner who adds to your standing and a home that feels secure.

> 2041 to 2044: the antardasha of Venus within the mahadasha of Saturn. Venus is the planet of affection and married life. A stretch that asks for more patience in marriage matters: plans may move slowly, and plain talk and steady care tend to help.

## Doing the next domain

1. Rewrite `rule.<d>.*` and the row impacts at the lengths above.
2. Add the domain to `LONG_IMPACT_DOMAINS`.
3. Bump the `-rN` content version (ADR 0033).
4. Run `pnpm --filter @jyotir/predict review` and commit `test/review/__out__`.
5. Run `pnpm verify`.

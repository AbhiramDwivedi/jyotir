# Reading length: the longer impact layer

The user decided (2026-11) that the plain readings were too thin. "What this means for you" is now one real paragraph of about 90 to 180 words. Each When line runs two to three lines and names the period's planet. Marriage is written in full at the new length. The other five domains have the new When and Now lines, but their rule and row impacts are still the old one-sentence ones. Each later leg rewrites one domain to match marriage.

The user then decided (2026-11-16) that "What this means for you" names no planet at all, in any domain, and no stand-in such as "a harsher planet" or "the planet of love". Personality, marriage and children were rewritten to that rule in `0.4.1-r14`; career, wealth, health and education are rewritten in a parallel leg. Content version `0.4.1-r14`.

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

`domainImpact` in `packages/predict/src/report/build.ts` builds the paragraph. It takes up to `IMPACT_MAX_FINDINGS` (3) slots of deciding findings, the supporting ones first and then those that need care, and says each text once. A slot is one rule: when the same rule fires for two planets, the second is rendered with `again` `more` and kept only when that text differs from the rule's first reading (at most `IMPACT_SLOT_READINGS`, 2, per slot; a third planet is dropped). With no planet named, a second planet given the same words would only restate the first, so a rule without a distinct `more` branch speaks once for both. The row's `impact` closes the paragraph. A finding that holds over only part of the birth-time window opens "Depending on your exact birth time, " and the reading's first letter is lowered (no impact opens on a name now). When every finding is like that, one lead sentence covers them all.

Rule impacts get these args (from `matchArgs`, plus `again`):

| Arg            | Meaning                                                                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `grahaKey`     | the finding's planet (raw key)                                                                                                                                                    |
| `gender`       | the reader's gender, for the marriage texts                                                                                                                                       |
| `frame`        | the chart it is read from: `lagna`, `moon`, `D7`, `D9` or `D10`                                                                                                                   |
| `companionKey` | the planet it is read with, or `none`                                                                                                                                             |
| `again`        | `no` normally; `more` for a second planet of the same rule on the same side; `yes` / `also` when another rule already read this planet from the other / same side (always passed) |

A template may `select` on any of them; an unused arg is ignored. `IMPACT_ALLOWED` in `test/content.test.ts` lists them, and the review select-coverage test covers impact selects too.

The Now line absorbs the running mahadasha and antardasha: a When line with exactly that period's span and the same direction is folded into the Now line, while lines nested inside it still show. When the folded line had "may ease from <year>", `timing.health.now` gets `ease` (`yes`/`no`) and `easeFrom` (the year).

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
  2. what it tends to look like, or what helps.

  No planet name and no stand-in (STYLE.md section 6): where in the chart it comes from stays in `text`. A `grahaKey` or `frame` select may vary the wording by the planet's nature or the frame. A `more` branch is one short sentence that adds the new point.

- **Row impact.** The paragraph's closing passage, two to four sentences, about 40 to 50 words. It gives the verdict, how firm it is, and what it means in practice. It claims only what the row guarantees (see `docs/spec/decision-tables.md`).
- **Sentence length.** At most 35 words per sentence. The paragraph is checked at 90 to 220 words on the review charts. Keep three findings plus the row under about 180.
- **Kept from before.**
  - No technical words and no planet names (When and Now lines excepted).
  - No fate words: "always" fails the lint.
  - No death, longevity or widowhood, and no separation.
  - Nothing about a spouse's health.
  - Health only as a tendency.
  - "Supports" impacts never speak of strain, patience or effort.
  - "Afflicts" impacts say may, asks, tends or need.
- **No filler.** Each sentence adds something new. Vary the opening between rules so that two findings in one paragraph do not start alike.

## The lint

`packages/predict/test/lint.ts`:

| Name                               | Value          | What it checks                                                                                                                                                                    |
| ---------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `IMPACT_MAX_WORDS`                 | 35             | words per sentence                                                                                                                                                                |
| `LONG_IMPACT_DOMAINS`              | `['marriage']` | domains held to the paragraph length                                                                                                                                              |
| `IMPACT_MIN_WORDS`                 | 90             | shortest paragraph, for those domains                                                                                                                                             |
| `IMPACT_MAX_PARAGRAPH_WORDS`       | 220            | longest paragraph, for those domains                                                                                                                                              |
| `WHEN_MIN_WORDS`, `WHEN_MAX_WORDS` | 30, 75         | words per When line, across every select branch                                                                                                                                   |
| `SHORT_ROWS_TODO`                  | row ids        | rows that can fire with no finding (every input n/a) whose impact alone is under `IMPACT_MIN_WORDS`; the test fails if a row is short and unlisted, or listed and no longer short |
| `planetNameProblems`               | function       | a planet name or a stand-in ("a gentle planet"); run on rule and row impacts, the headline and the popular block's first sentence, never on When/Now lines or `text`              |
| `LONG_PARAGRAPHS_TODO`             | `chart:domain` | review paragraphs over 220 words; the test requires the list to match exactly                                                                                                     |

Rows whose state is `insufficient` are left out of the short-row check: they say only that the chart cannot decide.

When a domain is rewritten, add it to `LONG_IMPACT_DOMAINS`. The paragraph test is in `test/r2.test.ts`, and the per-entry sentence counts are in `test/content.test.ts`.

## The example to imitate (Tendulkar, marriage)

> There is real support for happiness in your married life. The two of you tend to talk things through with good humour. Affection and shared pleasures tend to come easily too. Married life may ask for more patience and support from both of you. Kindness in small daily things tends to steady it. Feelings in the partnership may also run unsettled at times, and a gentle word at the right moment tends to go a long way. Busy days may crowd out tenderness and time for each other. Unhurried time together tends to bring it back. Your chart holds both kinds of sign for marriage, and neither cancels the other. Which side you feel more depends on the stretch of life you are in, and the times below show which is which. Leaning on what is good between you in the harder spells tends to help.

> 2041 to 2044: the antardasha of Venus within the mahadasha of Saturn. Venus is the planet of affection and married life. A stretch that asks for more patience in marriage matters: plans may move slowly, and plain talk and steady care tend to help.

## Doing the next domain

1. Rewrite `rule.<d>.*` and the row impacts at the lengths above, with no planet names. Check with `pnpm exec vitest run packages/predict/test/content.test.ts -t "names no planet"` and `pnpm exec vitest run packages/predict/test/r2.test.ts -t "names no planet"`.
2. Add the domain to `LONG_IMPACT_DOMAINS`.
3. Bump the `-rN` content version (ADR 0033).
4. Run `pnpm --filter @jyotir/predict review` and commit `test/review/__out__`.
5. Run `pnpm verify`.

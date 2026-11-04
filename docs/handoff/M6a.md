# M6a handoff: reading domains (career, wealth, health, children, education)

Date: 2026-10-31. Branch `m6a/domains` from `5c685e6`, which already held the per-domain registries (`0bf3e9a`), domain-independent semantics (`a27ecb4`) and personality per-kāraka (`5c685e6`, owner decision O14). Scope: `packages/predict/**` (rules, decision tables, domain specs, timing, English content, provenance, tests, review outputs), `fixtures/v3/**`, this file. Spec: `docs/spec/decision-tables.md` v0.3.2-draft §2.2-§2.4, §10-§16, with the owner and coordinator decisions in `docs/spec/review-M6a.md`. `docs/spec/` was not edited. Defects and ambiguities found in it are in §6.

`pnpm verify`: green on `m6a/domains`, 2026-10-31: format, lint, typecheck, depcruise, vitest, web build and budget, pytest

## 0. What was recovered

An earlier session was killed by a memory-pressure reaper while five domain crews were running. Their worktree branches were recovered, not redone. Each uncommitted diff was inspected before it was kept or dropped:

| Domain               | Committed work recovered                              | Uncommitted diff       | Decision                                                                                                        |
| -------------------- | ----------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| career               | `a523532`, `79c33cc` (fast-forwarded)                 | `aebe2fd`              | **dropped**: `79c33cc` supersedes it. The career independent fixtures `a3b4927` are byte-identical in `79c33cc` |
| wealth               | `53b2c80`                                             | wealth content         | **kept**, committed as `5f527bf`, merged in `ce5cc70`                                                           |
| health               | `e1179a8`, `55dffcb`                                  | `health.ts` 48.2a cite | **kept**, `5e5bbba`, merged in `623576f`                                                                        |
| children             | `d2e951d`                                             | none                   | merged in `bf1f4d6`                                                                                             |
| education            | `3fe7d40`, `adc7001`                                  | 7 review fixes         | **kept**, `c1152c8`, merged in `8731c4a`                                                                        |
| independent fixtures | `a3b4927`, `8a8a15e`, `d159088`, `114b98a`, `e35b8c8` | none                   | in the domain merges above                                                                                      |

Integration after the five merges:

- `c4a417c`: the union conflict resolution had left duplicate `PARTS`/`MODULES` lists in `scripts/provenance/records.mjs` and `verses.mjs`. Fixed by hand.
- `c0dc5d4`: the shared verses (BPHS 11.6, 24.57, 24.113, 48.4) were defined differently in several domain modules (`mergeKeyed` threw). They now live in `verses/common.mjs`, and each domain narrows what is shown through a record-level `shown`. This commit also fixed 12 cross-domain test failures (tests that assumed marriage was the only domain with period lines), and made two builder changes (§3).

Then four finishing crews closed an independent audit of each domain against the spec: career; education; wealth and health; children with the shared fixture `marriage-unchanged-1`. They were merged as `ebb7cfa`, `244227e`, `0dbe902` and `e8f2a0b`, followed by `ac26a2b` (one spec-text check for all five tables), `f0a2c1e` and `17f4498` (review outputs).

## 1. What the domains do

Each domain is a decision table over evidence families, per spec §11-§15. Each row carries the spec's condition and principle cells word for word; `test/decision.test.ts` "M6a tables against the spec text" checks this for all five tables. Every cited verse must appear in the cell; a "Mirror of X" row may take X's verses and basis, and a range such as 13.1-2 covers its verses. Each row names exactly the §16 fixtures the spec gives it.

| Domain    | Families                                                                         | Table           | Semantic fixtures                                                                 |
| --------- | -------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------- |
| career    | B (10th), L (10th lord), K (Sun, Mercury, Jupiter, Saturn per §11.6), Y, N (D10) | CAR-00 … CAR-99 | all 30 of §16.1, `test/semantic-career.test.ts`                                   |
| wealth    | B2, B11, L2, L11, K                                                              | WLT-00 … WLT-99 | §16.2, `test/semantic-wealth.test.ts`                                             |
| health    | B (1st), L (lagna lord), K (Sun), Y                                              | HLT-00 … HLT-99 | §16.3, `test/semantic-health.test.ts`                                             |
| children  | B (5th), L (5th lord), K (Jupiter), N (D7)                                       | CHI-00 … CHI-99 | §16.4, `test/semantic-children.test.ts`                                           |
| education | B5, L5, L4, K (Jupiter, Mercury)                                                 | EDU-00 … EDU-99 | all of §16.5 incl. examples E1 and E1-contrast, `test/semantic-education.test.ts` |

The §16.6 shared fixtures each live in exactly one file:

- **career:** `karakas/virgo-mercury-1` (example C1), `periods/malefic-occupant-1` (career half), `periods/career-48-9-1`, `periods/karaka-only-1`
- **education:** `counting/virgo-jupiter-1`, `two-house/libra-saturn-1` (E1), `periods/education-4th-lord-1`
- **children:** `counting/marriage-unchanged-1`, in `test/semantic-shared.test.ts`
- **`supports-only/validator-1`:** in each of the career, wealth, children and education files

`asymmetric` and `mixedWithoutContradiction` are asserted empty, or labelled editorial in the row per D6, in `domains.test.ts` and in the validator fixtures.

Fixed constraints, and how they are held:

- **OQ-DT-20 deferred; no marriage or personality result may change.** Marriage and personality keep `counting: 'base-fact'`; the five new domains use `counting: 'subject-kind'`. `marriage-unchanged-1` pins the marriage and personality rows, inputs and family verdicts of the nine review charts literally. It is a regression pin read once from `5c685e6`, not correctness evidence, and it says so. The regenerated `test/review/__out__` marriage, personality and popular-tradition sections are byte-identical to `5c685e6` on all nine charts (CRLF-normalised).
- **Strength before M5:** every strength clause returns `insufficient('FACT_NOT_COMPUTED', ['strength.shadbala'])` (O3), and none is proxied. The children 16.12 record says its "supports children's matters" is an inference from a verse about number.
- **Health is tendencies only:** no death, no longevity, no timing of illness, and the 8th house is never named (D4). `test/health-forbidden.ts` lints every content entry, the rendered domain and period text of 65 charts (five planet sets × 12 lagnas, plus unknown time), and the provenance-reader shown text. It covers death and longevity, the 8th house, illness wording, named diseases, body parts, stigmatising absolutes and ages of illness. The research §8 verse map is enforced on sourceRefs and reader sources.
- **Children are matters, not events:** period lines say only "children's matters come to the fore" (D5). `test/lint-children.ts` bans event words, child death, childlessness, a child's sex, number or age, adoption, and "birth"/"born" outside "birth time"/"birth chart"/"you were born" (and those too in period lines). It runs over every children entry in every select branch and over the provenance-reader `noteEn` and shown translations. Shown translations that said "sons" now say "children" (11.6, 7.2, 24.55, per OQ-DT-17), or are cut to the condition where the outcome states a sex (24.53a, 24.57).
- **Content:** English, house style, status `draft`, verses in brackets. Content version is unchanged.

## 2. Jyotish decisions taken from the texts

Recorded in each rule's provenance record (`scripts/provenance/records/<domain>.mjs`):

- **BPHS 24.109-120, the 10th lord by house** (pinned e-text l.1638-1663). Only six verses carry a work or status clause: 24.109 khyāta, 24.110 rājamānya, 24.116 karmahīna, 24.117 rājā/tatsamaḥ, 24.118 sarvakarmapaṭu, 24.120 rājagṛhe vyayaḥ. 24.111-115 and 24.119 have none. The old reader text "poor results for work (BPHS 24.114)" was wrong; 24.114 is poor results in general. The good-house text now cites each house's own verse; houses 3, 4, 5, 7 and 11 say "good results, though not for work by name". 24.116 is softened to difficulty in work; 24.120 is read (our reading) as costs of working life.
- **Career malefic company** rests on the "otherwise the reverse" clause of BPHS 21.4. Debilitation and combustion of the 10th lord are worded as our reading, not Parashara's.
- **Aspect clauses** cite BPHS 11.14 (_yo yo śubhair yuto dṛṣṭo bhāvo_), not 11.15, in career and wealth; 11.15a _tadīkṣaṇavaśāt_ stays a second source.
- **Education kāraka basis** is BPHS 3.13 (Jupiter _jñānasukhada_), 3.27 and PD 15.15 (Mercury _vidyā_). BJ 20.11 supplies only the dignity grades the reader text prints. Combustion stays on BJ 20.11, as "the §2 encoding" the spec names, the same as career and children.
- **Education 5th-lord texts** are worded per verse: 24.49a learned (24.49b unused), 24.52 of good intellect, 24.57 an author, 24.59 learned and an author. Only 70.3a (_guruṇā … vidyā_) is used for Jupiter's period.
- **Virgo-Jupiter** is in an enemy's sign: BPHS 3.55 counts Mercury as Jupiter's enemy.
- **Health:**
  - 12.2 _rogakṛd_ / _sarvarogahara_ is softened to "needs care" / "bodily ease" (§13.2).
  - K rests on 11.15b-16 (_naṣṭa_/_pīḍita_) for the Sun by analogy (editorial).
  - The health timing intro no longer credits 48.2 with the period method: 48.2 gives fame and happiness, and reading that as bodily ease is ours, by 12.1.
  - Shown text: 12.2 softened, 17.13-14 cut to the 6th in the yoga, 11.15b "ruined [naṣṭa]", 48.18-20 _pāpaphala_ "malefic results".
- **Children:** BPHS 16.12 (_bahavaḥ putrāḥ_) is a verse about number, so the 5th-lord strength reading is labelled an editorial inference. The 5th-from-Jupiter K rules count from Jupiter, as marriage's 7th-from-Venus does, so they need no lagna (pinned by a test; the row is still CHI-00 without a lagna).
- **Wealth:** the 48.7a 11th-lord caution keeps its draft flag (O5) and tells the reader that the verse can be read more than one way. The with-malefic single-lord reading is marked as ours (13.6b, V10).
- **Period-line house mapping (V3):** kendra or trikoṇa +; 2, 3, 6, 8, 11, 12 −. This is labelled editorial in every M6a timing record and intro: 48.8 says a lord in a good house gives good results but defines no good or bad house, and 48.18b-20a supports the − for the 3rd, 6th and 11th (8th in wealth). BPHS 48.12 is not cited by any M6a domain: it speaks only of trikoṇa lords in kendras and the reverse, and §10-§15 do not list it. Marriage keeps it, frozen.
- **Citations follow the records' locators:** 48.17b-18a, 48.18b-20, 48.4a, 70.3a, 24.49a. The registry keys (`BPHS 48.18-20`, `BPHS 70.3`, …) stay as they are; timing cites map to them in the r1a source check. PD 15.15 and 15.17 appear in records and table principles, and PD 15.17 in the career kāraka reader text. PD is not added to timing cites or content sourceRefs, because the citation matcher and VERSE_KEYS accept only BPHS and BJ, and the Phaladīpikā licence does not allow redistribution.

## 3. Deviations from the spec, and build changes

1. **Twinned rule ids.** Health's rules that §13.2 says to reuse from personality are `health.*` twins, and education's two B5 rules that §15.2 says to reuse from children are `education.bhava.benefic-in-5th` / `benefic-aspects-5th`. The reason: `src/domain/evaluate.ts` evaluates only the judged domain's rules, so a reused id would never fire, and the id also keys the reader text, so reuse would show the other domain's wording. Same logic, rung, direction and verse. Each twin's catalog header and record says this. The health twin `health.bhava.malefic-aspects-1st-without-benefic@1` was added in this pass; when it and the 12.3 joins-or-aspects rule fire on the same malefic, the reader sees two similar lines. **The spec agent should adopt twinning in §13.2 and §15.2 or change the evaluator contract.**
2. **S4 bridge** (`src/report/build.ts` `finishLines`). When the domain impact already has a supports sentence, the bridge falls back to lower-rung supporting lines (before, it took only counted ones). `timingSource` also matches a cite with an `a` suffix. Checked on the nine review charts: no marriage or personality line changed, and two health lines changed.
3. **`houseKey` rule argument** (`matchArgs`): the raw house number as a string, or `none`, so per-house reader texts can select on it. Review rule M1 forbids selecting on the display-only `house`.
4. **Row basis, which is validator metadata and never rendered:** CAR-05 is `editorial`, as a mirror of the editorial CAR-04. WLT-03 is `classical`: its cell and its mirror WLT-02 carry no editorial label, and "softened" describes wording. CHI-05 stays `editorial` ("Exact mirror of" CHI-04).
5. **`decision.test.ts`:** the marriage and personality checks now accept §16 fixture names as well as §8. In the M6a check, a state cell's trailing `, worded "…"` is the reader wording and is stripped before comparison.
6. **Web tests.** Every domain card with period lines now renders its own `periods` chevron, so queries that assumed one (marriage) are scoped to `domain-marriage`: `readings.test.tsx` (plan order, periods), `r2.test.tsx` (closed chevrons; the chevron-name check now pins the marriage card exactly and requires the other cards' names to come from the same three), and the e2e `readings.spec.ts` (plan order, period Why?). The e2e suite is outside the gate and was not run in this pass.
7. **Test timeouts.** Three heavy tests now carry an explicit timeout: engine `dasha.test.ts` ADs-partition (30 s), engine `uncertainty.test.ts` `[performance]` (60 s; it is labelled "reported, not gated") and predict `provenance.test.ts` `--check` (60 s; it spawns node). Each passes alone well inside 5 s, but under the whole-suite run, which M6a made larger, they crossed vitest's 5 s default (dasha was measured at 4961 ms; two `pnpm verify` runs each failed on two of the three). No engine code changed.

## 4. Counts

- vitest, whole repo: 71 files, 7780 tests, all passing. `@jyotir/predict`: 24 files, 7276 tests.
- pytest (`reference/python`): 35 passed.
- Provenance: 140 records in `packages/predict/provenance/`, `--check` up to date.
- Web budget (gzip initial JS per page, limit 250 KB): compatibility 208.8 KB, report 194.0 KB, generate 182.8 KB, people 165.3 KB, the rest 146.0 KB. `swe.wasm` is 188.3 KB (limit 300 KB). The lazy engine worker chunk is 93.7 KB.

## 5. Not done, or left as is

- The malefic in the with-malefic texts (career 10th lord, wealth 2nd lord, children 5th lord, health lagna lord) is still not named. The text names the lord and says "with a malefic". The nature/bridge clause describes the lord. It is correct but less specific than it could be.
- `collapseLowerRung` (`src/report/build.ts`) groups lower-rung lines by rule key only, so it can merge lines from different frames. Shared with marriage, so not changed here.
- The period-line "lacking strength" lean (`src/timing/period-lines.ts` ~311-316) uses debilitation, an enemy's sign or combustion as a proxy. It is shared with marriage, so it is untouched until M5 brings strength.
- The career and health yoga malefic texts lack the BPHS 3.11 nature clause that the other with-malefic texts gained in `c0dc5d4`.
- Some career, wealth and education verse locators still omit a half-verse letter where the record holds only one half.

## 6. For the owner and the spec agent

Spec defects and ambiguities (not edited; `docs/spec/` belongs to the spec agent):

1. **§16.5 `own-house-lord-1` is astronomically impossible.** Mercury in Virgo with the Sun in Aries puts them at least 120° apart, and Mercury is never more than about 28° from the Sun. The test uses a schematic chart.
2. **§13.2 and §15.2 ask for rule-id reuse across domains**, which the per-domain evaluator cannot honour (§3 item 1).
3. **§11.1** lists only 24.111, 24.114 and 24.119 as having no work clause; 24.112, 24.113 and 24.115 have none either (§2).
4. **Mirror rows' principle cells:**
   - CAR-05 ("Mirror of CAR-04. 21.3a, 21.18") lacks the editorial label of the row it mirrors.
   - CHI-05 ("Exact mirror of CHI-04") omits 16.7 _kaṣṭāt_, on which it rests as CHI-03 does.
   - WLT-05 ("Mirror of WLT-04") omits 22.11, which WLT-03 names.
   - `SPEC_VERSE_GAPS` in `decision.test.ts` lists the two verse gaps; drop them when the cells are fixed.
5. **§14.2 N** says "the 5th of D7 (the B rules)", but only benefic-in-5th has a D7 frame in code (following the marriage D9 precedent), while example C2 (§14.4) says "no benefic is in or aspects D7 Cancer". Which is meant?
6. **§13.2** cites 11.15 for malefic-aspects-1st, but 11.15 has no malefic-aspect clause. The twin cites 12.3, as §7.2 does. §13.2 gives 11.14 for benefic-aspects where §7.2 gives 12.4; we follow §13.2 and keep 12.4 among the sources. HLT-02's principle omits 12.4.
7. **§12.1 l.571** prints _mṛtyujāla_, contrary to V12.
8. **EDU-03's state cell** mixes reader wording into the state value (`challenging, worded "…"`), as do the HLT and CHI lean rows. The test strips it, but a separate column would be cleaner.
9. **§16** names fixtures per domain, but `decision.test.ts`'s fixture check knew only §8. It now accepts both.
10. **research §8** names banned verses, not terms. The health lint's term list is our reading of it.

Owner flags (no action taken):

- **The "lacking strength" proxy** in period lines (§5): replace it with real strength in M5.
- **24.114/24.115 (V18):** settled from the e-text as in §2. Please confirm against a printed edition.
- **OQ-DT-20** (counting rule for marriage and personality) stays deferred. Adopting `subject-kind` for them would change their rows and needs your decision.

## 7. Worktrees

Merged and removed:

- the four finishing crews
- the integration builder and two auditors
- the five recovered domain worktrees
- four stale older worktrees (`agent-a2e26f50…`, `agent-abc3123f…`, `agent-ac95e115…`, `agent-aaa5f4b4…`). Their leftovers were older drafts of files that `m6a/domains` holds in newer form, plus one scratch script.

Left alone: `r2/review-fixes` (`agent-a3074357…`) and `C:\sw\horoscope-r1b`, which are not M6a's.

## M6a.1 status (paused 2026-10-31)

M6a.1 is the follow-up on the owner's decisions 1-10 on this report and on an independent review. It started from `069c70a`. The owner paused it while the Truss UI is fixed, and a new session resumes it from this section. Nothing is pushed.

Items 2 and 3 were merged into `m6a/domains` at `9631d68`. The review fixes F1-F8 and G1-G3 follow, in "M6a.1 follow-up" at the end of this file. `pnpm verify` is green on `worktree-agent-a5d0b9477f3c3a269` at `5ed295a` (2026-10-31, 8061 vitest tests and 35 pytest tests, plus format, lint, typecheck, depcruise, the web build and budget).

| #   | Item                                                     | Status           | Where                                                                                                         |
| --- | -------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Test timeouts accepted                                   | done (no change) | -                                                                                                             |
| 2   | Twin factory and parity test                             | done, merged     | `8e0b5fd`; in `m6a/domains` at `9631d68`                                                                      |
| 3   | OQ-DT-20: marriage and personality on subject-kind       | done, merged     | `bbe201f`, `30ad6e9`, `29b7ee6`; in `m6a/domains` at `9631d68`                                                |
| 4   | Review-output gate test, fired-id pin                    | done, merged     | `ecddc76`                                                                                                     |
| 5   | Children vargottama L and K                              | done, merged     | `4eed6ee` and the §16.4 named tests `fb4e529`; merge `41d5404`                                                |
| 6   | Health 12.3: one line per malefic                        | done, merged     | `b03199d`; merge `a354abf`                                                                                    |
| 7   | §2.3(b) highest input                                    | done, merged     | `31509ea`; merge `41d5404`                                                                                    |
| 8   | V18 e-text note                                          | done, merged     | `45b0e94`; merge `a354abf`                                                                                    |
| 9   | Spec agent: defects, twins, OQ-DT-20, vargottama, 2.3(b) | done, merged     | `5ac014c`, `5c57108`; merge `612cbad`; prettier fix `1696e46`. Spec v0.4.0-draft, `docs/spec/review-M6a.1.md` |
| 10  | Done criteria                                            | done             | see "M6a.1 follow-up" below                                                                                   |

All other M6a.1 worktrees are merged and removed. `r2/review-fixes` and `C:\sw\horoscope-r1b` are not M6a's.

### Merged items, in brief

- **4.**
  - `test/review-output.test.ts` renders the nine review reports from the committed facts and compares them with `test/review/__out__`, CRLF-normalised. It uses `test/review/render.ts`, the function the generator also uses.
  - The `marriage-unchanged-1` pin in `test/semantic-shared.test.ts` also records the judged and counted-under `ruleId@version` per family and frame, unioned over birth-time segments.
- **5.** Children vargottama.
  - Rules: `children.bhavesh.vargottama@1` and `children.karaka.vargottama@1`. Both cite BJ 1.14; K also cites BPHS 32.34, where career's K cites PD 15.17.
  - Provenance records, content lines, 6 fixtures per rule, and the four §16.4 named tests.
  - Review output:
    - indira-gandhi: a Mars vargottama line under L. Row and state unchanged.
    - synthetic-b: children goes from CHI-99 mixed to **CHI-02 favourable**. Jupiter, the kāraka, is vargottama, and its dignity match outranks the Saturn placement affliction.
  - Not written: `fixtures/v3/rules-independent/` files for the two rules, because the builder had seen the rule code.
- **6.** Health 12.3.
  - `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@2` states only a malefic joining the 1st. A malefic aspecting the 1st is stated only by the twin `malefic-aspects-1st-without-benefic`. @1's aspect matches were always duplicates of the twin's, on the same rung and with the same direction.
  - Tests:
    - Against a frozen @1, on the 65-chart set and the nine charts: health state, row, inputs and family verdicts are unchanged.
    - One line per malefic.
  - Review output: five duplicate lines removed (m-gandhi, synthetic-a-window, synthetic-b ×2, tendulkar), and one synthetic-b summary sentence that read the same Saturn aspect.
  - The id still says "joins-or-aspects".
- **7.**
  - In `vargottamaStep`, a graha's vargottama goes to its highest role in the §2.2 order.
  - If that input has no ref, the graha is listed there and no match is added. It never falls through to a lower input.
  - No current domain's output changed. The test is in `test/domains.test.ts`.
- **8.**
  - "Read from the e-text only; printed edition not checked." is on these records:
    - `career.bhavesh.10th-lord-in-good-house@1`
    - `career.bhavesh.10th-lord-in-dusthana@1`
    - `education.bhava.10th-lord-in-5th@1`, which cites the shared 24.113.
  - The test is in `provenance.test.ts`.
- **9.** Spec v0.4.0-draft.
  - The ten §6 defects are fixed. The code cells and `decision.test.ts` are updated, and `SPEC_VERSE_GAPS` is dropped.
  - Added: twins (§2.5, 11 pairs), OQ-DT-20 adopted and closed, children vargottama (§16.4), the exact §2.3(b) wording, 12.3@2.
  - Renamed: `marriage-unchanged-1` is now `marriage-personality-pin-1`. The code carries the new name only on the WIP branch.
  - **Until the WIP branch merges, the spec is ahead of `m6a/domains`:** it already states `marriage@0.3.0-draft`, `personality@0.3.0-draft` and subject-kind counting for all seven domains.

### On the WIP branch (items 2 and 3)

- **`bbe201f`**: the lord comes first in `marriage.bhavesh.7th-lord-with-malefic@2` and `personality.bhavesh.lord-with-malefic@2`.
  - Touched: provenance (@1 deleted, @2 added), content keys, 6 fixtures and test literals. The health twin stays @1.
  - `src/report/build.ts` gives the companion its own message args. `collapseAlternatives` ignores `associate`; without that, wealth lines doubled.
  - The subject-convention test in `m6a-generic.test.ts` now covers all seven domains.
- **`8e0b5fd`**: `src/rules/twins.ts`, one factory per pair.
  - `test/twins.test.ts` (`V3/semantic/twins/equivalence-1`) checks the 11 pairs on 74 charts.
  - Children's benefic-in-5th is also read in D7; education's is not.
  - `education.bhavesh.5th-lord-own-or-exalted` is not a twin: it reads D1 dignity, where children's reads the frame's varga dignity.
  - No twin's output changed.
- **`29b7ee6`**: `counting: 'subject-kind'` for marriage and personality; tables `@0.3.0-draft`.
  - The pin is renamed and regenerated, and `__out__` is regenerated.
  - Tests edited: `semantic.test.ts`, `mutation-gaps.test.ts`, `r1a.test.ts` (the S4 example is now M. Gandhi's career Moon), `r2.test.ts` (the synthetic-a-window lead) and `review.test.ts`.
  - The marriage counted-once text (`content/en/marriage/report.json`) now chooses its wording by family. Otherwise it would claim "Jupiter is also the lord of the seventh house".

**Changed lines from item 3, per review chart.** This is the builder's list and has not been checked independently. Only the marriage and personality sections change. Popular tradition is byte-identical on all nine charts (CRLF-normalised).

- **synthetic-b:** no change.
- **indira-gandhi, personality:** "The Moon aspects your lagna… (BPHS 12.4)" becomes "The Moon is also the lord of your lagna, so its condition is counted once…". Reason: the Moon rules the Cancer lagna; the lord input outranks the house (§2.2 item 3).
- **m-gandhi, marriage:** "Jupiter occupies the seventh house… (BPHS 11.14)" becomes "Jupiter is also read from Venus… counted once". Reason: Jupiter in Aries is the 7th from both the Libra lagna and Venus; the kāraka outranks the house. The summary's opening clause "There is real support…" goes, and "Affection and the pleasures…" is added.
- **m-gandhi, personality:**
  - "Venus occupies your lagna" and the 12.5 yoga line both become the counted-once line. Reason: Venus rules Libra.
  - The lagna family goes from Mixed to Challenging; its summary "pulls both ways" becomes "is under strain".
  - The yoga family goes from Favourable to Counted elsewhere.
  - In the domain summary, "pleasing presence" becomes "mind and feelings tend to be steady".
- **nehru, personality:**
  - The waning-Moon malefic-in-1st line becomes the counted-once line. Reason: the Moon rules Cancer.
  - The domain goes from "Some real support, some strain" to "Well supported".
  - The lagna family becomes Counted elsewhere, and the summary loses "run down".
- **synthetic-a, personality:**
  - Mercury's malefic-in-1st line and the yoga become the counted-once line, under Mercury as lagna lord.
  - The summary drops "quick-minded" and adds "well-being may feel some pressure".
- **synthetic-a-window, personality:**
  - Everything listed for synthetic-a.
  - Two "at another time" lines are now counted under the lagna lord: Venus in the lagna, and the Moon aspecting the lagna with no benefic aspect.
  - The state note "mixed or no deciding finding" becomes "no deciding finding".
  - The summary loses its "Each of these points depends…" lead.
- **synthetic-c, personality:** the Moon-sign yoga becomes "Venus is also the lord of your Moon sign…".
- **tagore, personality:** the benefic-aspect line and the yoga become the counted-once line, under Jupiter as lagna lord.
- **tendulkar, personality:** as tagore, under Mercury as lagna lord.

Pin diff (rows and states):

- Nehru personality: PER-99 mixed → PER-02 favourable (B c → n).
- M. Gandhi personality: B m → c.
- synthetic-a-window personality: B m → c in the first run, c → n in the 12× run.
- Everything else changes only which line is counted under which family.

Two effects the owner expected did not appear on the nine charts, and no fixture shows them yet:

- Venus's dignity is kept when Venus is only the 7th lord's companion.
- Marriage occupant matches move under bhavesh.

### To finish M6a.1 (as planned; see the follow-up below for what was done)

1. Get an independent review (`kit:reviewer`, opus) of `612cbad..29b7ee6` on `wip/m6a1-items-2-3`.
2. Merge the branch into `m6a/domains`. It lacks only the test-only commits `fb4e529` and `1696e46`.
3. Bump the content version `0.4.1-r3` → `0.4.1-r4` (`content/en/report.json`) and update the tests that pin it.
4. Regenerate `__out__` (`pnpm --filter @jyotir/predict review`) and run `pnpm verify`.
5. Add semantic fixtures for the two unobserved effects above. (The first is done, F5. ~~The second~~: superseded by F2, no fixture needed.)
6. Clean up:
   - With the owner's agreement, remove the now-unused `'base-fact'` counting mode from `evaluate.ts` and `spec.ts`.
   - Fix the stale "marriage, personality today" comment on `KarakaMode` in `src/domain/spec.ts`.
   - Fix the stale `marriage@0.2.0-draft` example at `docs/spec/contracts.ts:432`.
7. Replace this section with the final M6a.1 section. Keep the changed-line list, re-checked against the merged `__out__` diff `ecddc76..HEAD`, CRLF-normalised.

Owner decisions open:

- Rename the 12.3 id to drop "or-aspects"?
- Is item 8's education record in scope?
- Should children K cite BPHS 32.34, not PD 15.17?
- Independent fixtures for children vargottama.

### M6a.1 follow-up (review fixes F1-F8)

These are on `worktree-agent-a5d0b9477f3c3a269`, from `9631d68`. `pnpm verify` is green at `203e539`: 8056 vitest tests and 35 pytest tests, plus format, lint, typecheck, depcruise, the web build and budget. The content version is now `en@0.4.1-r4` (`203e539`).

- **F8** (`834cdbd`): the root `vitest.config.ts` sets `testTimeout: 20_000`. The whole-suite 5 s timeouts of item 1 no longer fail the gate.
- **F6** (`d4aee35`): the unused `'base-fact'` counting mode, `CountingMode` and `DomainSpec.counting` are removed. `splitSameGraha` stays exported, as `family.test.ts` and `mutation-gaps.test.ts` still test it. The stale `KarakaMode` comment in `src/domain/spec.ts` and `docs/spec/contracts.ts:432` are not touched.
- **F2** (`4c73e09`, `d6f8d9d`): `src/domain/evaluate.ts` counts in two passes per frame. A subject that holds no role in the frame (not the lord of a domain house there, not a karaka) ranks the bhava input above karaka and yoga. New test `V3/semantic/counting/no-role-to-bhava-1`. The children test is now `no-role-to-bhava-2` and is inverted. Decision tables §2.2 and §16.6 and `review-M6a.1.md` decision 8 are updated; table versions are not bumped. **This reverses the direction of owner example O2** (K over B for a no-role planet).
  - m-gandhi, marriage (MAR-99 mixed, unchanged): the house line "Jupiter occupies the seventh house from your lagna… (BPHS 11.14)" is back under "Seventh house, from the lagna". The K line "Jupiter is also read from Venus…" becomes the counted-under line. The summary loses "Affection and the pleasures of married life are well supported."
  - No other chart or domain state changes.
- **F1** (`31dc234`): in `collapseAlternatives`, an alternative group varies at most one named planet, and the lord slot lists every lord. Tests: `r1a.test.ts` 'R1a S11'.
  - synthetic-a-window gains the dropped lord in three lines: marriage D9 "Saturn or Jupiter, lord of the seventh house of your navamsa…", career "Saturn or Mars, lord of the tenth house from your lagna…", wealth "Jupiter or Venus, lord of your eleventh house from your lagna…".
- **F3** (`d2f32ba`): five malefic-companion texts (health lord, career 10th lord, children 5th lord, wealth 2nd lord and 11th lord in trika) explain the companion's nature, not the lord's. `collapseAlternatives` counts the companion slot only when the text prints it, and a separate line no longer splits its rule's group. Tests in `semantic-health.test.ts` and `r1a.test.ts` S4.
  - m-gandhi: career, the Moon 10th-lord line loses the waning-Moon clause and its bridge. Wealth (Mars 2nd lord), health (Venus lagna lord) and children (Mars 5th lord from the Moon) gain the "Mercury, in the company of…" clause.
  - indira-gandhi, wealth: the Sun 2nd-lord line gains the Mercury clause.
  - synthetic-a-window: in wealth, the clause moves from the Mercury line to the Sun line, and a Moon-frame Jupiter alternative line with the clause is added. In health (Mercury lagna lord) and children (Mercury 5th lord, both frames) the clause goes.
  - synthetic-a: health, the Mercury lagna-lord line loses the clause and bridge.
  - synthetic-b: career, three Mercury 10th-lord lines lose the clause and bridge. In wealth, Venus 11th lord and the Sun 2nd lord (Moon frame) gain the Mercury clause. In children, Mars 5th lord (both frames) gets a separate line with the Mercury clause beside the "more than one malefic" collapse line; `collapseLowerRung` keeps the nature-reason match out of the group.
  - synthetic-c: Mercury 2nd lord from the Moon (wealth) and 5th lord from the Moon (children) lose the clause and bridge.
  - Not fixed: `career.karaka.with-malefic@1` and `education.karaka.with-malefic@1` still explain the subject with `{nature}`. They are right today only because the subject there is Mercury.
- **F4** (`9eea1ea`): `twins.test.ts` checks that each twin's `exceptionOf` names its own domain.
- **F5** (`7f7a0bd`): `V3/semantic/counting/venus-companion-1` covers the first unobserved effect: Venus as the 7th lord's benefic companion keeps its own dignity match under K. No marriage rule can make Venus a malefic companion.
- **F7** (`0a3d888`): every same-graha counted-under line names the heading it is read under and how the planet stands there, e.g. "The Moon also rules your lagna, so it is read under "Lagna lord, in the birth chart" and not counted again here." The dashamsa frame label is cut before its parenthetical note. All 53 such lines on the nine charts change wording only; m-gandhi marriage reads "Jupiter also occupies the seventh house…". New test for the aspect wording in `r1a.test.ts`.

~~Still open: the second unobserved effect (marriage occupant matches move under bhavesh) has no fixture~~: superseded by F2, no fixture needed (F2 sends a no-role occupant to bhava instead). The owner decisions listed above remain open.

### M6a.1 follow-up (review fixes G1-G3)

These follow F1-F8 on the same branch: `cd6ae49`, then the content bump to `en@0.4.1-r5` (`5ed295a`). `pnpm verify` is green at `5ed295a`: 8061 vitest tests and 35 pytest tests. Review-output changes against `69d9e2f`: 122 text lines on the nine charts (synthetic-b 30, synthetic-a-window 28, synthetic-a 16, m-gandhi 14, synthetic-c 14, indira-gandhi 12, tendulkar 8, tagore 6, nehru 3), mostly career and wealth, plus the version line on each.

- **G1**: BPHS 3.11 'krūraḥ krūrayuto budhaḥ' makes Mercury cruel through its company, so a Mercury whose only malefic companion is the subject graha is no malefic beside it. `src/rules/common.ts` gains `maleficTo` and `besideHasNature`. They are used by career (10th lord, karaka), education karaka, children 5th lord, marriage 7th lord, wealth 2nd lord and 11th lord in trika, the health 6th-lord yoga and the lagna-lord twin. Bhava occupant and aspect rules still count such a Mercury, because the house is the subject (new fixture health `boundary-2`). Other fixtures: children `boundary-1` is now empty, plus `positive-3`; career karaka `positive-2` has one match; marriage gains `negative-2` and `positive-3`. Provenance interpretations cite the new `MALEFIC_BESIDE`. The Moon's nature depends only on paksha (`src/facts/nature.ts`), so company never changes it.
  - m-gandhi marriage loses the family "Lord of the seventh, from the lagna: Challenging" (Mars with Mercury only). The summary sentence "At times married life may feel weighed down…" becomes "There may be some friction at home, which patience on both sides eases."
  - synthetic-a-window marriage loses the family "Lord of the seventh, from the Moon: Depends on your exact birth time" (the Sun with Mercury only).
  - No domain or row state moves. The `semantic-shared.test.ts` pins for those two families are moved on purpose.
  - Lines removed: the Sun's karaka-of-work line with Mercury on every chart where they are joined (indira-gandhi, synthetic-a and its window, synthetic-c, tagore); the Sun 2nd-lord Mercury line (indira-gandhi, synthetic-a-window); m-gandhi Mars as 2nd lord and as 5th lord from the Moon with Mercury.
  - Mercury's "in the company of" list leaves out the subject (synthetic-b: "in the company of Mars and Rahu" for the Sun).
- **G2**: `career.karaka.with-malefic@1` and `education.karaka.with-malefic@1` name the companion, as F3 did ("Mercury, a karaka (significator) of work, shares a sign with Mars, a malefic."). The Mercury self-nature clause and its bridge go (m-gandhi, tagore, synthetic-a, -b, -c). The S4 bridge test now uses synthetic-b.
- **G3**: the with-malefic texts name the malefic, about 50 lines. The wealth 2nd lord uses a new `companionHow` argument ("shares a sign with" / "is aspected by"). Known rough edges: an alternative group can read "is aspected by Mars, Saturn or the Sun, a malefic", and the children collapse line "shares its sign with more than one malefic" still names none.

# M3a handoff: prediction framework in `packages/predict` (no content yet)

Date: 2026-10-20. Branch `m3a/predict-framework` from `origin/main` @47065ff. Scope: the
framework that turns Facts into rule matches, family verdicts, merged frames and decision-table
domain verdicts (plan §6, `docs/spec/decision-tables.md` v0.2.0-draft), the typed
functional-nature module, the provenance registry and **one** example rule end to end. No
prediction content and no paragraphs. `packages/engine/**` was not touched (a sibling agent is
extending it in parallel).

## 1. What was built

| Item              | Where (under `packages/predict/`)                                                                                                                                                                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types             | `src/types.ts`: re-exports the predict-side contract types from `@jyotir/engine`; adds `Rule`, `FactsView`, `PlanetView`, `Insufficient`, `RUNGS`, `ruleKey`                                                                                                                             |
| FactsView         | `src/facts/view.ts` (`FactsSource` = the `Pick` of Facts predict may read; `factsView(snapshot)`), `src/facts/segments.ts` (`segmentFacts`: elementary segments = union of every Segmented boundary in the window)                                                                       |
| Family evaluation | `src/family/evaluate.ts` (`evaluateFamily`, `resolveExceptions`), `src/family/order.ts` (canonical order, base-fact independence, frame anchors), `src/family/same-graha.ts` (§2.2)                                                                                                      |
| Frames            | `src/frames/merge.ts` (§3.2 table `D1_MERGE`, `mergeD1`, `combineVarga` for N), `src/frames/dedupe.ts` (§3.1 `moonMergesIntoLagna`, §3.3 `applyVargottama`)                                                                                                                              |
| Decision tables   | `src/decision/types.ts` (tables as data + condition builders), `engine.ts` (`decide`, first match, `Result`), `validate.ts` (`validateTable`), `tables/marriage.ts`, `tables/personality.ts`                                                                                             |
| Domain evaluator  | `src/domain/spec.ts` (`MARRIAGE`, `PERSONALITY`: house, karakas, frames, table, vargottama rule refs), `src/domain/evaluate.ts` (`evaluateDomain` → `DomainVerdict` + per-segment detail)                                                                                                |
| Functional nature | `scripts/gen-functional-nature.mjs` → `src/data/functional-nature.ts` (generated, prettier-formatted); `src/functional-nature/` (`functionalNature(lagnaSign, graha)`, `yogakarakas`, `disputedEntries`, `functionalNatureProblems` validator)                                           |
| Provenance        | `provenance/marriage.bhavesh.7th-lord-own-or-exalted@1.json` (the spec example, verbatim); `src/provenance/locator.ts` (`formatLocator`); validation in `test/provenance.test.ts` with ajv 2020 + ajv-formats against `docs/spec/provenance.schema.json`                                 |
| Example rule      | `src/rules/marriage/bhavesh-7th-lord-own-or-exalted.ts`, catalogue `src/rules/catalog.ts` (`RULES`, one rule), helper `src/rules/match.ts` (`matchOf`)                                                                                                                                   |
| Tests             | `test/{family,frames,decision,semantic,rules,provenance,functional-nature,mutation-gaps}.test.ts`; builders `test/helpers.ts` (schematic charts, test rules), `test/fixtures/` (schematic rules, rule fixtures), `test/spec-text.ts` (reads tables straight out of `decision-tables.md`) |
| Mutation testing  | `stryker.conf.json` + `vitest.config.mjs` (StrykerJS 10, vitest runner, scoped to `src/{family,frames,decision}/**`). Run: `cd packages/predict && pnpm exec stryker run`. Not in `pnpm verify`                                                                                          |

Dependencies added to `packages/predict`: `@jyotir/engine` (workspace; types plus `GRAHAS`,
`SIGN_LORDS`); dev: `@types/node`, `fast-check`, `ajv`, `ajv-formats`, `@stryker-mutator/core`,
`@stryker-mutator/vitest-runner`. `pnpm depcruise`: no violations (predict imports engine only).

### 1.1 Design in one paragraph

A `Rule` is static data plus a pure `evaluate(facts: FactsView, frame)` returning `RuleMatch[]`
or `Insufficient`. Its rung (`precedence`), family, frames, direction and `exceptionOf` are
declared on the rule, so an unevaluated rule still knows the rung it would have matched on, and
the evaluator rejects (as a `Result` failure) any match a rule emits that is not its own.
`evaluateDomain(spec, rules, facts)` splits the time window into elementary segments; per
segment it builds a `FactsView`, merges the Moon frame into the lagna when they share a sign,
evaluates every rule of the domain in every frame it declares, applies vargottama (§3.3) and the
same-graha rule (§2.2), evaluates each (family, frame), merges lagna + Moon into `D1(F)` and the
D9 families into `N`, and runs the table. `bySegment` merges adjacent equal `{state,
decisionRow}`; `certainty` is `time-sensitive` iff more than one remains. Every output array is
canonically sorted, so results do not depend on rule order.

### 1.2 Types and the planned move

The predict-side types (`RuleMatch`, `FamilyId`, `Frame`, `FamilyVerdict`, `DomainVerdict`,
`Report`, …) still live in `packages/engine/src/contracts.ts` and are only **re-exported** from
`packages/predict/src/types.ts`. They were not deleted from the engine. **Planned move (M3b,
after the engine's parallel work lands):** move the `// predict` section of `contracts.ts` into
`packages/predict/src/contracts.ts`, keep `DiagnosticCode`'s `RULE_CONFLICT` in the engine (or
split the code union), and update `docs/spec/contracts.ts` in the same change.

## 2. Spec ambiguities resolved (each pinned by a test)

| #   | Ambiguity                                                                                                              | Reading chosen (most consistent with the spec)                                                                                                                                                                                                                                                             | Pinning test                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A1  | What `exceptionOf` names                                                                                               | The rule key `<ruleId>@<ruleVersion>` (as the provenance records' `exceptions` and the §2 combustion example do). A bare id or another version cancels nothing                                                                                                                                             | `family.test.ts` "PIN: exceptionOf names `<ruleId>@<version>`"                                                             |
| A2  | Exceptions that target exceptions (chains, cycles); order of application                                               | Fixed point (grounded reading): a match is removed iff a **surviving** exception targets it. A→B→C: B is removed, C survives. A cycle removes nothing and raises `RULE_CONFLICT`. Order-independent by construction                                                                                        | `family.test.ts` "PIN: chains…", "PIN: a cycle…"; `mutation-gaps.test.ts` cycle diagnostic                                 |
| A3  | Scope of an exception                                                                                                  | Only matches of the same (family, frame) (the family evaluator's input). No cross-family cancellation                                                                                                                                                                                                      | implicit in `evaluateFamily` input; same-graha tests                                                                       |
| A4  | Non-independent disagreement on the deciding rung                                                                      | Still `mixed`, plus one `RULE_CONFLICT` warning per pair (§2.1 says so); independent disagreement gives no diagnostic                                                                                                                                                                                      | `family.test.ts` "PIN: non-independent disagreement"                                                                       |
| A5  | Frame anchor in independence                                                                                           | Excluded per frame: `(Lagna, D1)` in lagna, `(Moon, D1)` in moon, `(Lagna, D9/D10)` in varga frames. Applied both to independence and to the §2.2 overlap test                                                                                                                                             | `family.test.ts` "PIN: the frame anchor is not a base fact"; same-graha "PIN: the frame anchor does not create an overlap" |
| A6  | Insufficient vs mixed when both apply                                                                                  | Step 1 wins: an unevaluated rule at or above the deciding rung makes the family `insufficient` even if the rung disagrees                                                                                                                                                                                  | `family.test.ts` "PIN: insufficient wins over mixed"                                                                       |
| A7  | `modifies` exception in the output                                                                                     | Removes its target, never decides, but stays in `because` for display (the "cancelled" finding)                                                                                                                                                                                                            | `family.test.ts` cancellation-1                                                                                            |
| A8  | What `overriddenBy` holds                                                                                              | The **removed** matches (as §2 step 2 and fixture combust-own-sign-1 say), despite the field name                                                                                                                                                                                                          | `family.test.ts`, `semantic.test.ts` combust-own-sign-1                                                                    |
| A9  | Combining D9's families into N (§3.4 says "with the §3.2 table", which is binary and asymmetric only for insufficient) | Any insufficient D9 family → N insufficient (MAR-01's reasoning: an insufficient input could change the row); otherwise fold the symmetric part of §3.2 (n/a neutral, fav+chal or any mixed → mixed)                                                                                                       | `frames.test.ts` "PIN: any insufficient D9 family…"                                                                        |
| A10 | Where the dropped D9 vargottama dignity match goes                                                                     | Into `countedUnder` of the D9 family verdict (it is counted elsewhere: the D1 vargottama match). `countedUnder`'s doc names §2.2 only                                                                                                                                                                      | `semantic.test.ts` vargottama-1 "no D9 karaka dignity match"                                                               |
| A11 | Which D9 matches are "the D9 dignity match for that graha"                                                             | D9 frame, dignity rung, with `(graha, D9)` among its base facts (any family)                                                                                                                                                                                                                               | `mutation-gaps.test.ts` "only D9-frame, dignity-rung matches…"                                                             |
| A12 | Vargottama roles and rules                                                                                             | Roles in the lagna frame: lord of the domain house (bhavesh) and the domain karakas. The vargottama match is emitted by the framework from a per-domain `VargottamaRuleRef` (content, M3b); with none configured the graha is only listed. Debilitated/enemy D1 dignity → no match (OQ-DT-6), still listed | `frames.test.ts` section 3.3; `semantic.test.ts` vargottama-debilitated-1                                                  |
| A13 | §2.2 overlap against which bhavesh matches                                                                             | All bhavesh matches emitted in that frame, including ones an exception later removes (the condition belongs to the lordship whatever bhavesh decides)                                                                                                                                                      | `semantic.test.ts` same-graha-1 (both cases)                                                                               |
| A14 | Family with no rules at all                                                                                            | `n/a` (no indicator either way)                                                                                                                                                                                                                                                                            | `semantic.test.ts` all-silent-1                                                                                            |
| A15 | `DomainVerdict.state` with several segments                                                                            | The segment containing `resolved.utc` (the last one starting at or before it). With unknown time every segment is MAR-00/PER-00 anyway                                                                                                                                                                     | `semantic.test.ts` segmented-moon-1 "the verdict is the state of the segment containing the stated time"                   |
| A16 | Time segments                                                                                                          | Elementary segments = union of the boundaries of every Segmented fact predict reads (lagna frame, all planets, D9/D10, aspects, conjunctions, paksha), not only the Moon's                                                                                                                                 | `semantic.test.ts` segmented-moon-1 (three segments), unknown-time-1                                                       |
| A17 | MAR-00/PER-00 "lagna frame unavailable"                                                                                | A separate table input `lagnaAvailable` (= `lagnaFrame` present), so the validator enumerates 2 × 5^k                                                                                                                                                                                                      | `decision.test.ts` "covers 2 x 5^k combinations"                                                                           |
| A18 | Moolatrikona for the example rule                                                                                      | Counts as own sign (the record's interpretation)                                                                                                                                                                                                                                                           | `rules.test.ts` boundary-1                                                                                                 |

## 3. Table validator results (`validateTable`, all 2 × 5^k contexts)

Both draft tables were transcribed **verbatim** (ids, order, states, the condition cell and the
"Principle encoded" cell); a test parses `decision-tables.md` §6.3 / §7.3 / §3.2 / §8 and
compares, so drift from the spec fails the build.

| Check                                                                               | marriage@0.2.0-draft (1250 contexts)                                                                        | personality@0.2.0-draft (250 contexts)                                              |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Uncovered combinations                                                              | none                                                                                                        | none                                                                                |
| Unreachable (fully shadowed) rows                                                   | none                                                                                                        | none                                                                                |
| `mixed` without a contradiction (§1.1)                                              | none                                                                                                        | none                                                                                |
| Insufficient leaks (no lagna or an insufficient input but a non-insufficient state) | none                                                                                                        | none                                                                                |
| Favourable/challenging mirror (§5)                                                  | symmetric for every context                                                                                 | symmetric for every context                                                         |
| Tail order (§5: no-indication, leans-fav, leans-chal, otherwise→mixed)              | ok                                                                                                          | ok                                                                                  |
| Rows firing (lagna available half + no-lagna half)                                  | MAR-00 625, MAR-01 369, MAR-02 3, MAR-03 4, MAR-04 2, MAR-05 3, MAR-97 1, MAR-98 10, MAR-98c 10, MAR-99 223 | PER-00 125, PER-01 61, PER-02 6, PER-03 6, PER-97 1, PER-98 3, PER-98c 3, PER-99 45 |

**FINDINGS (reported, not fixed):**

1. **Rows without a §8 semantic fixture.** §5 requires ≥ 1 fixture per row. §8 names none for
   **MAR-04, MAR-05, MAR-98** and **PER-00, PER-02, PER-03, PER-97, PER-98, PER-98c**. M3a covers
   every row with a table-level case (`decision.test.ts` "one case per row") and several with
   pipeline fixtures, but the spec's fixture list should be extended (spec agent).
2. **Overlaps are all intended** (a specific row ahead of a fallback), but the fallback rows are
   **not self-contained**: MAR-98/98c (and PER-98/98c) also hold for 115 (resp. 31) contexts that
   contain an `insufficient` input or no lagna, and MAR-99/PER-99 hold everywhere. Their meaning
   depends on MAR-00/01 (PER-00/01) being earlier. Fine under first-match, but any reordering
   breaks §1.1; the validator's `insufficientLeaks` check guards this.
3. **Asymmetric N tolerance between MAR-02 and MAR-05** (by design, recorded for the reviewer):
   B = L = K = fav accepts N ∈ {fav, mixed, n/a}, but two fav + one n/a needs N = fav. So
   `f f n m` → MAR-99 _mixed_ and `f f n n` → MAR-98 _leans-favourable_. The mirror (MAR-03/04)
   behaves the same way, so the §5 mirror check passes.
4. **Same-graha interplay (fixture same-graha-1):** with Scorpio lagna and Venus in own sign the
   only finding counts under L, K is n/a, and the table gives MAR-98 _leans-favourable_, not
   MAR-02, even though lord and karaka are the same well-placed planet. That is what §2.2 intends
   (count once), noted because a reader may expect "favourable".
5. **§8 fixture "segmented-moon-1"** names no expected row; the M3a fixture asserts the
   mechanics (three segments, bySegment merge, time-sensitive) with schematic rules.

The engine is robust to non-exhaustive tables anyway: `decide` returns a `Result` failure (never a
guess) when no row matches or an input is missing.

## 4. Semantic fixtures (decision-tables.md §8), all passing

Through the whole pipeline (`semantic.test.ts`) unless noted: vargottama-1 (MAR-02, `vargottama:
['Venus']`, D9 karaka dignity dropped), unknown-time-1 (MAR-00, TIME_UNKNOWN, Moon findings still
shown, Moon sign change → 2 segments, 1 bySegment, stable), cancellation-1 (also at family
level), contradiction-1 (MAR-99), moon-in-lagna-1 (one verdict per family, `mergedFrames:
['moon']`, Moon karaka in `countedUnder`, PER-99), segmented-moon-1 (3 segments, merged to 2,
time-sensitive, stated segment), insufficient-navamsa-1 (MAR-01), two-challenging-silent-1
(MAR-03), all-silent-1 (MAR-97), one-sided-challenging-1 (MAR-98c), same-graha-1,
combust-own-sign-1, insufficient-karaka-1 (PER-01), insufficient-below-rung-1,
vargottama-debilitated-1. The charts are the spec's schematic charts; the rules are schematic
test rules (`test/fixtures/schematic-rules.ts`, test-only ids, never in the catalogue) plus the
production example rule.

Properties (fast-check): family evaluation is independent of input order (500 runs, shuffled
matches and unevaluated rules, exceptions included); duplicating every match never changes a
family state; `decide` is total and deterministic (1000 runs); `combineVarga` is
order-independent (exhaustive).

## 5. Mutation testing (StrykerJS, run once, not in verify)

Scope `src/{family,frames,decision}/**` (10 files, 852 mutants in the first run).

| Run               | Score                                                                                                                                                                                            | Notes                                                                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 (initial tests) | **76.53 %** (648 killed, 4 timeout, 196 survived, 4 no coverage)                                                                                                                                 | 118 survivors were table text (spec/principle strings), the rest real gaps and equivalent mutants                                                                                                                                                     |
| 2 (final)         | **95.98 %** (808 killed, 4 timeout, 31 survived, 3 no coverage; 846 mutants). family 99.62 %, frames 100 %, decision 93.21 % (engine.ts and types.ts 100 %, validate.ts 96.69 %, tables 89.43 %) | after: verbatim table-text tests, `mutation-gaps.test.ts`, moving test computations out of `describe` bodies (Stryker cannot attribute collection-time code to a test), and removing three redundant conditions that only produced equivalent mutants |

Remaining survivors (all reviewed):

- 28 in the table files: the `meaning` strings of the inputs, the `domain` field (the evaluator
  reads the domain from `DomainSpec`, not the table) and the individual verse refs in `principle`.
  These are documentation. A test checks that each ref appears in the row's verbatim principle
  text, but blanking one ref is not caught. The condition and principle cells themselves are
  pinned verbatim against the spec.
- `validate.ts`: one optional-chaining mutant on a non-empty array (equivalent), one `<` vs `<=`
  in the overlap sort (equivalent: keys are unique), three defaults for impossible
  `undefined`s (no coverage).
- `same-graha.ts`: `some` → `every` over one bhavesh match's base facts. No test has a bhavesh
  match with several base facts of which only one overlaps. That is a real gap, left for M3b
  (add the case when two-graha bhavesh rules arrive).

## 6. Open issues for M3b (rules + content)

1. **Content:** the ~25 rules for marriage and personality, each with a provenance record under
   `packages/predict/provenance/` (the test fails a rule without one), plus the four vargottama
   rule records (`{marriage,personality}.{bhavesh,karaka}.vargottama@1`) wired into
   `MARRIAGE.vargottama` / `PERSONALITY.vargottama`; until then vargottama only lists the graha.
2. **Pending exception target:** the example record lists
   `marriage.bhavesh.7th-lord-combust@1` in `exceptions`; it has no record yet and is allow-listed
   as `PENDING_M3B` in `provenance.test.ts`. Remove it from the list when the rule lands.
3. **Fixture ids:** record `tests` ids resolve to `test/fixtures/rule-fixtures.ts`; M3b should
   move rule fixtures to `fixtures/v3/rules/…` as files and resolve ids there (plan §9 CI check),
   and write the independent fixtures (plan §11) with a separate agent.
4. **Catalogue lint (§2.1):** reject rule pairs that read the same base fact in opposite
   directions without an exception linking them (runtime already warns with `RULE_CONFLICT`).
5. **FactsView gaps** for content: D9 dignity (only D9 signs exist), aspects to grahas
   (`AspectTarget.kind: 'graha'` is readable but no helper), paksha-dependent natural nature of
   the Moon (functional-nature.md §8), benefic/malefic sets (BJ 2.5b) as a shared helper,
   functional nature by placement (34.13). Add each deliberately to `FactsView`.
6. **Timing** (`DomainVerdict.timing`) is `[]`; the dasha-period reading is M3b.
7. **Report assembly** (`Report`, `popular` matches outside tables) is not built yet.
8. **Type move** (§1.2).
9. **Female native karaka** (OQ-DT-3): `MARRIAGE.karakas` is Venus for everyone.
10. **Stryker in CI:** plan R-10 says nightly; there are no GitHub Actions in this repo, so it
    stays a manual command.

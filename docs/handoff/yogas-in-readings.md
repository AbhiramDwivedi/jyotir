# Yogas in the domain readings (Y1)

Status: in progress on `integ/yogas-in-readings`.

## Problem

The classical yogas (`packages/predict/src/yogas/`, ADRs 0024-0027) are only listed in the web "Yogas in your chart" section. The domain readings never use them, and a debilitated lord is read as an affliction even when the same report shows its debilitation as cancelled (neecha bhanga).

## Structure (checked against the code)

- Rule shape: `packages/predict/src/types.ts:155-196`. Exceptions: `family/evaluate.ts:51-75` removes the target rule's matches in the same (slot, frame) bucket. A `modifies` match never decides (`family/evaluate.ts:95`). Karaka matches are split per karaka (`domain/evaluate.ts:352-354`).
- The spec already rules on neecha bhanga: `docs/spec/decision-tables.md:44` and §6.6 (worked example M3). It is `exception`, with `exceptionOf` set to the debilitation rule and direction `modifies`. It cancels and does not make the result favourable.
- `detectYogas(view: FactsView)` (`yogas/detect.ts:40`) takes the same view the rules get. `yogas/*` imports only `../types.js` and `@jyotir/engine`, so rules can import it with no cycle.
- Each new rule needs:
  - a provenance record in `packages/predict/scripts/provenance/records/<domain>.mjs` and its verses in `verses/*.mjs`, then a run of `node packages/predict/scripts/provenance/gen-provenance.mjs`;
  - `fixtures/v3/rules/<id>.json` with positive, negative and boundary cases;
  - independent fixtures in `fixtures/v3/rules-independent*/`, written by a separate agent that has not seen the rule code;
  - content in `packages/predict/content/en/<domain>/rules.json`, both `rule.<key>` and `cause.<key>`.
- Impacts never name planets (commits 9bc6048, 3ac2976) and follow `docs/handoff/reading-length.md`. When lines may name the planet.
- `docs/spec/` belongs to the spec agent. Changes we want there go into the "Spec proposals" section below, not into the spec.
- Versions:
  - The content version goes from `0.4.1-r14` to `-r15` (`content/en/report.json`, `test/content.test.ts:467`).
  - Bump the version of any decision table that gains rows.
  - No engine version bump: engine facts do not change.

## Jyotish decisions (owner-delegated; made from the texts)

1. **Neecha bhanga in the dignity families.** We use the classical rule only, PD 7.26 (catalog id `neecha-bhanga`). The popular variant does not cancel anything.
   - The exception is `modifies`, so the affliction is removed and the next rung decides. This follows spec §2 step 2 and §6.6.
   - It cancels only a D1 dignity of exactly `debilitated`. An enemy-sign match of a `debilitated-or-enemy` rule stays.
   - There is no cancellation in D10, because PD 7.26 is a rasi-chart rule.
   - The 21.18 combination `career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th` is also cancelled, since its debilitation clause is broken.
   - Every target rule keeps its version.
   - No BPHS verse has been located (spec §6.6). Cite PD 7.26, keep the status `draft` and mark the locator unchecked.
2. **Neecha bhanga as a raja yoga.** PD 7.26 says the native becomes a king. It enters career (Y, supports) only when the cancelled graha is the lagna lord or the 10th lord, which keeps it narrow.
3. **Yoga-to-domain mapping.** Each yoga id is mapped by its catalog `meaning` and verse, not by group:
   - **Career, Y, supports:**
     - `yogakaraka` and `node-yogakaraka`, through the strength gate;
     - `adhi` and `lagna-adhi`;
     - the non-common `raja-*` yogas whose meaning is rise to authority, rulership, renown or ties to power, except `raja-sambandha-1st-10th-exchange`, which repeats `career.yoga.10th-and-lagna-lords-exchange`;
     - the plain `raja-yoga` (BPHS 34.11-12), only when strong (see 4).
   - **Wealth, supports:** `dhana-yoga`, `dhana-yoga-extended` and `raja-exalted-in-2nd`.
   - **Wealth, afflicts:** the non-common `daridra-*` yogas.
   - **Personality, supports:** `ruchaka`, `bhadra`, `hamsa`, `malavya` and `shasha`, counted from the lagna only. Counting from the Moon is popular.
   - **Personality, afflicts:** `kemadruma`. `kemadruma-cancelled` is a `modifies` exception of it.
   - **Personality, modifies:** `pravrajya*`. It shows as a line but never decides.
   - **Health, Y, supports:** `harsha`.
   - **Left out:** `sarala` and `vimala` (their meanings are resilience and thrift) and every `common: true` yoga.
   - **Moon and Sun yogas** (`gajakesari`, `sunapha`, `anapha`, `durudhara`, `vesi`, `vasi`, `ubhayachari`) go to personality, but only if each one, with its gate, is found in under 1 chart in 7 on the ADR 0027 sample. Otherwise gate it further. The gate is that the forming grahas are not debilitated (unless the debilitation is classically cancelled) and not combust.
4. **Strength gate for the plain raja yoga and the yogakaraka.** Both lords must pass all of these:
   - not debilitated, unless the debilitation is classically cancelled;
   - not combust;
   - not in house 6, 8 or 12 from the lagna;
   - at or above their Shadbala minimum (ADR 0013).

   The plain raja yoga needs the lagna, and so does Shadbala, so missing strength facts mean `insufficient('TIME_UNKNOWN')` and not a guess. The target is under 1 chart in 7 on the ADR 0027 sample of 3,000 `positionsChart` charts (the ungated rule was 55%). If the gated rule is still above that, tighten the gate and record the reason here.
5. **Timing.** A yoga gives its results in the dashas of the grahas that form it. Before coding, look for the BPHS ch. 34 / 36 clause in the pinned e-text. If it is not found, mark the rule editorial.

## Work units

- U1: shared yoga access (`rules/yogas.ts`), `draftRef` extended to `'PD'`, and the neecha bhanga exceptions in every domain.
- U2: yogas as findings in each domain, with the table changes (wealth and personality gain a Y input).
- U3: timing, through the yoga-former LeanHook and, if justified, new yoga windows.
- U4: independent fixtures, from a separate agent.
- U5: content version `-r15`, review snapshots, `pnpm verify`.

## Spec proposals (for the spec agent)

(Filled in by the units.)

## Log

(Each unit appends what it did, what it decided and its frequency numbers.)

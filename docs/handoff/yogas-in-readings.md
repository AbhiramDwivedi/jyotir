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

- U1, section 14.4 (V3/semantic/children/example-c2): the contrast "Mars in Cancer makes L challenging" no longer holds on C2's positions, because the Moon in Cancer (the 1st, a kendra) cancels the debilitation (PD 7.26). The test now moves the Moon to Gemini and Saturn to Leo so no canceller is in a kendra. Proposal: state the contrast with those positions, and add the cancelled case as its own example.
- U1, the SAMPLE_C report row (report.test.ts): marriage is no longer MAR-03. Mars debilitated in Cancer is cancelled by Saturn, lord of Capricorn, in Aries (the 7th), and Venus in Virgo by Mercury in Capricorn (the 4th). With Venus's dignity rung gone, Jupiter 7th from Venus is counted instead of shown as lower-rung. Personality stays PER-03. Proposal: re-pin the SAMPLE_C marriage row in the spec's sample table.

## Log

(Each unit appends what it did, what it decided and its frequency numbers.)

### U1 (shared yoga access and neecha bhanga)

- `src/rules/yogas.ts`: `yogasOf(view)` (the section 9 detector, memoised per view), `classicalNeechaBhanga(view, graha)` (the classical `neecha-bhanga` yoga for that graha, or undefined) and `strongYogaGraha(view, graha)` (false in a dusthana from the lagna, combust, or debilitated without classical neecha bhanga; TIME_UNKNOWN without a lagna). `draftRef` accepts `'PD'`.
- 16 exception rules, each `precedence: 'exception'`, direction `modifies`, family/house/karaka slot copied from its target, cited to PD 7.26 (draft, locator unchecked): `personality.bhavesh.lord-neecha-bhanga`, `personality.karaka.sun-or-moon-neecha-bhanga`, `marriage.bhavesh.7th-lord-neecha-bhanga`, `marriage.karaka.venus-neecha-bhanga`, `career.bhavesh.10th-lord-neecha-bhanga`, `career.karaka.neecha-bhanga`, `career.yoga.10th-lord-debilitated-malefics-neecha-bhanga`, `wealth.bhavesh.2nd-lord-neecha-bhanga`, `wealth.bhavesh.11th-lord-neecha-bhanga`, `wealth.karaka.jupiter-neecha-bhanga`, `health.bhavesh.lord-neecha-bhanga` (twin of personality's), `health.karaka.sun-neecha-bhanga`, `children.bhavesh.5th-lord-neecha-bhanga`, `children.karaka.jupiter-neecha-bhanga`, `education.bhavesh.5th-lord-neecha-bhanga` (not a twin: its target is education's own dignity rule), `education.karaka.neecha-bhanga`. Each has provenance, a fixture (positive, negative, boundary) and content.
- Deviations from the plan, all small:
  - The builder (`neechaBhangaException` in `rules/common.ts`) evaluates its target in the same frame and gates on the target's matches, rather than re-deriving the subject. It fires only where the target fires, the D1 dignity is exactly `debilitated` (not merely enemy sign), and the graha has classical neecha bhanga. Its facts carry the target's facts plus `yogas.neecha-bhanga.<graha>` for each canceller.
  - `kind` is copied from the target, so the career yoga exception is a 'combination' (the m6a-generic subject check requires it).
  - Frames are the target's lagna and moon frames. No varga frame: PD 7.26 is a D1 rule.
  - A missing lagna does not make the exception insufficient. The detector then counts kendras from the Moon only, which PD 7.26 allows ("from the lagna or the Moon").
  - `test/content.test.ts` accepts `verse:PD N.N` and maps "Phaladipika N.N" citations; `test/lint.ts` adds Phaladipika to its CITATION regex.
- Test changes: `test/neecha-bhanga.test.ts` (helpers; a cancelled Libra-lagna Venus in Virgo lets the 12th-house placement decide; M3 section 6.6 on marriage; per-karaka cancellation removing only Saturn's slot in career). `r1a.test.ts` partDirs skips `modifies` lines; `twins.test.ts` NOT_TWINS gains education's exception; `semantic-children.test.ts` and `report.test.ts` as in the spec proposals above.
- Jyotish ambiguities: PD 7.26 is quoted from memory, since the e-text fetch is blocked; the locator needs checking. The 'api' (also) in the verse is read as either canceller sufficing. Mercury is the lord of its own exaltation sign (Virgo), so the detector (`yogas/detect.ts` section 9) counts a Mercury debilitated in Pisces as cancelled by itself whenever Pisces is a kendra from the lagna or the Moon. Whether a graha can be its own canceller is not settled by the verse. I left the detector unchanged, so the exception follows it; the exception's facts list only the other cancellers, and with none they list just the dignity.
- Left for U5 (snapshot drift only): `review-output.test.ts` (synthetic-c, tendulkar), the `semantic-shared.test.ts` pins for synthetic-c and tendulkar (debilitation ids replaced by neecha-bhanga ids, and in the time-unknown chart K moves from c to n), and `r2.test.ts` "one real paragraph" (a marriage impact on a review chart is 86 words, under the 90 minimum).

### Real-sky frequency (strength gates and the career relevance cut)

The ADR 0027 sampler gives every graha its Shadbala minimum, so strength gates cannot bite there. `packages/predict/test/real-sky-sample.ts` builds 2,000 charts through the engine (Moshier, real Shadbala; seeded; birth uniform 1950-2010; 20 cities); 78.2% of grahas meet their minimum. Union of the supports yoga rules (any frame; personality without `benefic-lagna-lord-in-kendra-or-trikona`), `test/yoga-readings-frequency-real-sky.test.ts`:

| domain      | strength gates only                            | after the career relevance cut | target        |
| ----------- | ---------------------------------------------- | ------------------------------ | ------------- |
| career      | 36.6%                                          | 29.1%                          | 20% (NOT MET) |
| personality | 29.3% (55.5% with the older rule: 41.7% alone) | n/a                            | 30%           |
| wealth      | 15.9%                                          | n/a                            | 20%           |

Career relevance cut (editorial: a yoga is read in the domain whose bhava it touches): at least one forming graha is the 10th lord, stands in the 10th, or casts graha drishti on the 10th (`touchesTenth`, `rules/career/yogas.ts`). Dropping the aspect clause gives 21.6%, still over target. Open: the career target needs a further editorial decision.

## Build log U2–U5 and review (2026-11-16)

- U2a/U2b: yoga support rules in career, health, wealth, personality; neecha bhanga (PD 7.26) exceptions in all domains. U3: `yogaFormer` timing lean (BPHS 33.95b-96a, extension to other chapters editorial); career `rajaYoga`, wealth `dhanaYoga`/`daridraYoga`, health `harshaYoga`. Personality has no When lines; Stage B (new yoga windows) not built.
- U4/U4b: strength gates (`strongYogaGraha`), career 10th-house relevance cut, real-sky sample (2,000 engine charts, 78.2% of grahas meet Shadbala minimum), independent fixtures `rules-independent3/` (findings F01–F09).
- U5: content r15, review snapshots.
- Independent Opus review fixes: empty Y summary label (personality, wealth); durudhara gate = one strong graha each side of the Moon, Moon ungated; `raja-jupiter-9th-venus` removed from career (cannot touch the 10th); daridra base facts include the verse's maraka lord (F06 resolved); neecha-bhanga-raja text cut to PD 7.26's own reading; adhi text covers Moon and lagna; career citations "chapter N".
- Kemadruma (owner-side Jyotish call): BPHS 37.11-12 (raw_etexts 1ee0342, lines 2975-2978) states **no** cancellation; its clause on a kendra from the lagna is a second formation route. The kendra-from-the-Moon relief is kept as popular tradition and the reader text says Parashara states no such relief.

### Measured (real sky, N=2,000)

Yoga support union: career 29.1% (cap 30%), personality 30.6% (cap 31%), wealth 15.9% (cap 20%). Caps are regression guards just above measurement, not independent targets.

### Spec proposals (for the spec agent)

- §11.2: Y inputs read the new yoga findings for career, wealth, personality; health Y reads harsha.
- §6.6 vs neecha-bhanga raja: a cancelled debilitation of the 10th/lagna lord shows as neutral (bhavesh) and as a raja yoga (Y) in one report. Both stand on the texts; the spec should say how the report presents them together.
- Career union cap 30% instead of the planned 20% (raja yogas of BPHS ch. 34 would otherwise go).

### Follow-ups

- F01 moolatrikona excluded from raja-exalted-and-benefics (kept, editorial).
- F02/F08 resolved: the Moon is out of the base facts of durudhara and pravrajya-janma-lord.
- F07 resolved: BPHS 39.39 fires with Venus or the 5th lord (detector) and is back in career.yoga.raja-lords-meeting; only Cancer lagna with Mars passes the 10th-house cut. The career text does not name it, because that rule makes one match for five yogas and cannot say which fired (content en@0.4.1-r21).
- Kemadruma second route (BPHS 37.11, no graha but the Moon in a kendra from the lagna) implemented; real-sky raw 31.4% -> 37.3%, net of relief 3.8% -> 6.4%.
- PD 7.26 checked against an online translation only; lagna-adhi Devanagari placeholder; harsha verse not located.
- Daridra timing has no dedicated tests; Stage B yoga windows.
- "Phaladeepika" spelling remains in career karaka and health rules (sourceRef check).

## Jyotish gaps (2026-11-19)

Built on omarchy's `fix/plain-report-feedback` (content r20). Commits 77dea9b and 02c0eac.

- **Kemadruma route 2** (BPHS 37.11, the "विना चन्द्रं लग्नात् केन्द्रगतोऽथ वा" clause): no graha but the Moon in a kendra from the lagna.
  - The Sun counts; Rahu and Ketu are left aside, as in route 1, and the text says so.
  - The `route` fact (moon, lagna or both) selects the reason text of both kemadruma and its popular relief.
  - Unknown time when route 1 fails: if the relief holds, the net reading is neutral on either outcome, so neither rule fires. Otherwise the result is TIME_UNKNOWN.
  - Real sky: raw 31.4% to 37.3%, net 3.8% to 6.4%.
- **F02/F08:** the Moon is the pivot, not a base fact, in durudhara and pravrajya-janma-lord.
- **Open:**
  - The independent3 durudhara `positive-1` still fails. Mars in Taurus is the 12th from the Gemini lagna and fails the strength gate. Recorded under F02; fixing it means a decision on the gate.
  - The window template's "At another time within your birth-time range" wording is used when no time was given. Wording issue, pre-existing.

# Evidence families, frame de-duplication and domain decision tables (spec v0.5.0-draft, ADR 11)

Status: **draft, M0b; M6a domain tables added in v0.3.0-draft and revised after review in v0.3.1-draft** (`review-M6a.md`); §2.4 extended to personality in v0.3.2-draft; owner decisions M6a.1 (`review-M6a.1.md`) in v0.4.0-draft: the ten M6a build defects fixed, twin rule ids (§2.5), marriage and personality on the §2.2 counting rule (OQ-DT-20 closed), children vargottama, and a Wording column in the M6a row tables. v0.5.0-draft (specific readings) adds the -96 and -96c rows to all seven tables: a one-sided house side leans its way when only a secondary input (kāraka, varga, yoga) dissents, instead of falling to mixed (§2.4). Refines plan §6. This is the format plus DRAFT tables for **marriage** and **personality (lagna/Moon)** (§6, §7; v0.3.0-draft of both tables since spec v0.4.0-draft) and for **career, wealth, health, children and education** (§10 to §17, new). The tables are our structuring of classical principles (plan §15). Each row cites the principle it encodes, and every cited verse was located (see `sources.md`; for §10 to §15, `research-M6a-verses.md`, whose e-text line numbers apply). They need review by a Jyotiṣa-literate human before M3 (marriage, personality) and M6 (the rest) ship them.

Verse locators:
- BPHS: e-text numbering of `sanskrit/raw_etexts@1ee0342b` (`jyotiSham/parashara_hora_shastra.md`)
- BJ: Bṛhajjātaka in GRETIL `brhajj_u.htm` (via `wujastyk/GRETIL-mirror@0baf718`)

The Sanskrit is normalised for the e-text's systematic garbling only (see `functional-nature.md` §1). Translations are mine.

## 1. Vocabulary

| Term | Definition |
|---|---|
| **Rule** | Pure function `Facts → RuleMatch[]`, with a provenance record (`provenance.md`) |
| **Match** | `RuleMatch`: `{family, frame, direction: supports\|afflicts\|modifies, precedence: exception\|dignity\|placement\|aspect, exceptionOf (required iff precedence = exception), baseFacts}` |
| **Family** | `bhava` (the house: occupants, aspects to it), `bhavesh` (its lord: placement, dignity, combustion, retrogression, functional nature), `karaka` (natural significator), `yoga` (named combinations), `strength` (Shadbala/Ashtakavarga, M5+) |
| **Frame** | The reference point the houses are counted from: `lagna`, `moon` (D1 counted from the Moon's sign), `D9`, `D10` |
| **Family verdict** | One state per (family, frame), computed by §2 |
| **D1 verdict** `D1(F)` | The family's lagna and Moon frame verdicts merged by §3 |
| **Domain verdict** | The first matching row of the domain's decision table (§5) |

### 1.1 Verdict states

| State | Meaning | Family level | Domain level |
|---|---|---|---|
| `favourable` | The indications point to good results | yes | yes |
| `challenging` | The indications point to difficulty | yes | yes |
| `mixed` | Independent indications point both ways; **shown, never averaged**. At domain level `mixed` is reserved for a real contradiction (some input favourable and some challenging, or an input itself mixed) | yes | yes |
| `insufficient` | A required fact is unavailable: unknown birth time (no lagna), or not yet computed (e.g. `strength` before M5) | yes | yes |
| `n/a` | No rule of this family applies in this frame (no indicator either way) | yes | **no**. A domain is never `n/a`; tables treat a family's `n/a` as "neither" |
| `leans-favourable` / `leans-challenging` | Some inputs point one way, none the other way and none is mixed, but no full row fired (e.g. only one family speaks). Accepted case (§5): in career and education a mixed kāraka input does not stop a lean | no | yes |
| `no-indication` | Every input is `n/a`: nothing points either way | no | yes |

The two domain-only outcomes exist so that silence or one-sided evidence never shows up as `mixed`, which would wrongly suggest a contradiction.

## 2. Within a family: precedence, not counting

For one (family, frame), with matches `M`:

1. **Insufficient first.** If any rule needed a fact that is absent, and that rule could have changed the result, the verdict is `insufficient`. A rule declares this through `FACT_NOT_COMPUTED` / `TIME_UNKNOWN` and is listed in `FamilyVerdict.unevaluated` with the rung it would have matched on (each rule's rung is declared statically).
   - **"Could have changed the result"** means: the unevaluated rule's rung is **at or above the deciding rung**. The deciding rung is the rung that steps 2–4 select from the evaluated matches alone; if they select none (the verdict would be `n/a`), every unevaluated rule counts. An unevaluated rule strictly below the deciding rung cannot change the state (step 3 ignores lower rungs), so it is listed but does not make the family `insufficient`.
2. **Exceptions.** Each match with `precedence = exception` and `exceptionOf = X` removes the matches of rule X from `M` and lists them in `overriddenBy`.
   - Direction `modifies` only cancels the target. Example: neecha bhanga cancels debilitation and does not by itself make the result favourable.
   - Direction `supports`/`afflicts` cancels the target and stays as a finding.
3. **Precedence ladder:** `exception` > `dignity` > `placement` > `aspect`. Take the **highest** rung that still has a `supports` or `afflicts` match.
   - All such matches on that rung agree → `favourable` / `challenging`.
   - Two **independent** matches on that rung disagree → `mixed`. Independence is defined over base facts (§2.1).
   - Lower rungs are kept in `because` for display but do not change the state.
4. **`modifies` on its own.** A rung holding only `modifies` matches is skipped. If no rung has `supports`/`afflicts`, the verdict is `n/a`.

The influence of a family therefore does **not** grow with its rule count. Ten aspect rules cannot outvote one dignity rule.

**Classical basis for "dignity outranks placement".** BPHS 18.2 makes the 7th lord's dusthāna placement harmful only "without own sign … without exaltation etc." (*vinā svarkṣaṃ … tathā tuṅgādikaṃ vinā*, quoted in §6.1). Dignity overriding placement is the verse's own structure. The ranking of `aspect` below `placement` is **editorial**, not verse-stated. It is listed for review as OQ-DT-1.

**Combustion (one encoding).** BPHS 12.2 (lagna lord *astaṅgata*) and 18.5 (7th lord *aste*) treat combustion as an affliction. It is encoded in exactly one way, everywhere (this table, the example provenance record, `contracts.ts`):
- the combustion rule (e.g. `marriage.bhavesh.7th-lord-combust@1`) emits **one** match: `precedence: exception`, `direction: afflicts`, `exceptionOf` = the own-sign/exalted rule of the same lord (e.g. `marriage.bhavesh.7th-lord-own-or-exalted@1`)
- by step 2 the own-sign `supports` match is removed (listed in `overriddenBy`) and the combustion `afflicts` match stays as a finding on the exception rung, so it decides the family: `challenging`
- if the own-sign rule did not fire, step 2 removes nothing; the combustion match still sits on the exception rung and decides the family
- the own-sign rule never changes its own direction, and `Dignity` in `contracts.ts` carries only the raw sign dignity (the old `modifiedBy` field is removed)

This realises plan §6.2 "reported modified, not supports". Ranking combustion on the exception rung is **editorial** (the verses name combustion as an affliction but say nothing about how it interacts with own sign) and is listed as OQ-DT-2.

### 2.1 Evidence independence over base facts

A **base fact** is the position of one graha (or the lagna) in one varga: `(graha, varga)`, e.g. `(Venus, D1)`, `(Venus, D9)`. Each match lists its base facts (`RuleMatch.baseFacts`): the grahas whose positions the rule read, in the vargas it read them. The frame's anchor (the lagna for the lagna frame, the Moon for the Moon frame, the D9 lagna for D9) is **not** counted, because every match in the frame shares it; a house occupied or aspected is reached through the acting graha.

- Two matches are **independent** iff their base-fact sets are disjoint. Examples: "Jupiter aspects the 7th" `{(Jupiter, D1)}` and "Saturn aspects the 7th" `{(Saturn, D1)}` are independent; "Venus own sign" `{(Venus, D1)}` and "Venus vargottama" `{(Venus, D1), (Venus, D9)}` are not.
- Disagreeing matches on the deciding rung that are **not** independent are a rule-catalogue defect: two rules read the same base fact in opposite directions without an exception linking them. The catalogue lint (M3) must reject such pairs; at runtime the verdict is still `mixed`, and a `RULE_CONFLICT` warning diagnostic names the two rules.

### 2.2 No double counting across inputs: one counting rule

One graha can play several roles in a domain: lord of the house, kāraka, member of a yoga, occupant of the house. Leo lagna: the Sun is the lagna lord and the health kāraka. Capricorn lagna, Venus in Taurus: Venus is the 5th lord in its own sign and a benefic in the 5th. Its condition would otherwise feed several inputs. **Rule** (all seven domains; marriage and personality since v0.4.0-draft, OQ-DT-20):

1. **Identity of a finding.** A match is identified by its **subject** and its **kind**. The subject is the graha the rule is about: the lord, the kāraka, or the occupant or aspecting graha of a house rule. The subject is the **first** entry of the match's `baseFacts`, and every rule of every domain lists it first, then the associates (`RuleBase.kind` in `packages/predict/src/types.ts`). An association rule therefore lists the lord, then its companions: `personality.bhavesh.lord-with-malefic@2` and `marriage.bhavesh.7th-lord-with-malefic@2` have base facts [lord, malefic], where @1 listed the malefic alone. The kind is one of:
   - `dignity`: sign dignity (own, exalted, debilitated, enemy) and vargottama;
   - `combustion`;
   - `placement`: the house the subject occupies or aspects, including the occupant and aspect rules of a bhava input and the 5th-from-Jupiter rules;
   - `association`: the subject joined with or aspected by another graha;
   - `combination`: a yoga-family match that reads several grahas' conditions together (21.15, 21.18, 48.17b-18a, 12.2b, 17.13b-14a, 18.18). Every M6a yoga and marriage's 18.18 yoga is a combination. Personality's 12.5 yoga (`personality.yoga.benefic-lagna-lord-in-kendra-or-trikona`) is not: it reads one graha, the lagna lord, in a kendra or trikona, so it is a `placement` of the lagna lord, the same finding as L's kendra-or-trikona match, and it moves under L (§7.2).

   The other grahas in a match's `baseFacts` (the associates) are not its subject and never trigger this rule. "The 2nd lord with Venus" (subject: the 2nd lord, association) and "Venus in the 2nd" (subject: Venus, placement) are different findings.
2. **Order.** The inputs of one frame rank: bhavesh of the primary house > bhavesh of the secondary house (§2.3a) > karaka > yoga > bhava. Single-house domains have one bhavesh input. Varga inputs (N) read other vargas (§2.1), so they never overlap a D1 input. **A subject that is neither a lord of a domain house in that frame nor a kāraka ranks the bhava inputs above karaka and yoga** (M6a.1, owner): its karaka match is a kāraka-relative reading of a placement the house itself states, so it merges into the house, as a coinciding Moon frame merges into the lagna (plan §6.3); fixture `V3/semantic/counting/no-role-to-bhava-1` (§16.6).
3. **Counted once.** A match of a lower input goes to that input's `FamilyVerdict.countedUnder` (naming the higher match) and is not judged there when a higher input has a match **with the same subject and the same kind in the same frame**. The lower input is judged on its remaining matches; with none left it is `n/a`. A `combination` match is never the same finding as a single graha's condition, so yoga matches neither move nor are moved.
4. **Nothing silently lost.** Any other lower match stays where it is. Health, Leo lagna, the Sun in Taurus in the 10th: L's kendra match (Sun, placement) never moves K's enemy-sign match (Sun, dignity). K's match does move, but under L's own enemy-sign match (Sun, dignity), which states the same finding, so the domain shows the Sun's sign once and its house once. Virgo lagna, Jupiter in Virgo: L4's kendra match (Jupiter, placement) and K's enemy-sign match (Jupiter, dignity) both stay.
5. **A lord in its own house is a placement match of the lord input.** Every bhavesh input has a placement rule for its lord in its own house (BPHS 11.14 *patidṛṣṭayuk*, a house joined by its lord prospers), so the lord's occupancy is always stated by the lord input and the bhava input's occupant match on the same graha moves under it (owner O1). In career, wealth, health, children and personality the existing placement rules already include the own house (personality: the kendra-or-trikona rule includes the 1st); education adds `education.bhavesh.5th-lord-in-5th@1` (§15.2). Marriage is the one exception: its L has no rule for the 7th lord in the 7th, and the bhava rule `marriage.bhava.lord-in-or-aspecting-7th@1` states that placement (§6.2). B's occupant match on the 7th lord therefore stays in B, where §2.1 keeps the two B matches on the same base fact from counting twice. This is **editorial**; adding an L rule is not needed for one count.

Examples. Capricorn lagna, Venus alone in Taurus: children L has Venus in the 5th (placement) and in its own sign (dignity); B's "benefic in the 5th" (Venus, placement) moves under L, and B is `n/a` unless another benefic is there. Children, Aquarius lagna, Jupiter in Aquarius, Venus in Gemini: Venus is a benefic in the 5th (B) and in the 5th from Jupiter (K), both (Venus, placement); Venus is neither the 5th lord nor the kāraka, so B states it and K's match moves under B (owner O2, order of item 2). Wealth W1 (§12.4): Jupiter's matches as 11th lord and as kāraka move under L2; Venus in the 2nd stays in B2, because L2's "with Venus" match has Jupiter as its subject.

No located verse states this rule; it is **editorial**. Why the order: the lordship verses name the house's own lord, the kāraka verses a graha for the topic, the occupant verses any graha. Why subject and kind: two rules about different conditions of one graha (its house and its sign) are different findings, and a graha that is only an associate of another's match has its own condition still uncounted. The rule takes no account of direction: a lower match that reads the same condition of the same graha the other way is also moved (OQ-DT-19). There is no de-duplication **across** domains: a finding used by children and by education (both read the 5th and Jupiter) appears in each.

**Marriage and personality follow this rule since v0.4.0-draft** (OQ-DT-20, adopted and closed by the owner, M6a.1). Until then they used an older rule: K's matches that shared any base fact with a bhavesh match went to `countedUnder`, and nothing else moved. The owner's reason for the change: one report must not count the same fact once on one card and twice on the next. The change is versioned: the tables are `marriage@0.3.0-draft` and `personality@0.3.0-draft` (§6, §7), each rule whose output changes is bumped, and the content version is bumped. Its expected effects on the nine review charts: personality's 12.5 yoga is counted once, under L (item 1); Venus's dignity in marriage is no longer dropped from K when Venus is only a companion of the 7th lord (an associate, not the subject, of L's association match); and in personality a B match whose graha is the lagna lord (in or aspecting the 1st) moves under L's kendra-or-trikona match (item 5). Marriage's B matches move in two cases only: Venus in the 1st, where the 7th from Venus is the 7th, so the occupant there is stated once: under B when it is neither the 7th lord nor Venus, K's 7th-from-Venus match moving under B's occupant match (item 2; as children, owner O2); and Mars as 7th lord in the 12th, which aspects the 7th by its 8th-house aspect, so B's lord-in-or-aspecting-7th match moves under L's lord-in-dusthana match (OQ-DT-19). The regression pin `V3/semantic/counting/marriage-personality-pin-1` (§16.6) records the post-change result.

### 2.3 Two-house domains

Wealth (2nd and 11th) and education (5th and 4th) read two houses. Each house has its own bhava input and its own bhavesh input (wealth: B2, L2, B11, L11; education: B5, L5, L4); the kāraka input K is shared; named rows combine them (§12.3, §15.3). Both rules below are **editorial**: no located verse says how to count a graha that rules two houses of one topic.

**(a) Primary house.** The primary house is the 2nd for wealth and the 5th for education; its lord input ranks first in §2.2. Why: BPHS 11.3 and ch. 13 give the 2nd *dhana* itself, the 11th income and gain (11.12); 11.6 puts *vidyā* in the 5th and 11.5 gives the 4th none. One graha lords both houses for Leo (Mercury: the 2nd, Virgo, and the 11th, Gemini), Aquarius (Jupiter: the 2nd, Pisces, and the 11th, Sagittarius; also the wealth kāraka) and Libra (Saturn: the 4th, Capricorn, and the 5th, Aquarius); no other lagna gives one lord to both houses of these pairs. §2.2 then moves each secondary-lord match whose subject and kind a primary-lord match already has to `countedUnder`. A moolatrikoṇa-sign tie-break was considered and rejected: no located verse supports it (OQ-DT-8). The rows are written so that a secondary input at `n/a` never blocks a row on its own (WLT-04, EDU-02).

A graha that occupies one house of the pair and lords the other (the 2nd lord in the 11th, BPHS 13.4, 22.9, 24.23, 24.122; the 5th lord in the 4th, 24.52), or lords the house it occupies, is covered by §2.2: the lord input's placement match moves the bhava input's occupant match on the same graha, whatever its direction. Aries lagna, Saturn in Taurus: L11's "11th lord in the 2nd" (supports) moves B2's "malefic in the 2nd" (afflicts), both (Saturn, placement); the lord-led reading stands (OQ-DT-19).

**(b) Vargottama.** §3.3 adds one vargottama match per family in which the graha has a role. **Rule** (every domain, one-house and two-house): at most one vargottama match per graha per domain, added in the highest input (§2.2 order) where the graha still counts. Exactly:
   1. A vargottama graha's match goes to its **highest role** in the §2.2 order: bhavesh of the primary house, then bhavesh of the secondary house, then karaka. Only lord and kāraka roles count here; a graha that is only an occupant or a yoga member gets no vargottama match (§3.3).
   2. If that input has **no vargottama rule**, the graha is listed in that input's `FamilyVerdict.vargottama` and **no match is added**.
   3. The match **never falls through** to a lower input, whether the highest input has no vargottama rule (2) or the §3.3 debilitation policy withholds the match there.
   4. Health's K has no vargottama rule (§13.2): a vargottama Sun that is not the lagna lord is listed under K and adds nothing.

The ids name the house: `wealth.bhavesh.2nd-lord-vargottama@1`, `wealth.bhavesh.11th-lord-vargottama@1`, `wealth.karaka.vargottama@1`, `education.bhavesh.5th-lord-vargottama@1`, `education.bhavesh.4th-lord-vargottama@1`, `education.karaka.vargottama@1`; children has `children.bhavesh.vargottama@1` and `children.karaka.vargottama@1` (§14.2, since v0.4.0-draft). The §3.3 debilitation policy applies unchanged. Items 1 to 4 are **editorial**: BJ 1.14 gives vargottama as one auspicious condition and says nothing about roles.

**Order of steps.** Per frame: §2 within each family (and §2.4 per kāraka), then §2.2 across inputs, then (b); then §3.2 merges the frames.

**Implementation note.** `DomainSpec` (`packages/predict/src/domain/spec.ts`) has one `house`, and its `vargottama` refs are keyed by `FamilyId`. Two-house domains need a house per input, vargottama refs keyed by input, new `Domain` values, and a `D7` frame for children. Each rule declares its subject and kind statically, as it declares its rung.

### 2.4 Several kārakas in one family

Career has four kārakas (Sun, Mercury, Jupiter, Saturn: PD 15.17), education two (Jupiter, Mercury: BPHS 3.13, PD 15.15) and personality two (the Sun, BPHS 32.34; the Moon, BJ 2.1a). The family must not count votes. This section applies to **every** domain with more than one kāraka (owner O14); a domain with one kāraka is the one-slot case.

1. **Per kāraka.** Each kāraka is judged on its own matches by the §2 precedence (exception, dignity, placement, aspect), giving a per-kāraka verdict: favourable, challenging, mixed, n/a or insufficient. Insufficient follows §2 step 1 within that kāraka's matches.
2. **Combination** (no counting), within each frame; the frames are then merged by §3.2:

| Per-kāraka verdicts | Family verdict |
|---|---|
| any insufficient | insufficient (the missing kāraka could change the result) |
| otherwise, any mixed, or at least one favourable and at least one challenging | mixed (both shown, not averaged) |
| otherwise, at least one favourable | favourable |
| otherwise, at least one challenging | challenging |
| all n/a | n/a |

3. **§2.2 per kāraka.** §2.2 applies to each kāraka's matches (in personality too, since v0.4.0-draft). Virgo lagna: Mercury is the lagna lord, the 10th lord and a career kāraka; each of its K matches with the subject and kind of an L match (Mercury's dignity, its combustion, its company) goes to `countedUnder`, and if none remain the Mercury slot is `n/a`. The Sun, Jupiter and Saturn slots still count.
4. **§3.3 per kāraka.** The kāraka vargottama match (`<domain>.karaka.vargottama@1`) is added in that kāraka's slot.

Personality's K was one precedence ladder over the Sun and the Moon until v0.3.1-draft; it is now combined by this section (OQ-DT-13, closed). Why (owner O14): a ladder ranking an exalted Sun above an afflicted Saturn compares two significators, a vote in disguise. Every personality K rule sits on the dignity rung, so no PER row result changes (§7.4).

**The kāraka confirms or stops a row; it never overturns the house and its lord** (owner O15). §4 gives families no precedence over each other, and in marriage K is an equal input (MAR-02 needs B = L = K favourable). For career and education the kāraka ranks below the bhava and bhavesh inputs, and this is done **in the rows**, not as a family precedence: no full favourable or challenging row fires on K alone or against B and L. K can confirm B or L, or keep a row from firing (the result is then a lean or mixed). With every other input `n/a`, K alone gives a lean (as MAR-98 does): a lean overturns nothing. §11.3 and §15.3 say per row how this holds.

### 2.5 Twin rules: one condition, one id per domain

Rule ids are unique across domains. Health reads personality's lagna conditions and education reads children's 5th-house occupant conditions, but no rule is shared by id: the evaluator judges only the rules whose `domain` is the judged domain (`packages/predict/src/domain/evaluate.ts`), and the rule id keys the reader text, so a borrowed id would never fire and would show the other domain's wording. Each borrowed condition is a **twin** instead (owner, M6a.1; replaces the reuse by id that v0.3.x asked for in §13.2 and §15.2). **Editorial** (code structure; no verse is involved).

1. **One factory per pair.** Both rules of a pair are built from one shared rule factory: one `evaluate` body, parameterised by id, domain, frames and provenance. Clause, rung, kind and direction are the same; each twin has its own provenance record citing the same verse.
2. **Equivalence test.** A test checks that both rules of every pair give the same fact refs and the same base facts, in every frame both declare, on the nine review charts (`packages/predict/test/review/`) and on the 65-chart health set of `packages/predict/test/health-forbidden.ts` (five planet sets × 12 lagnas, plus unknown time).
3. **Versions.** A change to the shared body bumps each rule of the pair whose output changes; the equivalence test keeps the pair equal. Twins may therefore carry different version numbers (the `lord-with-malefic` pair below).

The twin pairs:

| Twin | Original | Frames of the twin | Section |
|---|---|---|---|
| `health.bhava.benefic-in-1st@1` | `personality.bhava.benefic-in-1st@1` | L, M | §13.2 |
| `health.bhava.benefic-aspects-1st@1` | `personality.bhava.benefic-aspects-1st@1` | L, M | §13.2 |
| `health.bhava.malefic-aspects-1st-without-benefic@1` | `personality.bhava.malefic-aspects-1st-without-benefic@1` | L, M | §13.2 |
| `health.bhavesh.lord-own-or-exalted@1` | `personality.bhavesh.lord-own-or-exalted@1` | L, M | §13.2 |
| `health.bhavesh.lord-debilitated-or-enemy@1` | `personality.bhavesh.lord-debilitated-or-enemy@1` | L, M | §13.2 |
| `health.bhavesh.lord-combust@1` | `personality.bhavesh.lord-combust@1` | L, M | §13.2 |
| `health.bhavesh.lord-in-kendra-or-trikona@1` | `personality.bhavesh.lord-in-kendra-or-trikona@1` | L, M | §13.2 |
| `health.bhavesh.lord-in-dusthana@1` | `personality.bhavesh.lord-in-dusthana@1` | L, M | §13.2 |
| `health.bhavesh.lord-with-malefic@1` | `personality.bhavesh.lord-with-malefic@2` | L, M | §13.2 |
| `education.bhava.benefic-in-5th@1` | `children.bhava.benefic-in-5th@1` | L, M (the original adds D7) | §15.2 |
| `education.bhava.benefic-aspects-5th@1` | `children.bhava.benefic-aspects-5th@1` | L, M | §15.2 |

`health.bhavesh.lord-with-malefic@1` already lists [lord, malefic]; it equals its original only from `personality.bhavesh.lord-with-malefic@2` (§2.2 item 1), so the equivalence test needs the personality bump. `health.bhavesh.vargottama@1` is not a coded twin: the evaluator's §3.3 step makes it and `personality.bhavesh.vargottama@1` from one code path. The health rules not in the table (the 12.3 rule, the 12.6 rule, the Sun rules and the two yogas) are health's own, and so are education's rules other than the two above.

## 3. Across frames: de-duplication

### 3.1 Moon in the lagna sign

If, within a time segment, the Moon's sign equals the lagna sign (`planets.Moon[i].value.sign == lagnaFrame[j].value.lagna.sign` over the overlap of the two segments), the Moon frame **is** the lagna frame: every house, lord and occupant counted from the Moon is the same. The engine then:
- evaluates the lagna frame only, and sets `mergedFrames: ['moon']` on its family verdicts
- emits **no** Moon-frame verdicts
- shows one finding in the report, labelled "from the lagna and the Moon (same sign)"

### 3.2 Merging lagna and Moon into `D1(F)` (when not merged above)

| lagna ↓ / moon → | favourable | challenging | mixed | n/a | insufficient |
|---|---|---|---|---|---|
| **favourable** | favourable | mixed | mixed | favourable | favourable |
| **challenging** | mixed | challenging | mixed | challenging | challenging |
| **mixed** | mixed | mixed | mixed | mixed | mixed |
| **n/a** | favourable | challenging | mixed | n/a | n/a |
| **insufficient** | insufficient | insufficient | insufficient | insufficient | insufficient |

The lagna is the primary frame, so an `insufficient` lagna makes `D1(F)` insufficient. The Moon frame's findings are still **shown**, labelled "Moon-sign reading (birth time unknown)", but they do not produce a domain state (plan §7: noon is never assumed).

**Classical basis for the Moon frame.** BPHS 12.11 closes the lagna-results chapter with *evameva phalaṃ vācyaṃ candrād api sadā budhaiḥ*: "the wise should always declare results in the same way from the Moon too". BPHS 12.3 judges bodily happiness from "the lagna **or** the Moon".

### 3.3 Vargottama (D1 sign = D9 sign)

When a graha's D9 sign equals its D1 sign:
1. The D9 frame's **dignity** match for that graha is dropped. It is the same sign, so it would repeat the D1 dignity finding.
2. One `dignity`-rung match `…vargottama@1` is added in the D1 lagna frame, for each family in which that graha plays a role (lord or karaka), with direction `supports`, and `FamilyVerdict.vargottama` lists the graha. Its base facts are `{(graha, D1), (graha, D9)}`. §2.3(b) limits this to one match per graha per domain, in its highest role, and never lets it fall through: if the graha is both lord and kāraka the match counts under `bhavesh` only.
   - **Vargottama in debilitation or an enemy sign (policy, editorial, OQ-DT-6).** If the graha's D1 dignity is `debilitated` or `enemy`, **no** vargottama match is added: it would contradict the D1 dignity match on the same rung while sharing its base fact `(graha, D1)` (§2.1). The graha is still listed in `FamilyVerdict.vargottama` for display, and the D1 dignity affliction decides. BJ 1.14 calls vargottama auspicious but says nothing about a debilitated vargottama graha, so the choice is ours.
3. The D9 frame's other findings for that graha (its D9 house, aspects in D9) are kept.

**Classical basis.** Bṛhajjātaka 1.14a: *vargottamāś cara-gṛhādiṣu pūrva-madhya-paryantataḥ śubha-phalā nava-bhāga-saṃjñāḥ*, "The navāṃśas called vargottama, in movable, [fixed and dual] signs the first, middle and last respectively, give auspicious results." This is GRETIL `BJ_01.14a`, located. The verse makes vargottama a single auspicious condition, not two independent dignities.

### 3.4 D9 and D10 frames

Each varga frame gets its own family verdicts; for marriage, the 7th house of D9, its lord, and Venus in D9. They are combined into one `D9` verdict with the §3.2 table (D9 houses treated as "lagna", no Moon frame in vargas). With unknown time the D9 lagna is absent, so D9 house-based families are `insufficient`. The D9 karaka finding (Venus's D9 sign) stays available.

## 4. Families do not outrank each other

There is no precedence **between** families. Only the decision table combines them, so each combination is a named, reviewable row. Display order in the report is bhava, bhavesh, karaka, yoga, strength.

## 5. Decision-table format

```yaml
table: marriage@0.3.0-draft
frames: { required: [lagna], optional: [moon, D9] }   # lagna missing -> row 00
inputs:                                    # symbols used in conditions
  B: D1(bhava, house 7)
  L: D1(bhavesh, lord of 7)
  K: D1(karaka, Venus)
  N: D9 combined verdict
rows:                                      # evaluated top to bottom; first match fires
  - id: MAR-02
    when: "B == fav && L == fav && K == fav && N in {fav, mixed, n/a}"
    state: favourable
    principle: [ "BPHS 11.14-15", "BPHS 18.4", "BPHS 32.34" ]
    fixtures: [ V3/semantic/marriage/all-favourable-1 ]
```

Rules for tables:
- The last rows are always, in this order: `no-indication` (every input `n/a`), `leans-favourable` / `leans-challenging` (one-sided, no contradiction), then the catch-all `otherwise → mixed`, which is then reachable only through a real contradiction or a mixed input.
- Every favourable row has a challenging mirror (same shape, directions swapped), or the asymmetry is labelled `editorial` with its reason.
- Every row has ≥ 1 semantic fixture (`V3/semantic/<domain>/…`). The fixture names are those listed for the row in §8 (marriage, personality) or §16 (the M6a domains); `packages/predict/test/decision.test.ts` checks each table's fixtures against its own section.
- **Reader wording has its own column.** The State cell holds the state only (§1.1). Where a row's reader text is worded more softly than its state name ("challenging" shown as "needs care"), the M6a row tables (§11.3 to §15.3) give that wording in a **Wording** column (`Id | Condition | State | Wording | Principle encoded`); `—` means the state's default wording. The marriage and personality tables (§6.3, §7.3) have no reworded rows and keep four columns. The wording is presentation, not a condition; the content catalogs carry the reader text.
- Every row cites its principle by located verse, or says `editorial` with the reason.
- **No numeric weights.** Counts like "two of three" are allowed because they are over distinct families, which are a fixed small set. They are not votes within a family.
- The report shows `decisionRow` and `tableVersion` (`contracts.ts` `DomainVerdict`).
- **Accepted case: one mixed kāraka or varga input** (decided D7, owner O7). A row that the house and lord inputs decide may fire favourable or challenging while K or N is `mixed` (MAR-02, CAR-02/03, WLT-02/03, HLT-02/03, CHI-02/03, EDU-02); in career and education a mixed K also does not stop CAR-04/05 or the leans rows CAR-98/98c and EDU-98/98c. This is the only case where a favourable or challenging row fires with a contradiction among its inputs. Why: with four kārakas a mixed K is common, and the kāraka confirms or stops a row, never overturns the house and its lord (§2.4).
- **Supports-only inputs** (decided D6). An input whose rules can only support (career B, wealth B11, children B, education B5 and L4) is declared in its `InputSpec` with `directions: 'supports-only'`. Its reachable states are `favourable`, `n/a` and `insufficient`, and `validateTable` enumerates only those for it. An asymmetry left by such an input (a challenging mirror that cannot be reached) is labelled `editorial` in the row. Unreachable mirror contexts are skipped by the validator's mirror check, as today.

## 6. DRAFT table: marriage (`marriage@0.4.0-draft`)

The house is the 7th: BPHS 11.8 assigns wife, travel, trade, loss and "death of one's own body" to the 7th. Only the marriage significations are used here, and the maraka sense is **not** used (no death timing, plan §2). Gender: BPHS 18 is written for a male native ("wife"). The product text is neutral ("spouse"). The karaka for a female native is an open question (OQ-DT-3).

### 6.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.8 | जायामध्वप्रयाणं च वाणिज्यं नष्टवीक्षणम् । मरणं च स्वदेहस्य जायाभावान्निरीक्षयेत् ॥ | "Wife, journeys, trade, the seeing of lost things, and the death of one's own body: let one examine these from the house of the wife." |
| BPHS 11.14 | यो यो शुभैर्युतो दृष्टो भावो वा पतिदृष्टयुक् । युवा प्रवृद्धो राज्यस्थः कुमारो वाऽपि यत्पतिः ॥ | "Whatever house is joined or aspected by benefics, or joined or aspected by its lord, or whose lord is youthful, mature, 'in kingship' **[uncertain: avasthā names]** or adolescent —" |
| BPHS 11.15 | तदीक्षणवशात् तत्तद्भावसौख्यं वदेद् बुधः । यद्यद्भावपतिर्नष्टस्त्रिकेशाद्यैश्च संयुतः ॥ | "— by virtue of that aspect the wise declare the well-being of that house. Whatever house-lord is 'destroyed', or joined with the lords of the trika (6, 8, 12) and the like —" |
| BPHS 11.16 | भावं न वीक्षते सम्यक् सुप्तो वृद्धो मृतोऽथवा । पीडितो वाऽस्य भावस्य फलं नष्टं वदेद् ध्रुवम् ॥ | "— or does not aspect the house properly, or is asleep, old or dead, or afflicted: declare surely that the results of that house are destroyed." |
| BPHS 18.1 | जायाभावफलं वक्ष्ये शृणु त्वं द्विजसत्तम । जायाधिपे स्वभे स्वोच्चे स्त्रीसुखं पूर्णमादिशेत् ॥ | "… When the lord of the wife's house is in its own sign or exaltation, declare full happiness from the wife." |
| BPHS 18.2 | कलत्रपो विना स्वर्क्षं व्ययषष्ठाष्टमस्थितः । रोगिणीं कुरुते नारीं तथा तुङ्गादिकं विना ॥ | "The 7th lord in the 12th, 6th or 8th, unless in its own sign, makes the wife sickly; likewise unless exalted etc." |
| BPHS 18.4 | जायाधीशः शुभैर्युक्तो दृष्टो वा बलसंयुतः । तदा जातो धनी मानी सुखसौभाग्यसंयुतः ॥ | "If the 7th lord is joined or aspected by benefics and is strong, the native is wealthy, honoured, happy and fortunate." |
| BPHS 18.5 | नीचे शत्रुगृहेऽस्ते वा निर्बले च कलत्रपे । तस्यापि रोगिणी भार्या बहुभार्यो नरो भवेत् ॥ | "If the 7th lord is debilitated, in an enemy's sign, combust, or weak, his wife too is sickly, and he may have several wives." |
| BPHS 18.16 | कलत्रे तत्पतौ वापि पापग्रहसमन्विते । भार्याहानिं वदेत् तस्य निर्बले च विशेषतः ॥ | "If the 7th house or its lord is joined with malefics, declare loss of the wife, especially when [the lord is] weak." |
| BPHS 18.18 | कलत्रस्थानगे चन्द्रे तदीशे व्ययराशिगे । कारको बलहीनश्च दारसौख्यं न विद्यते ॥ | "When the Moon is in the 7th, its lord in the 12th, and the kāraka devoid of strength, there is no marital happiness." |
| BPHS 32.23 | … देवेज्यात् पञ्चमात् पुत्रो दाराः शुक्राच्च सप्तमे ॥ | "… children from the 5th from Jupiter; the wife from the 7th from Venus." |
| BPHS 32.34 | सूर्यो गुरुः कुजः सोमो गुरुर्भौमः सितः शनिः । गुरुश्चन्द्रसुतो जीवो मन्दश्च भवकारकाः ॥ | "Sun, Jupiter, Mars, Moon, Jupiter, Mars, Venus, Saturn, Jupiter, Mercury, Jupiter, Saturn are the kārakas of the houses [1 to 12]." So Venus is the 7th-house kāraka. (e-text `भौभः`.) |
| BJ 20.10 (related only) | suhṛd-ari-parakīya-sva-ṛkṣa-tuṅga-sthitānāṃ phalam anuparicintyaṃ lagna-deha-ādi-bhāvaiḥ / samupacaya-vipattī saumya-pāpeṣu satyaḥ kathayati viparītaṃ riḥpha-ṣaṣṭha-aṣṭa-bheṣu // | "The results of planets in friendly, enemy, other, own or exaltation signs are to be considered through the houses beginning with the lagna (body). Satya says: increase with benefics, ruin with malefics, and the reverse in the 12th, 6th and 8th." Kept as background on dignity by house; it does **not** mention aspect and is not cited by any row |

### 6.2 Inputs

| Symbol | Meaning | Rules feeding it (M3 drafts) |
|---|---|---|
| B | `D1(bhava)` for house 7 | benefic occupants and benefic aspects of the 7th (BPHS 11.14 *śubhair yuto dṛṣṭo*, the only located verse here that mentions aspect to the house, continued in 11.15); malefic occupants of the 7th (BPHS 18.16 *pāpagrahasamanvite*, conjunction only). Malefic **aspect** on the 7th has no located verse in this table and is `editorial` until one is found |
| L | `D1(bhavesh)` for the 7th lord | dignity (18.1, 18.5), dusthāna placement (18.2, overridden by dignity), benefic association (18.4), malefic association (18.16), combustion (18.5), functional nature (`functional-nature.json`) |
| K | `D1(karaka)` Venus | Venus's dignity, combustion and association; 7th from Venus (32.23, 32.34) |
| N | D9 combined verdict | 7th of D9, its lord, Venus in D9 (vargottama handled per §3.3) |

### 6.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| MAR-00 | lagna frame unavailable (time unknown) | insufficient | The 7th house is counted from the lagna (BPHS 11.8). Moon-frame findings are shown, not judged |
| MAR-01 | any of B, L, K, N is `insufficient` | insufficient | plan §6.4. N is included because every later row reads it, so an insufficient N could change the row (§2 step 1) |
| MAR-02 | B = L = K = favourable **and** N ∈ {favourable, mixed, n/a} | favourable | House, lord and kāraka all well disposed: BPHS 11.14–15 (house prospers by benefics and its lord), 18.1/18.4 (7th lord dignified or strong with benefics), 32.34 (Venus the kāraka). D9 must not contradict |
| MAR-03 | at least two of {B, L, K} = challenging, the rest challenging or n/a, **and** N = challenging | challenging | **Editorial**: mirror of MAR-02/MAR-05 (D9 confirms). Classical colour from BPHS 11.15–16 (house results destroyed when its lord is afflicted) and 18.16 (house or lord with malefics). BPHS 18.18 is **related only**: it is one specific combination (Moon in the 7th, 7th lord in the 12th, kāraka weak), not general affliction of B, L and K |
| MAR-04 | B = L = K = challenging **and** N ∈ {mixed, n/a} | challenging | **Editorial**: mirror of MAR-02 (D9 does not contradict). BPHS 18.18 related only, as for MAR-03 |
| MAR-05 | two of {B, L, K} = favourable, the third = n/a, **and** N = favourable | favourable | BPHS 11.14–15 (no contrary indicator; D9 supports). **Editorial**: the third family being silent is not counted against. Its mirror is the "two challenging + n/a + N challenging" case of MAR-03 |
| MAR-96 | at least one of {B, L} = favourable **and** none of B, L is challenging or mixed **and** at least one of {K, N} is challenging or mixed | leans-favourable | **Editorial** (§2.4): the house and its lord lead. The kāraka and D9 inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side |
| MAR-96c | at least one of {B, L} = challenging **and** none of B, L is favourable or mixed **and** at least one of {K, N} is favourable or mixed | leans-challenging | Mirror of MAR-96 (editorial) |
| MAR-97 | B, L, K, N all `n/a` | no-indication | Nothing points either way (§1.1) |
| MAR-98 | none of B, L, K, N is challenging or mixed, at least one is favourable | leans-favourable | One-sided evidence below a full row (§1.1) |
| MAR-98c | none of B, L, K, N is favourable or mixed, at least one is challenging | leans-challenging | Mirror of MAR-98 |
| MAR-99 | otherwise | mixed | plan §6.4: contradictions are shown, never averaged. Reached only when some input is favourable and another challenging, or an input is mixed |

Version note: in `@0.1.0-draft` MAR-03 also fired with the third family **favourable** (two challenging, one favourable, N challenging). That was a contradiction resolved by counting, so in `@0.2.0-draft` it falls to MAR-99. `@0.3.0-draft` (spec v0.4.0-draft) changes no row: its inputs are counted by §2.2 (OQ-DT-20, closed), so an input's state can differ from `@0.2.0-draft` on the same chart. Rule bump: `marriage.bhavesh.7th-lord-with-malefic@2` lists [7th lord, malefic] (§2.2 item 1). `@0.4.0-draft` (spec v0.5.0-draft, specific readings) adds MAR-96 and MAR-96c (**editorial**, §2.4): when the house side is one-sided, a contrary kāraka or D9 no longer sends the reading to MAR-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one MAR-99), which read as generic.

### 6.4 Worked example M1: vargottama (schematic chart, not a real person)

**Chart (schematic).**
- Libra lagna, so the 7th house is Aries and its lord is Mars.
- Mars in Capricorn (exalted) in D1 house 4.
- Venus in Taurus at 15°00′. Taurus is fixed; its 5th navāṃśa (13°20′–16°40′) is Taurus, so Venus is **vargottama** (BJ 1.14: the middle navāṃśa of a fixed sign).
- Jupiter aspects the 7th.
- No malefic in or aspecting the 7th.
- Moon in Leo; counted from the Moon, the 7th is Aquarius and its lord is Saturn. The schematic puts Saturn in its own sign Aquarius.
- In D9: the D9 lagna and 7th lord are neutral, and nothing afflicts the 7th.

**Family verdicts.**

| Family / frame | Matches (rung) | Verdict |
|---|---|---|
| bhava / lagna | Jupiter aspects the 7th: supports (aspect) | favourable |
| bhava / moon | none | n/a |
| → B | §3.2: favourable + n/a | **favourable** |
| bhavesh / lagna | Mars exalted: supports (dignity, 18.1); Mars in the 4th (kendra): supports (placement) | favourable (dignity rung) |
| bhavesh / moon | Saturn in own sign: supports (dignity, 18.1) | favourable |
| → L | | **favourable** |
| karaka / lagna | Venus in own sign Taurus: supports (dignity); **vargottama** match added: supports (dignity, BJ 1.14); Venus in D1 house 8 (Taurus from Libra): afflicts (placement), a lower rung, so it is shown but does not decide | favourable, `vargottama: ['Venus']` |
| karaka / D9 | Venus in Taurus (own) in D9: **dropped** per §3.3 | — |
| → K | | **favourable** |
| D9 (7th of D9 and its lord) | no supports or afflicts | n/a |
| → N | | **n/a** |

**Row fired: MAR-02 → favourable.** Without §3.3, Venus's own-sign dignity would appear twice, once in D1 and once in D9. A counting model would then have scored the karaka double. Here it is one finding, labelled "Venus vargottama in own sign".

### 6.5 Worked example M2: unknown time

Birth time unknown. There is no lagna, so MAR-00 fires: **insufficient**. The report shows the Moon-frame and Venus findings under "Moon-sign reading (birth time unknown)", with no state.

If the Moon also changes sign during that day:
- the Moon-frame findings are given per time segment (`Segmented<PlanetFact>` for the Moon in `contracts.ts`; as many segments as there are changes of sign, nakshatra or pada in the day)
- `DomainVerdict.bySegment` has one segment per distinct state, and here every segment is `insufficient` (MAR-00), so the state cannot differ

### 6.6 Worked example M3: cancellation (structure only)

7th lord debilitated: `afflicts` on the dignity rung (BPHS 18.5). A neecha-bhanga rule fires: `exception`, `exceptionOf` = the debilitation rule, direction `modifies`. The affliction is cancelled, and the family verdict is decided by the next rung, e.g. placement. **The neecha-bhanga verse is NOT LOCATED in this session.** Searched: the BPHS e-text (no "नीचभङ्ग"); GRETIL Bṛhajjātaka not yet searched for an equivalent. The rule therefore stays `draft`, and the fixture asserts only the precedence mechanics.

## 7. DRAFT table: personality, lagna and Moon (`personality@0.5.0-draft`)

The house is the 1st. BPHS 11.2: body, appearance, knowledge, complexion, strength and weakness, happiness and suffering, and nature, all judged from the lagna.

### 7.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.2 | देहं रूपं च ज्ञानं च वर्णं चैव बलाबलम् । सुखं दुःखं स्वभावञ्च लग्नभावान्निरीक्षयेत् ॥ | "Body, appearance, knowledge, complexion, strength and weakness, happiness, sorrow and one's nature: let one examine these from the lagna." |
| BPHS 12.1 | सपापो देहपोऽष्टारिव्ययगो देहसौख्यहृत् । केन्द्रे कोणे स्थितोऽङ्गेशः सदा देहसुखं दिशेत् ॥ | "The lord of the body (lagna lord) with a malefic, in the 8th, 6th or 12th, takes away bodily happiness. The lagna lord in a kendra or trikoṇa always gives bodily happiness." |
| BPHS 12.2 | लग्नपोऽस्तङ्गतो नीचे शत्रुभे रोगकृद् भवेत् । शुभाः केन्द्रत्रिकोणस्था सर्वरोगहराः स्मृताः ॥ | "The lagna lord combust, debilitated, or in an enemy's sign causes disease. Benefics in kendras and trikoṇas are held to remove all disease." |
| BPHS 12.3 | लग्ने चन्द्रेऽथवा क्रूरग्रहैर्दृष्टेऽथवा युते । शुभदृष्टिविहीने च जन्तोर्देहसुखं न हि ॥ | "If the lagna or the Moon is aspected or joined by cruel planets and lacks benefic aspect, the native has no bodily happiness." |
| BPHS 12.4 | लग्ने सौम्ये सुरूपः स्यात् क्रूरे रूपविवर्जितः । सौम्यखेटैर्युते दृष्टे लग्ने देहसुखान्वितः ॥ | "With a benefic in the lagna one is handsome; with a cruel one, lacking in looks. With the lagna joined or aspected by benefics, one has bodily happiness." |
| BPHS 12.5 | लग्नेशो ज्ञो गुरुर्वाऽपि शुक्रो वा केन्द्रकोणगः । दीर्घायुर्धनवान् जातो बुद्धिमान् राजवल्लभः ॥ | "If the lagna lord is Mercury, Jupiter or Venus in a kendra or trikoṇa, the native is long-lived, wealthy, intelligent and dear to the king." (e-text `ज्ञा`) |
| BPHS 12.11 | एवमेव फलं वाच्यं चन्द्रादपि सदा बुधैः । | "The wise should always declare results in the same way from the Moon too." |
| BPHS 32.34 | (see §6.1) | The Sun is the kāraka of the 1st house |
| BJ 2.1a | kāla-ātmā dina-kṛn manas tuhinaguḥ … | "The Sun is the soul of Kāla, the Moon the mind …" |
| BJ 2.5b | … kṣīṇa-indv-arka-mahī-suta-arka-tanayāḥ pāpā budhas tair yutaḥ // | "The waning Moon, the Sun, Mars and Saturn are malefics, and Mercury when joined with them." This defines "cruel/malefic" for 12.3–12.4 |

### 7.2 Inputs

| Symbol | Meaning | Rules |
|---|---|---|
| B | `D1(bhava)` for house 1 (lagna frame) and the Moon's sign (Moon frame) | benefic/malefic occupants and aspects (12.3, 12.4; malefic per BJ 2.5b) |
| L | `D1(bhavesh)` for the lagna lord, and the Moon-sign lord in the Moon frame | placement in kendra/trikoṇa vs 6/8/12 (12.1), association with malefics (12.1), combustion/debilitation/enemy sign (12.2). The natural-benefic lagna lord in kendra/trikoṇa (12.5) is coded as the yoga-family rule `personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1`, kind `placement`, subject the lagna lord: it is shown with the yoga family, and by §2.2 it always moves under L's kendra-or-trikona match (same subject, same kind, same houses), so it counts once, under L. The rows read no Y input |
| K | `D1(karaka)` for the Sun (1st-house kāraka, 32.34) and the Moon (mind, BJ 2.1), each judged in its own slot and combined by §2.4 | dignity, combustion (Moon), paksha (Moon), affliction |

The **Moon frame is part of this domain by BPHS 12.11 and 12.3**, so §3.1 de-duplication matters most here.

### 7.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| PER-00 | lagna frame unavailable | insufficient | BPHS 11.2: these are judged from the lagna. Moon-frame findings shown, not judged |
| PER-01 | any of B, L, K is `insufficient` | insufficient | plan §6.4. K is included because PER-02 and PER-03 read it |
| PER-02 | L = favourable **and** B ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} | favourable | BPHS 12.1b (lagna lord in kendra/trikoṇa gives bodily happiness), 12.4 (benefics on the lagna), 12.5. K is listed positively, so an `insufficient` K can never pass (it is caught by PER-01 anyway) |
| PER-03 | L = challenging **and** B ∈ {challenging, n/a} **and** K ∈ {challenging, mixed, n/a} | challenging | Mirror of PER-02. BPHS 12.1a (lagna lord with malefics in 6/8/12), 12.2 (afflicted lagna lord), 12.3 (lagna/Moon with malefics, no benefic aspect) |
| PER-96 | at least one of {B, L} = favourable **and** none of B, L is challenging or mixed **and** at least one of {K, Y} is challenging or mixed | leans-favourable | **Editorial** (§2.4): the house and its lord lead. The kāraka and yoga inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side |
| PER-96c | at least one of {B, L} = challenging **and** none of B, L is favourable or mixed **and** at least one of {K, Y} is favourable or mixed | leans-challenging | Mirror of PER-96 (editorial) |
| PER-97 | B, L, K all `n/a` | no-indication | §1.1 |
| PER-98 | none of B, L, K is challenging or mixed, at least one is favourable | leans-favourable | §1.1 |
| PER-98c | none of B, L, K is favourable or mixed, at least one is challenging | leans-challenging | Mirror of PER-98 |
| PER-99 | otherwise | mixed | plan §6.4. Reached only through a contradiction or a mixed input |

Version note: `@0.1.0-draft` had PER-03 (L and B challenging) and PER-04 (L challenging, B n/a, K challenging; editorial) but no challenging mirror of PER-02's "L favourable, B n/a, K not challenging". `@0.2.0-draft` merges them into the symmetric PER-03; the id PER-04 is retired. `@0.3.0-draft` (spec v0.4.0-draft) changes no row: its inputs are counted by §2.2 (OQ-DT-20, closed), so B can lose the lagna lord's own occupancy or aspect of the 1st to L (§2.2 item 5). Rule bump: `personality.bhavesh.lord-with-malefic@2` lists [lagna lord, malefic] (§2.2 item 1). `@0.5.0-draft` (spec v0.5.0-draft, specific readings) adds PER-96 and PER-96c (**editorial**, §2.4): when the house side is one-sided, a contrary kāraka or yoga no longer sends the reading to PER-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one PER-99), which read as generic.

### 7.4 Worked example P1: frame de-duplication, Moon in the lagna sign (schematic)

**Chart (schematic).**
- Cancer lagna, Moon in Cancer at 10° (waxing, 2 days after full Moon).
- Jupiter in Pisces aspecting the lagna: Jupiter's 5th aspect from Pisces reaches Cancer.
- Saturn in Capricorn aspecting the lagna (7th aspect).
- Sun in Taurus (house 11).

**De-duplication.** `Moon.sign == lagna.sign` (Cancer), so the Moon frame merges into the lagna frame (§3.1), and every verdict carries `mergedFrames: ['moon']`.

| Family | Matches | Verdict |
|---|---|---|
| bhava (lagna = Moon sign) | Jupiter aspects: supports (aspect, 12.4). Saturn aspects: afflicts (aspect, 12.3; Saturn is malefic by BJ 2.5b). Independent rules, same rung | **mixed** |
| bhavesh: the lagna lord is the Moon, in house 1 (kendra and trikoṇa) | own sign: supports (dignity); in a kendra: supports (placement, 12.1b) | **favourable** |
| karaka: Sun in Taurus (enemy sign by the natural relationship), Moon nearly full in own sign | Sun slot: enemy sign, afflicts (dignity) → challenging. Moon slot: own sign, supports (dignity), but the Moon is also the lagna lord, so by §2.2 this match (Moon, dignity) is counted under bhavesh and moved to `countedUnder` → n/a. §2.4: one challenging, one n/a | **challenging** |

Under §2.2 (since v0.4.0-draft) the Moon's own occupancy of the 1st, as a benefic in the 1st (B), is the same finding as L's kendra match (Moon, placement) and moves under L, so B is judged on the two aspects only, as above.

**Row fired.** PER-02 needs B ∈ {favourable, n/a}, but B is mixed, so it does not fire. PER-03 needs L challenging, PER-97 and the PER-98 rows need no mixed input, so none fires. **PER-99 → mixed.** (Without §2.2 the Moon's own sign would have been counted twice, once as lagna lord and once as kāraka.) The report shows:
- the lagna lord well placed (from lagna and Moon, the same sign)
- Jupiter's and Saturn's aspects as a contradiction, both visible

**What de-duplication prevented.** Without it, the Moon frame would re-count the same three findings: the lagna lord, now as "lord of the Moon sign", plus the same two aspects. A counting model would show "6 findings" where there are 3. Under the tables, the family verdicts are identical whether or not the frames were merged, but the report would list the same finding twice and the "time-sensitive" margin logic would run twice. The fixture `V3/semantic/personality/moon-in-lagna-1` asserts:
- one verdict per family
- `mergedFrames: ['moon']`
- `decisionRow: "PER-99"`

### 7.5 Worked example P2: segmented Moon with a ± window

Birth time 06:00 ± 30 min (window 05:30–06:30). The Moon crosses from Gemini into Cancer at 06:10, and from one pada to the next at 05:50. The lagna stays Cancer throughout (margin > 30 min).
- Segments of `planets.Moon`: 05:30–05:50 (Gemini, pada *p*), 05:50–06:10 (Gemini, pada *p*+1), 06:10–06:30 (Cancer). Three segments, not two: a window may hold any number of changes.
- In the first two segments the Moon is in Gemini, a separate frame. In the third it is in Cancer, which merges with the lagna frame.

The engine evaluates every segment. `DomainVerdict.state` is the state of the segment containing the stated time (06:00), and `bySegment` lists `{fromUtc, toUtc, value: {state, decisionRow}}` with adjacent segments of equal value merged. If they differ, `certainty` is `time-sensitive` (plan §7).

## 8. Semantic fixtures required before M3 passes (from plan §11)

| Fixture | Asserts |
|---|---|
| `V3/semantic/marriage/vargottama-1` | §6.4: MAR-02, `vargottama: ['Venus']`, no D9 karaka dignity match |
| `V3/semantic/marriage/unknown-time-1` | §6.5: MAR-00 |
| `V3/semantic/marriage/cancellation-1` | §6.6: precedence mechanics (rule draft; verse NOT LOCATED) |
| `V3/semantic/marriage/contradiction-1` | B favourable, L challenging, K favourable, N mixed → MAR-99 |
| `V3/semantic/personality/moon-in-lagna-1` | §7.4 |
| `V3/semantic/personality/segmented-moon-1` | §7.5: three Moon segments, `bySegment` merged by state |
| `V3/semantic/marriage/insufficient-navamsa-1` | B = L = K = favourable, N = insufficient (a D9 rule on the dignity rung needs a fact flagged `FACT_NOT_COMPUTED`) → **MAR-01 insufficient**, not MAR-02 |
| `V3/semantic/marriage/two-challenging-silent-1` | B = challenging, L = challenging, K = n/a, N = challenging → **MAR-03** (mirror of MAR-05) |
| `V3/semantic/marriage/all-silent-1` | B, L, K, N all n/a → **MAR-97 no-indication**, not mixed |
| `V3/semantic/marriage/one-sided-challenging-1` | B = challenging, L = n/a, K = n/a, N = n/a → **MAR-98c leans-challenging**, not mixed |
| `V3/semantic/marriage/same-graha-1` | Scorpio lagna, Venus own sign in D1 (7th lord and kāraka): the own-sign match counts under L only; K's copy is in `countedUnder`, K = n/a unless the 7th-from-Venus rule fires |
| `V3/semantic/marriage/combust-own-sign-1` | 7th lord in own sign and combust: own-sign match in `overriddenBy`, combustion `afflicts` on the exception rung, L = challenging |
| `V3/semantic/personality/insufficient-karaka-1` | L = favourable, B = favourable, K = insufficient (a Moon-strength rule on the dignity rung needs a not-yet-computed fact) → **PER-01 insufficient**, not PER-02 |
| `V3/semantic/personality/insufficient-below-rung-1` | bhavesh: own-sign `supports` on the dignity rung, plus an unevaluated aspect-rung rule → family stays **favourable** (the unevaluated rule is below the deciding rung, §2 step 1) |
| `V3/semantic/marriage/house-leads-1` | B = favourable, L = favourable, K = challenging, N = n/a → **MAR-96 leans-favourable**, not mixed: the house and its lord lead (§2.4) |
| `V3/semantic/marriage/house-leads-challenging-1` | B = challenging, L = challenging, K = favourable, N = n/a → **MAR-96c leans-challenging** |
| `V3/semantic/personality/house-leads-1` | B = favourable, L = favourable, K = challenging → **PER-96 leans-favourable** |
| `V3/semantic/personality/house-leads-challenging-1` | B = challenging, L = challenging, K = favourable → **PER-96c leans-challenging** |
| `V3/semantic/marriage/vargottama-debilitated-1` | 7th lord debilitated and vargottama: no vargottama match, `vargottama` lists the graha, L = challenging (§3.3 policy) |

## 9. Open questions on the tables

- **OQ-DT-1.** Should `aspect` rank below `placement` inside a family, or level with it? Editorial now.
- **OQ-DT-2.** Is the single combustion encoding acceptable: an exception-rung `afflicts` match with `exceptionOf` = the own-sign/exalted rule (§2)? It makes a combust lord `challenging` whatever its sign or placement. BPHS 12.2 and 18.5 name combustion as an affliction, but say nothing about how it interacts with own sign.
- **OQ-DT-3.** The spouse kāraka for a female native. BPHS 18 speaks of the wife. BPHS 32.20 reads शुक्रात् पतिः in the e-text, but the reading and its scope are uncertain, so it is treated as NOT LOCATED. Proposal: Venus for both until the strījātaka chapter (BPHS 80) is read.
- **OQ-DT-4.** Should a D9-favourable result lift MAR-99 to favourable when exactly one D1 family is mixed? Not done now.
- **OQ-DT-6.** Vargottama with a debilitated or enemy-sign D1 dignity adds no `supports` match (§3.3). Should it instead cancel or soften the D1 affliction? Editorial now.
- **OQ-DT-7.** Malefic aspect on the 7th (and on the lagna beyond BPHS 12.3) has no located verse in the marriage table; find one or keep it `editorial`.
- **OQ-DT-5.** "Strong" (*balasaṃyuta*, 18.4) needs Shadbala, which is M5. Until then, 18.4's strength clause is satisfied only by dignity (own/exalted/moolatrikona). The `strength` family stays `insufficient` and is not required by either table.

## 10. Period lines for the M6a domains

Marriage timing (`packages/predict/src/timing/marriage.ts`, plan §6.5) lists the Vimśottarī periods whose lord activates the 7th, with a direction. This section generalises it to the domains below. A window is a period with a direction and the rules behind it. It is never an event, and its dates are the period's bounds, never a claimed date.

### 10.1 Principles cited (all located)

Every verse below is in `research-M6a-verses.md` §9 with its e-text lines, re-checked 2026-10-31. Clauses with death, disease or bodily-harm content are cut ("…") and never encoded.

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 48.2a (4642-4643) | लग्नेशस्य दशाकाले सत्कीर्तिर्देहजं सुखम् । (e-text `गशाकाले`, `सत्कीतिर्`) | "In the period of the lagna lord, good fame and happiness *dehaja*." *dehaja* is "of the body" or "of a son" **[uncertain]** (48.4a has *putrajaṃ sukham*). 48.2b (2nd lord) is cut |
| BPHS 48.3b (4645-4646) | सुखाधीशदशायां तु गृहभूमिसुखं भवेत् ॥ | "In the period of the 4th lord, happiness of house and land." |
| BPHS 48.4a (4647) | पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम् । … | "In the ripening of the 5th lord, gaining of learning and happiness from children." 48.4b (6th lord) is cut |
| BPHS 48.6 (4651-4652) | धर्मेशस्य दशायां च भूरिलाभो यशःसुखम् । दशमेशदशाकाले सम्मानं नृपसंसदि ॥ (e-text `भूरिल्लाभो` **[uncertain]**) | "In the period of the 9th lord, much gain, fame and happiness. In the period of the 10th lord, honour in the king's assembly." |
| BPHS 48.7a (4653) | लाभेशस्य दशाकाले लाभे बाधा … | "In the period of the 11th lord, obstruction in gain [uncertain: *lābhe bādhā*] …" Draft-flagged (owner O5); the rest of the line is cut |
| BPHS 48.8 (4655-4656) | दशारम्भे शुभस्थाने स्थितस्यापि शुभं फलम् । अशुभस्थानगस्यैवं शुभस्यापि न शोभनम् ॥ | "At the start of the period, one placed in a good house gives good results; so, of one in a bad house, even a benefic's is not good." It defines no good or bad house |
| BPHS 48.9 (4657-4659) | पञ्चमेशेन युक्तस्य कर्मेशस्य दशा शुभा । नवमेशेन युक्तस्य कर्मेशस्यातिशोभना ॥ (e-text `कर्मेशस्यातिशभना`) | "The period of the 10th lord joined with the 5th lord is auspicious; joined with the 9th lord, very auspicious." |
| BPHS 48.17b-18a (4677-4679) | कर्मेशो लग्नराशिस्थो लग्नेशः कर्मभावगः । तयोर्दशाविपाके तु राज्यलाभो भवेद्ध्रुवम् ॥ | "The 10th lord in the lagna sign **and** the lagna lord in the 10th: in the ripening of their periods, surely gain of rulership." The two conditions are joint |
| BPHS 48.18b-20a (4680-4684) | त्रिषडायगतानां च त्रिषडायाधिपैर्युजाम् । शुभानामपि खेटानां दशा पापफलप्रदा ॥ … रन्ध्रस्थानगतानां च दशानिष्टफलप्रदा । (e-text `युजम्` **[uncertain]**) | "Of planets in the 3rd, 6th and 11th, or joined with their lords, even of benefics, the period gives evil results; … and of those in the 8th, the period gives unwanted results." The *māraka* clause (48.19b) is not used |
| BPHS 48.20b (4684) | एवं भावेशसम्बन्धादूहनीयं दशाफलम् ॥ (e-text `दूरनीयं`) | "So infer period results from the relations of the house lords." The general method |
| BPHS 70.1 (7597-7599) | आत्मस्वभावशक्तिश्च पितृचिन्ता रवेः फलम् । मनोबुद्धिप्रसादश्च मातृचिन्ता मृगाङ्कतः ॥ | "Self, nature, strength and thought of the father are the Sun's result; mind, intellect, clarity and thought of the mother from the Moon." |
| BPHS 70.2b (7601) | वाणिज्यकर्म वृत्तिश्च सुहृदं च बुधेन तु ॥ | "Trade, work, livelihood and friends, by Mercury." |
| BPHS 70.3a (7602-7603) | गुरुणा देहपुष्टिञ्च विद्या पुत्रार्थसम्पदः । (`देहपुष्टिञ्च` read देहपुष्टिश्च **[uncertain]**) | "By Jupiter, nourishment of the body, learning, children, wealth and prosperity." *dehapuṣṭi* draft-flagged (owner O5). Ch. 70 is the aṣṭakavarga chapter; it is cited only for what each graha signifies, as M3b already cites 70.3 for Venus |
| BPHS 32.35-36 | see `research-M6a-verses.md` §2.1 | The 11th, 3rd, 8th, 6th, 2nd and 12th are "cruel"; a house joined with them suffers loss |

BPHS 48.1 (4640-4641) is a transition verse ("now I tell results from the mutual relations of house lords") and is not a source for any line.

### 10.2 Activation and direction

**Activation.** A period lord (MD or AD) activates a domain when it owns or occupies one of the domain's houses, or is the domain's kāraka. Lords rest on 48.2-48.7 where a clause is usable; occupant activation is **editorial** (marriage timing makes the same choice). One timing rule per role:

| Domain | Lord or occupant rule | Kāraka rule | Lord verse |
|---|---|---|---|
| career | `career.bhava.dasha-of-10th-lord-or-occupant@1` | `career.karaka.dasha-of-karaka@1`: Sun, Mercury, Jupiter, Saturn (PD 15.17; BPHS 32.34 and 70.2b for Mercury) | 48.6b |
| wealth | `wealth.bhava.dasha-of-2nd-lord-or-occupant@1`, `wealth.bhava.dasha-of-11th-lord-or-occupant@1` | `wealth.karaka.dasha-of-jupiter@1` (32.34, 70.3a) | 48.7a (11th only, as caution). The 2nd lord's line is **editorial** (48.2b is cut), by 48.20b's method |
| health | `health.bhava.dasha-of-lagna-lord-or-occupant@1` | `health.karaka.dasha-of-sun@1` (32.34, 70.1) | 48.2a for fame; its *dehaja* is uncertain, so the health sense of the line is **editorial**, by 48.20b's method and 12.1 (the lagna is the body) |
| children | `children.bhava.dasha-of-5th-lord-or-occupant@1` | `children.karaka.dasha-of-jupiter@1` (32.34, 70.3a) | 48.4a (*putrajaṃ sukham*) |
| education | `education.bhava.dasha-of-5th-lord-or-occupant@1` | `education.karaka.dasha-of-karaka@1`: Jupiter (3.13, 70.3a), Mercury (PD 15.15) | 48.4a (*vidyāpti*) |

Career's away-from-home theme (§11.7.3) has its own timing rules, activated by graha and by the antardaśā lord's house from the mahādaśā lord; it does not use this activation.

**Direction.** Computed per period lord with the marriage leans, which hold for every domain (owner O4): functional nature; natal house: kendra or trikoṇa +, houses 2, 3, 6, 8, 11, 12 −; company of a 3rd/6th/11th lord −; lacking strength −; *śubhānām api*, 48.19a. Then any + with any − gives mixed. The house mapping is **editorial**: 48.8 says a graha in a good house gives good results and defines no house; 48.18b-20a supports the − for the 3rd, 6th, 8th and 11th. There is no own-house exception: no period verse supports one, and 48.18b-19a gives the 3rd, 6th and 11th evil results even for benefics, so a wealth period lord in the 2nd or 11th gets the − like any other. The natal 13.1b, 13.4 and 22.2 findings still show in the natal reading. Two changes, both **editorial**:
1. **Malefic occupant.** The marriage lean "a natural malefic other than the nodes in the 7th: −" applies only where the domain's bhava input has a malefic-occupant rule: wealth (2nd, 13.2b) and health (1st, 12.3).
2. **Career only.** The 10th lord joined by the 5th or 9th lord: + (48.9). The 10th lord in the lagna **and** the lagna lord in the 10th: + for both (48.17b-18a, joint). The Venus-in-the-11th exception (60.1) stays marriage-only.

**Wording limits** (content lint, per domain):
- Health (decided D4): a period line never names the 8th house. The dusthāna lean still applies; its reason text says only that the period lord is placed in a difficult house. The health lint bans "8th" and "eighth".
- Children (decided D5, to be confirmed by the owner): lines say only that children's matters come to the fore (activation), never birth, conception or a child's arrival. The children lint bans "birth", "conceive", "conception", "pregnant", "pregnancy" and "arrival".

**Several kārakas.** A kāraka's period activates the domain as one role among the others (§10.3). With four career kārakas, four of the nine period lords activate career whatever the chart, so a line whose lord is only a kāraka (it neither owns nor occupies a domain house) is labelled "kāraka period only", as §2.4 ranks the kāraka below the house and its lord (OQ-DT-12).

**Cautions,** carried as `caution` like 48.5's *strīpīḍā*: the 11th lord's wealth line carries "gains may meet obstruction" (48.7a, draft-flagged). No other caution is defined.

### 10.3 Two houses

A period lord that holds several roles in one domain gets **one** line listing every role, e.g. "Jupiter: lord of the 2nd and the 11th; kāraka" for Aquarius. Roles do not add up: the direction is computed once, from the leans above. A lord of one house that occupies the other is listed once with both roles ("Mercury: lord of the 11th, in the 2nd"). The education 4th lord does not activate (48.3b is house and land, §15.5), so education timing is single-house in practice; wealth is the two-house case.

## 11. DRAFT table: career (`career@0.2.0-draft`)

The house is the 10th. BPHS 11.11 gives it rulership, *ākāśavṛtti* (livelihood) and honour; its father and debt are **not used**. Its *pravāsa*, living away from home, is used by the separate sub-section §11.7, which does not feed the career rows below. BPHS is primary for the house and its lord. The kāraka family is **Sun, Mercury, Jupiter, Saturn**, per Phaladīpikā 15.17 (10th: *jīva-bhānu-jña-mandāḥ*); BPHS 32.34 names Mercury alone for the 10th and so agrees on Mercury; 70.2b gives Mercury "trade, work, livelihood". The four are combined by §2.4 and rank below B and L in the rows. The D10 is the varga input. BPHS 7.3 says only *daśāṃśe mahat phalam*, "in the D10, the great result"; reading it for career is an **interpretation**, and the report labels it so. Frames: lagna, Moon, D10.

### 11.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.11 | राज्यं चाकाशवृत्तिं च मानं चैव पितुस्तथा । प्रवासस्य ऋणस्यापि व्योमस्थानान्निरीक्षणम् ॥ (e-text `चाकाशंवृत्तिं` **[uncertain]**) | "Rulership, livelihood [uncertain: *ākāśavṛtti*] and honour, likewise of the father, of living away from home (*pravāsa*) and of debt: examination from the 10th." *Pravāsa* is used in §11.7 |
| BPHS 11.14-16 | (see §6.1) | A house prospers when joined or aspected by benefics; its results are destroyed when its lord is afflicted |
| BPHS 21.2 | सबले कर्मभावेशे स्वोच्चे स्वांशे स्वराशिगे । जातस्तातसुखेनाढ्यो यशस्वी शुभकर्मकृत् ॥ | "When the 10th lord is strong, in exaltation, own aṃśa or own sign, the native is rich in happiness from the father, famous, a doer of good works." |
| BPHS 21.3a | कर्माधिपो बलोनश्चेत् कर्मवैकल्यमादिशेत् । | "If the 10th lord lacks strength, declare deficiency in work." |
| BPHS 21.4 | कर्मेशे शुभसंयुक्ते शुभस्थानगते तथा । राजद्वारे च वाणिज्ये सदा लाभोऽन्यथान्यथा ॥ | "When the 10th lord is joined with benefics and placed in a good house, there is always gain at the royal court and in trade; otherwise, otherwise." |
| BPHS 21.14 | केन्द्रत्रिकोणगे कर्मनाथे स्वोच्चसमाश्रिते । गुरुणा सहिते दृष्टे स कर्मसहितो भवेत् ॥ | "The 10th lord in a kendra or trikoṇa, in exaltation, joined or aspected by Jupiter: he is endowed with work." |
| BPHS 21.15 | कर्मेशे लग्नभावस्थे लग्नेशेन समन्विते । केन्द्रत्रिकोणगे चन्द्रे सत्कर्मनिरतो भवेत् ॥ | "The 10th lord in the lagna, joined with the lagna lord, and the Moon in a kendra or trikoṇa: he is devoted to good work." Three joint conditions |
| BPHS 21.18 | कर्मेशे नीचराशिस्थे कर्मस्थे पापखेचरे । कर्मभात्कर्मगे पापे कर्मवैकल्यमादिशेत् ॥ | "The 10th lord in debilitation, a malefic in the 10th, a malefic in the 10th from the 10th: declare deficiency in work." One conjunctive verse (owner O12) |
| BPHS 21.22 | इति कर्मफलं प्रोक्तं सङ्क्षेपेण द्विजोत्तम । लग्नकर्मेशसम्बन्धादूह्यमन्यदपि स्वयम् ॥ | "Thus the results of the 10th, told briefly; infer the rest yourself from the relation of the lagna lord and the 10th lord." |
| BPHS 24.109-120 | `research-M6a-verses.md` §1.3 | The 10th lord in each house: good in the 1st, 2nd, 3rd, 4th, 5th, 7th, 9th, 10th and 11th (24.109-113, 115, 117-119); poor in the 6th, 8th and 12th (24.114, 116, 120). Only 24.109 (famous), 24.110 (honoured by the king), 24.116 (without work), 24.117 (a king), 24.118 (skilled in all work) and 24.120 (spending at the royal house) carry a work or status clause; 24.111, 24.112, 24.113, 24.114, 24.115 and 24.119 have none and are read as general good or poor results, not career content (corrected in v0.4.0-draft; v0.3.x named only 24.111, 24.114 and 24.119). This range is read from the e-text only; printed edition not checked (V18; the readings at issue are 24.114 and 24.115). The note is carried by `career.bhavesh.10th-lord-in-good-house@1`, `career.bhavesh.10th-lord-in-dusthana@1` and, for 24.113, `education.bhava.10th-lord-in-5th@1` (§15.1). Not used: "sickly in childhood" (24.109), "long-lived" (24.116) |
| BPHS 32.34 | (see §6.1) | Mercury is the 10th-house kāraka |
| BPHS 70.2b | (see §10.1) | Mercury signifies trade, work and livelihood |
| BPHS 48.17b-18a | (see §10.1) | The 10th lord in the lagna and the lagna lord in the 10th (joint) |
| PD 15.17 (draft; our reading) | द्युमणिरमरमन्त्री भूसुतः सोमसौम्यौ गुरुरिनतनयारौ भार्गवो भानुपुत्रः । दिनकरेज्यौ जीवभानुज्ञमन्दाः सुरगुरुरिनसूनुः कारकाः स्युर्विलग्नात् ॥ Our readings: `dyumaNiramantrI` read द्युमणिरमरमन्त्री (pāda 1 then scans as mālinī); `saumasaumyau` read सोमसौम्यौ; `syuvilagnAt` read स्युर्विलग्नात्; `dinakaradvijejau` read दिनकरेज्यौ, a **sense-only emendation** (it does not scan) | "The Sun; Jupiter (the minister of the gods); Mars; the Moon and Mercury; Jupiter; Saturn and Mars; Venus; Saturn; the Sun and Jupiter; **Jupiter, the Sun, Mercury and Saturn**; Jupiter; Saturn: these are the kārakas [of the houses] from the lagna." The 10th entry is used. Line source: the `.itx`, lines 1430-1433 (XML lb 1405-1408). Source terms: `sources.md` §1.2 |
| BPHS 6.13 | दशमांशाः स्वतश्चौजे युग्मे तन्नवमात् स्मृताः । … (e-text `युग्म` **[uncertain]**) | "The daśāṃśas in an odd sign are counted from the sign itself; in an even sign, from the 9th from it." The D10 rule, 3° parts |
| BPHS 7.3 | नवमांशे कलत्राणां दशमांशे महत्फलम् । … | "In the navāṃśa, of wives; in the daśāṃśa, the great result." |

### 11.2 Inputs

Frames: L = lagna, M = Moon, D10. 10L = the 10th lord, LL = the lagna lord, κ = one career kāraka. Base facts are in D1 unless named. "With" means in the same sign (21.4 *saṃyukte*); aspects are not association.

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B | `career.bhava.benefic-in-10th@1` | bhava | placement | supports | L, M, D10 | the benefic | 11.14 |
| B | `career.bhava.benefic-aspects-10th@1` | bhava | aspect | supports | L, M, D10 | the benefic | 11.14 |
| L | `career.bhavesh.10th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 10L | 21.2, 21.14 |
| L | `career.bhavesh.10th-lord-debilitated@1` | bhavesh | dignity | afflicts | L, M | 10L | 21.3a, debilitation read as the one computable form of *balona* (**editorial**); no enemy-sign proxy (owner O3) |
| L | `career.bhavesh.10th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 10L, Sun | the §2 encoding; combustion read as loss of strength under 21.3a (**editorial**) |
| L | `career.bhavesh.10th-lord-in-good-house@1` | bhavesh | placement | supports | L, M | 10L | 24.109-113, 115, 117-119; 21.14 |
| L | `career.bhavesh.10th-lord-in-dusthana@1` | bhavesh | placement | afflicts | L, M | 10L | 24.114, 116, 120; 21.4 *anyathā* |
| L | `career.bhavesh.10th-lord-with-benefic@1` | bhavesh | aspect | supports | L, M | 10L, the benefic | 21.4 |
| L | `career.bhavesh.10th-lord-with-malefic@1` | bhavesh | aspect | afflicts | L, M | 10L, the malefic | 21.4 *anyathā* |
| Y | `career.yoga.10th-lord-debilitated-malefics-in-10th-and-7th@1` | yoga | dignity | afflicts | L, M | 10L, the malefics in the 10th and the 7th | 21.18, all three clauses. Rung **editorial**: the verse includes a debilitation, so it ranks above the two relations below if both fire |
| Y | `career.yoga.10th-and-lagna-lords-exchange@1` | yoga | placement | supports | L | 10L, LL | 48.17b-18a (both conditions), 21.22 |
| Y | `career.yoga.10th-lord-with-lagna-lord-in-lagna@1` | yoga | placement | supports | L | 10L, LL, Moon | 21.15 (with the Moon in a kendra or trikoṇa from the lagna), 21.22 |
| K (per κ) | `career.karaka.dignified@1` | karaka | dignity | supports | L, M | κ | PD 15.17; 32.34 and 70.2b for Mercury |
| K (per κ) | `career.karaka.debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | κ | 11.15-16, read as *pīḍita* (**editorial**) |
| K (per κ) | `career.karaka.combust@1` | karaka | exception | afflicts | L, M | κ, Sun | the §2 encoding; not for the Sun (OQ-DT-11 for Mercury) |
| K (per κ) | `career.karaka.with-benefic@1` | karaka | aspect | supports | L, M | κ, the benefic | 11.14 |
| K (per κ) | `career.karaka.with-malefic@1` | karaka | aspect | afflicts | L, M | κ, the malefic | 11.15-16; BJ 2.5b (Mercury joined with malefics counts as one) |
| N | D10 combined verdict | all | | | D10 | the grahas in D10 | 6.13, 7.3: the 10th of D10 (the B rules), its lord's D10 dignity, each kāraka's D10 dignity (§2.4); §3.4 applies. §3.3 is D9-only and does not apply to the D10 |
| (strength) | `career.strength.10th-lord-strong@1`, `career.strength.10th-lord-weak@1` | strength | dignity | supports, afflicts | L, M | 10L | 21.2 *sabale*, 21.3a *balona*. Return `FACT_NOT_COMPUTED` until M5 and are listed as unevaluated; no row reads the strength family (as OQ-DT-5) |

B is **supports-only** (§5): 11.14 gives benefics on the house; malefics in the 10th count only inside 21.18's combination (Y). Association rules sit on the aspect rung, below placement (decided D3, as marriage). A κ with both a benefic and a malefic is `mixed` with a `RULE_CONFLICT` warning (§2.1), as marriage's 7th lord can be (OQ-DT-1). The two relation yogas do not fire when one graha holds both lordships (Virgo: Mercury; Pisces: Jupiter). BPHS 21.9 (the 11th lord in the 10th) is not cited.

K is combined from the four per-kāraka verdicts by §2.4. The D10 lagna crosses a 3° part in about 12 minutes, so N is often `time-sensitive` (plan §7; OQ-DT-12).

### 11.3 Rows (first match fires)

G = {B, L, Y}, the house-side inputs. Kāraka rule (§2.4): no full row fires on K alone or against B, L and Y. K confirms (CAR-04, CAR-05) or lets a row fire when it is silent or mixed (CAR-02, CAR-03, CAR-04, CAR-05, the leans); a K that contradicts G sends the chart to CAR-99.

| Id | Condition | State | Wording | Principle encoded |
|---|---|---|---|---|
| CAR-00 | lagna frame unavailable | insufficient | — | The 10th is counted from the lagna (11.11) |
| CAR-01 | any of B, L, Y, K, N is `insufficient` | insufficient | — | plan §6.4; every later row reads all five |
| CAR-02 | L = favourable **and** at least one of {B, Y} = favourable **and** neither B nor Y is challenging or mixed **and** K ∈ {favourable, mixed, n/a} **and** N ∈ {favourable, mixed, n/a} | favourable | — | 11.14-15 (benefics on the 10th), 21.2 and 21.14 (10th lord dignified and well placed), 21.4 (with benefics), 21.15 and 48.17b-18a (the two lords related). House and lord decide; K may confirm or be silent or mixed (§5), and a challenging K blocks the row (→ CAR-96) but cannot turn it. The D10 must not contradict |
| CAR-03 | L = challenging **and** at least one of {B, Y} = challenging **and** neither B nor Y is favourable or mixed **and** K ∈ {challenging, mixed, n/a} **and** N ∈ {challenging, mixed, n/a} | challenging | work may meet obstacles | Mirror of CAR-02. 21.3a and 21.18 (deficiency in work), 11.15-16. A favourable K blocks it (→ CAR-96c). **Editorial asymmetry**: B is supports-only, so only Y (21.18) reaches the challenging house side |
| CAR-04 | at least one of G = favourable **and** none of G is challenging or mixed **and** at least one of {K, N} = favourable **and** K ≠ challenging **and** N ∉ {challenging, mixed} | favourable | — | 11.14-15, 21.4. **Editorial**: a silent house-side input is not counted against; K or the D10 confirms a house finding, never stands in for it; a mixed K does not stop it (owner O7) |
| CAR-05 | at least one of G = challenging **and** none of G is favourable or mixed **and** at least one of {K, N} = challenging **and** K ≠ favourable **and** N ∉ {favourable, mixed} | challenging | — | Mirror of CAR-04. 21.3a, 21.18. **Editorial**, as CAR-04: a silent house-side input is not counted against, and K or the D10 confirms a house finding, never stands in for it |
| CAR-96 | at least one of {B, L, Y} = favourable **and** none of B, L, Y is challenging or mixed **and** (K = challenging **or** N ∈ {challenging, mixed}) | leans-favourable | — | **Editorial** (§2.4): the house and its lord lead. The kāraka and D10 inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side. A mixed K alone is already a lean (CAR-98, O7) |
| CAR-96c | at least one of {B, L, Y} = challenging **and** none of B, L, Y is favourable or mixed **and** (K = favourable **or** N ∈ {favourable, mixed}) | leans-challenging | — | Mirror of CAR-96 (editorial) |
| CAR-97 | B, L, Y, K, N all `n/a` | no-indication | — | §1.1 |
| CAR-98 | none of B, L, Y, N is challenging or mixed **and** K ≠ challenging **and** at least one input is favourable | leans-favourable | — | §1.1. K alone may give a lean (decided D2; a lean overturns nothing), and a mixed K does not stop it (O7) |
| CAR-98c | none of B, L, Y, N is favourable or mixed **and** K ≠ favourable **and** at least one input is challenging | leans-challenging | — | Mirror of CAR-98 |
| CAR-99 | otherwise | mixed | — | plan §6.4. Includes K contradicting a split or mixed G. Against a one-sided G, K or N gives a lean instead (CAR-96, CAR-96c) |

Version note: `@0.2.0-draft` (spec v0.5.0-draft, specific readings) adds CAR-96 and CAR-96c (**editorial**, §2.4): when the house side is one-sided, a contrary K or D10 (a mixed K alone already leans, CAR-98) no longer sends the reading to CAR-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one CAR-99), which read as generic.

### 11.4 Worked example C1: one graha as lagna lord, 10th lord and kāraka (schematic)

**Chart.** Virgo lagna; the 10th is Gemini, its lord Mercury.
- Mercury at 25° Gemini: own sign, in the 10th, alone in its sign, so a benefic. The Sun at 15° Cancer (house 11, a friend's sign, no dignity match), so Mercury is 20° from the Sun: not combust (orb 14°, direct).
- Jupiter in Sagittarius (house 4, own sign) aspects Gemini by its 7th aspect.
- Saturn in Leo (house 12, an enemy's sign); its aspects fall on Libra, Aquarius and Taurus, not on Gemini or Mercury.
- Moon in Virgo, so the Moon frame merges into the lagna frame (§3.1).
- In D10, the lord of the D10 10th is in its own sign, and nothing else fires.

| Family | Matches (rung) | Verdict |
|---|---|---|
| B | Jupiter aspects the 10th: supports (aspect). Mercury, a benefic, in the 10th: supports (placement), (Mercury, placement) as L's "in the 10th": moved to `countedUnder` (§2.2) | **favourable** (aspect) |
| L (Mercury) | own sign: supports (dignity, 21.2); in the 10th: supports (placement, 24.118); with a benefic: no (alone in Gemini) | **favourable** |
| Y | no relation yoga (Mercury holds both lordships); 21.18 does not fire (Mercury not debilitated) | n/a |
| K: Mercury | own sign: (Mercury, dignity), as L's: moved to `countedUnder` (§2.2, §2.4 item 3) | n/a |
| K: Sun | no match | n/a |
| K: Jupiter | own sign: supports (dignity) | favourable |
| K: Saturn | enemy sign: afflicts (dignity) | challenging |
| → K | §2.4: one favourable and one challenging | **mixed** |
| N | D10 10th lord in its own sign: supports | **favourable** |

**Row fired: CAR-02 → favourable.** House and lord agree; K is mixed, which CAR-02 allows (§5), so Saturn's condition is shown but neither blocks nor outvotes the 10th and its lord. Without §2.2, Mercury's own sign would also have counted as a bhava and a kāraka finding.

### 11.5 Period lines

- The 10th lord: 48.6b (honour in the king's assembly). Leans as §10.2, with 48.9 and 48.17b-18a (joint).
- Occupants of the 10th: editorial (§10.2).
- The four kārakas: PD 15.17; 32.34 and 70.2b for Mercury. A lord that is only a kāraka is labelled "kāraka period only" (§10.2).

### 11.6 Choices and open questions

- Kārakas: PD 15.17's four, owner decision. BPHS 32.34 (Mercury alone) agrees on Mercury and is cited for it. BPHS remains primary for the house and lord rules.
- The D10 is labelled an interpretation of 7.3.
- Not used: PD 5.1-8 (livelihood from the navāṃśa of the 10th lord, and occupation lists; only PD 15.15 and 15.17 are cited, `sources.md` §1.2, and naming occupations is out of scope); 21.9 (about the 11th lord); 21.16 (*karmāṃśa* unclear); 21.5 and 21.6 (moral judgments).
- "Good house" in 21.4 is read from ch. 24's per-house verses, so the 2nd, 3rd and 11th count as good here, although 32.35-36 calls them cruel. Editorial: the specific verses win.
- Mercury is often within combustion range, so its kāraka slot may often be challenging (OQ-DT-11).

### 11.7 Sub-section: away from home (`career.pravasa@1`)

**Status: adopted (owner, 2026-11; OQ-DT-21 resolved), content en@0.4.1-r23.** Implemented in `packages/predict/src/pravasa/index.ts` (rules) and `src/report/pravasa.ts` (the career card's block). The owner's rulings:

1. **Multi-condition verses are joint**, as O12 reads 21.18: 23.11, 23.12, the Mars (47.28-30) and Ketu (47.71-73) mahādaśā rows, and every antardaśā row whose verse lists conditions together. The Sun (47.12-13) and Mercury (47.65-66) mahādaśā rows stay **alternatives**, as those verses list them.
2. **The aspect clause of 23.11 and 23.12 is read "either"**: a malefic (benefic) aspect on the 12th sign **or** on the 12th lord satisfies it. The locative *sandṛṣṭe* stands in the same absolute construction as *vyayeśe* (the 12th lord) and *vyaye/vyayarkṣe* (the 12th), so it agrees grammatically with both, and the verse does not choose.
3. **Mars mahādaśā** (47.28-30): (exalted, mūlatrikoṇa or own sign) **and** (a kendra, a trikoṇa, the 2nd or the 11th) **and** aspected by a natural benefic. Full strength and a benefic aṃśa are left out.
4. **Ketu mahādaśā** (47.71-73): (a kendra, a trikoṇa or the 11th) **and** a benefic's sign **and** aspected by a natural benefic. The "exalted or in a benefic's varga" term is dropped (no varga, and the Scorpio exaltation is not substituted for it).
5. **The Mercury-Ketu row (58.7-8) is kept**, with the yogakāraka of the lagna from BPHS 34 (`yogakarakas(lagnaSign)`, `functional-nature.md`).
6. **Classical lines say "away from home"**; foreign travel appears only in the popular block, labelled like the mangal block ("popular tradition"). Strength, varga and avasthā terms are left out everywhere.
7. **Sensitive subjects**: no death, fate or certainty, no spouse-health or father content; a `caution` line says only that time away may come with some strain.
8. **Placement**: inside the career card, after its When lines: a short plain paragraph when a natal rule fires; its own When lines (current and next shown, the rest and every period's reason with its verse behind the chevron); then the popular block with its own chevron. It never changes a CAR row, and its When lines carry **no easing clause** ("Life often feels lighter …" is for hard career/marriage/health lines only).

Editorial points recorded with the adoption: Mercury made malefic **only** by the graha being judged does not count as that graha's malefic companion (else the Sun would always be "with a malefic" beside Mercury, since the Sun itself makes Mercury malefic, BPHS 3.11); all rules are read in the lagna frame at the stated birth time (no segment search), and a chart without a birth time gives PRV-00 and no period lines; a neutral period lying wholly inside a line of another tone is folded into that line, so one span never gets two lines.

Verses, e-text lines, the cut clauses and the uncertainties are in `research-travel-verses.md` (cited below as RT §n). Owner's direction: travel belongs inside career, the classical concept is *pravāsa*, and the report says "away from home". Foreign travel and settlement abroad appear **only** in the popular-tradition table (§11.7.5), labelled "popular tradition".

**Scope and shape.** Pravāsa is a theme inside the career card, not a fifth career input: it never feeds B, L, Y, K or N and never changes a CAR row. It is neither good nor bad by default (sensitive-subject rule). Each rule has a **tone**, `supports` only where its verse says the native is happy or well abroad, otherwise `neutral`; there is no `afflicts` direction at the natal level, because no natal verse used here judges the journey itself (23.11's malefics describe the 12th, not the travel). Frame: lagna only (the verses count from the lagna; the Moon frame and D10 are not used). Wording is about living or working away from one's usual place; never "abroad", "foreign" or "overseas" (content lint, §11.7.4), never certainty.

#### 11.7.1 Principles cited (all located; RT §A)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.11 | (see §11.1) | *Pravāsa* is examined from the 10th: this places the theme under career |
| BPHS 23.11 | व्ययेशे पापसंयुक्ते व्यये पापसमन्विते । पापग्रहेण सन्दृष्टे देशाद्देशान्तरं गतः ॥ | "The 12th lord joined with a malefic, the 12th joined with a malefic, aspected by a malefic: goes from land to land." |
| BPHS 23.12 | व्ययेशे शुभराशिस्थे व्ययर्क्षे शुभसंयुते । शुभग्रहेण सन्दृष्टे स्वदेशात् सञ्चरो भवेत् ॥ (e-text `श्भु` ×3) | "The 12th lord in a benefic's sign, the 12th sign joined with a benefic, aspected by a benefic: there is movement from one's own land." *svadeśāt* "from" or "within" **[uncertain]** |
| BPHS 24.62 | षष्ठेशे धनभावस्थे साहसी कुलविश्रुतः । परदेशी सुखी वक्ता स्वकर्मनिरतः सदा ॥ | "The 6th lord in the 2nd: bold, famed in the family, living in another land, happy, a speaker, always devoted to his own work." |
| BPHS 24.70 | षष्ठेशे दशमे भावे मानवः कुलविश्रुतः । अभक्तश्च पितुर्वक्ता विदेशे च सुखी भवेत् ॥ | "The 6th lord in the 10th: famed in the family, … a speaker, and happy in another land." The father clause is not used |
| BPHS 24.126 | लाभेशे रोगभावस्थे … प्रवासी च … ॥ | "The 11th lord in the 6th: … one who lives away …" Only *pravāsī* is used; the illness, cruel-mind and enemies clauses are not |
| BPHS 35.7a, 35.18; BJ 12.11a | सर्वैश्चरे स्थितै रज्जुः … ॥ अटनप्रियाः सुरूपाः परदेशस्वास्थ्यभागिनो मनुजाः … ॥ | Rajju (all seven grahas in movable signs): "fond of wandering, handsome, sharing well-being in another land"; BJ: "devoted to other lands, fond of the road". The cruel and wicked clauses are not used |
| BPHS 24.145-148 | (method) | A lord of two houses gives both results; contradictory results cancel |
| BPHS 47.12-13, 47.28-30, 47.35-38a, 47.65-66, 47.71-73 | RT §A.4 | Mahādaśā results with a travel clause (§11.7.3) |
| BPHS 52-60 (per pair) | RT §A.5 | Antardaśā results by the AD lord's house from the MD lord (§11.7.3) |
| BPHS 48.20b | (see §10.1) | Infer period results from the house lords' relations: the basis of the editorial activation rule |

#### 11.7.2 Natal rules

12L, 6L, 11L = the lords of the 12th, 6th and 11th from the lagna. "With" means in the same sign (as §11.2). A "benefic's sign" is a sign owned by Jupiter, Venus, Mercury or the Moon (**editorial**: the natural benefics of §2; Mercury counted as a benefic owner whatever its company).

| Rule id | Family | Rung | Tone | Frames | Condition | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| `career.pravasa.12th-afflicted@1` | yoga | placement | neutral | L | 12L with a natural malefic **and** a natural malefic in the 12th **and** a natural malefic aspecting the 12th sign or 12L (joint; RT §D.1, **[uncertain]**) | 12L, the malefics | 23.11 |
| `career.pravasa.12th-benefic@1` | yoga | placement | neutral | L | 12L in a benefic's sign **and** a natural benefic in the 12th **and** a natural benefic aspecting the 12th sign or 12L (joint) | 12L, the benefics | 23.12 |
| `career.pravasa.6th-lord-in-2nd@1` | bhavesh | placement | supports | L | 6L in the 2nd | 6L | 24.62 (*paradeśī sukhī*) |
| `career.pravasa.6th-lord-in-10th@1` | bhavesh | placement | supports | L | 6L in the 10th | 6L | 24.70 (*videśe sukhī*) |
| `career.pravasa.11th-lord-in-6th@1` | bhavesh | placement | neutral | L | 11L in the 6th | 11L | 24.126 (*pravāsī*) |
| `career.pravasa.rajju@1` | yoga | placement | supports | (none: sign-based) | Rajju fires (`nabhasa.ts`, id `rajju`) | the seven grahas | 35.7a, 35.18; BJ 12.2a, 12.11a |

Notes:
- Rahu and Ketu count as malefics in 23.11 only if the §2 malefic set includes them; the rule follows §2 (no new convention).
- 23.11 and 23.12 can both fire when the 12th holds a benefic and a malefic and both aspect it. Both are then shown; both tones are neutral, so nothing conflicts.
- 24.145-148: a 6th lord that also owns another house still fires; contradictory results are not modelled (as elsewhere in ch. 24 use).
- Vihaga (35.25), 24.124, 24.137 (pilgrimage), 24.132 (*mleccha*), 11.8 (*adhva-prayāṇa*) and the ch. 45 avasthā results are **not used** (RT §A.2, §A.6).

#### 11.7.3 Timing

The career PeriodLineSpec (§10.2, §11.5) is unchanged. Pravāsa has three timing rules of its own; each yields a line "a period in which living or working away from home is to the fore", with its tone, under the career card.

| Rule id | Level | Activation | Tone | Cites |
|---|---|---|---|---|
| `career.pravasa.dasha-of-indicator@1` | MD and AD | the period lord is the lord named by a fired natal rule: 12L (23.11, 23.12), 6L (24.62, 24.70), 11L (24.126). Rajju does not activate (it names all seven grahas) | the natal rule's tone | **editorial**, by 48.20b and §10.2 (owning activation). No verse says the 12th lord's period brings travel; 48.7b gives it "much hardship" and is **not** used |
| `career.pravasa.mahadasha-of-graha@1` | MD only | one row per graha, condition as stated (below) | per row | BPHS 47 |
| `career.pravasa.antardasha-from-mahadasha@1` | AD only | the AD lord's house counted from the MD lord's sign in D1 (*dāyeśāt*), per pair (below) | per row | BPHS 52-60 |

Mahādaśā rows (ch. 47; adopted reading, ruling 1: Sun and Mercury alternatives, Mars and Ketu joint):

| Graha | Condition | Tone | Wording basis | Cite |
|---|---|---|---|---|
| Sun | debilitated, or in the 6th, 8th or 12th, or with a natural malefic, or with Rahu or Ketu, or with the lord of the 6th, 8th or 12th (*durbala* not computed) | caution | *pravāsa* among troubles | 47.12-13 |
| Mars | (exalted or mūlatrikoṇa or own sign) **and** (in a kendra, trikoṇa, the 2nd or 11th) **and** aspected by a natural benefic | supports | *videśe sthānalābha*, gaining a position away from home | 47.28-30 |
| Rahu | in Taurus (exaltation per 47.35 and the engine profile) | supports | *videśa-rāja-sanmāna*, honour from an authority elsewhere | 47.35-38a, **[uncertain]** RT §D.9 |
| Mercury | with or aspected by a natural malefic | caution | *videśagamana* among troubles | 47.65-66 |
| Ketu | (in a kendra, trikoṇa or the 11th) **and** in a benefic's sign **and** aspected by a natural benefic (the varga term dropped) | supports (*sukhāvaham*) | *deśāntara-prayāṇa*, a journey elsewhere that brings happiness | 47.71-73 |

**Sun and Mercury, re-read against the text (owner ruling 2026-11, "as per texts").** The full verse blocks were re-read in the pinned e-text (RT §A.4a gives the Sanskrit). Neither verse carries a house, dignity or lordship frame from the verse before it: 47.7-11 are the Sun's *favourable* case (a strong Sun) and close with *daśāyāṃ balino raveḥ*; 47.12 opens the opposite case afresh. 47.65 is Mercury's favourable case (joined or aspected by a benefic, as 9th or 10th lord) and 47.66 opens the malefic case afresh; 47.67's 6th/8th/12th clause is a third, separate case with no travel clause. So:

- **Sun (47.12-13): alternatives.** Seven locatives with no *ca* or *vā*: *nīce, ṣaḍaṣṭake, riḥphe, durbale, pāpasaṃyute, rāhuketusamāyukte, duḥsthānādhipasaṃyute*. The 6th/8th and the 12th cannot hold at once, so a joint reading is impossible; the list is a catalogue of afflictions, each enough, as Parāśara writes such lists. *Durbala* (weak) is dropped: strength is not computed. *Saṃyuta* is joined (same D1 sign), **not** aspect; the Sun row reads no aspect. "Malefic" is BPHS 3.11 (the Sun itself excluded; Mars, Saturn, Rahu, Ketu, the waning Moon, Mercury with another malefic). Fires on 5 of the 9 review charts; this is what the text says, so it stays.
- **Mercury (47.66): alternatives.** *pāpagrahayute dṛṣṭe*, "joined with or aspected by malefic grahas", read as *yuta* or *dṛṣṭa*, as 47.65's *śubhadṛṣṭiyute* and 21.14's *guruṇā sahite dṛṣṭe* are read (research-M6a). No other qualifying clause. "Malefic" is BPHS 3.11, which includes the Sun, so Mercury in the Sun's sign fires; aspect is full graha drishti (`aspectorsOfGraha`). Fires on 6 of the 9 review charts; kept, since the text gives it.

Antardaśā rows: only the conditional pairs of RT §A.5 whose condition is computable. House *n* "from the MD lord" = the AD lord's sign counted from the MD lord's sign (1 = same sign). "With a malefic" = a natural malefic in the AD lord's sign.

| MD-AD | Condition | Tone | Cite |
|---|---|---|---|
| Rahu-Sun | the Sun in 1, 4, 7, 10, 5, 9, 3 or 11 from Rahu | supports | 55.66 |
| Mercury-Moon | the Moon in 1, 4, 7, 10, 5, 9, 3 or 11 from Mercury | supports | 58.31-32 |
| Ketu-Jupiter | Jupiter in 1, 4, 7, 10, 5, 9, 3 or 11 from Ketu **and** with a natural benefic | supports | 59.57-58 |
| Mars-Sun | the Sun with the 9th or 10th lord | supports | 54.64-66 |
| Rahu-Sun | the Sun with the 9th lord **and** the lagna lord **and** aspected by the 10th lord | supports | 55.62-63 |
| Mercury-Ketu | Ketu in 1, 4, 7, 10 or 11 from Mercury **and** with a yogakāraka (BPHS 34 sense, as the engine computes it; else not evaluated) | supports | 58.7-8 |
| Sun-Ketu | Ketu in 8 or 12 from the Sun **and** with a malefic | caution | 52.61 |
| Moon-Sun | the Sun in 8 or 12 from the Moon **and** with a malefic | caution | 53.68-69 |
| Moon-Venus | Venus in 6, 8 or 12 from the Moon **and** with a malefic | caution | 53.62 |
| Moon-Jupiter | Jupiter in 6, 8 or 12 from the Moon (*durbala* not computed) | caution | 53.29-30 |
| Rahu-Saturn | Saturn in 6, 8 or 12 from Rahu **and** with a malefic | caution | 55.27-28 |
| Rahu-Sun | the Sun in 6, 8 or 12 from Rahu | caution | 55.64-65 |
| Jupiter-Mercury | Mercury in 6, 8 or 12 from Jupiter **and** with a malefic **and** aspected by no natural benefic | caution | 56.25-26 |
| Saturn-Jupiter | Jupiter in 6, 8 or 12 from Saturn **and** (debilitated **or** with a malefic) | caution | 57.74-75 |
| Ketu-Sun | the Sun in 8 or 12 from Ketu **and** with a malefic | caution | 59.18-19 |
| Venus-Moon | the Moon in 6, 8 or 12 from Venus | neutral (the verse includes pilgrimage) | 60.25-26 |
| Venus-Jupiter | Jupiter in 6 or 12 from Venus **and** with a malefic | caution | 60.49-50 |

A `caution` line says only that time away from home may come with strain; the cut clauses (illness, enemies, loss, relatives) are never rendered. If a period has both a `supports` and a `caution` line, both are shown (no netting), as in §10.3 roles are listed, not added.

Not used for timing (RT §A.5, OQ-DT-21): the unconditional pairs (55.40, 57.60, 57.63-64, 59.61-62, 54.40), which would fire for every chart; the direction-only pairs (53.16, 55.10-11, 55.24, 60.40-41); pairs with *uncertain* readings or uncomputable terms (54.9-11 partly, 54.30-31, 56.62, 56.74-75, 57.16-18, 59.31-33, 59.45-46, 59.63-65, 60.55-56); 57.4-5 and 58.52 (dominated by cut content or *sthānabhraṃśa*, loss of place, not living away); 47.38b-40 (*yavana*), 47.40b-41 (*sthānabhraṃśa*), 47.74-76a (end of the period).

#### 11.7.4 Rows

No favourable/challenging verdict; the sub-section reports whether the theme is present.

| Id | Condition | State | Wording | Principle encoded |
|---|---|---|---|---|
| PRV-00 | lagna frame unavailable | insufficient | — | 23.11-12 and ch. 24 count from the lagna |
| PRV-01 | at least one §11.7.2 rule fires **and** every fired rule's tone is `supports` | present (supports) | living or working away from home may suit you | 24.62, 24.70, 35.18 |
| PRV-02 | at least one §11.7.2 rule fires | present (neutral) | time living or working away from home is a theme | 11.11, 23.11-12, 24.126 |
| PRV-97 | none fires | no-indication | — | §1.1; the absence of a rule is not a statement that one stays home |

Content lint for pravāsa wording: bans "abroad", "foreign", "overseas", "emigrat", "settle", "visa", "will travel", "will move". The popular table below is exempt only for its own label.

#### 11.7.5 Popular tradition (labelled; not classical)

Shown, if at all, under a "popular tradition" label, with no tone and no timing. Evidence follows `docs/research/remedies-popular.md`; no printed secondary has been checked (RT §B).

| Rule id | Condition | Popular claim | Classical status |
|---|---|---|---|
| `career.popular.12th-lord-foreign-settlement@1` | 12L in the 12th, or a graha in the 12th joined with 12L | settling abroad | **No classical source found**; 23.11-12 speak of moving about, not foreign settlement |
| `career.popular.rahu-foreign@1` | Rahu in the 12th, 9th or 10th, or joined with 12L | foreign connections, foreign work | Later tradition; BPHS 47.38 (honour from a foreign king in Rahu's period) is the nearest text, and it is a period result, not a natal indicator |
| `career.popular.9th-long-journeys@1` | 9L or the 9th joined with 12L | long journeys | BPHS 11.10 gives the 9th pilgrimage only; "long journeys" is later tradition |
| `career.popular.movable-signs@1` | the lagna, 12th and their lords mostly in movable signs | a travelling life | Only full Rajju is classical (§11.7.2); this weaker form has **no source found** |

Not listed even as popular tradition (no source of any kind found, RT §B P5-P8): the afflicted 4th as leaving the homeland, water signs or the 8th for sea voyages, the Moon with Rahu, 9th-12th or 3rd-12th lord links. *Mleccha*/*yavana* verses are not rendered as "foreign employer" (P9).

#### 11.7.6 What the build needs

- Present: `houseLord`, `houseOf`, `occupants`, `signIn`, `dignityIn`, `aspectorsOfSign`, `aspectorsOfGraha`, `conjunctWith`, `nature` (FactsView); Rajju from `yogas/nabhasa.ts` (cite "35.7, 35.18", correct); `Period.parentLords` (MD lord of an AD); Rahu exalted in Taurus and Ketu in Scorpio in `profile/north-indian.ts`.
- Missing: a helper for the AD lord's house counted from the MD lord's sign; a pravāsa timing function separate from `periodLines` (activation here is by graha identity and relative house, not by owning or occupying a domain house); a `neutral`/`caution` tone on a career sub-theme line; the content lint above; yogakāraka for the Mercury-Ketu row (else drop the row). Strength (*durbala*, *sampūrṇa-bala*), aṃśa/varga terms and ch. 45 avasthā are not computed and are left out of the conditions.

## 12. DRAFT table: wealth (`wealth@0.3.0-draft`)

Two houses: the 2nd (BPHS 11.3: wealth, grain, metals, gems; its other significations are not used) and the 11th (11.12: income, growth, gain). The kāraka is **Jupiter** (32.34 for both houses; 70.3a *artha*). Frames: lagna, Moon. There is **no varga input**: BPHS 7.1 assigns wealth to the horā (D2), but the horā has only two signs and no located verse says how to judge it (OQ-DT-14). §2.3 applies throughout.

Disagreements recorded:
- **BPHS 41.16** makes the **5th and 9th lords** (and grahas joined with them) the wealth-givers. It is not used here: ch. 13 and ch. 22 judge the 2nd and 11th directly, and 41.16's daśā clause is excluded. Its natal half may become a yoga input later, with the 41.2-15 yogas (OQ-DT-14).
- **BPHS 32.35-36** lists the 2nd and 11th among the cruel houses whose company harms another house. The table never claims that a 2nd or 11th link helps **another** house. Inside this domain the two are the houses being judged, and their mutual link rests on 13.4, 22.9, 24.23 and 24.122.

### 12.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.3 | धनधान्यं कुटुम्बांश्च … । धातुरत्नादिकं सर्वं धनस्थानान्निरीक्षयेत् ॥ | "Wealth and grain, family, …, metals, gems and the like: examine all from the 2nd." Wealth clauses only; the unused clauses are cut (V12; the full verse is in `research-M6a-verses.md` §2.1) |
| BPHS 11.12 | नानावस्तुभवस्यापि पुत्रजायादिकस्य च । आयं वृद्धिं पशूनां च भवस्थानान्निरीक्षणम् ॥ | "Of the arising of various things, of son, wife and the like, income, growth, and of cattle: examination from the 11th." |
| BPHS 11.14-16 | (see §6.1) | General house rule |
| BPHS 13.1-2 | धनभावफलं वच्मि शृणु त्वं द्विजसत्तम । धनेशो धनभावस्थः केन्द्रकोणगतोऽपि वा ॥ धनवृद्धिकरो ज्ञेयस्त्रिकस्थो धनहानिकृत् । धनदश्च धने सौम्यः पापो धनविनाशकृत् ॥ | "I tell the results of the 2nd; listen, best of the twice-born. The 2nd lord in the 2nd, or in a kendra or koṇa, is known to increase wealth; in a trika it causes loss of wealth. A benefic in the 2nd gives wealth; a malefic destroys wealth." |
| BPHS 13.4 | धनेशे लाभभावस्थे लाभेशे वा धनं गते । तावुभौ केन्द्रकोणस्थौ धनवान् स नरो भवेत् ॥ | "The 2nd lord in the 11th, or the 11th lord in the 2nd, [or] both in kendras or koṇas [uncertain: alternative or added condition]: that man is wealthy." Read as alternatives (editorial) |
| BPHS 13.5 | धनेशे केन्द्रराशिस्थे लाभेशे तत्त्रिकोणगे । गुरुशुक्रयुते दृष्टे धनलाभमुदीरयेत् ॥ | "The 2nd lord in a kendra, the 11th lord in a trikoṇa from it [uncertain: from what], joined or aspected by Jupiter and Venus: declare gain of wealth." Cited, **by analogy (editorial, owner O11)**, for "the 2nd lord with any benefic": the verse needs the 2nd lord in a kendra, the 11th lord in a trikoṇa from it, and both Jupiter and Venus |
| BPHS 13.6 | धनेशो रिपुभावस्थो लाभेशस्तद्गतो यदि । धनायौ पापयुक्तौ वा दृष्टौ निर्धन एव सः ॥ | "If the 2nd lord is in the 6th and the 11th lord there too, or the 2nd and 11th joined or aspected by malefics: he is poor." Softened to "financial strain". 13.6b is dual (both lords with malefics); the single-lord rule is **editorial** |
| BPHS 13.10 | स्वभोच्चस्थे धनाधीशे जातको जनपोषकः । परोपकारी ख्यातश्च विज्ञेयो द्विजसत्तम ॥ | "The 2nd lord in its own or exaltation sign: the native supports people, helps others and is famous." |
| BPHS 22.2 | लाभाधिपो यदा लाभे तिष्ठेत् केन्द्रत्रिकोणयोः । बहुलाभं तदा कुर्यादुच्चे सूर्यांशगोऽपि वा ॥ | "When the 11th lord is in the 11th or in kendras or trikoṇas, it gives much gain; also when exalted, or in a sūryāṃśa [uncertain: D12]." |
| BPHS 22.9 | धनेशे लाभराशिस्थे लाभेशे धनराशिगे । विवाहात्परतश्चैव बहुभाग्यं समादिशेत् ॥ | "The 2nd lord in the 11th and the 11th lord in the 2nd: declare much fortune, after marriage too." The time clause is not used |
| BPHS 22.11 | लाभेशे नीचभेऽस्ते वा त्रिके पापसमन्विते । कृते भूरिप्रयत्नेऽपि नैव लाभः कदाचन ॥ | "The 11th lord debilitated or combust, or in a trika with malefics: even with great effort, never gain." Softened to "gains come slowly" |
| BPHS 24.14a, 24.16a, 24.23, 24.24a | `research-M6a-verses.md` §2.4 | The 2nd lord in the 2nd: wealthy; in the 4th: all wealth; in the 11th: all gains; in the 12th: without wealth (softened). Only the wealth clauses |
| BPHS 24.121, 24.122, 24.131 | `research-M6a-verses.md` §2.4 | The 11th lord in the lagna: wealthy, always gaining; in the 2nd: all wealth; in the 11th: gain in all undertakings |
| BPHS 32.34, 70.3a | (see §6.1, §10.1) | Jupiter is the kāraka of the 2nd and 11th; Jupiter signifies wealth |

### 12.2 Inputs

Frames: L = lagna, M = Moon. 2L, 11L = the 2nd and 11th lords. All base facts in D1.

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B2 | `wealth.bhava.benefic-in-2nd@1` | bhava | placement | supports | L, M | the benefic | 13.2b |
| B2 | `wealth.bhava.malefic-in-2nd@1` | bhava | placement | afflicts | L, M | the malefic | 13.2b, softened |
| B2 | `wealth.bhava.benefic-aspects-2nd@1` | bhava | aspect | supports | L, M | the benefic | 11.14 |
| L2 | `wealth.bhavesh.2nd-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 2L | 13.10 |
| L2 | `wealth.bhavesh.2nd-lord-debilitated-or-enemy@1` | bhavesh | dignity | afflicts | L, M | 2L | 11.15-16, read as *pīḍita* (editorial) |
| L2 | `wealth.bhavesh.2nd-lord-combust@1` | bhavesh | exception | afflicts | L, M | 2L, Sun | 11.16; the §2 encoding |
| L2 | `wealth.bhavesh.2nd-lord-in-2nd-kendra-or-kona@1` | bhavesh | placement | supports | L, M | 2L | 13.1b, 24.14a, 24.16a |
| L2 | `wealth.bhavesh.2nd-lord-in-11th@1` | bhavesh | placement | supports | L, M | 2L | 13.4, 22.9, 24.23 |
| L2 | `wealth.bhavesh.2nd-lord-in-trika@1` | bhavesh | placement | afflicts | L, M | 2L | 13.2a, 24.24a, softened |
| L2 | `wealth.bhavesh.2nd-lord-with-benefic@1` | bhavesh | aspect | supports | L, M | 2L, the benefic | 13.5 by analogy (editorial) |
| L2 | `wealth.bhavesh.2nd-lord-with-malefic@1` | bhavesh | aspect | afflicts | L, M | 2L, the malefic | 13.6b, single lord (editorial), softened |
| B11 | `wealth.bhava.benefic-in-11th@1` | bhava | placement | supports | L, M | the benefic | 11.14 |
| B11 | `wealth.bhava.benefic-aspects-11th@1` | bhava | aspect | supports | L, M | the benefic | 11.14 |
| L11 | `wealth.bhavesh.11th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 11L | 22.2b (exalted); own sign by analogy with 13.10 (editorial) |
| L11 | `wealth.bhavesh.11th-lord-debilitated@1` | bhavesh | dignity | afflicts | L, M | 11L | 22.11 (*nīcabhe*); no enemy-sign proxy (owner O3) |
| L11 | `wealth.bhavesh.11th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 11L, Sun | 22.11 (*aste*) |
| L11 | `wealth.bhavesh.11th-lord-in-11th-kendra-or-trikona@1` | bhavesh | placement | supports | L, M | 11L | 22.2a, 24.121, 24.131 |
| L11 | `wealth.bhavesh.11th-lord-in-2nd@1` | bhavesh | placement | supports | L, M | 11L | 13.4, 22.9, 24.122 |
| L11 | `wealth.bhavesh.11th-lord-in-trika-with-malefic@1` | bhavesh | placement | afflicts | L, M | 11L, the malefic | 22.11, softened |
| K | `wealth.karaka.jupiter-dignified@1` | karaka | dignity | supports | L, M | Jupiter | 32.34, 70.3a |
| K | `wealth.karaka.jupiter-debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | Jupiter | 11.15-16 (editorial) |
| K | `wealth.karaka.jupiter-combust@1` | karaka | exception | afflicts | L, M | Jupiter, Sun | the §2 encoding |

"With" means in the same sign or aspected by (13.5 *yute dṛṣṭe*, 13.6 *yuktau vā dṛṣṭau*). The association rules sit on the aspect rung, below placement (decided D3); the 11th lord in a trika with a malefic stays on the placement rung, because 22.11 makes the trika placement the condition. Vargottama ids as §2.3(b). **Asymmetry (editorial):** B11 has no afflicting rule, because no located verse says a malefic in the 11th harms gains (21.5 is a moral judgment and is not used). So B11 is **supports-only** (§5): only ever favourable, `n/a` or insufficient. The 11th lord in a trika **without** a malefic has no rule (22.11 needs the malefic; 24.126 is not used).

### 12.3 Rows (first match fires)

| Id | Condition | State | Wording | Principle encoded |
|---|---|---|---|---|
| WLT-00 | lagna frame unavailable | insufficient | — | The 2nd and 11th are counted from the lagna (11.3, 11.12) |
| WLT-01 | any of B2, L2, B11, L11, K is `insufficient` | insufficient | — | plan §6.4 |
| WLT-02 | L2 = L11 = favourable **and** B2 ∈ {favourable, n/a} **and** B11 ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} | favourable | — | Both lords well disposed: 13.1b, 13.4, 13.10, 22.2; the houses not afflicted (13.2b). The ch. 13 and 22 rules are lord-led, so the lords decide here, not the occupants |
| WLT-03 | L2 = L11 = challenging **and** B2 ∈ {challenging, n/a} **and** B11 = n/a **and** K ∈ {challenging, mixed, n/a} | challenging | — | Mirror of WLT-02. 13.2a, 13.6 and 22.11, softened. B11 must be n/a because it cannot be challenging (asymmetry above), so a favourable B11 blocks the row |
| WLT-04 | one of {L2, L11} = favourable, the other n/a, **and** at least one of {B2, B11, K} = favourable, **and** none of B2, B11, K is challenging or mixed | favourable | — | 13.1-2, 22.2. **Editorial**: the silent lord is not counted against (it is n/a in the §2.3(a) cases, Leo and Aquarius), but a second family must agree |
| WLT-05 | one of {L2, L11} = challenging, the other n/a, **and** at least one of {B2, K} = challenging, **and** B11 = n/a, **and** neither B2 nor K is favourable or mixed | challenging | — | Mirror of WLT-04, with 13.2a and 22.11 as WLT-03. B11 cannot confirm a challenge (asymmetry), so it must be silent |
| WLT-96 | at least one of {B2, L2, B11, L11} = favourable **and** none of B2, L2, B11, L11 is challenging or mixed **and** at least one of {K, Y} is challenging or mixed | leans-favourable | — | **Editorial** (§2.4): the house and its lord lead. The kāraka and yoga inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side |
| WLT-96c | at least one of {B2, L2, B11, L11} = challenging **and** none of B2, L2, B11, L11 is favourable or mixed **and** at least one of {K, Y} is favourable or mixed | leans-challenging | — | Mirror of WLT-96 (editorial) |
| WLT-97 | B2, L2, B11, L11, K all `n/a` | no-indication | — | §1.1 |
| WLT-98 | none of the five is challenging or mixed, at least one is favourable | leans-favourable | — | §1.1 |
| WLT-98c | none of the five is favourable or mixed, at least one is challenging | leans-challenging | — | Mirror of WLT-98 |
| WLT-99 | otherwise | mixed | — | plan §6.4 |

Version note: `@0.3.0-draft` (spec v0.5.0-draft, specific readings) adds WLT-96 and WLT-96c (**editorial**, §2.4): when the house side is one-sided, a contrary kāraka or yoga no longer sends the reading to WLT-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one WLT-99), which read as generic.

### 12.4 Worked example W1: Jupiter in three roles (schematic)

**Chart.** Aquarius lagna: the 2nd is Pisces and the 11th Sagittarius, both ruled by Jupiter, which is also the kāraka.
- Jupiter at 28° Pisces (own sign, in the 2nd). The last navāṃśa of a dual sign is the sign itself, so Jupiter is vargottama (BJ 1.14a).
- Venus at 20° Pisces (exalted, in the 2nd). The Sun at 15° Aquarius: Venus is 35° and Jupiter 43° from it, so neither is combust (orbs 10° and 11°).
- Nothing in Sagittarius, and no benefic aspects it.
- Moon in Aquarius, so the Moon frame merges (§3.1).

| Input | Matches (rung) | Verdict |
|---|---|---|
| L2 (Jupiter) | own sign: supports (dignity, 13.10); in the 2nd: supports (placement, 13.1b); with Venus: supports (aspect, 13.5 by analogy); `wealth.bhavesh.2nd-lord-vargottama@1`: supports (dignity, §2.3(b)) | **favourable** |
| L11 (Jupiter) | the 11th lord in the 2nd: supports (placement, 13.4); own sign: supports (dignity). L2 has a (Jupiter, placement) and a (Jupiter, dignity) match, so both go to `countedUnder` (§2.2) | **n/a** |
| K (Jupiter) | dignified: supports (Jupiter, dignity), as L2: `countedUnder` (§2.2) | **n/a** |
| B2 | Jupiter, a benefic, in the 2nd: (Jupiter, placement), as L2's "in the 2nd": `countedUnder`. Venus, a benefic, in the 2nd: (Venus, placement). L2's with-Venus match has Jupiter as its subject, so this one stays (§2.2 item 1) | **favourable** |
| B11 | none | **n/a** |

**Row fired.** WLT-02 needs L11 favourable: no. WLT-03: no. **WLT-04 → favourable**: L2 favourable, L11 `n/a` (§2.3(a)), and B2 agrees through Venus's own placement. Jupiter's own sign counts once, under L2. Without §2.2 it would count three times (L2, L11, K), L11 would be favourable, and WLT-02 would fire on one graha's condition. Venus counts twice in different kinds, as Jupiter's company (L2) and as an occupant of the 2nd (B2); review R6 asked that this be one finding, and the coordinator's subject-and-kind rule keeps them apart (OQ-DT-19).

### 12.5 Period lines

- The 2nd lord: **editorial** (48.2b is cut; 48.20b's method).
- The 11th lord: 48.7a, with the caution "gains may meet obstruction" (draft-flagged).
- Occupants of the 2nd and 11th: editorial (§10.2). Jupiter: 32.34, 70.3a.
- Placement in the 2nd or 11th gets the marriage − lean like any other house (§10.2, owner O4). A malefic in the 2nd is a − lean (13.2b).

### 12.6 Choices and open questions

- The lords lead the rows (WLT-02 to WLT-05) because the ch. 13 and ch. 22 verses are mostly about the lords; occupants confirm or block.
- 13.4's *tāv ubhau* is read as an alternative, not an added condition (editorial).
- Not used: 13.7, 13.8 (stigmatising), 13.12-13 (eyes, disease), 22.4-8 (sums and ages), 24.18 (body part), 41.2-17 (yogas, for later), D2.
- 41.16 and 32.35-36 as recorded above.

## 13. DRAFT table: health (`health@0.2.0-draft`)

One house: the 1st (BPHS 11.2: *deha*, the body, with *sukha* and *duḥkha*). The kāraka is **the Sun** (32.34 for the 1st; 70.1 *śakti*, strength, read as bodily vigour [uncertain]). Frames: lagna, Moon; the yoga input in the lagna frame only. No varga input.

**Scope (binding).** Tendencies only, in plain, warm words ("good health", "health issues may affect you", "a period to look after your health"), with the fixed care note on every health section (STYLE.md §2, the user's decision of 2026-11). No disease names, body parts, severity, recovery times, death, longevity or the 8th house; the `research-M6a-verses.md` §8 list is binding, and period lines never name the 8th (§10.2). The 6th house and lord are used only inside the 17.13b-14a yoga; Mars and Jupiter's 70.3a *dehapuṣṭi* are **not used** (OQ-DT-15).

**How health differs from personality (§7).** Both judge the 1st, so health reads personality's lagna conditions through **twin rules** (§2.5): `health.*` rules built from the same factories as the personality rules, with their own ids and reader text. The differences:
1. B has the twins `health.bhava.benefic-in-1st@1` (12.4b's health clause only), `health.bhava.benefic-aspects-1st@1` and `health.bhava.malefic-aspects-1st-without-benefic@1`, and adds `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@2` for 12.3. `personality.bhava.malefic-in-1st@1` has **no** twin: it cites 12.4a (looks) and does not test 12.3's *śubhadṛṣṭivihīne*. One malefic gives one finding: the 12.3 rule states only a malefic **joining** the 1st with no benefic aspecting it, and a malefic **aspecting** the 1st is stated only by the twin `health.bhava.malefic-aspects-1st-without-benefic@1` (§13.2).
2. L has the twins of personality's bhavesh rules (§2.5, §7.2): `health.bhavesh.lord-own-or-exalted@1`, `health.bhavesh.lord-debilitated-or-enemy@1`, `health.bhavesh.lord-combust@1`, `health.bhavesh.lord-in-kendra-or-trikona@1`, `health.bhavesh.lord-in-dusthana@1`, `health.bhavesh.lord-with-malefic@1` and the §3.3 match `health.bhavesh.vargottama@1`; it adds one aspect rule (12.6). Personality's 12.5 yoga and every other `personality.yoga.*` rule have no twin.
3. K is the Sun alone; personality's K does not carry over. K has no vargottama rule (§2.3(b) item 4).
4. Y is new: two health yogas from 12.2b and 17.13b-14a.
5. The rows put Y and L first (HLT-02), where personality puts L and B first. So a chart can read PER-02 and HLT-98 (example H1).

### 13.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.2 | (see §7.1) | The 1st: the body (*deha*) and its ease |
| BPHS 12.2 | लग्नपोऽस्तङ्गतो नीचे शत्रुभे रोगकृद् भवेत् । शुभाः केन्द्रत्रिकोणस्थाः सर्वरोगहराः स्मृताः ॥ | "The lagna lord combust, debilitated or in an enemy's sign causes illness; benefics in kendras and trikoṇas are held to remove all illness." 12.2a backs the L twins for health (§2.5); 12.2b is Y. Rendered plainly ("health issues may affect you", "good health"), never a named disease (STYLE.md §2) |
| BPHS 12.3 | लग्ने चन्द्रेऽथवा क्रूरग्रहैर्दृष्टेऽथवा युते । शुभदृष्टिविहीने च जन्तोर्देहसुखं न हि ॥ | "The lagna or the Moon aspected or joined by cruel grahas, with no benefic aspect: the being has no bodily ease." |
| BPHS 12.4b | (see §7.1) | The lagna joined or aspected by benefics: bodily ease. Health clause only; 12.4a (looks) is not used |
| BPHS 12.6 | लग्नेशे चरराशिस्थे शुभग्रहनिरीक्षिते । कीर्तिश्रीमान् महाभोगी देहसौख्यसमन्वितः ॥ | "The lagna lord in a movable sign aspected by benefics: famous, prosperous, a great enjoyer, with bodily ease." Only the last clause is used |
| BPHS 17.13b-14a | रोगस्थानगते पापे तदीशे पापसंयुते । राहुणा संयुते मन्दे सर्वदा रोगसंयुतः ॥ | "A malefic in the 6th, its lord with a malefic, Saturn with Rahu: always afflicted with illness." Softened; "always" not used. The 6th enters only through this yoga |
| BPHS 32.34, 70.1 | (see §6.1, §10.1) | The Sun: kāraka of the 1st; 70.1 gives the Sun's result as self, nature and strength. No located verse makes the Sun the kāraka of health as such; the choice rests on 32.34 (editorial) |

### 13.2 Inputs

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B | `health.bhava.benefic-in-1st@1` (twin) | bhava | placement | supports | L, M | the benefic | 12.4b (*yute*; health clause) |
| B | `health.bhava.benefic-aspects-1st@1` (twin) | bhava | aspect | supports | L, M | the benefic | 12.4b (*dṛṣṭe*; health clause), with 11.14 *dṛṣṭo*, as §7.2 |
| B | `health.bhava.malefic-aspects-1st-without-benefic@1` (twin) | bhava | aspect | afflicts | L, M | the malefic | 12.3 (*krūragrahair dṛṣṭe … śubhadṛṣṭivihīne*), as §7.2 |
| B | `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@2` | bhava | aspect | afflicts | L, M | the malefic | 12.3 (*yute*, and *lagne candre 'thavā*: the Moon frame is the verse's own). At @2, only a malefic joining the 1st with no benefic aspecting it; an aspecting malefic is the twin's above. On the aspect rung because the verse's condition is the missing benefic aspect |
| L | the six coded bhavesh twins listed above, and `health.bhavesh.vargottama@1` (§3.3) | bhavesh | as §7.2 | as §7.2 | L, M | lagna lord (first), then the malefic for `lord-with-malefic` | as §7.1 |
| L | `health.bhavesh.lagna-lord-movable-benefic-aspect@1` | bhavesh | aspect | supports | L, M | lagna lord, the benefic | 12.6 (editorial reading) |
| K | `health.karaka.sun-dignified@1` | karaka | dignity | supports | L, M | Sun | 32.34, 70.1 |
| K | `health.karaka.sun-debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | Sun | 11.15-16 (editorial) |
| Y | `health.yoga.benefics-in-kendra-trikona@1` | yoga | placement | supports | L | Jupiter, Venus, Mercury when benefic | 12.2b |
| Y | `health.yoga.malefic-6th-lord-saturn-rahu@1` | yoga | placement | afflicts | L | the malefic, 6th lord, Saturn, Rahu | 17.13b-14a |

- Y benefics: **every one** of Jupiter, Venus and Mercury (when benefic: not in the same sign as a malefic, `north-indian.ts`) must be in a kendra or trikoṇa from the lagna; the Moon is excluded (editorial: its benefic status varies with the phase, and 12.2b does not name it). The strict "all" reading is OQ-DT-15.
- Y 17.13b-14a needs all three parts: a malefic in the 6th, the 6th lord joined with a malefic, and Saturn joined with Rahu.
- §2.2 order: L > K > Y > B. The Y matches are combinations and are never moved; a lagna lord in the 1st is not also counted as a benefic in the 1st (same subject, placement).
- There is no combust rule for the Sun as kāraka.
- **The 12.3 rule at @2** (owner, M6a.1). At @1, `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect` matched every malefic joining or aspecting the 1st when no benefic aspects it. The twin `health.bhava.malefic-aspects-1st-without-benefic@1` reads the same condition for an aspecting malefic, and both rules sit on the aspect rung, afflict and have kind placement, so @1 never stated an aspecting malefic the twin did not already state: it only stated it twice. @2 covers only a malefic **joining** the 1st with no benefic aspecting it; a malefic aspecting the 1st is stated only by the twin. The id keeps its @1 wording. The health **state is unchanged on every chart**: the dropped matches sat in one family on one rung and agreed with the twin's, and §2 decides a family by its deciding rung, not by counting matches. A test checks this on the 65-chart set of `packages/predict/test/health-forbidden.ts` and the nine review charts. Only the listed findings change. **Classical** in substance (12.3); the split between the two rules is **editorial**.
- Twins have their own ids (§2.5), so a condition that fires in both personality and health shows once per domain, under each domain's id and reader text, as §2 allows (no cross-domain de-duplication).

### 13.3 Rows (first match fires)

| Id | Condition | State | Wording | Principle encoded |
|---|---|---|---|---|
| HLT-00 | lagna frame unavailable | insufficient | — | 11.2 |
| HLT-01 | any of B, L, K, Y is `insufficient` | insufficient | — | plan §6.4 |
| HLT-02 | Y = L = favourable **and** B ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} | favourable | — | 12.2b with a well-placed lagna lord (11.14); 12.4b agrees or is silent |
| HLT-03 | Y = L = challenging **and** B ∈ {challenging, n/a} **and** K ∈ {challenging, mixed, n/a} | challenging | needs care | Mirror of HLT-02: 17.13b-14a with an afflicted lagna lord (11.15-16); 12.3 agrees or is silent |
| HLT-96 | at least one of {B, L, Y} = favourable **and** none of B, L, Y is challenging or mixed **and** K ∈ {challenging, mixed} | leans-favourable | — | **Editorial** (§2.4): the house, its lord and the health yogas lead (as HLT-02). The kāraka confirms or blocks a full row but never turns a one-sided house side into mixed, so the reading leans the way of the house side |
| HLT-96c | at least one of {B, L, Y} = challenging **and** none of B, L, Y is favourable or mixed **and** K ∈ {favourable, mixed} | leans-challenging | may need care | Mirror of HLT-96 (editorial) |
| HLT-97 | B, L, K, Y all `n/a` | no-indication | — | §1.1 |
| HLT-98 | none challenging or mixed, at least one favourable | leans-favourable | — | §1.1 |
| HLT-98c | none favourable or mixed, at least one challenging | leans-challenging | may need care | Mirror of HLT-98 |
| HLT-99 | otherwise | mixed | — | plan §6.4 |

Version note: `@0.2.0-draft` (spec v0.5.0-draft, specific readings) adds HLT-96 and HLT-96c (**editorial**, §2.4): when the house side is one-sided, a contrary kāraka no longer sends the reading to HLT-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one HLT-99), which read as generic.

**Asymmetry (editorial).** There is no row with B and L alone, as PER-02 has: B and L are the personality evidence, and a health reading resting only on them would duplicate §7. Y is what makes the reading a health one.

### 13.4 Worked example H1 (schematic)

**Chart.** Sagittarius lagna. Jupiter in Sagittarius (1st, own sign). Venus at 25° and Mercury at 20° Pisces (the 4th; Venus exalted; Mercury debilitated, but benefic since it shares its sign with no malefic, `north-indian.ts`). Sun at 10° Aries (exalted, 5th): Mercury is 20° and Venus 15° from it, outside their orbs (14° and 10°). Moon at 15° Leo (9th; 125° ahead of the Sun, waxing). Mars at 20° Aries (5th). Saturn in Capricorn (2nd, own sign). Rahu in Taurus (6th), Ketu in Scorpio (12th). No graha is vargottama.

Aspects on Sagittarius (graha drishti, `north-indian.ts`): Mars from Aries casts its 4th, 7th and 8th on Cancer, Libra and Scorpio; Saturn from Capricorn its 3rd, 7th and 10th on Pisces, Cancer and Libra; the nodes their 7th on Scorpio and Taurus; the Sun and Moon their 7th on Libra and Aquarius; Venus and Mercury theirs on Virgo. Nothing aspects Sagittarius. On Leo (the Moon frame's 1st), Jupiter casts its 9th aspect, and no malefic aspects it.

| Input | Lagna frame | Moon frame (Leo) | Verdict |
|---|---|---|---|
| B | Jupiter, a benefic, in the 1st: (Jupiter, placement), as L's kendra match (Jupiter as lagna lord): moved to `countedUnder` (§2.2). No aspect on the 1st | Jupiter aspects Leo: supports (aspect) | lagna n/a, Moon favourable → **favourable** (§3.2) |
| L | Jupiter: own sign (dignity), in a kendra (placement) | the Sun, lord of Leo: exalted (dignity), in the 9th from Leo (placement), in a movable sign aspected by Jupiter (12.6) | **favourable** |
| K (Sun) | exalted: supports | exalted: (Sun, dignity), as L's match (the Sun as Moon-frame lord): moved to `countedUnder` | lagna favourable, Moon n/a → **favourable** |
| Y | Jupiter 1st, Venus and Mercury 4th, all kendras: supports. A combination, so it stays (§2.2 item 3). 17.13b-14a: Rahu in the 6th, but the 6th lord Venus has no malefic with it, and Saturn is not with Rahu | (lagna frame only) | **favourable** |

**Row fired.** HLT-02 → **favourable**, "good health". *Contrast:* move Venus to Aquarius (3rd). Y benefics fails (Venus not in a kendra or trikoṇa); Y is n/a. HLT-02 fails, HLT-98 fires (leans-favourable), while PER-02 still fires for personality (L favourable, B favourable, K favourable). This is the intended difference.

### 13.5 Period lines

The lagna lord (48.2a for fame; the health sense is editorial, §10.2), occupants of the 1st (editorial), and the Sun (32.34, 70.1). The 6th lord's period (48.4b, cut) is not activated (OQ-DT-15). A malefic in the 1st is a − lean (12.3). Wording: "a period to look after your health", never a disease or a danger; a dusthāna lean is worded "the period lord is placed in a difficult house" (§10.2, decided D4).

### 13.6 Choices and open questions

- 12.2b and 17.13b-14a are both "all parts" yogas; a partial match does not count (editorial).
- Not used: 12.5, 12.7-12.12 (longevity, body, appearance), 17.x beyond 13b-14a (disease names), 24.61, 24.126 (illness and enemies through other lords), the 8th house, the 6th house.
- **Known limit, Leo lagna.** The Sun is both the lagna lord and the kāraka, so K's matches move under L by §2.2 and K is usually `n/a` (in the Moon frame the same holds whenever the Moon is in Leo). HLT-02 and HLT-03 still fire, since K ∈ {…, n/a} is allowed; K simply does not confirm. Recorded, not changed.
- Y in the Moon frame, the Moon in 12.2b and the strict "all" reading are OQ-DT-15.

## 14. DRAFT table: children (`children@0.2.0-draft`)

One house: the 5th (BPHS 11.6, *putra*; 32.33). The kāraka is **Jupiter only** (32.23, the 5th from Jupiter for the son; 32.34, Jupiter as the 5th's kāraka). The varga N is the **D7** (7.2; rule 6.10). Frames: lagna, Moon, D7.

**Scope (binding).** No child death, childlessness, sex of child, number of children or ages. The `research-M6a-verses.md` §8 list is binding (16.2b, 16.3-6, 16.9-11, 16.13-15, 16.17-32, 24.53b, 24.54, 24.60 are not used). *Putra* is read as "children" (OQ-DT-17). The challenging state is worded only as **delay or effort**: "children's matters may come with delay or need effort" (16.7 *kaṣṭāt*). No text ever rests on 16.2b's *aputratā*.

**Disagreements recorded, not used:**
- **BPHS 32.20** gives **Saturn** for the son (*putraḥ śanaiścarāt*). 32.23 and 32.34 give Jupiter, and 32.34 is the house-kāraka list this spec uses for every domain, so Jupiter alone.
- **BPHS 32.14** gives the chara **putrakāraka** (the graha next lower in degrees, Jaimini style; lines 2360-2361). The spec uses fixed kārakas throughout (§6, §7), so it is not used.

### 14.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.6 | यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् । पुत्रराज्यापभ्रंशादीन् पश्येत् पुत्रालयाद् बुधः ॥ | "Yantra and mantra, learning, the working of the intellect, children, loss of kingdom [uncertain] and the like: the wise see from the 5th." |
| BPHS 16.1b-2a | लग्नपे सुतभावस्थे सुतपे च सुते स्थिते । केन्द्रत्रिकोणसंस्थे वा पूर्णं पुत्रसुखं वदेत् ॥ | "The lagna lord in the 5th and the 5th lord in the 5th, or in a kendra or trikoṇa: declare full happiness from children." 16.2b is not used |
| BPHS 16.7 (938-940) | भाग्येशो मूर्तिवर्ती चेत् सुतेशो नीचगो यदि । सुते केतुबुधौ स्यातां सुतं कष्टाद् विनिर्दिशेत् ॥ | "If the 9th lord is in the lagna, the 5th lord debilitated, and Ketu and Mercury in the 5th: declare a child with difficulty." Three joint conditions. The debilitation rule below is one clause of it, an **editorial split**; *kaṣṭāt* gives the wording of the challenging state |
| BPHS 16.8 (941-942) | षष्ठाष्टमव्ययस्थो वा नीचो वा शत्रुराशिगः । सुतेशश्च सुते तस्य कष्टात् पुत्रं विनिर्दिशेत् ॥ | "[A graha] in the 6th, 8th or 12th, or debilitated, or in an enemy's sign, and the 5th lord in the 5th: declare a child with difficulty." Subject of the first half **[uncertain]**; cited for debilitation by analogy only |
| BPHS 16.12 | सुते ज्ञजीवशुक्रैश्च सबलैरवलोकिते । भवन्ति बहवः पुत्राः सुतेशे हि बलान्विते ॥ | "The 5th aspected by strong Mercury, Jupiter and Venus, and the 5th lord strong: many children." A number verse: read for "any benefic aspect" by analogy (**editorial**, owner O11); no number or sex is ever stated |
| BPHS 24.50, 24.55, 24.57 | `research-M6a-verses.md` §4.3 | The 5th lord in the 2nd, 7th, 9th: children's happiness or standing. 24.50 gives only a count ("many sons"); the children reading is an inference from it (**editorial**). The non-children clauses are not used |
| BPHS 24.53a | सुतेशे सुतभावस्थे शुभाढ्ये पुत्रवान् नरः | "The 5th lord in the 5th, with a benefic: has children." 24.53b is not used |
| BPHS 32.23 | … देवेज्यात् पञ्चमात् पुत्रो … | "… the son from the 5th from Jupiter …" |
| BPHS 32.33 | सुते सुतं विजानीयात् … | "Know the child from the 5th …" The second half (an occupant as kāraka) is not used [uncertain] |
| BPHS 7.2, 6.10 | (see §0 of the research note) | The D7 for children, and its rule |

24.58 (the 5th lord in the 10th) has no children clause and is not cited. 16.16 is not cited: its result needs Jupiter joined with or aspecting the 5th lord, which this table does not encode (§14.6).

### 14.2 Inputs

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B | `children.bhava.benefic-in-5th@1` | bhava | placement | supports | L, M, D7 | the benefic | 11.14, 24.53a (with the 5th lord) |
| B | `children.bhava.benefic-aspects-5th@1` | bhava | aspect | supports | L, M | the benefic | 11.14; 16.12 by analogy (**editorial**, O11) |
| L | `children.bhavesh.5th-lord-in-5th-kendra-or-trikona@1` | bhavesh | placement | supports | L, M | 5L | 16.1b-2a, 24.53a, 24.55, 24.57 |
| L | `children.bhavesh.5th-lord-in-2nd@1` | bhavesh | placement | supports | L, M | 5L | 24.50 (**editorial**: inference from a number verse) |
| L | `children.bhavesh.5th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M, D7 | 5L | 11.14-15 by analogy (**editorial**; 16.16's *svocce* is not cited without its Jupiter clause) |
| L | `children.bhavesh.5th-lord-debilitated@1` | bhavesh | dignity | afflicts | L, M, D7 | 5L | 16.7 *suteśo nīcago* (editorial split); 16.8 by analogy |
| L | `children.bhavesh.5th-lord-with-malefic@1` | bhavesh | aspect | afflicts | L, M | 5L, the malefic | 11.15-16 by analogy (**editorial**). "With" = in the same sign |
| K | `children.karaka.jupiter-dignified@1` | karaka | dignity | supports | L, M, D7 | Jupiter | 32.34 |
| K | `children.karaka.jupiter-debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M, D7 | Jupiter | 11.15-16 (**editorial**) |
| K | `children.karaka.jupiter-combust@1` | karaka | exception | afflicts | L, M | Jupiter, Sun | the §2 encoding |
| K | `children.karaka.benefic-in-5th-from-jupiter@1` | karaka | placement | supports | L | the benefic | 32.23 with 11.14 |
| K | `children.karaka.malefic-in-5th-from-jupiter@1` | karaka | placement | afflicts | L | the malefic | 32.23 with 11.15 |
| (strength) | `children.strength.5th-lord-strong@1` | strength | dignity | supports | L, M | 5L | 16.12 *suteśe hi balānvite* (owner O3). Returns `FACT_NOT_COMPUTED` until M5 and is listed as unevaluated; no row reads the strength family (as career, OQ-DT-5) |
| N | D7 combined verdict | all | | | D7 | the grahas in D7 | 7.2, 6.10: the benefic occupants of the D7 5th (`children.bhava.benefic-in-5th@1` in the D7 frame), its lord's D7 dignity, Jupiter's D7 dignity; §3.4 applies. Aspects are not read in the D7: `children.bhava.benefic-aspects-5th@1` is L and M only, as marriage reads the D9 7th by occupants and not by aspect (§6.2). By analogy with §6.2 (**editorial**). There is no D7 lagna-lord rule (owner O10) |

- B is **supports-only** (§5): the located malefic-in-the-5th verses (24.53b, 16.17) are excluded.
- L has **no dusthāna rule** (owner O16): its trigger is exactly 16.2b (*aputratā*). L afflicts only on the dignity the verse names (debilitation) and on malefic company. L has **no combustion rule**: 16.3, the combustion verse, is must-not-use, and an editorial combustion rule would bring its condition back by another door (OQ-DT-17). The enemy-sign clause of the old debilitated-or-enemy rule is dropped (owner O3: cite only the dignity the verse names).
- The 5th-from-Jupiter rules are lagna-frame only (the count is from Jupiter, so the Moon frame adds nothing). Their base facts are the occupants only, not Jupiter (owner O9, as marriage's 7th from Venus): for a Leo or Scorpio lagna, Jupiter's dignity moves under L by §2.2 and these rules keep K alive.
- **Vargottama** (§3.3, §2.3(b); added in v0.4.0-draft, owner M6a.1): `children.bhavesh.vargottama@1` for the 5th lord and `children.karaka.vargottama@1` for Jupiter, each on the dignity rung, `supports`, lagna frame, base facts {(graha, D1), (graha, D9)}, BJ 1.14a. The §3.3 debilitation policy applies. Leo or Scorpio lagna: Jupiter is both 5th lord and kāraka and gets one match, under L. Classical in substance (BJ 1.14a calls vargottama auspicious); its use for the 5th lord and the kāraka is **editorial**, as in the other domains.
- §2.2: L > K > B. Aquarius lagna, Jupiter in Aquarius, Venus in Gemini: Venus's B match moves under K's 5th-from-Jupiter match (§2.2 example).
- 16.1b's lagna-lord clause is not encoded: 16.1b joins the lagna lord in the 5th to the 5th lord's placement, and the second clause alone is the rule.
- **D7 width** (owner O8). A D7 part is 30°/7, about 4°17′, which the ascendant crosses in about 17 minutes. N is evaluated per time segment like every frame, and a change of N within the birth-time window makes the domain `time-sensitive` (plan §7), as the D10 does for career. An uncertain birth time never makes N or the domain `insufficient` on its own (OQ-DT-12).

### 14.3 Rows (first match fires)

| Id | Condition | State | Wording | Principle encoded |
|---|---|---|---|---|
| CHI-00 | lagna frame unavailable | insufficient | — | 11.6 |
| CHI-01 | any of B, L, K, N is `insufficient` | insufficient | — | plan §6.4 |
| CHI-02 | L = K = favourable **and** B ∈ {favourable, n/a} **and** N ∈ {favourable, mixed, n/a} | favourable | — | 16.1b-2a with 32.23 and 32.34: the 5th lord and Jupiter both well disposed. A mixed N does not block (§5) |
| CHI-03 | L = K = challenging **and** B = n/a **and** N ∈ {challenging, mixed, n/a} | challenging | delay or effort | Mirror of CHI-02: 16.7 *kaṣṭāt*, 11.15-16. **Editorial asymmetry**: B is supports-only, so a favourable B blocks the row and B = n/a stands in for "B challenging or n/a" |
| CHI-04 | L = favourable **and** K = n/a **and** B ∈ {favourable, n/a} **and** N = favourable | favourable | — | 16.1b-2a with 7.2. **Editorial**: a silent kāraka is not counted against when the D7 confirms the lord |
| CHI-05 | L = challenging **and** K = n/a **and** B = n/a **and** N = challenging | challenging | delay or effort | Exact mirror of CHI-04, on 16.7 *kaṣṭāt* as CHI-03 (B supports-only, as CHI-03). Neither CHI-04 nor CHI-05 fires with L `n/a` (owner O15, review R1) |
| CHI-96 | at least one of {B, L} = favourable **and** none of B, L is challenging or mixed **and** at least one of {K, N} is challenging or mixed | leans-favourable | — | **Editorial** (§2.4): the house and its lord lead. The kāraka and D7 inputs confirm or block a full row but never turn a one-sided house side into mixed, so the reading leans the way of the house side |
| CHI-96c | at least one of {B, L} = challenging **and** none of B, L is favourable or mixed **and** at least one of {K, N} is favourable or mixed | leans-challenging | may need patience | Mirror of CHI-96 (editorial) |
| CHI-97 | B, L, K, N all `n/a` | no-indication | — | §1.1 |
| CHI-98 | none of B, L, K, N is challenging or mixed, at least one is favourable | leans-favourable | — | §1.1 |
| CHI-98c | none of B, L, K, N is favourable or mixed, at least one is challenging | leans-challenging | may need patience | Mirror of CHI-98 |
| CHI-99 | otherwise | mixed | — | plan §6.4 |

Version note: `@0.2.0-draft` (spec v0.5.0-draft, specific readings) adds CHI-96 and CHI-96c (**editorial**, §2.4): when the house side is one-sided, a contrary kāraka or D7 no longer sends the reading to CHI-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one CHI-99), which read as generic.

K never decides a full row alone or against the lord: every full row needs L, and K only confirms (CHI-02, CHI-03) or is silent (CHI-04, CHI-05). K alone, or K with B, gives a lean.

### 14.4 Worked example C2 (schematic)

**Chart.** Cancer lagna at 10°; the 5th is Scorpio, ruled by Mars.
- Moon at 20° Cancer, so the Moon frame merges (§3.1). It is 130° ahead of the Sun, so waxing and benefic.
- Sun at 10° Pisces (the 9th). Mercury at 25° Pisces, with the Sun, so a malefic (`north-indian.ts`: Mercury in a malefic's sign).
- Venus at 10° Aries (the 10th), which is the 5th from Jupiter.
- Mars at 15° Capricorn (exalted, the 7th), alone in its sign, 55° from the Sun.
- Jupiter at 20° Sagittarius (own sign, the 6th), 80° from the Sun.
- Saturn at 10° Libra (exalted, the 4th). Rahu at 5° Gemini, Ketu at 5° Sagittarius.

Aspects on Scorpio (graha drishti, `north-indian.ts`): Jupiter from Sagittarius casts its 5th, 7th and 9th on Aries, Gemini and Leo; Venus its 7th on Libra; the Sun and Mercury theirs on Virgo; the Moon its 7th on Capricorn. No benefic occupies or aspects Scorpio.

D7 (6.10: an odd sign counts from itself, an even sign from its 7th): the D7 lagna is Pisces, so the D7 5th is Cancer. The Moon is in D7 Taurus (exalted), Jupiter in D7 Aries (a friend's sign, no dignity match), Rahu in D7 Cancer; no benefic is in D7 Cancer (aspects are not read in the D7, §14.2).

| Input | Matches | Verdict |
|---|---|---|
| B | none | **n/a** |
| L (Mars) | exalted: supports (dignity); in the 7th, a kendra: supports (placement); no malefic with it | **favourable** |
| K (Jupiter) | own sign: supports (dignity); Venus, a benefic, in the 5th from Jupiter: supports (placement, 32.23). Jupiter in the 6th is not a K rule | **favourable** |
| N (D7) | the D7 5th lord, the Moon, exalted: supports | **favourable** |

**Row fired.** CHI-02 → **favourable**. *Contrast:* move Mars to 15° Cancer (the 1st, debilitated). L: debilitated afflicts (dignity), which outranks the kendra placement; L is challenging, K favourable, so CHI-02 to CHI-05 fail and **CHI-96c → leans-challenging**: the lord leads and the kāraka only tempers it (`children@0.2.0-draft`; before, CHI-99 mixed).

### 14.5 Period lines

The 5th lord (48.4a, *putrajaṃ sukham*), occupants of the 5th (**editorial**, §10.2), and Jupiter (32.34; 70.3a, *putra*). Direction from the leans of §10.2. Wording (decided D5, to be confirmed): "children's matters come to the fore", never birth, conception, a child's arrival, an age or an event.

### 14.6 Choices and open questions

- Jupiter only; 32.20 and 32.14 recorded above.
- 16.1b-2a's *vā* is read as "in the 5th, or in a kendra or trikoṇa" (editorial).
- 16.16 is not cited. Its result needs Jupiter joined with or aspecting the 5th lord; an L rule with base fact Jupiter would empty or duplicate the K slot, and *dvitrikoṇage* reads most naturally as "in the two trikoṇas". The 2nd-placement rule rests on 24.50 alone (review V7).
- The 5th lord in a dusthāna (O16) and combust (16.3) are not encoded; whether an editorial combustion rule is wanted is OQ-DT-17.
- The 11th lord in the 5th (24.125) is not used as a B rule in this draft (OQ-DT-17).

## 15. DRAFT table: education (`education@0.2.0-draft`)

Two houses: the **5th** (BPHS 11.6: *vidyā*, *buddhi*) and the **4th**. The kāraka family is **Jupiter** (3.13 *jñānasukhada*; 3.27 *sarvaśāstraviśārada*; 70.3a *vidyā*) and **Mercury** (PD 15.15, *vidyā*). Each is judged on its own and combined by §2.4. "Jupiter then Mercury" is display order only (decided D8): §2.4 treats the two alike. Frames: lagna, Moon. No varga input. §2.3 applies throughout.

**How the two houses are weighed.** BPHS 11.6 gives learning to the 5th; 11.5, the 4th-house signification verse, does **not** list learning, and ch. 15 has no learning verse. The 4th reaches learning only through three 4th-lord placements (24.37, 24.40, 24.43). So:
- The 5th leads. Every favourable or challenging row needs L5, or L4 together with K, to agree.
- L4 is **supports-only** (§5): no located verse says an afflicted 4th lord harms learning (24.25 and 24.35 are 3rd-lord verses and their negative is not used).
- B5 is **supports-only** too: its rules are benefic occupants and aspects and the 10th lord in the 5th; the malefic-in-the-5th verses are excluded (§14.2).
- There is no B4: no located verse ties occupants of the 4th to learning.
- The 4th lord has no period line for education (§10.3).

**The kāraka does not outvote the house and its lord** (§2.4, owner O15). No full favourable or challenging row fires on K alone or with K against B5, L5 and L4. K confirms a row (EDU-02, EDU-03, EDU-04) or blocks it; a K that contradicts the house side sends the chart to EDU-99. K alone gives a lean (decided D2), and a mixed K does not stop EDU-02 or the leans (owner O7).

**Mercury: the basis.** BPHS gives Mercury speech (3.12) and makes it a kāraka of the 10th (32.34); no BPHS verse naming Mercury for learning was located (searched `विद्य`, `बुद्धि`, `ज्ञान`, `शास्त्र` in ch. 3, 11-24, 32). Phaladīpikā 15.15 names Mercury for *vidyā*. Owner decision: Mercury is a kāraka on PD 15.15.

### 15.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.6 | (see §14.1) | "… learning, the working of the intellect … from the 5th." |
| BPHS 11.5 | वाहनान्यथ बन्धूंश्च मातृसौख्यादिकान्यपि । निधिं क्षेत्रं गृहं चापि चतुर्थात् परिचिन्तयेत् ॥ | "Vehicles, relatives, the mother's happiness and the like, treasure, land and house: consider from the 4th." No learning; cited for the weighing above |
| BPHS 11.14 | (see §6.1) | "Whatever house is … joined or aspected by its lord …" (*patidṛṣṭayuk*): the basis for the 5th lord in the 5th (§2.2 item 5). No learning-specific verse was located for it (**editorial**) |
| BPHS 3.13 | देवेज्यो ज्ञानसुखदो भृगुर्वीर्यप्रदायकः । ऋषिभिः प्राक्तनैः प्रोक्तश्छायासूनुश्च दुःखदः ॥ | "Jupiter gives knowledge and happiness, Venus potency; Saturn, son of Chāyā, is called by the ancient sages the giver of sorrow." Jupiter clause only |
| BPHS 3.27 | … धीमान् सर्वशास्त्रविशारदः ॥ | "[Jupiter is] intelligent, expert in all śāstras." The bodily clauses are not used |
| PD 15.15 (draft; our reading) | सूर्यादात्मपितृप्रभावनिविजां शक्तिं श्रियं चिन्तयेत् चेतोबुद्धिनृपप्रसादजननीसम्पत्करश्चन्द्रमाः । सत्त्वं रोगगुणानुजावनिरिपुज्ञातीन्धरासूनुना विद्याबन्धुविवेकमातुलसुहृद्वाक्कर्मकृद्बोधनः ॥ Our readings, **[uncertain]**: `nivijAM` kept as transmitted (sense unclear); `satvaM` read सत्त्वं | Mercury line only: "Mercury (*bodhana*) causes learning, relatives, discernment, the maternal uncle, friends, speech and work." Line source: the `.itx`, lines 1422-1425 (XML lb 1397-1400). Our own typesetting from the public-domain text; review status draft until checked against a printed public-domain edition (`sources.md` §1.2) |
| BPHS 24.37, 24.40, 24.43 | `research-M6a-verses.md` §5 | The 4th lord in the 1st: adorned with learning; in the 4th: *jñānavān*; in the 7th: much learning. Learning clauses only |
| BPHS 24.49a, 24.52, 24.57, 24.59 | `research-M6a-verses.md` §4.3, §5 | The 5th lord in the 1st: learned [uncertain: `विद्यान्`]; in the 4th: good intellect; in the 9th: an author; in the 11th: learned, an author. 24.49b is not used |
| BPHS 24.113 | कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः । … | "The 10th lord in the 5th: endowed with all learning." E-text only; printed edition not checked (V18, §11.1) |
| BPHS 11.14-16 | (see §6.1) | General house rule |

### 15.2 Inputs

κ = each kāraka in turn (Jupiter, Mercury). 4L, 5L = the 4th and 5th lords. "With" means in the same sign, as career.

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B5 | `education.bhava.benefic-in-5th@1` (twin of `children.bhava.benefic-in-5th@1`, §2.5) | bhava | placement | supports | L, M | the benefic | 11.14 |
| B5 | `education.bhava.benefic-aspects-5th@1` (twin of `children.bhava.benefic-aspects-5th@1`, §2.5) | bhava | aspect | supports | L, M | the benefic | 11.14 |
| B5 | `education.bhava.10th-lord-in-5th@1` | bhava | placement | supports | L, M | 10L | 24.113 |
| L5 | `education.bhavesh.5th-lord-in-1st-4th-9th-11th@1` | bhavesh | placement | supports | L, M | 5L | 24.49a, 24.52, 24.57, 24.59 |
| L5 | `education.bhavesh.5th-lord-in-5th@1` | bhavesh | placement | supports | L, M | 5L | 11.14 *patidṛṣṭayuk* (**editorial**: no learning verse; §2.2 item 5) |
| L5 | `education.bhavesh.5th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 5L | 11.14-15 (editorial) |
| L5 | `education.bhavesh.5th-lord-debilitated-or-enemy@1` | bhavesh | dignity | afflicts | L, M | 5L | 11.15-16, read as *pīḍita* (editorial) |
| L5 | `education.bhavesh.5th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 5L, Sun | the §2 encoding |
| L4 | `education.bhavesh.4th-lord-in-1st-4th-7th@1` | bhavesh | placement | supports | L, M | 4L | 24.37, 24.40, 24.43 |
| K (per κ) | `education.karaka.dignified@1` | karaka | dignity | supports | L, M | κ | Jupiter: 3.13, 3.27; Mercury: PD 15.15 |
| K (per κ) | `education.karaka.debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | κ | 11.15-16 (editorial) |
| K (per κ) | `education.karaka.combust@1` | karaka | exception | afflicts | L, M | κ, Sun | the §2 encoding (OQ-DT-11 for Mercury) |
| K (per κ) | `education.karaka.with-benefic@1` | karaka | aspect | supports | L, M | κ, the benefic | 11.14 by analogy (editorial) |
| K (per κ) | `education.karaka.with-malefic@1` | karaka | aspect | afflicts | L, M | κ, the malefic | 11.15 by analogy (editorial); BJ 2.5b for Mercury |

- The association rules sit on the aspect rung, below placement (decided D3, as marriage). A κ with both a benefic and a malefic is `mixed` with a `RULE_CONFLICT` warning (§2.1), as in career.
- The children B conditions are read through the twins `education.bhava.benefic-in-5th@1` and `education.bhava.benefic-aspects-5th@1` (§2.5; owner, M6a.1, replacing the reuse by id of v0.3.x). The education twins have no D7 frame: education has no varga input. As with health, a condition firing in two domains shows once in each, under each domain's id (no cross-domain de-duplication). **Editorial** (code structure).
- §2.2: L5 > L4 > K > B5. Capricorn lagna, Venus alone in Taurus (owner O1): L5 has Venus in the 5th (placement) and in its own sign (dignity); B5's occupant match on Venus moves under L5, so B5 cannot confirm L5 with the same finding.
- `education.bhava.10th-lord-in-5th@1` and the career L rules share the base fact `(10L, D1)` only across domains, which §2 allows.

### 15.3 Rows (first match fires)

| Id | Condition | State | Wording | Principle encoded |
|---|---|---|---|---|
| EDU-00 | lagna frame unavailable | insufficient | — | 11.6 |
| EDU-01 | any of B5, L5, L4, K is `insufficient` | insufficient | — | plan §6.4 |
| EDU-02 | L5 = favourable **and** B5 ∈ {favourable, n/a} **and** L4 ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} **and** at least one of {B5, L4, K} = favourable | favourable | — | 11.6, 24.49a, 24.52, 24.57, 24.59. The 5th lord leads and a second input confirms; a mixed K does not block (§5); a challenging K blocks (→ EDU-96). L5 alone gives EDU-98 |
| EDU-03 | L5 = challenging **and** B5 = n/a **and** L4 = n/a **and** K = challenging | challenging | learning may need sustained effort | Mirror of EDU-02, 11.15-16. **Editorial asymmetry**: B5 and L4 are supports-only, so only K can confirm, and a favourable B5 or L4 blocks the row. K confirms the lord here; it does not decide |
| EDU-04 | L5 = n/a **and** L4 = favourable **and** K = favourable **and** B5 ∈ {favourable, n/a} | favourable | — | 24.37, 24.40, 24.43 with 3.13 (or PD 15.15). The 4th lord supplies the house evidence and K confirms it. **Editorial asymmetry**: no mirror row, because L4 is supports-only |
| EDU-96 | at least one of {B5, L5, L4} = favourable **and** none of B5, L5, L4 is challenging or mixed **and** K = challenging | leans-favourable | — | **Editorial** (§2.4): the house and its lord lead. The kāraka confirms or blocks a full row but never turns a one-sided house side into mixed, so the reading leans the way of the house side. A mixed K is already a lean (EDU-98, O7) |
| EDU-96c | at least one of {B5, L5, L4} = challenging **and** none of B5, L5, L4 is favourable or mixed **and** K = favourable | leans-challenging | — | Mirror of EDU-96 (editorial) |
| EDU-97 | B5, L5, L4, K all `n/a` | no-indication | — | §1.1 |
| EDU-98 | none of B5, L5, L4 is challenging or mixed **and** K ≠ challenging **and** at least one input is favourable | leans-favourable | — | §1.1. K alone may give a lean (D2); a mixed K does not stop it (O7) |
| EDU-98c | none of B5, L5, L4 is favourable or mixed **and** K ≠ favourable **and** at least one input is challenging | leans-challenging | — | Mirror of EDU-98. Only L5 and K can be challenging |
| EDU-99 | otherwise | mixed | — | plan §6.4. K against a one-sided house side gives a lean instead (EDU-96, EDU-96c) |

Version note: `@0.2.0-draft` (spec v0.5.0-draft, specific readings) adds EDU-96 and EDU-96c (**editorial**, §2.4): when the house side is one-sided, a contrary K (a mixed K already leans, EDU-98) no longer sends the reading to EDU-99 mixed; it leans the way of the house side, and the reader text names the weaker point. Before, a single dissenting secondary input turned most real charts to mixed (seven of nine review charts had at least one EDU-99), which read as generic.

### 15.4 Worked example E1: one graha as 4th and 5th lord (schematic)

**Chart.** Libra lagna: the 4th is Capricorn and the 5th Aquarius, both ruled by Saturn.
- Saturn at 10° Capricorn (own sign, the 4th).
- Venus at 15° Aquarius (the 5th).
- The Sun at 15° Pisces (the 6th). Saturn is 65° and Venus 30° from it: neither is combust (orbs 15° and 10°).
- Mercury at 5° Pisces (debilitated), 10° behind the Sun: combust (orb 14°, direct).
- Jupiter at 5° Sagittarius (own sign, the 3rd), 100° from the Sun, alone in its sign.
- Mars in Aries, Rahu in Taurus, Ketu in Scorpio. Moon in Libra, so the Moon frame merges (§3.1).

| Input | Matches | Verdict |
|---|---|---|
| B5 | Venus, a benefic, in the 5th: (Venus, placement); no higher input has it, so it stays | **favourable** |
| L5 (Saturn) | own sign: supports (dignity); in the 4th: supports (placement, 24.52) | **favourable** |
| L4 (Saturn) | in the 4th: supports (placement, 24.40). L5 has (Saturn, placement): `countedUnder` (§2.2, §2.3(a)) | **n/a** |
| K: Jupiter | own sign: supports (dignity) | favourable |
| K: Mercury | combust: afflicts (exception rung, decides); debilitated and with the Sun are lower rungs | challenging |
| K (§2.4) | favourable and challenging | **mixed** |

**Row fired.** EDU-02: L5 favourable, B5 favourable, L4 `n/a`, K mixed. **EDU-02 → favourable.** *Contrast:* move Jupiter to 5° Capricorn (debilitated, with Saturn, 70° from the Sun). K is challenging; EDU-02 fails, EDU-03 fails (L5 favourable), EDU-04 fails, and **EDU-96 → leans-favourable** (`education@0.2.0-draft`; before, EDU-99 mixed). K blocks the full row, but it does not turn the reading to challenging or mixed.

### 15.5 Period lines

The 5th lord (48.4a, *vidyāpti*), occupants of the 5th (**editorial**, §10.2), Jupiter (70.3a *vidyā*; 3.13) and Mercury (PD 15.15). The 4th lord does **not** activate (§10.3): 48.3b gives the 4th lord's period house and land, not learning, and the 4th is a supporting house here. A lord that is only a kāraka is labelled "kāraka period only" (§10.2).

### 15.6 Choices and open questions

- The 5th leads and the 4th supports, on 11.5 against 11.6 as set out above.
- Jupiter's kāraka basis for learning is 3.13 and 3.27, not 32.34: 32.34 names Jupiter for the 5th as a house, which this table already reads through B5 and L5.
- The 5th lord in the 5th rests on 11.14 only (OQ-DT-18).
- Not used: the D24 (7.5; its parts are 1°15′, about 5 minutes of ascendant motion, too time-sensitive for this draft), 41.20-21 (vaiśeṣikāṃśa grades), PD 1.10 (learning in the 2nd), the Moon as kāraka of the 4th (OQ-DT-18).

## 16. Semantic fixtures for the M6a domain tables

Every row has a **positive** fixture (the row fires), a **negative** one (a near miss, and the row it falls to) and a **boundary** one (the edge case nearest the row: a mixed K or N, a silent input, or the next row up). Schematic fixtures give family states; every input not listed is `n/a` and the lagna frame is available unless stated. Each asserts the row id and state, and the `countedUnder` lists where stated. The schematic states were checked against the rows by a throwaway enumeration kept outside the repository (review R18). Named chart fixtures follow each table. A Row value that is not a row id (`all`, `§3.3`) marks a domain-level fixture: it asserts matches or output text, not a row, and is attributed to no row (D9, M6a.1).

### 16.1 Career

| Row | Fixture | Kind | Inputs (others `n/a`) | Asserts |
|---|---|---|---|---|
| CAR-00 | `V3/semantic/career/unknown-time-1` | positive | lagna frame unavailable, B favourable, L favourable | **CAR-00** |
| CAR-00 | `V3/semantic/career/known-time-silent-1` | negative | all `n/a` | **CAR-97** |
| CAR-00 | `V3/semantic/career/unknown-time-insufficient-1` | boundary | lagna frame unavailable, N insufficient | **CAR-00**; CAR-00 is tested before CAR-01 |
| CAR-01 | `V3/semantic/career/insufficient-d10-1` | positive | B favourable, L favourable, N insufficient | **CAR-01**; not CAR-02 |
| CAR-01 | `V3/semantic/career/d10-silent-1` | negative | B favourable, L favourable | **CAR-02**; an empty D10 is n/a, not insufficient |
| CAR-01 | `V3/semantic/career/insufficient-karaka-1` | boundary | K insufficient | **CAR-01**; one kāraka insufficient makes K insufficient (§2.4) |
| CAR-02 | `V3/semantic/career/example-c1` | positive | B favourable, L favourable, K mixed, N favourable | **CAR-02**; §11.4; Mercury's K slot in `countedUnder` |
| CAR-02 | `V3/semantic/career/karaka-blocks-1` | negative | B favourable, L favourable, K challenging | **CAR-96**; K blocks the full row, and the house side still leads |
| CAR-02 | `V3/semantic/career/lord-and-yoga-1` | boundary | L favourable, Y favourable | **CAR-02**; B n/a; Y is the second house-side input |
| CAR-03 | `V3/semantic/career/both-challenging-1` | positive | L challenging, Y challenging, N challenging | **CAR-03** |
| CAR-03 | `V3/semantic/career/karaka-blocks-challenging-1` | negative | L challenging, Y challenging, K favourable | **CAR-96c** |
| CAR-03 | `V3/semantic/career/mixed-karaka-challenging-1` | boundary | L challenging, Y challenging, K mixed | **CAR-03**; §5 accepted case |
| CAR-04 | `V3/semantic/career/one-house-input-1` | positive | B favourable, N favourable | **CAR-04** |
| CAR-04 | `V3/semantic/career/d10-mixed-1` | negative | B favourable, K favourable, N mixed | **CAR-96**; a mixed N stops CAR-04, and the house side still leads |
| CAR-04 | `V3/semantic/career/mixed-karaka-1` | boundary | B favourable, K mixed, N favourable | **CAR-04**; a mixed K does not (O7) |
| CAR-05 | `V3/semantic/career/one-house-input-challenging-1` | positive | L challenging, K challenging | **CAR-05** |
| CAR-05 | `V3/semantic/career/d10-against-1` | negative | L challenging, K challenging, N favourable | **CAR-96c** |
| CAR-05 | `V3/semantic/career/yoga-only-challenging-1` | boundary | Y challenging, K mixed, N challenging | **CAR-05** |
| CAR-96 | `V3/semantic/career/house-leads-1` | positive | B favourable, L favourable, N challenging | **CAR-96**; the D10 tempers, it does not mix |
| CAR-96 | `V3/semantic/career/house-leads-split-1` | negative | B favourable, L challenging, K challenging | **CAR-99**; the house side itself is split |
| CAR-96 | `V3/semantic/career/house-leads-mixed-karaka-1` | boundary | L favourable, K mixed | **CAR-98**; a mixed K alone is already a lean (O7) |
| CAR-96c | `V3/semantic/career/house-leads-challenging-1` | positive | L challenging, Y challenging, N favourable | **CAR-96c** |
| CAR-96c | `V3/semantic/career/house-leads-challenging-split-1` | negative | B favourable, L challenging, N favourable | **CAR-99** |
| CAR-96c | `V3/semantic/career/house-leads-challenging-d10-mixed-1` | boundary | L challenging, N mixed | **CAR-96c**; a mixed N tips it, a mixed K would give CAR-98c |
| CAR-97 | `V3/semantic/career/all-silent-1` | positive | all `n/a` | **CAR-97** |
| CAR-97 | `V3/semantic/career/karaka-only-1` | negative | K favourable | **CAR-98**; K alone gives a lean (D2), not no-indication |
| CAR-97 | `V3/semantic/career/karaka-mixed-only-1` | boundary | K mixed | **CAR-99** |
| CAR-98 | `V3/semantic/career/lean-1` | positive | B favourable | **CAR-98** |
| CAR-98 | `V3/semantic/career/lord-alone-1` | negative | L favourable | **CAR-98**; L alone does not reach CAR-02 or CAR-04 |
| CAR-98 | `V3/semantic/career/lean-mixed-karaka-1` | boundary | B favourable, K mixed | **CAR-98**; a mixed K does not stop the lean (O7) |
| CAR-98c | `V3/semantic/career/lean-challenging-1` | positive | L challenging | **CAR-98c** |
| CAR-98c | `V3/semantic/career/lean-challenging-against-1` | negative | L challenging, K favourable | **CAR-96c** |
| CAR-98c | `V3/semantic/career/karaka-only-challenging-1` | boundary | K challenging | **CAR-98c** |
| CAR-99 | `V3/semantic/career/contradiction-1` | positive | L favourable, Y challenging | **CAR-99** |
| CAR-99 | `V3/semantic/career/mixed-karaka-not-contradiction-1` | negative | L favourable, Y favourable, K mixed | **CAR-02** |
| CAR-99 | `V3/semantic/career/karaka-against-lord-1` | boundary | L favourable, K challenging | **CAR-96**; K against a one-sided house side leans, it does not mix |

### 16.2 Wealth

| Row | Fixture | Kind | Inputs (others `n/a`) | Asserts |
|---|---|---|---|---|
| WLT-00 | `V3/semantic/wealth/unknown-time-1` | positive | lagna frame unavailable, L2 favourable, L11 favourable | **WLT-00** |
| WLT-00 | `V3/semantic/wealth/known-time-silent-1` | negative | all `n/a` | **WLT-97** |
| WLT-00 | `V3/semantic/wealth/unknown-time-insufficient-1` | boundary | lagna frame unavailable, K insufficient | **WLT-00** |
| WLT-01 | `V3/semantic/wealth/insufficient-1` | positive | L2 favourable, L11 favourable, K insufficient | **WLT-01** |
| WLT-01 | `V3/semantic/wealth/karaka-silent-1` | negative | L2 favourable, L11 favourable | **WLT-02** |
| WLT-01 | `V3/semantic/wealth/insufficient-b11-1` | boundary | B11 insufficient | **WLT-01** |
| WLT-02 | `V3/semantic/wealth/both-lords-1` | positive | L2 favourable, L11 favourable, B2 favourable | **WLT-02** |
| WLT-02 | `V3/semantic/wealth/b2-against-1` | negative | L2 favourable, L11 favourable, B2 challenging | **WLT-99** |
| WLT-02 | `V3/semantic/wealth/both-lords-mixed-karaka-1` | boundary | L2 favourable, L11 favourable, K mixed | **WLT-02**; §5 accepted case |
| WLT-03 | `V3/semantic/wealth/both-lords-challenging-1` | positive | L2 challenging, L11 challenging, B2 challenging | **WLT-03** |
| WLT-03 | `V3/semantic/wealth/b11-blocks-1` | negative | L2 challenging, L11 challenging, B2 challenging, B11 favourable | **WLT-99** |
| WLT-03 | `V3/semantic/wealth/both-lords-challenging-mixed-karaka-1` | boundary | L2 challenging, L11 challenging, K mixed | **WLT-03** |
| WLT-04 | `V3/semantic/wealth/example-w1` | positive | L2 favourable, B2 favourable | **WLT-04**; §12.4 |
| WLT-04 | `V3/semantic/wealth/one-lord-alone-1` | negative | L2 favourable | **WLT-98**; a second family must agree |
| WLT-04 | `V3/semantic/wealth/secondary-lord-1` | boundary | L11 favourable, B11 favourable | **WLT-04**; the secondary lord with L2 n/a |
| WLT-05 | `V3/semantic/wealth/one-lord-challenging-1` | positive | L2 challenging, B2 challenging | **WLT-05** |
| WLT-05 | `V3/semantic/wealth/one-lord-challenging-b11-1` | negative | L2 challenging, B2 challenging, B11 favourable | **WLT-99** |
| WLT-05 | `V3/semantic/wealth/secondary-lord-challenging-1` | boundary | L11 challenging, K challenging | **WLT-05** |
| WLT-96 | `V3/semantic/wealth/house-leads-1` | positive | L2 favourable, B11 favourable, K challenging | **WLT-96** |
| WLT-96 | `V3/semantic/wealth/house-leads-split-1` | negative | L2 favourable, L11 challenging, K challenging | **WLT-99**; the lords disagree |
| WLT-96 | `V3/semantic/wealth/house-leads-mixed-karaka-1` | boundary | L2 favourable, K mixed | **WLT-96**; a mixed K tempers the lean |
| WLT-96c | `V3/semantic/wealth/house-leads-challenging-1` | positive | L2 challenging, B2 challenging, K favourable | **WLT-96c** |
| WLT-96c | `V3/semantic/wealth/house-leads-challenging-split-1` | negative | L2 challenging, B11 favourable, K favourable | **WLT-99** |
| WLT-96c | `V3/semantic/wealth/house-leads-challenging-mixed-karaka-1` | boundary | L11 challenging, K mixed | **WLT-96c** |
| WLT-97 | `V3/semantic/wealth/all-silent-1` | positive | all `n/a` | **WLT-97** |
| WLT-97 | `V3/semantic/wealth/karaka-only-challenging-1` | negative | K challenging | **WLT-98c** |
| WLT-97 | `V3/semantic/wealth/karaka-mixed-only-1` | boundary | K mixed | **WLT-99** |
| WLT-98 | `V3/semantic/wealth/lean-1` | positive | B11 favourable | **WLT-98** |
| WLT-98 | `V3/semantic/wealth/lean-mixed-karaka-1` | negative | B11 favourable, K mixed | **WLT-96** |
| WLT-98 | `V3/semantic/wealth/karaka-only-1` | boundary | K favourable | **WLT-98** |
| WLT-98c | `V3/semantic/wealth/lean-challenging-1` | positive | K challenging | **WLT-98c** |
| WLT-98c | `V3/semantic/wealth/lean-challenging-against-1` | negative | K challenging, B11 favourable | **WLT-96**; the house side leads |
| WLT-98c | `V3/semantic/wealth/one-lord-only-challenging-1` | boundary | L2 challenging | **WLT-98c**; one lord alone does not reach WLT-05 |
| WLT-99 | `V3/semantic/wealth/contradiction-1` | positive | L2 favourable, L11 challenging | **WLT-99** |
| WLT-99 | `V3/semantic/wealth/mixed-karaka-not-contradiction-1` | negative | L2 favourable, L11 favourable, K mixed | **WLT-02** |
| WLT-99 | `V3/semantic/wealth/karaka-against-lord-1` | boundary | L2 favourable, K challenging | **WLT-96** |

### 16.3 Health

| Row | Fixture | Kind | Inputs (others `n/a`) | Asserts |
|---|---|---|---|---|
| HLT-00 | `V3/semantic/health/unknown-time-1` | positive | lagna frame unavailable, Y favourable, L favourable | **HLT-00** |
| HLT-00 | `V3/semantic/health/known-time-silent-1` | negative | all `n/a` | **HLT-97** |
| HLT-00 | `V3/semantic/health/unknown-time-insufficient-1` | boundary | lagna frame unavailable, B insufficient | **HLT-00** |
| HLT-01 | `V3/semantic/health/insufficient-1` | positive | Y favourable, L favourable, B insufficient | **HLT-01** |
| HLT-01 | `V3/semantic/health/bhava-silent-1` | negative | Y favourable, L favourable | **HLT-02** |
| HLT-01 | `V3/semantic/health/insufficient-karaka-1` | boundary | K insufficient | **HLT-01** |
| HLT-02 | `V3/semantic/health/example-h1` | positive | B favourable, L favourable, K favourable, Y favourable | **HLT-02**; §13.4, wording "good health" |
| HLT-02 | `V3/semantic/health/example-h1-contrast` | negative | B favourable, L favourable, K favourable | **HLT-98**; §13.4 contrast; personality **PER-02** on the same chart |
| HLT-02 | `V3/semantic/health/yoga-lord-mixed-karaka-1` | boundary | Y favourable, L favourable, K mixed | **HLT-02** |
| HLT-03 | `V3/semantic/health/yoga-challenging-1` | positive | Y challenging, L challenging | **HLT-03**; 17.13b-14a all three parts, lagna lord debilitated; wording "needs care" |
| HLT-03 | `V3/semantic/health/yoga-challenging-bhava-against-1` | negative | Y challenging, L challenging, B favourable | **HLT-99** |
| HLT-03 | `V3/semantic/health/yoga-challenging-mixed-karaka-1` | boundary | Y challenging, L challenging, B challenging, K mixed | **HLT-03** |
| HLT-96 | `V3/semantic/health/house-leads-1` | positive | B favourable, L favourable, K challenging | **HLT-96** |
| HLT-96 | `V3/semantic/health/house-leads-split-1` | negative | B favourable, L challenging, K challenging | **HLT-99** |
| HLT-96 | `V3/semantic/health/house-leads-mixed-karaka-1` | boundary | Y favourable, K mixed | **HLT-96**; Y is house side (as HLT-02) |
| HLT-96c | `V3/semantic/health/house-leads-challenging-1` | positive | B challenging, L challenging, K favourable | **HLT-96c**; wording "may need care" |
| HLT-96c | `V3/semantic/health/house-leads-challenging-split-1` | negative | B challenging, L favourable, K favourable | **HLT-99** |
| HLT-96c | `V3/semantic/health/house-leads-challenging-mixed-karaka-1` | boundary | B challenging, K mixed | **HLT-96c** |
| HLT-97 | `V3/semantic/health/all-silent-1` | positive | all `n/a` | **HLT-97** |
| HLT-97 | `V3/semantic/health/karaka-only-1` | negative | K favourable | **HLT-98** |
| HLT-97 | `V3/semantic/health/karaka-mixed-only-1` | boundary | K mixed | **HLT-99** |
| HLT-98 | `V3/semantic/health/lean-1` | positive | B favourable, L favourable | **HLT-98**; no Y: the §13.3 asymmetry |
| HLT-98 | `V3/semantic/health/lean-mixed-karaka-1` | negative | B favourable, K mixed | **HLT-96** |
| HLT-98 | `V3/semantic/health/yoga-without-lord-1` | boundary | Y favourable | **HLT-98** |
| HLT-98c | `V3/semantic/health/lean-challenging-1` | positive | B challenging | **HLT-98c**; 12.3 |
| HLT-98c | `V3/semantic/health/lean-challenging-against-1` | negative | B challenging, K favourable | **HLT-96c** |
| HLT-98c | `V3/semantic/health/yoga-karaka-challenging-1` | boundary | Y challenging, K challenging | **HLT-98c**; K does not stand in for L |
| HLT-99 | `V3/semantic/health/contradiction-1` | positive | Y favourable, L challenging | **HLT-99** |
| HLT-99 | `V3/semantic/health/mixed-karaka-not-contradiction-1` | negative | Y favourable, L favourable, K mixed | **HLT-02** |
| HLT-99 | `V3/semantic/health/karaka-against-1` | boundary | Y favourable, L favourable, K challenging | **HLT-96**; K against a one-sided house side leans, it does not mix |
| HLT-03 | `V3/semantic/health/yoga-partial-1` | boundary | 17.13b-14a with Saturn not joined to Rahu | no Y match (all three parts needed) |
| all | `V3/semantic/health/no-forbidden-text-1` | lint | every health output string, on the 65-chart set (five planet sets × 12 lagnas, plus unknown time) | `research-M6a-verses.md` §8 is binding for the verses it names: none is in a rule's sources or reader text. §8 names verses, not words, so the term list `HEALTH_FORBIDDEN` (`packages/predict/test/health-forbidden.ts`) is our **editorial** reading of it (death, longevity, disease and body-part names); no output string contains a listed term, and period lines contain neither "8th" nor "eighth" (D4; D10, M6a.1) |

### 16.4 Children

| Row | Fixture | Kind | Inputs (others `n/a`) | Asserts |
|---|---|---|---|---|
| CHI-00 | `V3/semantic/children/unknown-time-1` | positive | lagna frame unavailable, L favourable, K favourable | **CHI-00** |
| CHI-00 | `V3/semantic/children/known-time-silent-1` | negative | all `n/a` | **CHI-97** |
| CHI-00 | `V3/semantic/children/unknown-time-insufficient-1` | boundary | lagna frame unavailable, N insufficient | **CHI-00** |
| CHI-01 | `V3/semantic/children/insufficient-d7-1` | positive | L favourable, K favourable, N insufficient | **CHI-01** |
| CHI-01 | `V3/semantic/children/d7-silent-1` | negative | L favourable, K favourable | **CHI-02**; a time-sensitive D7 is judged, not insufficient (O8) |
| CHI-01 | `V3/semantic/children/insufficient-bhava-1` | boundary | B insufficient | **CHI-01** |
| CHI-02 | `V3/semantic/children/example-c2` | positive | L favourable, K favourable, N favourable | **CHI-02**; §14.4 |
| CHI-02 | `V3/semantic/children/example-c2-contrast` | negative | L challenging, K favourable, N favourable | **CHI-96c**; §14.4 contrast, Mars in Cancer |
| CHI-02 | `V3/semantic/children/d7-mixed-1` | boundary | L favourable, K favourable, N mixed | **CHI-02**; §5 accepted case |
| CHI-03 | `V3/semantic/children/both-challenging-1` | positive | L challenging, K challenging | **CHI-03**; wording "delay or effort" |
| CHI-03 | `V3/semantic/children/b-blocks-1` | negative | L challenging, K challenging, B favourable | **CHI-99** |
| CHI-03 | `V3/semantic/children/both-challenging-d7-mixed-1` | boundary | L challenging, K challenging, N mixed | **CHI-03** |
| CHI-04 | `V3/semantic/children/lord-and-d7-1` | positive | L favourable, N favourable | **CHI-04** |
| CHI-04 | `V3/semantic/children/bhava-and-d7-1` | negative | B favourable, N favourable | **CHI-98**; no full row without L (O15, R1) |
| CHI-04 | `V3/semantic/children/lord-bhava-d7-1` | boundary | L favourable, B favourable, N favourable | **CHI-04** |
| CHI-05 | `V3/semantic/children/lord-and-d7-challenging-1` | positive | L challenging, N challenging | **CHI-05** |
| CHI-05 | `V3/semantic/children/lord-and-d7-challenging-b-1` | negative | L challenging, N challenging, B favourable | **CHI-99** |
| CHI-05 | `V3/semantic/children/d7-only-challenging-1` | boundary | N challenging | **CHI-98c**; CHI-05 needs L |
| CHI-96 | `V3/semantic/children/house-leads-1` | positive | B favourable, L favourable, K challenging | **CHI-96** |
| CHI-96 | `V3/semantic/children/house-leads-split-1` | negative | B favourable, L challenging, K challenging | **CHI-99** |
| CHI-96 | `V3/semantic/children/house-leads-d7-mixed-1` | boundary | L favourable, N mixed | **CHI-96** |
| CHI-96c | `V3/semantic/children/house-leads-challenging-1` | positive | B challenging, L challenging, K favourable | **CHI-96c**; wording "may need patience" |
| CHI-96c | `V3/semantic/children/house-leads-challenging-split-1` | negative | B challenging, L favourable, K favourable | **CHI-99** |
| CHI-96c | `V3/semantic/children/house-leads-challenging-d7-mixed-1` | boundary | L challenging, N mixed | **CHI-96c** |
| CHI-97 | `V3/semantic/children/all-silent-1` | positive | all `n/a` | **CHI-97** |
| CHI-97 | `V3/semantic/children/karaka-only-1` | negative | K favourable | **CHI-98** |
| CHI-97 | `V3/semantic/children/d7-mixed-only-1` | boundary | N mixed | **CHI-99** |
| CHI-98 | `V3/semantic/children/lean-1` | positive | B favourable | **CHI-98** |
| CHI-98 | `V3/semantic/children/lean-d7-mixed-1` | negative | B favourable, N mixed | **CHI-96** |
| CHI-98 | `V3/semantic/children/lord-and-bhava-1` | boundary | L favourable, B favourable | **CHI-98**; K and N silent |
| CHI-98c | `V3/semantic/children/lean-challenging-1` | positive | K challenging | **CHI-98c**; wording "may need patience" |
| CHI-98c | `V3/semantic/children/lean-challenging-against-1` | negative | K challenging, B favourable | **CHI-96**; the house side leads |
| CHI-98c | `V3/semantic/children/lord-only-challenging-1` | boundary | L challenging | **CHI-98c** |
| CHI-99 | `V3/semantic/children/contradiction-1` | positive | B favourable, L challenging | **CHI-99** (before `@0.2.0-draft` this fixture had L favourable, K challenging, which now gives CHI-96) |
| CHI-99 | `V3/semantic/children/d7-mixed-not-contradiction-1` | negative | L favourable, K favourable, N mixed | **CHI-02** |
| CHI-99 | `V3/semantic/children/d7-against-1` | boundary | L favourable, K favourable, N challenging | **CHI-96**; N against a one-sided house side leans, it does not mix |
| §3.3 | `V3/semantic/children/vargottama-lord-1` | positive | chart: Capricorn lagna, Venus (the 5th lord) at 15° Taurus (own sign, Taurus navāṃśa), the Sun at 20° Aries; no other graha vargottama | L has `children.bhavesh.vargottama@1` (Venus); K has no vargottama match |
| §3.3 | `V3/semantic/children/vargottama-none-1` | negative | as `vargottama-lord-1` with Venus at 5° Taurus (Aquarius navāṃśa) | no `children.*.vargottama` match |
| §3.3 | `V3/semantic/children/vargottama-jupiter-both-roles-1` | boundary | chart: Leo lagna 10°; the Sun at 20° Taurus, the Moon at 20° Libra, Mars at 20° Scorpio, Mercury at 5° Taurus, Jupiter at 28° Sagittarius (own sign, vargottama), Venus at 10° Aries, Saturn at 10° Libra, Rahu at 10° Taurus | Jupiter is 5th lord and kāraka: exactly one vargottama match, `children.bhavesh.vargottama@1` under L; none under K (§2.3(b) item 1) |
| §3.3 | `V3/semantic/children/vargottama-debilitated-1` | boundary | chart: Scorpio lagna, Jupiter (the 5th lord and kāraka) at 2° Capricorn (debilitated, Capricorn navāṃśa) | no vargottama match (§3.3 debilitation policy); Jupiter is listed under L only, and no match is added under K (§2.3(b) item 3) |
| all | `V3/semantic/children/no-forbidden-text-1` | lint | every children output string | names no child death, childlessness, sex of child, number of children or age; period lines free of "birth", "conceive", "conception", "pregnant", "pregnancy", "arrival" (D5) |

### 16.5 Education

| Row | Fixture | Kind | Inputs (others `n/a`) | Asserts |
|---|---|---|---|---|
| EDU-00 | `V3/semantic/education/unknown-time-1` | positive | lagna frame unavailable, L5 favourable, K favourable | **EDU-00** |
| EDU-00 | `V3/semantic/education/known-time-silent-1` | negative | all `n/a` | **EDU-97** |
| EDU-00 | `V3/semantic/education/unknown-time-insufficient-1` | boundary | lagna frame unavailable, L4 insufficient | **EDU-00** |
| EDU-01 | `V3/semantic/education/insufficient-1` | positive | L5 favourable, K insufficient | **EDU-01**; one kāraka insufficient (§2.4) |
| EDU-01 | `V3/semantic/education/karaka-favourable-1` | negative | L5 favourable, K favourable | **EDU-02** |
| EDU-01 | `V3/semantic/education/insufficient-b5-1` | boundary | B5 insufficient | **EDU-01** |
| EDU-02 | `V3/semantic/education/example-e1` | positive | B5 favourable, L5 favourable, K mixed | **EDU-02**; §15.4; L4 in `countedUnder` |
| EDU-02 | `V3/semantic/education/example-e1-contrast` | negative | B5 favourable, L5 favourable, K challenging | **EDU-96**; §15.4 contrast; not EDU-03 or EDU-99 |
| EDU-02 | `V3/semantic/education/lord-and-fourth-1` | boundary | L5 favourable, L4 favourable | **EDU-02**; L4 confirms, K silent |
| EDU-03 | `V3/semantic/education/lord-challenging-1` | positive | L5 challenging, K challenging | **EDU-03** |
| EDU-03 | `V3/semantic/education/lord-challenging-b5-1` | negative | L5 challenging, K challenging, B5 favourable | **EDU-99** |
| EDU-03 | `V3/semantic/education/lord-alone-challenging-1` | boundary | L5 challenging | **EDU-98c**; K must confirm |
| EDU-04 | `V3/semantic/education/fourth-lord-1` | positive | L4 favourable, K favourable | **EDU-04** |
| EDU-04 | `V3/semantic/education/fourth-lord-mixed-karaka-1` | negative | L4 favourable, K mixed | **EDU-98** |
| EDU-04 | `V3/semantic/education/fourth-lord-b5-1` | boundary | L4 favourable, K favourable, B5 favourable | **EDU-04** |
| EDU-96 | `V3/semantic/education/house-leads-1` | positive | L5 favourable, L4 favourable, K challenging | **EDU-96** |
| EDU-96 | `V3/semantic/education/house-leads-split-1` | negative | L5 challenging, L4 favourable, K favourable | **EDU-99**; the lords disagree |
| EDU-96 | `V3/semantic/education/house-leads-mixed-karaka-1` | boundary | L5 favourable, K mixed | **EDU-98**; a mixed K is already a lean (O7) |
| EDU-96c | `V3/semantic/education/house-leads-challenging-1` | positive | L5 challenging, K favourable | **EDU-96c** |
| EDU-96c | `V3/semantic/education/house-leads-challenging-split-1` | negative | B5 favourable, L5 challenging, K favourable | **EDU-99** |
| EDU-96c | `V3/semantic/education/house-leads-challenging-mixed-karaka-1` | boundary | L5 challenging, K mixed | **EDU-98c**; a mixed K is already a lean |
| EDU-97 | `V3/semantic/education/all-silent-1` | positive | all `n/a` | **EDU-97** |
| EDU-97 | `V3/semantic/education/karaka-only-1` | negative | K favourable | **EDU-98**; K alone gives a lean (D2) |
| EDU-97 | `V3/semantic/education/karaka-only-challenging-1` | boundary | K challenging | **EDU-98c** |
| EDU-98 | `V3/semantic/education/lean-1` | positive | L4 favourable | **EDU-98** |
| EDU-98 | `V3/semantic/education/lean-against-1` | negative | L4 favourable, K challenging | **EDU-96** |
| EDU-98 | `V3/semantic/education/lord-alone-1` | boundary | L5 favourable | **EDU-98**; not EDU-02 |
| EDU-98c | `V3/semantic/education/lean-challenging-1` | positive | L5 challenging | **EDU-98c** |
| EDU-98c | `V3/semantic/education/lean-challenging-b5-1` | negative | L5 challenging, B5 favourable | **EDU-99** |
| EDU-98c | `V3/semantic/education/lean-challenging-mixed-karaka-1` | boundary | L5 challenging, K mixed | **EDU-98c**; O7 |
| EDU-99 | `V3/semantic/education/karaka-against-1` | positive | L5 challenging, L4 favourable, K challenging | **EDU-99**; the lords disagree, and K cannot settle it (before `@0.2.0-draft` this fixture had L5 favourable, which now gives EDU-96) |
| EDU-99 | `V3/semantic/education/mixed-karaka-not-contradiction-1` | negative | L5 favourable, B5 favourable, K mixed | **EDU-02** |
| EDU-99 | `V3/semantic/education/lords-disagree-1` | boundary | L5 challenging, L4 favourable | **EDU-99** |
| EDU-02 | `V3/semantic/education/own-house-lord-1` | boundary | chart: Taurus lagna, the Sun at 20° Leo (the 4th), Mercury (the 5th lord) alone at 11° Virgo (exalted; 21° from the Sun, so not combust; Aries navāṃśa, so not vargottama); no benefic aspects Virgo. Corrected in v0.4.0-draft (D1): v0.3.x put the Sun in Aries, which is impossible, as Mercury is never more than about 28° from the Sun | L5 has `education.bhavesh.5th-lord-in-5th@1` (Mercury, placement); B5's benefic-in-5th match on Mercury is in `countedUnder` naming it; B5 = n/a (§2.2 item 5) |

### 16.6 Shared rules

| Fixture | Asserts |
|---|---|
| `V3/semantic/counting/subject-kind-1` | §2.2 item 4: health, Leo lagna, the Sun at 15° Taurus (the 10th, enemy sign). L has (Sun, dignity) afflicts and (Sun, placement) supports; K's (Sun, dignity) match is in `countedUnder` naming L's enemy-sign match, never the kendra match; K = n/a |
| `V3/semantic/counting/virgo-jupiter-1` | §2.2 item 4: education, Virgo lagna, Jupiter in Virgo. L4's kendra match (Jupiter, placement) and K's enemy-sign match (Jupiter, dignity) both stay; `countedUnder` is empty |
| `V3/semantic/counting/associate-not-subject-1` | §2.2 item 1: example W1; Venus's B2 match stays although L2's with-Venus match lists Venus in `baseFacts` |
| `V3/semantic/counting/lord-in-own-house-1` | §2.2 item 5 (owner O1): children, Capricorn lagna, Venus alone in Taurus. L has (Venus, placement) and (Venus, dignity); B's benefic-in-5th match is in `countedUnder` naming L; B = n/a |
| `V3/semantic/counting/no-role-to-bhava-1` | §2.2 item 2, a subject with no role (M6a.1): marriage, Libra lagna, Venus in Libra, Jupiter in Aries. B's benefic-in-7th match on Jupiter is judged; K's benefic-in-7th-from-Venus match on Jupiter is in `countedUnder` naming it; K keeps Venus's dignity match |
| `V3/semantic/counting/venus-companion-1` | §2.2 identity is the subject (M6a.1): marriage, Leo lagna, Saturn exalted in Libra with Venus in Libra. L's 7th-lord-with-benefic match has base facts [Saturn, Venus] and records Venus as its companion; K keeps Venus's dignity match and has nothing in `countedUnder` |
| `V3/semantic/counting/no-role-to-bhava-2` | §2.2 item 2 (owner O2; `karaka-over-bhava-1` until M6a.1, which asserted the reverse): children, Aquarius lagna, Jupiter in Aquarius, Venus in Gemini. K's benefic-in-5th-from-Jupiter match on Venus is in `countedUnder` naming B's benefic-in-5th match |
| `V3/semantic/counting/yoga-not-moved-1` | §2.2 item 3: example H1; Y's 12.2b match stays although Jupiter's L placement match is present |
| `V3/semantic/counting/marriage-personality-pin-1` | §2.2 (OQ-DT-20, adopted M6a.1): on the nine review charts, the marriage and personality rows, states, family counts and fired rule ids per family and frame equal the committed baseline for `marriage@0.3.0-draft` and `personality@0.3.0-draft`. A post-change regression pin, not correctness evidence. Renamed from `marriage-unchanged-1`, which pinned the v0.2.0 rows under the old base-fact rule |
| `V3/semantic/review/outputs-pinned-1` | the nine rendered review reports equal the committed `packages/predict/test/review/__out__/<id>.txt` (CRLF normalised; `review-output.test.ts`). A deliberate change regenerates them (`pnpm --filter @jyotir/predict review`) in the same commit. A regression pin |
| `V3/semantic/twins/equivalence-1` | §2.5: both rules of every twin pair give the same fact refs and base facts, in every frame both declare, on the nine review charts and the 65-chart health set |
| `V3/semantic/two-house/leo-mercury-1` | §2.3(a): Leo lagna, Mercury lords the 2nd and 11th; each L11 match with the subject and kind of an L2 match is in `countedUnder`; L11 = n/a when none is left |
| `V3/semantic/two-house/libra-saturn-1` | §2.3(a): example E1; Saturn as 4th and 5th lord counts under L5; L4 = n/a |
| `V3/semantic/two-house/aries-saturn-1` | §2.3(a): wealth, Aries lagna, Saturn alone in Taurus. L11's 11th-lord-in-2nd (supports) stays; B2's malefic-in-2nd (afflicts) is in `countedUnder` naming it (OQ-DT-19) |
| `V3/semantic/two-house/lord-in-other-house-1` | §2.3(a): the 2nd lord, a benefic, alone in the 11th: one L2 placement match; B11's benefic-in-11th match on it is in `countedUnder` naming L2 |
| `V3/semantic/two-house/vargottama-once-1` | §2.3(b): a vargottama Jupiter as 2nd lord, 11th lord and kāraka (example W1) gives one vargottama match, `wealth.bhavesh.2nd-lord-vargottama@1` |
| `V3/semantic/karakas/per-karaka-1` | §2.4: kāraka verdicts favourable and n/a → K favourable |
| `V3/semantic/karakas/per-karaka-2` | §2.4: favourable and challenging → K mixed |
| `V3/semantic/karakas/per-karaka-3` | §2.4: one kāraka insufficient → K insufficient |
| `V3/semantic/karakas/virgo-mercury-1` | §2.4 with §2.2: example C1; Mercury's K slot n/a (its own-sign match in `countedUnder` naming L), the other three kārakas judged |
| `V3/semantic/supports-only/validator-1` | §5 (D6): `validateTable` for career, wealth, children and education reports no uncovered or unreachable row and no insufficient leak with the supports-only inputs restricted to favourable, n/a and insufficient |
| `V3/semantic/periods/own-house-lean-1` | §10.2 (owner O4): wealth, a 2nd lord in the 11th has the − house lean like any period lord in the 11th; there is no own-house exception |
| `V3/semantic/periods/malefic-occupant-1` | §10.2 change 1: Saturn in the 2nd gives a − lean on the wealth line; the same Saturn in the 10th gives no malefic-occupant lean on the career line |
| `V3/semantic/periods/career-48-9-1` | §10.2 change 2: the 10th lord joined by the 9th lord gets a + lean (48.9) |
| `V3/semantic/periods/karaka-only-1` | §10.2: a Saturn period with Saturn neither owning nor occupying the 10th is labelled "kāraka period only" |
| `V3/semantic/periods/one-line-per-lord-1` | §10.3: a lord of both the 2nd and 11th gives one wealth line listing both roles |
| `V3/semantic/periods/eleventh-lord-caution-1` | §10.2: the 11th lord's wealth line carries the caution "gains may meet obstruction" (48.7a) |
| `V3/semantic/periods/education-4th-lord-1` | §15.5: the 4th lord's period does not activate education |
| `V3/semantic/periods/children-wording-1` | §14.5 (D5): a children period line says only that children's matters come to the fore |

## 17. Open questions on the M6a tables

- **OQ-DT-8.** §2.3(a): the primary input for a graha that lords both houses is fixed per domain (L2 for wealth, L5 for education), on 11.3, 11.6, 11.12 and ch. 13. A moolatrikoṇa tie-break was rejected as unsupported. Open only if a located verse ranks the two houses differently.
- **OQ-DT-9.** Closed in v0.3.1: §2.2 item 5 states a lord's occupancy of its own house once, under the lord input, for the five M6a domains, and for marriage and personality since v0.4.0-draft (OQ-DT-20).
- **OQ-DT-10.** Closed in v0.3.1 (owner O4): no own-house period exception; a period lord in the 2nd or 11th gets the − lean (§10.2).
- **OQ-DT-11.** Mercury is within combustion range in a large share of charts, so its career and education kāraka slots are often challenging. Use a narrower orb for Mercury, or let combustion of a kāraka only block, never afflict?
- **OQ-DT-12.** Activation only: four career kārakas activate career in four of nine periods; is the "kāraka period only" label enough, or should a kāraka-only period not activate at all? Time-sensitivity is settled (owner O8): the D10 part (3°, about 12 minutes) and the D7 part (about 4°17′, about 17 minutes) make N `time-sensitive`, never `insufficient`.
- **OQ-DT-13.** Closed in v0.3.2 (owner O14): §2.4 applies to personality, so the Sun and the Moon are judged per kāraka and combined. The owner's reason: a ladder ranking an exalted Sun above an afflicted Saturn compares two significators, a vote in disguise.
- **OQ-DT-14.** Wealth: the D2 (7.1) as a varga input; BPHS 41.16 (5th and 9th lords as wealth-givers) and the 41.2-15 yogas as a yoga input; whether 32.35-36 should limit any 2nd-11th rule.
- **OQ-DT-15.** Health: the 6th house and lord beyond 17.13b-14a; Y in the Moon frame; the Moon in 12.2b; the strict "every benefic" reading of 12.2b, which rarely fires; whether 70.1 (*śakti*) is a fair basis for the Sun's kāraka role beyond 32.34; whether the 6th lord's period (48.4b) should carry a caution.
- **OQ-DT-16.** Career: D10 is interpretation (7.3 says only *daśāṃśe mahat phalam*; no located verse gives D10 judging rules). PD 15.15 and 15.17 stay at review status draft until checked against a printed public-domain edition. Our PD 15.17 readings need that check: द्युमणिरमरमन्त्री is adopted because it scans (review V13); दिनकरेज्यौ is a sense-only emendation, since it does not scan; स्युर्विलग्नात् is a reading of `syuvilagnAt`.
- **OQ-DT-17.** Children: Saturn (32.20) and the chara putrakāraka (32.14) as alternative kārakas; 16.1b's lagna-lord clause; 24.125 (11th lord in the 5th) as a B rule; reading *putra* as "children" throughout; whether an editorial combust rule for the 5th lord is wanted (16.3 is not encoded, §14.6); the 16.7 split (*suteśo nīcago* encoded as the debilitation rule, the rest of the verse not), with 16.8 cited by analogy only.
- **OQ-DT-18.** Education: the D24 (7.5); 41.20-21; PD 1.10 (learning in the 2nd); the Moon as kāraka of the 4th; whether L4 should ever be able to decide without L5 (EDU-04). The 5th lord in the 5th rests on 11.14 alone (§15.2), not on a learning verse.
- **OQ-DT-19.** The §2.2 counting rule (coordinator decision, replacing the review's R6 proposal): a finding is identified by subject and kind, associates never trigger de-duplication, and there is no direction test. Consequences to confirm: Aries lagna, Saturn in Taurus, B2's malefic-in-2nd (afflicts) moves under L11's 11th-lord-in-2nd (supports), so the lord-led reading hides the occupant's affliction (§2.3(a)); in W1, Venus counts in L2 (as Jupiter's company) and in B2 (as an occupant), which turns WLT-98 into WLT-04 (§12.4). Should an opposite-direction match stay in place instead of moving?
- **OQ-DT-20.** Closed in v0.4.0-draft (owner, M6a.1): marriage and personality use the §2.2 subject-kind rule (`marriage@0.3.0-draft`, `personality@0.3.0-draft`). The owner's reason and the effects are in §2.2; the review outputs were regenerated and are pinned (§16.6).
- **OQ-DT-21. Resolved (owner, 2026-11):** adopted as §11.7 with the rulings listed there (joint readings; the 23.11-12 aspect on the 12th sign or its lord; Mars and Ketu joint; Mercury-Ketu kept via BPHS 34; popular rows shown under the popular-tradition label; the editorial indicator activation, unconditional and direction-only pairs, 11.8 and Vihaga stay as §11.7.3 and §11.7.2 state). The question as first put: Career pravāsa (§11.7, proposed): adopt at all; 23.11-12 joint (proposed) or alternatives; the aspect clause on the 12th sign or its lord; the editorial `dasha-of-indicator` activation (no verse gives travel to the 12th lord's period); whether the unconditional and direction-only antardaśā pairs should be shown; whether 11.8 (*adhva-prayāṇa*, the 7th) and Vihaga (35.25) are wanted; whether any popular-tradition row (§11.7.5) is shown at all. Verse readings: `research-travel-verses.md` §D.

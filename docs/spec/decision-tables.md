# Evidence families, frame de-duplication and domain decision tables (spec v0.3.0-draft, ADR 11)

Status: **draft, M0b; M6a domain tables added in v0.3.0-draft**. Refines plan §6. This is the format plus DRAFT tables for **marriage** and **personality (lagna/Moon)** (§6, §7, unchanged since v0.2.0-draft) and for **career, wealth, health, children and education** (§10 to §17, new). The tables are our structuring of classical principles (plan §15). Each row cites the principle it encodes, and every cited verse was located (see `sources.md`; for §10 to §15, `research-M6a-verses.md`, whose e-text line numbers apply, plus the verses marked "located in v0.3.0" in §10.1). They need review by a Jyotiṣa-literate human before M3 (marriage, personality) and M6 (the rest) ship them.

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
| `leans-favourable` / `leans-challenging` | Some inputs point one way, none the other way and none is mixed, but no full row fired (e.g. only one family speaks) | no | yes |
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

### 2.2 No double counting across families (same graha in two roles)

When one graha plays two roles in a domain (e.g. Scorpio or Aries lagna: Venus is both the 7th lord and the marriage kāraka; Leo lagna: the Sun is both lagna lord and 1st-house kāraka), its sign, dignity, combustion and associations would otherwise feed two families. **Rule:** the `bhavesh` family counts them; in the `karaka` family, every match whose base facts overlap a `bhavesh` match in the same frame is dropped and listed in `FamilyVerdict.countedUnder`. The karaka family is then judged on its remaining matches only (e.g. the 7th-from-Venus rule, BPHS 32.23, whose base facts are the occupants of that house); if none remain it is `n/a`. So the graha's condition is counted once, under its lordship, and a row such as MAR-02 that needs K = favourable cannot be satisfied by the same finding twice.

### 2.3 Two-house domains: one graha in several roles

Wealth (2nd and 11th) and education (5th and 4th) read two houses. Each house has its own bhava input and its own bhavesh input (wealth: B2, L2, B11, L11; education: B5, L5, L4); the kāraka input K is shared; named rows combine them (§12.3, §15.3). One graha can then hold two or three roles. No located verse says how to count a graha that rules two houses of one topic, so all three rules below are **editorial**.

**(a) One graha lords both houses.** This happens for Leo (Mercury lords the 2nd, Virgo, and the 11th, Gemini), Aquarius (Jupiter lords the 2nd, Pisces, and the 11th, Sagittarius, and is also the wealth kāraka) and Libra (Saturn lords the 4th, Capricorn, and the 5th, Aquarius). No other lagna gives one lord to both houses of these pairs. **Rule:** the graha counts under the **primary** house's lord input: L2 for wealth, L5 for education. In the secondary input (L11, L4) every match whose base facts overlap a primary-lord match in the same frame is dropped and listed in `countedUnder`, exactly as §2.2 does for the kāraka; with nothing left, the secondary input is `n/a`. If the graha is also the kāraka (Aquarius), §2.2 then empties K as well. Why the primary house: BPHS 11.3 and ch. 13 give the 2nd *dhana* itself, the 11th income and gain (11.12); 11.6 puts *vidyā* in the 5th and 11.5 gives the 4th none. A moolatrikoṇa-sign tie-break was considered and rejected: no located verse supports it (OQ-DT-8). The wealth and education rows are written so that a secondary input at `n/a` never blocks a row on its own (WLT-04, EDU-02).

**(b) A graha occupies one house of the pair and lords the other.** The 2nd lord in the 11th or the 11th lord in the 2nd (BPHS 13.4, 22.9, 24.23, 24.122); the 5th lord in the 4th (24.52). **Rule:** the finding counts once, as the placement match of its lord input (e.g. `wealth.bhavesh.2nd-lord-in-11th@1` in L2). The occupant match it also makes in the other house's bhava input (a benefic in the 11th, B11) is dropped to that input's `countedUnder`. The same applies to a lord occupying its own house of the pair (the 2nd lord in the 2nd is not also "a benefic in the 2nd"). Why: the lordship verses are specific to the pair; the occupant verse (11.14) is general. When the lord input has no rule for that placement, the occupant match stays. The single-house tables (§6, §7) are not changed (OQ-DT-9).

**(c) Vargottama.** §3.3 adds one vargottama match per family in which the graha has a role. With two bhavesh inputs that would count it twice. **Rule:** at most one vargottama match per graha per domain, added in the one input where the graha still counts after (a) and §2.2. The ids name the house: `wealth.bhavesh.2nd-lord-vargottama@1`, `wealth.bhavesh.11th-lord-vargottama@1`, `wealth.karaka.vargottama@1`, `education.bhavesh.5th-lord-vargottama@1`, `education.bhavesh.4th-lord-vargottama@1`, `education.karaka.vargottama@1`. The §3.3 debilitation policy applies unchanged.

**Order.** §2.2 and (a) first, then (b), then (c). There is no de-duplication **across** domains: a finding used by children and by education (both read the 5th and Jupiter) appears in each.

**Implementation note.** `DomainSpec` (`packages/predict/src/domain/spec.ts`) has one `house`, and its `vargottama` refs are keyed by `FamilyId`. Two-house domains need a house per input, vargottama refs keyed by input, new `Domain` values, and a `D7` frame for children.

### 2.4 Several kārakas in one family

Career has four kārakas (Sun, Mercury, Jupiter, Saturn: PD 15.17) and education two (Jupiter, Mercury: BPHS 3.13, PD 15.15). The family must not count votes.

1. **Per kāraka.** Each kāraka is judged on its own matches by the §2 precedence (exception, dignity, placement, aspect), giving a per-kāraka verdict: favourable, challenging, mixed, n/a or insufficient. Insufficient follows §2 step 1 within that kāraka's matches.
2. **Combination** (no counting):

| Per-kāraka verdicts | Family verdict |
|---|---|
| any insufficient | insufficient (the missing kāraka could change the result) |
| otherwise, any mixed, or at least one favourable and at least one challenging | mixed (both shown, not averaged) |
| otherwise, at least one favourable | favourable |
| otherwise, at least one challenging | challenging |
| all n/a | n/a |

3. **§2.2 per kāraka.** A kāraka that is also a lord of the domain is emptied by §2.2 on its own: its overlapping matches go to `countedUnder` and its slot is `n/a`; the other kārakas are judged as usual. Virgo lagna: Mercury is the lagna lord, the 10th lord and a career kāraka, so its condition counts under L and the Mercury slot of K is `n/a`; the Sun, Jupiter and Saturn slots still count.
4. **§3.3 per kāraka.** The kāraka vargottama match (`<domain>.karaka.vargottama@1`) is added in that kāraka's slot.

This differs from personality's K, where the Sun and the Moon are judged today on one precedence ladder (§7.2). Personality is **not** changed (OQ-DT-13).

**The kāraka does not outvote the house and its lord.** §4 gives families no precedence over each other, and in marriage K is an equal input (MAR-02 needs B = L = K favourable). For career and education the owner's rule is that the kāraka ranks below the bhava and bhavesh inputs. This is done **in the rows**, not as a family precedence: no favourable or challenging row (including the leans rows) fires on K alone or against B and L. K can confirm B or L, or keep a row from firing (the result is then mixed), never decide against them. §11.3 and §15.3 say per row how this holds.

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
2. One `dignity`-rung match `…vargottama@1` is added in the D1 lagna frame, for each family in which that graha plays a role (lord or karaka), with direction `supports`, and `FamilyVerdict.vargottama` lists the graha. Its base facts are `{(graha, D1), (graha, D9)}`. §2.2 still applies: if the graha is both lord and kāraka the match counts under `bhavesh` only.
   - **Vargottama in debilitation or an enemy sign (policy, editorial, OQ-DT-6).** If the graha's D1 dignity is `debilitated` or `enemy`, **no** vargottama match is added: it would contradict the D1 dignity match on the same rung while sharing its base fact `(graha, D1)` (§2.1). The graha is still listed in `FamilyVerdict.vargottama` for display, and the D1 dignity affliction decides. BJ 1.14 calls vargottama auspicious but says nothing about a debilitated vargottama graha, so the choice is ours.
3. The D9 frame's other findings for that graha (its D9 house, aspects in D9) are kept.

**Classical basis.** Bṛhajjātaka 1.14a: *vargottamāś cara-gṛhādiṣu pūrva-madhya-paryantataḥ śubha-phalā nava-bhāga-saṃjñāḥ*, "The navāṃśas called vargottama, in movable, [fixed and dual] signs the first, middle and last respectively, give auspicious results." This is GRETIL `BJ_01.14a`, located. The verse makes vargottama a single auspicious condition, not two independent dignities.

### 3.4 D9 and D10 frames

Each varga frame gets its own family verdicts; for marriage, the 7th house of D9, its lord, and Venus in D9. They are combined into one `D9` verdict with the §3.2 table (D9 houses treated as "lagna", no Moon frame in vargas). With unknown time the D9 lagna is absent, so D9 house-based families are `insufficient`. The D9 karaka finding (Venus's D9 sign) stays available.

## 4. Families do not outrank each other

There is no precedence **between** families. Only the decision table combines them, so each combination is a named, reviewable row. Display order in the report is bhava, bhavesh, karaka, yoga, strength.

## 5. Decision-table format

```yaml
table: marriage@0.2.0-draft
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
- Every row has ≥ 1 semantic fixture (`V3/semantic/<domain>/…`).
- Every row cites its principle by located verse, or says `editorial` with the reason.
- **No numeric weights.** Counts like "two of three" are allowed because they are over distinct families, which are a fixed small set. They are not votes within a family.
- The report shows `decisionRow` and `tableVersion` (`contracts.ts` `DomainVerdict`).

## 6. DRAFT table: marriage (`marriage@0.2.0-draft`)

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
| MAR-97 | B, L, K, N all `n/a` | no-indication | Nothing points either way (§1.1) |
| MAR-98 | none of B, L, K, N is challenging or mixed, at least one is favourable | leans-favourable | One-sided evidence below a full row (§1.1) |
| MAR-98c | none of B, L, K, N is favourable or mixed, at least one is challenging | leans-challenging | Mirror of MAR-98 |
| MAR-99 | otherwise | mixed | plan §6.4: contradictions are shown, never averaged. Reached only when some input is favourable and another challenging, or an input is mixed |

Version note: in `@0.1.0-draft` MAR-03 also fired with the third family **favourable** (two challenging, one favourable, N challenging). That was a contradiction resolved by counting, so in `@0.2.0-draft` it falls to MAR-99.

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

## 7. DRAFT table: personality, lagna and Moon (`personality@0.2.0-draft`)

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
| L | `D1(bhavesh)` for the lagna lord, and the Moon-sign lord in the Moon frame | placement in kendra/trikoṇa vs 6/8/12 (12.1), association with malefics (12.1), combustion/debilitation/enemy sign (12.2), natural-benefic lagna lord in kendra/trikoṇa (12.5) |
| K | `D1(karaka)` for the Sun (1st-house kāraka, 32.34) and the Moon (mind, BJ 2.1) | dignity, combustion (Moon), paksha (Moon), affliction |

The **Moon frame is part of this domain by BPHS 12.11 and 12.3**, so §3.1 de-duplication matters most here.

### 7.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| PER-00 | lagna frame unavailable | insufficient | BPHS 11.2: these are judged from the lagna. Moon-frame findings shown, not judged |
| PER-01 | any of B, L, K is `insufficient` | insufficient | plan §6.4. K is included because PER-02 and PER-03 read it |
| PER-02 | L = favourable **and** B ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} | favourable | BPHS 12.1b (lagna lord in kendra/trikoṇa gives bodily happiness), 12.4 (benefics on the lagna), 12.5. K is listed positively, so an `insufficient` K can never pass (it is caught by PER-01 anyway) |
| PER-03 | L = challenging **and** B ∈ {challenging, n/a} **and** K ∈ {challenging, mixed, n/a} | challenging | Mirror of PER-02. BPHS 12.1a (lagna lord with malefics in 6/8/12), 12.2 (afflicted lagna lord), 12.3 (lagna/Moon with malefics, no benefic aspect) |
| PER-97 | B, L, K all `n/a` | no-indication | §1.1 |
| PER-98 | none of B, L, K is challenging or mixed, at least one is favourable | leans-favourable | §1.1 |
| PER-98c | none of B, L, K is favourable or mixed, at least one is challenging | leans-challenging | Mirror of PER-98 |
| PER-99 | otherwise | mixed | plan §6.4. Reached only through a contradiction or a mixed input |

Version note: `@0.1.0-draft` had PER-03 (L and B challenging) and PER-04 (L challenging, B n/a, K challenging; editorial) but no challenging mirror of PER-02's "L favourable, B n/a, K not challenging". `@0.2.0-draft` merges them into the symmetric PER-03; the id PER-04 is retired.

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
| karaka: Sun in Taurus (enemy sign by the natural relationship), Moon nearly full in own sign | Sun in enemy sign: afflicts (dignity). Moon in own sign: supports (dignity), but the Moon is also the lagna lord, so by §2.2 this match is counted under bhavesh and moved to `countedUnder` | **challenging** |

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

Verses marked † were located in v0.3.0 and are not in `research-M6a-verses.md`; their e-text lines are given (same file and numbering as that note).

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 48.1 † (4640-4641) | स्थानस्थितिवशेनैवं फलं प्रोक्तं पुरातनैः । मिथो भावेशसम्बन्धात् फलानि कथयाम्यहम् ॥ | "Thus the ancients told results by placement in the houses; I tell the results from the mutual relation of the house lords." Generic opener; marriage timing already cites it for occupants |
| BPHS 48.2a † (4642-4643) | लग्नेशस्य दशाकाले सत्कीर्तिर्देहजं सुखम् । (e-text `गशाकाले`, `सत्कीतिर्`) | "In the period of the lagna lord, good fame and happiness of the body." 48.2b (2nd lord: *kleśa* or fear of death) is **not used** |
| BPHS 48.3b † (4645-4646) | सुखाधीशदशायां तु गृहभूमिसुखं भवेत् ॥ | "In the period of the 4th lord, happiness of house and land." |
| BPHS 48.4 † (4647-4648) | पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम् । रोगेशस्य दशाकाले देहपीडा रिपोर्भयम् ॥ | "In the ripening of the 5th lord, gaining of learning and happiness from sons. In the period of the 6th lord, bodily trouble and fear of enemies." 48.4b is **not used** (§13.5) |
| BPHS 48.6 † (4651-4652) | धर्मेशस्य दशायां च भूरिलाभो यशःसुखम् । दशमेशदशाकाले सम्मानं नृपसंसदि ॥ (e-text `भूरिल्लाभो` **[uncertain]**) | "In the period of the 9th lord, much gain, fame and happiness. In the period of the 10th lord, honour in the king's assembly." |
| BPHS 48.7 † (4653-4654) | लाभेशस्य दशाकाले लाभे बाधा रुजोभयम् । व्ययेशस्य दशा नृणां बहुकष्टप्रदा द्विज ॥ | "In the period of the 11th lord, obstruction in gain [uncertain: *lābhe bādhā*] and fear of illness; the 12th lord's period gives men much hardship." Only *lābhe bādhā* is used, as a caution; *rujo bhayam* is not |
| BPHS 48.8 † (4655-4656) | दशारम्भे शुभस्थाने स्थितस्यापि शुभं फलम् । अशुभस्थानगस्यैवं शुभस्यापि न शोभनम् ॥ | "At the start of the period, one placed in a good house gives good results; so, of one in a bad house, even a benefic's is not good." |
| BPHS 48.9 † (4657-4659) | पञ्चमेशेन युक्तस्य कर्मेशस्य दशा शुभा । नवमेशेन युक्तस्य कर्मेशस्यातिशोभना ॥ (e-text `कर्मेशस्यातिशभना`) | "The period of the 10th lord joined with the 5th lord is auspicious; joined with the 9th lord, very auspicious." |
| BPHS 48.17b-18a † (4677-4679) | कर्मेशो लग्नराशिस्थो लग्नेशः कर्मभावगः । तयोर्दशाविपाके तु राज्यलाभो भवेद्ध्रुवम् ॥ | "The 10th lord in the lagna sign, the lagna lord in the 10th: in the ripening of their periods, surely gain of rulership." |
| BPHS 48.18b-20a † (4679-4682) | त्रिषडायगतानां च त्रिषडायाधिपैर्युजाम् । शुभानामपि खेटानां दशा पापफलप्रदा ॥ … रन्ध्रस्थानगतानां च दशानिष्टफलप्रदा । (e-text `युजम्` **[uncertain]**) | "Of planets in the 3rd, 6th and 11th, or joined with their lords, even of benefics, the period gives evil results; … and of those in the 8th, the period gives unwanted results." The *māraka* clause (48.19b) is **not used** |
| BPHS 70.1 † (7597-7599) | आत्मस्वभावशक्तिश्च पितृचिन्ता रवेः फलम् । मनोबुद्धिप्रसादश्च मातृचिन्ता मृगाङ्कतः ॥ | "Self, nature, strength and thought of the father are the Sun's result; mind, intellect, clarity and thought of the mother from the Moon." |
| BPHS 70.2b † (7601) | वाणिज्यकर्म वृत्तिश्च सुहृदं च बुधेन तु ॥ | "Trade, work, livelihood and friends, by Mercury." |
| BPHS 70.3a † (7602) | गुरुणा देहपुष्टिञ्च विद्या पुत्रार्थसम्पदः । (`देहपुष्टिञ्च` read देहपुष्टिश्च **[uncertain]**) | "By Jupiter, nourishment of the body, learning, sons, wealth and prosperity." Ch. 70 is the aṣṭakavarga chapter; it is cited only for what each graha signifies, as M3b already cites 70.3 for Venus |
| BPHS 32.35-36 | see `research-M6a-verses.md` §2.1 | The 11th, 3rd, 8th, 6th, 2nd and 12th are "cruel"; a house joined with them suffers loss |

### 10.2 Activation and direction

**Activation.** A period lord (MD or AD) activates a domain when it owns or occupies one of the domain's houses (BPHS 48.1 for occupants; 48.2-48.7 for lords), or is the domain's kāraka. One timing rule per role:

| Domain | Lord or occupant rule | Kāraka rule | Lord verse |
|---|---|---|---|
| career | `career.bhava.dasha-of-10th-lord-or-occupant@1` | `career.karaka.dasha-of-karaka@1`: Sun, Mercury, Jupiter, Saturn (PD 15.17; BPHS 32.34 and 70.2b for Mercury) | 48.6b |
| wealth | `wealth.bhava.dasha-of-2nd-lord-or-occupant@1`, `wealth.bhava.dasha-of-11th-lord-or-occupant@1` | `wealth.karaka.dasha-of-jupiter@1` (32.34, 70.3a) | 48.7a (11th only, as caution); the 2nd lord rests on 48.1 alone, because 48.2b is not used |
| health | `health.bhava.dasha-of-lagna-lord-or-occupant@1` | `health.karaka.dasha-of-sun@1` (32.34, 70.1) | 48.2a |
| children | `children.bhava.dasha-of-5th-lord-or-occupant@1` | `children.karaka.dasha-of-jupiter@1` (32.34, 70.3a) | 48.4a (*putrajaṃ sukham*) |
| education | `education.bhava.dasha-of-5th-lord-or-occupant@1` | `education.karaka.dasha-of-karaka@1`: Jupiter (3.13, 70.3a), Mercury (PD 15.15) | 48.4a (*vidyāpti*) |

**Direction.** Computed per period lord with the marriage leans unchanged (functional nature; natal house: kendra or trikoṇa +, houses 2, 3, 6, 8, 11, 12 −; company of a 3rd/6th/11th lord −; lacking strength −; *śubhānām api*, 48.19), then any + with any − gives mixed. Three changes, all **editorial**:
1. **Own houses.** A period lord whose natal house is one of the domain's own houses has a house lean of 0, not −. This matters only for wealth: 13.1b, 13.4 and 22.2 call the 2nd lord in the 2nd or 11th and the 11th lord in the 11th good for wealth, while 32.35-36 and 48.18b class the 2nd and 11th as cruel. The tables follow ch. 13 and 22 and do not let 32.35-36 cancel them (OQ-DT-10).
2. **Malefic occupant.** The marriage lean "a natural malefic other than the nodes in the 7th: −" applies only where the domain's bhava input has a malefic-occupant rule: wealth (2nd, 13.2b) and health (1st, 12.3). Career's 21.18 is a two-house combination and is not a lean.
3. **Career only.** The 10th lord joined by the 5th or 9th lord: + (48.9). The 10th lord in the lagna, or the lagna lord in the 10th: + for both (48.17b-18a). The Venus-in-the-11th exception (60.1) stays marriage-only.

**Several kārakas.** A kāraka's period activates the domain as one role among the others (§10.3). With four career kārakas, four of the nine period lords activate career whatever the chart, so a line whose lord is only a kāraka (it neither owns nor occupies a domain house) is labelled "kāraka period only", as §2.4 ranks the kāraka below the house and its lord (OQ-DT-12).

**Cautions,** carried as `caution` like 48.5's *strīpīḍā*: the 11th lord's wealth line carries "gains may meet obstruction" (48.7a). No other caution is defined.

### 10.3 Two houses

A period lord that holds several roles in one domain gets **one** line listing every role, e.g. "Jupiter: lord of the 2nd and the 11th; kāraka" for Aquarius. Roles do not add up: the direction is computed once, from the leans above. A lord of one house that occupies the other is listed once with both roles ("Mercury: lord of the 11th, in the 2nd"). The education 4th lord does not activate (48.3b is house and land, §15.5), so education timing is single-house in practice; wealth is the two-house case.


## 11. DRAFT table: career (`career@0.1.0-draft`)

The house is the 10th. BPHS 11.11 gives it rulership, *ākāśavṛtti* (livelihood) and honour; its father, living abroad and debt are **not used**. BPHS is primary for the house and its lord. The kāraka family is **Sun, Mercury, Jupiter, Saturn**, per Phaladīpikā 15.17 (10th: *jīva-bhānu-jña-mandāḥ*); BPHS 32.34 names Mercury alone for the 10th and so agrees on Mercury; 70.2b gives Mercury "trade, work, livelihood". The four are combined by §2.4 and rank below B and L in the rows. The D10 is the varga input. BPHS 7.3 says only *daśāṃśe mahat phalam*, "in the D10, the great result"; reading it for career is an **interpretation**, and the report labels it so. Frames: lagna, Moon, D10.

### 11.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.11 | राज्यं चाकाशवृत्तिं च मानं चैव पितुस्तथा । प्रवासस्य ऋणस्यापि व्योमस्थानान्निरीक्षणम् ॥ (e-text `चाकाशंवृत्तिं` **[uncertain]**) | "Rulership, livelihood [uncertain: *ākāśavṛtti*] and honour, likewise of the father, of living abroad and of debt: examination from the 10th." |
| BPHS 11.14-16 | (see §6.1) | A house prospers when joined or aspected by benefics; its results are destroyed when its lord is afflicted |
| BPHS 21.2 | सबले कर्मभावेशे स्वोच्चे स्वांशे स्वराशिगे । जातस्तातसुखेनाढ्यो यशस्वी शुभकर्मकृत् ॥ | "When the 10th lord is strong, in exaltation, own aṃśa or own sign, the native is rich in happiness from the father, famous, a doer of good works." |
| BPHS 21.3a | कर्माधिपो बलोनश्चेत् कर्मवैकल्यमादिशेत् । | "If the 10th lord lacks strength, declare deficiency in work." |
| BPHS 21.4 | कर्मेशे शुभसंयुक्ते शुभस्थानगते तथा । राजद्वारे च वाणिज्ये सदा लाभोऽन्यथान्यथा ॥ | "When the 10th lord is joined with benefics and placed in a good house, there is always gain at the royal court and in trade; otherwise, otherwise." |
| BPHS 21.9 | लाभेशे कर्मराशिस्थे कर्मेशे लग्नसंयुते । तावुभौ केन्द्रगौ वापि सुखजीवनभाग् भवेत् ॥ | "The 11th lord in the 10th and the 10th lord in the lagna, or both in kendras: a share in a comfortable livelihood." |
| BPHS 21.14 | केन्द्रत्रिकोणगे कर्मनाथे स्वोच्चसमाश्रिते । गुरुणा सहिते दृष्टे स कर्मसहितो भवेत् ॥ | "The 10th lord in a kendra or trikoṇa, in exaltation, joined or aspected by Jupiter: he is endowed with work." |
| BPHS 21.18 | कर्मेशे नीचराशिस्थे कर्मस्थे पापखेचरे । कर्मभात्कर्मगे पापे कर्मवैकल्यमादिशेत् ॥ | "The 10th lord in debilitation, a malefic in the 10th, a malefic in the 10th from the 10th: declare deficiency in work." |
| BPHS 21.22 | इति कर्मफलं प्रोक्तं सङ्क्षेपेण द्विजोत्तम । लग्नकर्मेशसम्बन्धादूह्यमन्यदपि स्वयम् ॥ | "Thus the results of the 10th, told briefly; infer the rest yourself from the relation of the lagna lord and the 10th lord." |
| BPHS 24.109-120 | `research-M6a-verses.md` §1.3 | The 10th lord in each house: good in the 1st, 2nd, 3rd, 4th, 5th, 7th, 9th, 10th and 11th (24.109-113, 115, 117-119); poor in the 6th, 8th and 12th (24.114, 116, 120). Not used: "sickly in childhood" (24.109), "long-lived" (24.116) |
| BPHS 32.34 | (see §6.1) | Mercury is the 10th-house kāraka |
| BPHS 70.2b | (see §10.1) | Mercury signifies trade, work and livelihood |
| PD 15.17 (draft; our reading) | द्युमणिरमन्त्री भूसुतः सोमसौम्यौ गुरुरिनतनयारौ भार्गवो भानुपुत्रः । दिनकरेज्यौ जीवभानुज्ञमन्दाः सुरगुरुरिनसूनुः कारकाः स्युर्विलग्नात् ॥ Our emendations, **[uncertain]**: `dvijejau` read इज्यौ; `syuvilagnAt` read स्युर्विलग्नात्; `saumasaumyau` read सोमसौम्यौ; the split of `dyumaNiramantrI` (द्युमणिः, then मन्त्री) is unclear | "The Sun; Jupiter (the minister); Mars; the Moon and Mercury; Jupiter; Saturn and Mars; Venus; Saturn; the Sun and Jupiter; **Jupiter, the Sun, Mercury and Saturn**; Jupiter; Saturn: these are the kārakas [of the houses] from the lagna." The 10th entry is used. Source terms: `sources.md` §1.2 |
| BPHS 6.13 | दशमांशाः स्वतश्चौजे युग्मे तन्नवमात् स्मृताः । … (e-text `युग्म` **[uncertain]**) | "The daśāṃśas in an odd sign are counted from the sign itself; in an even sign, from the 9th from it." The D10 rule, 3° parts |
| BPHS 7.3 | नवमांशे कलत्राणां दशमांशे महत्फलम् । … | "In the navāṃśa, of wives; in the daśāṃśa, the great result." |

### 11.2 Inputs

Frames: L = lagna, M = Moon, D10. 10L = the 10th lord, LL = the lagna lord, κ = one career kāraka. Base facts are in D1 unless named.

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B | `career.bhava.benefic-in-10th@1` | bhava | placement | supports | L, M, D10 | the benefic | 11.14 |
| B | `career.bhava.benefic-aspects-10th@1` | bhava | aspect | supports | L, M, D10 | the benefic | 11.14 |
| B | `career.bhava.malefics-in-10th-and-7th@1` | bhava | placement | afflicts | L, M, D10 | the malefics in the 10th and in the 7th | 21.18b; both clauses are needed. Its debilitation clause belongs to L |
| L | `career.bhavesh.10th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 10L | 21.2, 21.14 |
| L | `career.bhavesh.10th-lord-debilitated-or-enemy@1` | bhavesh | dignity | afflicts | L, M | 10L | 21.18a; 21.3a, with the enemy sign as the pre-M5 proxy for *balona* (OQ-DT-5) |
| L | `career.bhavesh.10th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 10L, Sun | 21.3a; the §2 encoding |
| L | `career.bhavesh.10th-lord-in-good-house@1` | bhavesh | placement | supports | L, M | 10L | 24.109-113, 115, 117-119; 21.14 |
| L | `career.bhavesh.10th-lord-in-dusthana@1` | bhavesh | placement | afflicts | L, M | 10L | 24.114, 116, 120; 21.4 *anyathā* |
| L | `career.bhavesh.10th-lord-with-benefic@1` | bhavesh | placement | supports | L, M | 10L, the benefic | 21.4; 21.14 (Jupiter) |
| L | `career.bhavesh.10th-lord-with-malefic@1` | bhavesh | placement | afflicts | L, M | 10L, the malefic | 21.4 *anyathā* |
| L | `career.bhavesh.10th-lord-related-to-lagna-lord@1` | bhavesh | placement | supports | L | 10L, LL | 21.22, 21.9, 48.17b-18a. "Related" means the 10th lord in the lagna, the lagna lord in the 10th, the two in one sign, or the two exchanging signs (editorial reading of *sambandha*). It does not fire when one graha holds both lordships (Virgo: Mercury; Pisces: Jupiter) |
| K (per κ) | `career.karaka.dignified@1` | karaka | dignity | supports | L, M | κ | PD 15.17; 32.34 and 70.2b for Mercury |
| K (per κ) | `career.karaka.debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | κ | 11.15-16, read as *pīḍita* (editorial) |
| K (per κ) | `career.karaka.combust@1` | karaka | exception | afflicts | L, M | κ, Sun | the §2 encoding; not for the Sun (OQ-DT-11 for Mercury) |
| K (per κ) | `career.karaka.with-benefic@1` | karaka | placement | supports | L, M | κ, the benefic | 11.14 |
| K (per κ) | `career.karaka.with-malefic@1` | karaka | placement | afflicts | L, M | κ, the malefic | 11.15-16; BJ 2.5b (Mercury joined with malefics counts as one) |
| N | D10 combined verdict | all | | | D10 | the grahas in D10 | 6.13, 7.3: the 10th of D10 (the B rules), its lord's D10 dignity, each kāraka's D10 dignity (§2.4); §3.3 and §3.4 apply |

K is combined from the four per-kāraka verdicts by §2.4. The D10 lagna crosses a 3° part in about 12 minutes, so N is often `time-sensitive` (plan §7; OQ-DT-12).

### 11.3 Rows (first match fires)

Kāraka rule (§2.4): no row below fires on K alone or against B and L. K appears only as a confirmation (CAR-04, CAR-05) or as a range that lets a row fire when K is silent or mixed (CAR-02, CAR-03); a K that contradicts B and L sends the chart to CAR-99, never to the opposite state.

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| CAR-00 | lagna frame unavailable | insufficient | The 10th is counted from the lagna (11.11) |
| CAR-01 | any of B, L, K, N is `insufficient` | insufficient | plan §6.4; every later row reads all four |
| CAR-02 | B = L = favourable **and** K ∈ {favourable, mixed, n/a} **and** N ∈ {favourable, mixed, n/a} | favourable | 11.14-15 (benefics on the 10th), 21.2 and 21.14 (10th lord dignified and well placed), 21.4 (with benefics). House and lord decide; K may confirm or be silent or mixed, and a challenging K blocks the row (→ CAR-99) but cannot turn it. The D10 must not contradict |
| CAR-03 | B = L = challenging **and** K ∈ {challenging, mixed, n/a} **and** N ∈ {challenging, mixed, n/a} | challenging | Mirror of CAR-02. 21.3a and 21.18 (deficiency in work), 11.15-16. A favourable K blocks it (→ CAR-99). Worded as "work may meet obstacles" |
| CAR-04 | one of {B, L} = favourable, the other n/a, **and** at least one of {K, N} = favourable, **and** neither K nor N is challenging or mixed | favourable | 11.14-15, 21.4. **Editorial**: the silent house input is not counted against; K or the D10 confirms a house finding, never stands in for it |
| CAR-05 | one of {B, L} = challenging, the other n/a, **and** at least one of {K, N} = challenging, **and** neither K nor N is favourable or mixed | challenging | Mirror of CAR-04. 21.3a, 21.18 |
| CAR-97 | B, L, N all `n/a` | no-indication | §1.1 and §2.4: K alone does not decide; its findings are shown |
| CAR-98 | none of B, L, K, N is challenging or mixed, at least one is favourable | leans-favourable | §1.1. After CAR-97, one of B, L, N is non-n/a here, so this never fires on K alone |
| CAR-98c | none of B, L, K, N is favourable or mixed, at least one is challenging | leans-challenging | Mirror of CAR-98 |
| CAR-99 | otherwise | mixed | plan §6.4. Includes every case where K contradicts B and L |

### 11.4 Worked example C1: one graha as lagna lord, 10th lord and kāraka (schematic)

**Chart.** Virgo lagna; the 10th is Gemini, its lord Mercury.
- Mercury at 25° Gemini: own sign, in the 10th. The Sun at 15° Cancer (house 11, no dignity match), so Mercury is 20° from the Sun and not combust.
- Jupiter in Sagittarius (house 4, own sign) aspects Gemini by its 7th aspect.
- Saturn in Leo (house 12, an enemy's sign).
- Moon in Virgo, so the Moon frame merges into the lagna frame (§3.1).
- In D10, the lord of the D10 10th is in its own sign, and nothing else fires.

| Family | Matches (rung) | Verdict |
|---|---|---|
| B | Jupiter aspects the 10th: supports (aspect). Mercury, a benefic, in the 10th: supports (placement) | **favourable** |
| L (Mercury) | own sign: supports (dignity, 21.2); in the 10th: supports (placement, 24.118); related to the lagna lord: does not fire (same graha) | **favourable** |
| K: Mercury | own sign: base facts overlap L, moved to `countedUnder` (§2.2, §2.4 item 3) | n/a |
| K: Sun | no match | n/a |
| K: Jupiter | own sign: supports (dignity) | favourable |
| K: Saturn | enemy sign: afflicts (dignity) | challenging |
| → K | §2.4: one favourable and one challenging | **mixed** |
| N | D10 10th lord in its own sign: supports | **favourable** |

**Row fired: CAR-02 → favourable.** House and lord agree; K is mixed, which CAR-02 allows, so Saturn's condition is shown but neither blocks nor outvotes the 10th and its lord. Without §2.2, Mercury's own sign would also have counted as a kāraka finding.

### 11.5 Period lines

- The 10th lord: 48.6b (honour in the king's assembly). Leans as §10.2, with 48.9 and 48.17b-18a.
- Occupants of the 10th: 48.1.
- The four kārakas: PD 15.17; 32.34 and 70.2b for Mercury. A lord that is only a kāraka is labelled "kāraka period only" (§10.2).

### 11.6 Choices and open questions

- Kārakas: PD 15.17's four, owner decision. BPHS 32.34 (Mercury alone) agrees on Mercury and is cited for it. BPHS remains primary for the house and lord rules.
- The D10 is labelled an interpretation of 7.3.
- Not used: PD 5.1-8 (livelihood from the navāṃśa of the 10th lord, and occupation lists; only PD 15.15 and 15.17 are cited, `sources.md` §1.2, and naming occupations is out of scope); 21.16 (*karmāṃśa* unclear); 21.5 and 21.6 (moral judgments).
- "Good house" in 21.4 is read from ch. 24's per-house verses, so the 2nd, 3rd and 11th count as good here, although 32.35-36 calls them cruel. Editorial: the specific verses win.
- Mercury is often within combustion range, so its kāraka slot may often be challenging (OQ-DT-11).

## 12. DRAFT table: wealth (`wealth@0.1.0-draft`)

Two houses: the 2nd (BPHS 11.3: wealth, grain, metals, gems; its family is not used here, and *mṛtyujāla* is **not used**) and the 11th (11.12: income, growth, gain). The kāraka is **Jupiter** (32.34 for both houses; 70.3a *artha*). Frames: lagna, Moon. There is **no varga input**: BPHS 7.1 assigns wealth to the horā (D2), but the horā has only two signs and no located verse says how to judge it (OQ-DT-14). §2.3 applies throughout.

Disagreements recorded:
- **BPHS 41.16** makes the **5th and 9th lords** (and grahas joined with them) the wealth-givers. It is not used here: ch. 13 and ch. 22 judge the 2nd and 11th directly, and 41.16's daśā clause is excluded. Its natal half may become a yoga input later, with the 41.2-15 yogas (OQ-DT-14).
- **BPHS 32.35-36** lists the 2nd and 11th among the cruel houses whose company harms another house. The table never claims that a 2nd or 11th link helps **another** house. Inside this domain the two are the houses being judged, and their mutual link rests on 13.4, 22.9, 24.23 and 24.122.

### 12.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.3 | धनधान्यं कुटुम्बांश्च मृत्युजालममित्रकम् । धातुरत्नादिकं सर्वं धनस्थानान्निरीक्षयेत् ॥ | "Wealth and grain, family, the net of death [uncertain], the unfriendly [uncertain], metals, gems and the like: examine all from the 2nd." Wealth clauses only |
| BPHS 11.12 | नानावस्तुभवस्यापि पुत्रजायादिकस्य च । आयं वृद्धिं पशूनां च भवस्थानान्निरीक्षणम् ॥ | "Of the arising of various things, of son, wife and the like, income, growth, and of cattle: examination from the 11th." |
| BPHS 11.14-16 | (see §6.1) | General house rule |
| BPHS 13.1-2 | धनभावफलं वच्मि शृणु त्वं द्विजसत्तम । धनेशो धनभावस्थः केन्द्रकोणगतोऽपि वा ॥ धनवृद्धिकरो ज्ञेयस्त्रिकस्थो धनहानिकृत् । धनदश्च धने सौम्यः पापो धनविनाशकृत् ॥ | "I tell the results of the 2nd; listen, best of the twice-born. The 2nd lord in the 2nd, or in a kendra or koṇa, is known to increase wealth; in a trika it causes loss of wealth. A benefic in the 2nd gives wealth; a malefic destroys wealth." |
| BPHS 13.4 | धनेशे लाभभावस्थे लाभेशे वा धनं गते । तावुभौ केन्द्रकोणस्थौ धनवान् स नरो भवेत् ॥ | "The 2nd lord in the 11th, or the 11th lord in the 2nd, [or] both in kendras or koṇas [uncertain: alternative or added condition]: that man is wealthy." Read as alternatives (editorial) |
| BPHS 13.5 | धनेशे केन्द्रराशिस्थे लाभेशे तत्त्रिकोणगे । गुरुशुक्रयुते दृष्टे धनलाभमुदीरयेत् ॥ | "The 2nd lord in a kendra, the 11th lord in a trikoṇa from it [uncertain: from what], joined or aspected by Jupiter and Venus: declare gain of wealth." Cited for the benefic-association rule only |
| BPHS 13.6 | धनेशो रिपुभावस्थो लाभेशस्तद्गतो यदि । धनायौ पापयुक्तौ वा दृष्टौ निर्धन एव सः ॥ | "If the 2nd lord is in the 6th and the 11th lord there too, or the 2nd and 11th joined or aspected by malefics: he is poor." Softened to "financial strain" |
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
| L2 | `wealth.bhavesh.2nd-lord-with-benefic@1` | bhavesh | placement | supports | L, M | 2L, the benefic | 13.5 |
| L2 | `wealth.bhavesh.2nd-lord-with-malefic@1` | bhavesh | placement | afflicts | L, M | 2L, the malefic | 13.6b, softened |
| B11 | `wealth.bhava.benefic-in-11th@1` | bhava | placement | supports | L, M | the benefic | 11.14 |
| B11 | `wealth.bhava.benefic-aspects-11th@1` | bhava | aspect | supports | L, M | the benefic | 11.14 |
| L11 | `wealth.bhavesh.11th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 11L | 22.2b (exalted); own sign by analogy with 13.10 (editorial) |
| L11 | `wealth.bhavesh.11th-lord-debilitated-or-enemy@1` | bhavesh | dignity | afflicts | L, M | 11L | 22.11 (*nīcabhe*); the enemy sign as the pre-M5 proxy (editorial) |
| L11 | `wealth.bhavesh.11th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 11L, Sun | 22.11 (*aste*) |
| L11 | `wealth.bhavesh.11th-lord-in-11th-kendra-or-trikona@1` | bhavesh | placement | supports | L, M | 11L | 22.2a, 24.121, 24.131 |
| L11 | `wealth.bhavesh.11th-lord-in-2nd@1` | bhavesh | placement | supports | L, M | 11L | 13.4, 22.9, 24.122 |
| L11 | `wealth.bhavesh.11th-lord-in-trika-with-malefic@1` | bhavesh | placement | afflicts | L, M | 11L, the malefic | 22.11, softened |
| K | `wealth.karaka.jupiter-dignified@1` | karaka | dignity | supports | L, M | Jupiter | 32.34, 70.3a |
| K | `wealth.karaka.jupiter-debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | Jupiter | 11.15-16 (editorial) |
| K | `wealth.karaka.jupiter-combust@1` | karaka | exception | afflicts | L, M | Jupiter, Sun | the §2 encoding |

Vargottama ids as §2.3(c). **Asymmetry (editorial):** B11 has no afflicting rule, because no located verse says a malefic in the 11th harms gains (21.5 is a moral judgment and is not used). So B11 is only ever favourable, `n/a` or insufficient. The 11th lord in a trika **without** a malefic has no rule (22.11 needs the malefic; 24.126 is not used).

### 12.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| WLT-00 | lagna frame unavailable | insufficient | The 2nd and 11th are counted from the lagna (11.3, 11.12) |
| WLT-01 | any of B2, L2, B11, L11, K is `insufficient` | insufficient | plan §6.4 |
| WLT-02 | L2 = L11 = favourable **and** B2 ∈ {favourable, n/a} **and** B11 ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} | favourable | Both lords well disposed: 13.1b, 13.4, 13.10, 22.2; the houses not afflicted (13.2b). The ch. 13 and 22 rules are lord-led, so the lords decide here, not the occupants |
| WLT-03 | L2 = L11 = challenging **and** B2 ∈ {challenging, n/a} **and** B11 = n/a **and** K ∈ {challenging, mixed, n/a} | challenging | Mirror of WLT-02. 13.2a, 13.6 and 22.11, softened. B11 must be n/a because it cannot be challenging (asymmetry above), so a favourable B11 blocks the row |
| WLT-04 | one of {L2, L11} = favourable, the other n/a, **and** at least one of {B2, B11, K} = favourable, **and** none of B2, B11, K is challenging or mixed | favourable | 13.1-2, 22.2. **Editorial**: the silent lord is not counted against (it is n/a in the §2.3(a) cases, Leo and Aquarius), but a second family must agree |
| WLT-05 | one of {L2, L11} = challenging, the other n/a, **and** at least one of {B2, K} = challenging, **and** B11 = n/a, **and** neither B2 nor K is favourable or mixed | challenging | Mirror of WLT-04. B11 cannot confirm a challenge (asymmetry), so it must be silent |
| WLT-97 | B2, L2, B11, L11, K all `n/a` | no-indication | §1.1 |
| WLT-98 | none of the five is challenging or mixed, at least one is favourable | leans-favourable | §1.1 |
| WLT-98c | none of the five is favourable or mixed, at least one is challenging | leans-challenging | Mirror of WLT-98 |
| WLT-99 | otherwise | mixed | plan §6.4 |

### 12.4 Worked example W1: Jupiter in three roles (schematic)

**Chart.** Aquarius lagna: the 2nd is Pisces and the 11th Sagittarius, both ruled by Jupiter, which is also the kāraka.
- Jupiter at 28° Pisces (own sign, in the 2nd). The last navāṃśa of a dual sign is the sign itself, so Jupiter is vargottama (BJ 1.14a).
- Venus at 20° Pisces (exalted, in the 2nd). The Sun in Aquarius, far enough that neither is combust.
- Nothing in Sagittarius, and no benefic aspects it.
- Moon in Aquarius, so the Moon frame merges (§3.1).

| Input | Matches (rung) | Verdict |
|---|---|---|
| B2 | Venus, a benefic, in the 2nd: supports (placement, 13.2b). Jupiter in the 2nd: it is the 2nd lord in its own house, so moved to `countedUnder` (§2.3(b)) | **favourable** |
| L2 (Jupiter) | own sign: supports (dignity, 13.10); in the 2nd: supports (placement, 13.1b); with Venus: supports (placement, 13.5); `wealth.bhavesh.2nd-lord-vargottama@1`: supports (dignity, §2.3(c)) | **favourable** |
| L11 (Jupiter) | every match overlaps L2: `countedUnder` (§2.3(a)) | **n/a** |
| B11 | none | **n/a** |
| K (Jupiter) | every match overlaps L2: `countedUnder` (§2.2) | **n/a** |

**Row fired.** WLT-02 needs L11 favourable: no. WLT-03: no. **WLT-04 → favourable** (L2 favourable, L11 silent, B2 agrees). Without §2.3, Jupiter's own sign would count three times and its vargottama twice, and WLT-02 would fire on one graha's condition.

### 12.5 Period lines

- The 2nd lord: 48.1 only (48.2b, *kleśa* or fear of death, is not used).
- The 11th lord: 48.1, with the caution "gains may meet obstruction" (48.7a).
- Occupants of the 2nd and 11th: 48.1. Jupiter: 32.34, 70.3a.
- Placement in the 2nd or 11th is a 0 house lean, not − (§10.2 change 1; OQ-DT-10). A malefic in the 2nd is a − lean (13.2b).

### 12.6 Choices and open questions

- The lords lead the rows (WLT-02 to WLT-05) because the ch. 13 and ch. 22 verses are mostly about the lords; occupants confirm or block.
- 13.4's *tāv ubhau* is read as an alternative, not an added condition (editorial).
- Not used: 13.7, 13.8 (stigmatising), 13.12-13 (eyes, disease), 22.4-8 (sums and ages), 24.18 (body part), 41.2-17 (yogas, for later), D2.
- 41.16 and 32.35-36 as recorded above.

## 13. DRAFT table: health (`health@0.1.0-draft`)

One house: the 1st (BPHS 11.2: *kāya*, the body, with *sukha* and *duḥkha*). The kāraka is **the Sun** (32.34 for the 1st; 70.1† *śakti*, strength, read as bodily vigour [uncertain]). Frames: lagna, Moon; the yoga input in the lagna frame only. No varga input.

**Scope (binding).** Tendencies only, worded as "bodily ease" or "needs care". No disease names, body parts, death, longevity or the 8th house; the `research-M6a-verses.md` §8 list is binding. The 6th house and lord are used only inside the 17.13b-14a yoga; Mars and Jupiter's 70.3a *dehapuṣṭi* are **not used** (OQ-DT-15).

**How health differs from personality (§6).** Both judge the 1st, so health reuses the personality inputs **by reference** and does not restate them. The differences:
1. B reuses `personality.bhava.benefic-in-1st@1` only for 12.4b's health clause, and adds `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@1` for 12.3. `personality.bhava.malefic-in-1st@1` is **not** reused: it cites 12.4a (looks) and does not test 12.3's *śubhadṛṣṭivihīne*. Where both this rule and `personality.bhava.malefic-aspects-1st-without-benefic@1` match the same malefic, the base fact is counted once (§2.1).
2. L reuses the six `personality.bhavesh.*` rules and adds one aspect rule (12.6). `personality.yoga.*` (12.5, longevity) is excluded.
3. K is the Sun alone; personality's K does not carry over.
4. Y is new: two health yogas from 12.2b and 17.13b-14a.
5. The rows put Y and L first (HLT-02), where personality puts B and L first. So a chart can read PER-02 and HLT-98 (example H1).

### 13.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.2 | (see §6.1) | The 1st: the body and its ease |
| BPHS 12.2 | लग्नपोऽस्तङ्गतो नीचे शत्रुभे रोगकृद् भवेत् । शुभाः केन्द्रत्रिकोणस्थाः सर्वरोगहराः स्मृताः ॥ | "The lagna lord combust, debilitated or in an enemy's sign causes illness; benefics in kendras and trikoṇas are held to remove all illness." 12.2a backs the reused L rules for health; 12.2b is Y. Softened to "needs care" and "bodily ease" |
| BPHS 12.3 | लग्ने चन्द्रेऽथवा क्रूरग्रहैर्दृष्टेऽथवा युते । शुभदृष्टिविहीने च जन्तोर्देहसुखं न हि ॥ | "The lagna or the Moon aspected or joined by cruel grahas, with no benefic aspect: the being has no bodily ease." |
| BPHS 12.4b | (see §6.1) | A benefic in the lagna: health clause only |
| BPHS 12.6 | लग्नेशे चरराशिस्थे शुभग्रहनिरीक्षिते । कीर्तिश्रीमान् महाभोगी देहसौख्यसमन्वितः ॥ | "The lagna lord in a movable sign aspected by benefics: famous, prosperous, a great enjoyer, with bodily ease." Only the last clause is used |
| BPHS 17.13b-14a | रोगस्थानगते पापे तदीशे पापसंयुते । राहुणा संयुते मन्दे सर्वदा रोगसंयुतः ॥ | "A malefic in the 6th, its lord with a malefic, Saturn with Rahu: always afflicted with illness." Softened; "always" not used. The 6th enters only through this yoga |
| BPHS 32.34, 70.1† | (see §6.1, §10.1) | The Sun: kāraka of the 1st; 70.1 gives the Sun's result as self, nature and strength. No located verse makes the Sun the kāraka of health as such; the choice rests on 32.34 (editorial) |

### 13.2 Inputs

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B | `personality.bhava.benefic-in-1st@1` | bhava | placement | supports | L, M | the benefic | 12.4b (health clause) |
| B | `personality.bhava.benefic-aspects-1st@1` | bhava | aspect | supports | L, M | the benefic | 11.14 |
| B | `personality.bhava.malefic-aspects-1st-without-benefic@1` | bhava | aspect | afflicts | L, M | the malefic | 11.15 |
| B | `health.bhava.malefic-joins-or-aspects-1st-without-benefic-aspect@1` | bhava | placement | afflicts | L, M | the malefic | 12.3 (*lagne candre 'thavā*: the Moon frame is the verse's own) |
| L | the six `personality.bhavesh.*` rules of §6.2 | bhavesh | as §6.2 | as §6.2 | L, M | lagna lord | as §6.2 |
| L | `health.bhavesh.lagna-lord-movable-benefic-aspect@1` | bhavesh | aspect | supports | L, M | lagna lord, the benefic | 12.6 (editorial reading) |
| K | `health.karaka.sun-dignified@1` | karaka | dignity | supports | L, M | Sun | 32.34, 70.1 |
| K | `health.karaka.sun-debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | Sun | 11.15-16 (editorial) |
| Y | `health.yoga.benefics-in-kendra-trikona@1` | yoga | placement | supports | L | Jupiter, Venus, Mercury when benefic | 12.2b |
| Y | `health.yoga.malefic-6th-lord-saturn-rahu@1` | yoga | placement | afflicts | L | the malefic, 6th lord, Saturn, Rahu | 17.13b-14a |

- Y benefics: **every one** of Jupiter, Venus and Mercury (when benefic, §5.2) must be in a kendra or trikoṇa from the lagna; the Moon is excluded (editorial: its benefic status varies with the phase, and 12.2b does not name it). The strict "all" reading is OQ-DT-15.
- Y 17.13b-14a needs all three parts: a malefic in the 6th, the 6th lord joined with a malefic, and Saturn joined with Rahu.
- There is no combust rule for the Sun as kāraka.
- Reused rules keep their personality ids, so a rule that fires in both domains shows once per domain, as §2 allows (no cross-domain de-duplication).

### 13.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| HLT-00 | lagna frame unavailable | insufficient | 11.2 |
| HLT-01 | any of B, L, K, Y is `insufficient` | insufficient | plan §6.4 |
| HLT-02 | Y = L = favourable **and** B ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} | favourable | 12.2b with a well-placed lagna lord (11.14); 12.4b agrees or is silent |
| HLT-03 | Y = L = challenging **and** B ∈ {challenging, n/a} **and** K ∈ {challenging, mixed, n/a} | challenging, worded "needs care" | Mirror of HLT-02: 17.13b-14a with an afflicted lagna lord (11.15-16); 12.3 agrees or is silent |
| HLT-97 | B, L, K, Y all `n/a` | no-indication | §1.1 |
| HLT-98 | none challenging or mixed, at least one favourable | leans-favourable | §1.1 |
| HLT-98c | none favourable or mixed, at least one challenging | leans-challenging, worded "may need care" | Mirror of HLT-98 |
| HLT-99 | otherwise | mixed | plan §6.4 |

**Asymmetry (editorial).** There is no row with B and L alone, as PER-02 has: B and L are the personality evidence, and a health reading resting only on them would duplicate §6. Y is what makes the reading a health one.

### 13.4 Worked example H1 (schematic)

**Chart.** Sagittarius lagna. Jupiter in Sagittarius (1st, own sign). Venus and Mercury together at 25° Pisces (the 4th; Venus exalted; Mercury debilitated, but benefic since it is with Venus, §5.2). Sun at 10° Aries (exalted, 5th). Moon in Leo (9th). Saturn in Gemini (7th).

| Input | Lagna frame | Moon frame (Leo) | Verdict |
|---|---|---|---|
| B | Jupiter, a benefic, in the 1st: supports (placement). §2.3(b) does not apply to a one-house table (OQ-DT-9), so Jupiter also counts under L, as in §6 | Jupiter in the 5th from Leo: no B match | **favourable** |
| L (Jupiter) | own sign (dignity), in a kendra (placement) | 5th from Leo, a trikoṇa | **favourable** |
| K (Sun) | exalted: supports | same | **favourable** |
| Y | Jupiter 1st, Venus and Mercury 4th, all kendras: supports | (lagna frame only) | **favourable** |

**Row fired.** HLT-02 → **favourable**, "bodily ease". *Contrast:* move Venus to Aquarius (3rd). Y benefics fails (Venus not in a kendra or trikoṇa); Y is n/a. HLT-02 fails, HLT-98 fires (leans-favourable), while PER-02 still fires for personality. This is the intended difference.

### 13.5 Period lines

The lagna lord (48.2a), occupants of the 1st (48.1), and the Sun (32.34, 70.1†). The 6th lord's period (48.4b) is not activated (OQ-DT-15). A malefic in the 1st is a − lean (12.3). Wording: "a period to look after bodily ease", never a disease or a danger.

### 13.6 Choices and open questions

- 12.2b and 17.13b-14a are both "all parts" yogas; a partial match does not count (editorial).
- Not used: 12.5, 12.7-12.12 (longevity, body, appearance), 17.x beyond 13b-14a (disease names), 24.61, 24.126 (illness and enemies through other lords), the 8th house, the 6th house.
- Y in the Moon frame, the Moon in 12.2b and the strict "all" reading are OQ-DT-15.

## 14. DRAFT table: children (`children@0.1.0-draft`)

One house: the 5th (BPHS 11.6, *putra*; 32.33). The kāraka is **Jupiter only** (32.23, the 5th from Jupiter for the son; 32.34, Jupiter as the 5th's kāraka). The varga N is the **D7** (7.2; rule 6.10). Frames: lagna, Moon, D7.

**Scope (binding).** No child death, childlessness, sex of child, number of children or ages. The `research-M6a-verses.md` §8 list is binding (16.2b, 16.3-6, 16.9-11, 16.13-15, 16.17-32, 24.53b, 24.54, 24.60 are not used). *Putra* is read as "children" (OQ-DT-17). The challenging state is worded only as **delay or effort**: "children's matters may come with delay or need effort" (16.8 *kaṣṭāt*).

**Disagreements recorded, not used:**
- **BPHS 32.20** gives **Saturn** for the son (*putraḥ śanaiścarāt*). 32.23 and 32.34 give Jupiter, and 32.34 is the house-kāraka list this spec uses for every domain, so Jupiter alone.
- **BPHS 32.14** gives the chara **putrakāraka** (the graha next lower in degrees, Jaimini style; lines 2360-2361). The spec uses fixed kārakas throughout (§6, §7), so it is not used.

### 14.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.6 | यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् । पुत्रराज्यापभ्रंशादीन् पश्येत् पुत्रालयाद् बुधः ॥ | "Yantra and mantra, learning, the working of the intellect, children, loss of kingdom [uncertain] and the like: the wise see from the 5th." |
| BPHS 16.1b-2a | लग्नपे सुतभावस्थे सुतपे च सुते स्थिते । केन्द्रत्रिकोणसंस्थे वा पूर्णं पुत्रसुखं वदेत् ॥ | "The lagna lord in the 5th and the 5th lord in the 5th, or in a kendra or trikoṇa: declare full happiness from children." 16.2b is not used |
| BPHS 16.8† | षष्ठाष्टमव्ययस्थो वा नीचो वा शत्रुराशिगः । सुतेशश्च सुते तस्य कष्टात् पुत्रं विनिर्दिशेत् ॥ | "The 5th lord in the 6th, 8th or 12th, or debilitated, or in an enemy's sign [uncertain: *sute tasya*]: declare a child with difficulty." Lines 940-942 |
| BPHS 16.12 | सुते ज्ञजीवशुक्रैश्च सबलैरवलोकिते । भवन्ति बहवः पुत्राः सुतेशे हि बलान्विते ॥ | "The 5th aspected by strong Mercury, Jupiter and Venus, and the 5th lord strong: many children." Read as "well supported"; the number is not used |
| BPHS 16.16 | पुत्रस्थानाधिपे स्वोच्चे लग्नाद्वा द्वित्रिकोणगे । गुरुणा संयुते दृष्टे पुत्रभाग्यमुपैति सः ॥ | "The 5th lord exalted, or in the 2nd or a trikoṇa from the lagna [uncertain: *dvitrikoṇage*], joined or aspected by Jupiter: he gains the fortune of children." |
| BPHS 24.50, 24.55, 24.57, 24.58 | `research-M6a-verses.md` §4.3 | The 5th lord in the 2nd, 7th, 9th, 10th: children's happiness or standing. The non-children clauses are not used |
| BPHS 24.53a | सुतेशे सुतभावस्थे शुभाढ्ये पुत्रवान् नरः | "The 5th lord in the 5th, with a benefic: has children." 24.53b is not used |
| BPHS 32.23 | … देवेज्यात् पञ्चमात् पुत्रो … | "… the son from the 5th from Jupiter …" |
| BPHS 32.33 | सुते सुतं विजानीयात् … | "Know the child from the 5th …" The second half (an occupant as kāraka) is not used [uncertain] |
| BPHS 7.2, 6.10 | (see §0 of the research note) | The D7 for children, and its rule |

### 14.2 Inputs

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B | `children.bhava.benefic-in-5th@1` | bhava | placement | supports | L, M | the benefic | 11.14, 24.53a (with the 5th lord) |
| B | `children.bhava.benefic-aspects-5th@1` | bhava | aspect | supports | L, M | the benefic | 11.14, 16.12 (softened) |
| L | `children.bhavesh.5th-lord-in-5th-kendra-or-trikona@1` | bhavesh | placement | supports | L, M | 5L | 16.1b-2a, 24.53a, 24.55, 24.57, 24.58 |
| L | `children.bhavesh.5th-lord-in-2nd@1` | bhavesh | placement | supports | L, M | 5L | 24.50, 16.16 |
| L | `children.bhavesh.5th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 5L | 16.16 (*svocce*); own sign by analogy (editorial) |
| L | `children.bhavesh.5th-lord-in-dusthana@1` | bhavesh | placement | afflicts | L, M | 5L | 16.8† |
| L | `children.bhavesh.5th-lord-debilitated-or-enemy@1` | bhavesh | dignity | afflicts | L, M | 5L | 16.8† |
| L | `children.bhavesh.5th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 5L, Sun | the §2 encoding (editorial; 16.3 is **not** used, its result is excluded) |
| K | `children.karaka.jupiter-dignified@1` | karaka | dignity | supports | L, M | Jupiter | 32.34 |
| K | `children.karaka.jupiter-debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | Jupiter | 11.15-16 (editorial) |
| K | `children.karaka.jupiter-combust@1` | karaka | exception | afflicts | L, M | Jupiter, Sun | the §2 encoding |
| K | `children.karaka.benefic-in-5th-from-jupiter@1` | karaka | placement | supports | L | Jupiter, the benefic | 32.23 with 11.14 |
| K | `children.karaka.malefic-in-5th-from-jupiter@1` | karaka | placement | afflicts | L | Jupiter, the malefic | 32.23 with 11.15 |
| N | the §3 D7 rules for the 5th: the D7 lagna-lord and 5th-lord dignity, read as for D9 in §6.2 | bhavesh | dignity | both | D7 | the D7 placement | 7.2, 6.10 (interpretation) |

- The 5th-from-Jupiter rules are lagna-frame only: the count is from Jupiter, so the Moon frame adds nothing.
- **Asymmetry (editorial).** B has no afflicting rule: the located malefic-in-the-5th verses (24.53b, 16.17) are excluded, so B is only favourable, `n/a` or insufficient.
- **16.16's Jupiter clause is dropped.** "Joined or aspected by Jupiter" would be an L rule whose base fact is Jupiter, so by §2.2 it would empty the Jupiter K slot whenever it fired (OQ-DT-17; the same overlap arises for Venus in marriage).
- **16.1b's lagna-lord clause is not encoded**: 16.1b joins the lagna lord in the 5th to the 5th lord's placement, and the second clause alone is the rule.
- **D7 width.** A D7 part is 30°/7, about 4°17′, which the ascendant crosses in about 17 minutes. N is time-sensitive (OQ-DT-12); a birth time flagged uncertain makes N `insufficient` under §2 step 1.

### 14.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| CHI-00 | lagna frame unavailable | insufficient | 11.6 |
| CHI-01 | any of B, L, K, N is `insufficient` | insufficient | plan §6.4 |
| CHI-02 | L = K = favourable **and** B ∈ {favourable, n/a} **and** N ∈ {favourable, mixed, n/a} | favourable | 16.1b-2a, 16.16 with 32.23: the 5th lord and Jupiter both well disposed |
| CHI-03 | L = K = challenging **and** B = n/a **and** N ∈ {challenging, mixed, n/a} | challenging, worded "delay or effort" | Mirror of CHI-02: 16.8† *kaṣṭāt*. B must be n/a because it cannot be challenging, so a favourable B blocks the row |
| CHI-04 | two of {B, L, K} favourable, the third n/a, **and** N = favourable | favourable | 16.12 with 11.14. **Editorial**: a silent family is not counted against when the D7 confirms |
| CHI-05 | one of {L, K} challenging, the other n/a, **and** B = n/a **and** N = challenging | challenging, worded "delay or effort" | Mirror of CHI-04, with B excluded as in CHI-03 |
| CHI-97 | B, L, K, N all `n/a` | no-indication | §1.1 |
| CHI-98 | none challenging or mixed, at least one favourable | leans-favourable | §1.1 |
| CHI-98c | none favourable or mixed, at least one challenging | leans-challenging, worded "may need patience" | Mirror of CHI-98 |
| CHI-99 | otherwise | mixed | plan §6.4 |

### 14.4 Worked example C2 (schematic)

**Chart.** Cancer lagna; the 5th is Scorpio, ruled by Mars.
- Mars at 15° Capricorn (exalted, the 7th).
- Jupiter in Sagittarius (own sign, the 6th). Its aspects fall on Aries, Gemini and Leo, not the 5th.
- Venus in Aries (the 10th), which is the 5th from Jupiter.
- Moon in Cancer, so the Moon frame merges (§3.1). No benefic occupies or aspects Scorpio.
- The D7 lagna lord is dignified and the D7 5th lord is debilitated: N mixed.

| Input | Matches | Verdict |
|---|---|---|
| B | none | **n/a** |
| L (Mars) | exalted: supports (dignity); in the 7th, a kendra: supports (placement) | **favourable** |
| K (Jupiter) | own sign: supports (dignity); Venus, a benefic, in the 5th from Jupiter: supports (placement, 32.23). Jupiter in the 6th is not a K rule | **favourable** |
| N | mixed | **mixed** |

**Row fired.** CHI-02 → **favourable**. *Contrast:* move Mars to Gemini (the 12th, debilitation not involved). L: in a dusthana, afflicts (16.8†); L is challenging, K favourable, so CHI-02 to CHI-05 fail, the leans fail, and **CHI-99 → mixed**.

### 14.5 Period lines

The 5th lord (48.4a†), occupants of the 5th (48.1†), and Jupiter (32.34; 70.3a† *putra*). Direction from functional nature as §10.2. No period line names an age or an event; the wording is "a period that can bring children's matters forward".

### 14.6 Choices and open questions

- Jupiter only; 32.20 and 32.14 recorded above.
- 16.1b-2a's *vā* is read as "in the 5th, or in a kendra or trikoṇa" (editorial).
- 16.16 *dvitrikoṇage* is read as "in the 2nd, or in a trikoṇa", giving the 2nd-placement rule alongside 24.50 (editorial).
- The 11th lord in the 5th (24.125) is not used as a B rule in this draft (OQ-DT-17).
- **Jupiter as an aspecting benefic and as the kāraka.** If Jupiter aspects the 5th, `children.bhava.benefic-aspects-5th@1` and the K rules share the base fact `(Jupiter, D1)`. §2.2 covers only bhavesh against karaka, so this draft counts both; whether §2.2 should extend to bhava against karaka is OQ-DT-17. Example C2 avoids the case.

## 15. DRAFT table: education (`education@0.1.0-draft`)

Two houses: the **5th** (BPHS 11.6: *vidyā*, *buddhi*) and the **4th**. The kāraka family is **Jupiter**, listed first (3.13 *jñānasukhada*; 3.27 *sarvaśāstraviśārada*; 70.3a† *vidyā*), and **Mercury** (PD 15.15, *vidyā*). Each is judged on its own and combined by §2.4. Frames: lagna, Moon. No varga input. §2.3 applies throughout.

**How the two houses are weighed.** BPHS 11.6 gives learning to the 5th; 11.5, the 4th-house signification verse, does **not** list learning, and ch. 15 has no learning verse. The 4th reaches learning only through three 4th-lord placements (24.37, 24.40, 24.43). So:
- The 5th leads. Every favourable or challenging row needs L5, or L4 together with K, to agree.
- L4 is **supports only**: no located verse says an afflicted 4th lord harms learning (24.25 and 24.35 are 3rd-lord verses and their negative is not used). L4 is favourable, `n/a` or insufficient.
- There is no B4: no located verse ties occupants of the 4th to learning.
- The 4th lord has no period line for education (§10.3).

**The kāraka does not outvote the house and its lord (§2.4).** No favourable or challenging row, including the leans, fires on K alone or with K against B5, L5 and L4. K can confirm a row or block it, never decide one. EDU-04 is the one row where K is needed, and there it confirms L4, which is itself a located house-lord rule.

**Mercury: the basis.** BPHS gives Mercury speech (3.12) and makes it a kāraka of the 10th (32.34); no BPHS verse naming Mercury for learning was located (searched `विद्य`, `बुद्धि`, `ज्ञान`, `शास्त्र` in ch. 3, 11-24, 32). Phaladīpikā 15.15 names Mercury for *vidyā*. Owner decision: Mercury is a kāraka, second to Jupiter, on PD 15.15.

### 15.1 Principles cited (all located)

| Ref | Sanskrit (normalised) | Translation |
|---|---|---|
| BPHS 11.6 | (see §14.1) | "… learning, the working of the intellect … from the 5th." |
| BPHS 11.5 | वाहनान्यथ बन्धूंश्च मातृसौख्यादिकान्यपि । निधिं क्षेत्रं गृहं चापि चतुर्थात् परिचिन्तयेत् ॥ | "Vehicles, relatives, the mother's happiness and the like, treasure, land and house: consider from the 4th." No learning; cited for the weighing above |
| BPHS 3.13 | देवेज्यो ज्ञानसुखदो भृगुर्वीर्यप्रदायकः । ऋषिभिः प्राक्तनैः प्रोक्तश्छायासूनुश्च दुःखदः ॥ | "Jupiter gives knowledge and happiness, Venus potency; Saturn, son of Chāyā, is called by the ancient sages the giver of sorrow." Jupiter clause only |
| BPHS 3.27 | … धीमान् सर्वशास्त्रविशारदः ॥ | "[Jupiter is] intelligent, expert in all śāstras." The bodily clauses are not used |
| PD 15.15 (draft; our reading) | सूर्यादात्मपितृप्रभावनिविजां शक्तिं श्रियं चिन्तयेत् । चेतोबुद्धिनृपप्रसादजननीसम्पत्करश्चन्द्रमाः ॥ सत्वं रोगगुणानुजावनिरिपुज्ञातीन्धरासूनुना । विद्याबन्धुविवेकमातुलसुहृद्वाक्कर्मकृद्बोधनः ॥ Our readings, **[uncertain]**: `nivijAM` kept as transmitted (sense unclear); `satvaM` read as सत्त्वं | Mercury line only: "Mercury (*bodhana*) causes learning, relatives, discernment, the maternal uncle, friends, speech and work." Our own typesetting from the public-domain text; review status draft until checked against a printed public-domain edition (`sources.md` §1.2) |
| BPHS 24.37, 24.40, 24.43 | `research-M6a-verses.md` §5 | The 4th lord in the 1st: adorned with learning; in the 4th: *jñānavān*; in the 7th: much learning. Learning clauses only |
| BPHS 24.49a, 24.52, 24.57, 24.59 | `research-M6a-verses.md` §4.3, §5 | The 5th lord in the 1st: learned [uncertain: `विद्यान्`]; in the 4th: good intellect; in the 9th: an author; in the 11th: learned, an author. 24.49b is not used |
| BPHS 24.113 | कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः । … | "The 10th lord in the 5th: endowed with all learning." |
| BPHS 11.14-16 | (see §6.1) | General house rule |

### 15.2 Inputs

κ = each kāraka in turn (Jupiter, Mercury). 4L, 5L = the 4th and 5th lords.

| Symbol | Rule id | Family | Rung | Direction | Frames | Base facts | Cites |
|---|---|---|---|---|---|---|---|
| B5 | `children.bhava.benefic-in-5th@1` | bhava | placement | supports | L, M | the benefic | 11.14 (reused by reference) |
| B5 | `children.bhava.benefic-aspects-5th@1` | bhava | aspect | supports | L, M | the benefic | 11.14 (reused) |
| B5 | `education.bhava.10th-lord-in-5th@1` | bhava | placement | supports | L, M | 10L | 24.113 |
| L5 | `education.bhavesh.5th-lord-in-1st-4th-9th-11th@1` | bhavesh | placement | supports | L, M | 5L | 24.49a, 24.52, 24.57, 24.59 |
| L5 | `education.bhavesh.5th-lord-own-or-exalted@1` | bhavesh | dignity | supports | L, M | 5L | 11.14-15 (editorial) |
| L5 | `education.bhavesh.5th-lord-debilitated-or-enemy@1` | bhavesh | dignity | afflicts | L, M | 5L | 11.15-16 (editorial) |
| L5 | `education.bhavesh.5th-lord-combust@1` | bhavesh | exception | afflicts | L, M | 5L, Sun | the §2 encoding |
| L4 | `education.bhavesh.4th-lord-in-1st-4th-7th@1` | bhavesh | placement | supports | L, M | 4L | 24.37, 24.40, 24.43 |
| K (per κ) | `education.karaka.dignified@1` | karaka | dignity | supports | L, M | κ | Jupiter: 3.13, 3.27; Mercury: PD 15.15 |
| K (per κ) | `education.karaka.debilitated-or-enemy@1` | karaka | dignity | afflicts | L, M | κ | 11.15-16 (editorial) |
| K (per κ) | `education.karaka.combust@1` | karaka | exception | afflicts | L, M | κ, Sun | the §2 encoding (OQ-DT-11 for Mercury) |
| K (per κ) | `education.karaka.with-benefic@1` | karaka | placement | supports | L, M | κ, the benefic | 11.14 by analogy (editorial) |
| K (per κ) | `education.karaka.with-malefic@1` | karaka | placement | afflicts | L, M | κ, the malefic | 11.15 by analogy (editorial) |

- The children B rules are reused under their own ids; as with health, a rule firing in two domains shows once in each (no cross-domain de-duplication).
- The 5th lord in the 5th is not in the L5 placement rule: no located verse gives a learning result for it (24.53 is about children). It is left out, not counted against (OQ-DT-18).
- `education.bhava.10th-lord-in-5th@1` and the career L rules share the base fact `(10L, D1)` only across domains, which §2 allows.

### 15.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| EDU-00 | lagna frame unavailable | insufficient | 11.6 |
| EDU-01 | any of B5, L5, L4, K is `insufficient` | insufficient | plan §6.4 |
| EDU-02 | L5 = favourable **and** B5 ∈ {favourable, n/a} **and** L4 ∈ {favourable, n/a} **and** K ∈ {favourable, mixed, n/a} **and** at least one of {B5, L4, K} = favourable | favourable | 11.6, 24.49a, 24.52, 24.57, 24.59. The 5th lord leads and a second input confirms; a challenging K blocks it (→ EDU-99). L5 alone gives EDU-98 |
| EDU-03 | L5 = challenging **and** B5 = n/a **and** L4 = n/a **and** K = challenging | challenging, worded "learning may need sustained effort" | Mirror of EDU-02, 11.15-16. B5 and L4 cannot be challenging, so only K can confirm, and a favourable B5 or L4 blocks the row. K confirms the lord here; it does not decide |
| EDU-04 | L5 = n/a **and** L4 = favourable **and** K = favourable **and** B5 ∈ {favourable, n/a} | favourable | 24.37, 24.40, 24.43 with 3.13 (or PD 15.15). The 4th lord supplies the house evidence and K confirms it; K does not decide alone. **Editorial asymmetry**: no mirror row, because L4 has no afflicting rule |
| EDU-97 | B5, L5, L4 all `n/a` | no-indication | §1.1 and §2.4: K alone does not decide; its findings are shown |
| EDU-98 | none of B5, L5, L4, K is challenging or mixed, at least one is favourable | leans-favourable | §1.1. After EDU-97 one of B5, L5, L4 is non-n/a here, and none of them is challenging, so the lean always rests on a house input |
| EDU-98c | L5 = challenging **and** none of B5, L4, K is favourable or mixed | leans-challenging | Mirror of EDU-98. After EDU-03 this is L5 challenging with K silent. Only L5 can be challenging among the house inputs, so the lean needs it; K's challenge alone gives EDU-97 |
| EDU-99 | otherwise | mixed | plan §6.4. Includes K challenging against a favourable or silent house |

**Check of the mirrors.** EDU-03 mirrors EDU-02 but can be confirmed only by K, because B5 and L4 are supports-only (editorial asymmetry). EDU-04 has none (editorial, above). EDU-98c is narrower than EDU-98 because B5 and L4 are supports-only. In no row does K turn a verdict against B5, L5 and L4: when K disagrees with them, EDU-99 fires. When only K speaks, EDU-97 fires.

### 15.4 Worked example E1: one graha as 4th and 5th lord (schematic)

**Chart.** Libra lagna: the 4th is Capricorn and the 5th Aquarius, both ruled by Saturn.
- Saturn at 10° Capricorn (own sign, the 4th).
- Venus at 15° Aquarius (the 5th). The Sun at 20° Capricorn, with Mercury at 2° Capricorn.
- Jupiter at 5° Sagittarius (own sign, the 3rd).
- Moon in Libra, so the Moon frame merges (§3.1).

| Input | Matches | Verdict |
|---|---|---|
| B5 | Venus, a benefic, in the 5th: supports | **favourable** |
| L5 (Saturn) | own sign: supports (dignity); in the 4th: supports (placement, 24.52) | **favourable** |
| L4 (Saturn) | in the 4th (24.40): overlaps L5, so `countedUnder` (§2.3(a)); L5 is primary | **n/a** |
| K: Jupiter | own sign: supports (dignity) | favourable |
| K: Mercury | 18° from the Sun, not combust; no dignity; with the Sun, a malefic: afflicts (placement) | challenging |
| K (§2.4) | favourable and challenging | **mixed** |

**Row fired.** EDU-02 needs K ∈ {favourable, mixed, n/a}: yes. **EDU-02 → favourable.** *Contrast:* make Jupiter debilitated (Capricorn) as well. K is challenging; EDU-02 fails, EDU-03 fails (L5 favourable), and **EDU-99 → mixed**. K blocks, but it does not turn the reading to challenging.

### 15.5 Period lines

The 5th lord (48.4a†, *vidyāpti*), occupants of the 5th (48.1†), Jupiter (70.3a† *vidyā*) and Mercury (PD 15.15). The 4th lord does **not** activate (§10.3): 48.3b† gives the 4th lord's period house and land, not learning, and the 4th is a supporting house here. A lord that is only a kāraka is labelled "kāraka period only" (§10.2).

### 15.6 Choices and open questions

- The 5th leads and the 4th supports, on 11.5 against 11.6 as set out above.
- Jupiter's kāraka basis for learning is 3.13 and 3.27, not 32.34: 32.34 names Jupiter for the 5th as a house, which this table already reads through B5 and L5.
- Not used: the D24 (7.5; its parts are 1°15′, about 5 minutes of ascendant motion, too time-sensitive for this draft), 41.20-21 (vaiśeṣikāṃśa grades), PD 1.10 (learning in the 2nd), the Moon as kāraka of the 4th (OQ-DT-18).

## 16. Semantic fixtures for the M6a domain tables

At least one fixture per row. Fixtures are schematic family states unless a worked example is named; each asserts the row id and state, and the `countedUnder` lists where stated.

### 16.1 Career

| Fixture | Asserts |
|---|---|
| `V3/semantic/career/unknown-time-1` | lagna frame unavailable → **CAR-00** |
| `V3/semantic/career/insufficient-d10-1` | B = L = favourable, N = insufficient → **CAR-01**, not CAR-02 |
| `V3/semantic/career/example-c1` | §11.4: per-kāraka slots Mercury n/a, Sun n/a, Jupiter favourable, Saturn challenging; K mixed → **CAR-02** |
| `V3/semantic/career/both-challenging-1` | B = L = challenging, K = n/a, N = challenging → **CAR-03** |
| `V3/semantic/career/karaka-blocks-1` | B = L = challenging, K = favourable → **CAR-99**, not CAR-03 (K blocks, does not decide) |
| `V3/semantic/career/one-house-input-1` | B = favourable, L = n/a, N = favourable, K = n/a → **CAR-04** |
| `V3/semantic/career/one-house-input-challenging-1` | B = n/a, L = challenging, K = challenging, N = n/a → **CAR-05** |
| `V3/semantic/career/karaka-only-1` | B, L, N n/a, K = favourable → **CAR-97 no-indication**, not CAR-98 |
| `V3/semantic/career/lean-1` | B = favourable, L, K, N n/a → **CAR-98** |
| `V3/semantic/career/lean-challenging-1` | L = challenging, B, K, N n/a → **CAR-98c** |

### 16.2 Wealth

| Fixture | Asserts |
|---|---|
| `V3/semantic/wealth/unknown-time-1` | → **WLT-00** |
| `V3/semantic/wealth/insufficient-1` | L2 = L11 = favourable, K = insufficient → **WLT-01** |
| `V3/semantic/wealth/both-lords-1` | L2 = L11 = favourable, B2 = favourable, B11 = n/a, K = n/a → **WLT-02** |
| `V3/semantic/wealth/both-lords-challenging-1` | L2 = L11 = challenging, B2 = challenging, B11 = n/a, K = n/a → **WLT-03** |
| `V3/semantic/wealth/b11-blocks-1` | as above but B11 = favourable → not WLT-03; **WLT-99** |
| `V3/semantic/wealth/example-w1` | §12.4: Aquarius lagna; L11 and K in `countedUnder`; one vargottama match `wealth.bhavesh.2nd-lord-vargottama@1`; Jupiter's B2 occupant match in `countedUnder` → **WLT-04** |
| `V3/semantic/wealth/one-lord-challenging-1` | L2 = challenging, L11 = n/a, B2 = challenging, B11 = n/a, K = n/a → **WLT-05** |
| `V3/semantic/wealth/all-silent-1` | → **WLT-97** |
| `V3/semantic/wealth/lean-1` | B11 = favourable only → **WLT-98** |
| `V3/semantic/wealth/lean-challenging-1` | K = challenging only → **WLT-98c** |

### 16.3 Health

| Fixture | Asserts |
|---|---|
| `V3/semantic/health/unknown-time-1` | → **HLT-00** |
| `V3/semantic/health/insufficient-1` | Y = L = favourable, B = insufficient → **HLT-01** |
| `V3/semantic/health/example-h1` | §13.4 → **HLT-02**, wording "bodily ease" |
| `V3/semantic/health/example-h1-contrast` | §13.4 contrast, Venus in Aquarius: Y = n/a → **HLT-98**, and personality **PER-02** on the same chart |
| `V3/semantic/health/yoga-challenging-1` | 17.13b-14a all three parts, lagna lord debilitated, B = n/a, K = n/a → **HLT-03**, wording "needs care" |
| `V3/semantic/health/yoga-partial-1` | 17.13b-14a with Saturn not joined to Rahu: no Y match |
| `V3/semantic/health/all-silent-1` | → **HLT-97** |
| `V3/semantic/health/lean-challenging-1` | B = challenging only (12.3) → **HLT-98c** |
| `V3/semantic/health/contradiction-1` | Y = favourable, L = challenging → **HLT-99** |
| `V3/semantic/health/no-forbidden-text-1` | every health output string is free of the `research-M6a-verses.md` §8 terms and of any disease or body-part name |

### 16.4 Children

| Fixture | Asserts |
|---|---|
| `V3/semantic/children/unknown-time-1` | → **CHI-00** |
| `V3/semantic/children/insufficient-d7-1` | L = K = favourable, N = insufficient → **CHI-01** |
| `V3/semantic/children/example-c2` | §14.4 → **CHI-02** |
| `V3/semantic/children/example-c2-contrast` | §14.4 contrast, Mars in Gemini → **CHI-99** |
| `V3/semantic/children/both-challenging-1` | L = K = challenging, B = n/a, N = n/a → **CHI-03**, wording "delay or effort" |
| `V3/semantic/children/b-blocks-1` | as above with B = favourable → **CHI-99** |
| `V3/semantic/children/two-of-three-1` | B = L = favourable, K = n/a, N = favourable → **CHI-04** |
| `V3/semantic/children/one-sided-d7-1` | L = challenging, K = n/a, B = n/a, N = challenging → **CHI-05** |
| `V3/semantic/children/all-silent-1` | → **CHI-97** |
| `V3/semantic/children/lean-1` | B = favourable only → **CHI-98** |
| `V3/semantic/children/lean-challenging-1` | K = challenging only → **CHI-98c**, wording "may need patience" |
| `V3/semantic/children/no-forbidden-text-1` | no output names child death, childlessness, sex of child, a number of children or an age |

### 16.5 Education

| Fixture | Asserts |
|---|---|
| `V3/semantic/education/unknown-time-1` | → **EDU-00** |
| `V3/semantic/education/insufficient-1` | L5 = favourable, K = insufficient (one kāraka insufficient, §2.4) → **EDU-01** |
| `V3/semantic/education/example-e1` | §15.4: L4 in `countedUnder` (§2.3(a)); K: Jupiter favourable, Mercury challenging, K mixed → **EDU-02** |
| `V3/semantic/education/example-e1-contrast` | §15.4 contrast, Jupiter debilitated: K challenging → **EDU-99**, not EDU-03 |
| `V3/semantic/education/lord-challenging-1` | L5 = challenging, B5, L4 n/a, K = challenging → **EDU-03** |
| `V3/semantic/education/lord-alone-1` | L5 = favourable, B5, L4, K n/a → **EDU-98**, not EDU-02 |
| `V3/semantic/education/fourth-lord-1` | L5 = n/a, L4 = favourable, K = favourable → **EDU-04** |
| `V3/semantic/education/karaka-only-1` | B5, L5, L4 n/a, K = favourable → **EDU-97**, not EDU-98 |
| `V3/semantic/education/lean-1` | L4 = favourable only → **EDU-98** |
| `V3/semantic/education/lean-challenging-1` | L5 = challenging, B5, L4, K n/a → **EDU-98c** |
| `V3/semantic/education/karaka-only-challenging-1` | B5, L5, L4 n/a, K = challenging → **EDU-97** |
| `V3/semantic/education/karaka-against-1` | L5 = favourable, K = challenging → **EDU-99** |

### 16.6 Shared rules

| Fixture | Asserts |
|---|---|
| `V3/semantic/two-house/leo-mercury-1` | §2.3(a): Leo lagna, Mercury lords the 2nd and 11th; its matches count under L2, L11's copies in `countedUnder`, L11 = n/a |
| `V3/semantic/two-house/libra-saturn-1` | §2.3(a): Libra lagna, Saturn as 4th and 5th lord counts under L5 |
| `V3/semantic/two-house/lord-in-other-house-1` | §2.3(b): the 2nd lord in the 11th: one L2 placement match; the B11 occupant match in `countedUnder` |
| `V3/semantic/two-house/vargottama-once-1` | §2.3(c): one vargottama match per graha per domain |
| `V3/semantic/karakas/per-karaka-1` | §2.4: kāraka verdicts favourable and n/a → K favourable |
| `V3/semantic/karakas/per-karaka-2` | §2.4: favourable and challenging → K mixed |
| `V3/semantic/karakas/per-karaka-3` | §2.4: one kāraka insufficient → K insufficient |
| `V3/semantic/karakas/virgo-mercury-1` | §2.4 with §2.2: Virgo lagna, Mercury as lagna lord and career kāraka; Mercury's K slot n/a, the other three kārakas judged |
| `V3/semantic/periods/own-house-lean-1` | §10.2 change 1: the 2nd lord in the 11th has house lean 0 for wealth |
| `V3/semantic/periods/karaka-only-1` | §10.2: a Saturn period with Saturn neither owning nor occupying the 10th is labelled "kāraka period only" |
| `V3/semantic/periods/one-line-per-lord-1` | §10.3: a lord of both the 2nd and 11th gives one wealth line listing both roles |
| `V3/semantic/periods/education-4th-lord-1` | §15.5: the 4th lord's period does not activate education |

## 17. Open questions on the M6a tables

- **OQ-DT-8.** §2.3(a): the primary input for a graha that lords both houses is fixed per domain (L2 for wealth, L5 for education). A tie-break by moolatrikoṇa sign was considered and rejected as unsupported. Keep the fixed choice?
- **OQ-DT-9.** §2.3(b) applies only to two-house tables. Should a lord occupying its own house in a one-house table (marriage, personality, health, children) also count once, under L only? Not changed now, so §6 and §7 are unaffected.
- **OQ-DT-10.** The own-house period lean is 0 (§10.2 change 1), letting ch. 13 and 22 override 32.35-36 and 48.18b for wealth. Should it be + instead?
- **OQ-DT-11.** Mercury is within combustion range in a large share of charts, so its career and education kāraka slots are often challenging. Use a narrower orb for Mercury, or let combustion of a kāraka only block, never afflict?
- **OQ-DT-12.** Time-sensitivity and activation: the D10 part is 3° (about 12 minutes of ascendant motion) and the D7 part about 4°17′ (about 17 minutes); both make N `time-sensitive` for many birth records. Separately, four career kārakas activate career in four of nine periods; is the "kāraka period only" label enough, or should a kāraka-only period not activate at all?
- **OQ-DT-13.** Should personality's K (Sun and Moon on one ladder, §7.2) move to the §2.4 per-kāraka combination? Not changed; the change would alter PER-xx results.
- **OQ-DT-14.** Wealth: the D2 (7.1) as a varga input; BPHS 41.16 (5th and 9th lords as wealth-givers) and the 41.2-15 yogas as a yoga input; whether 32.35-36 should limit any 2nd-11th rule.
- **OQ-DT-15.** Health: the 6th house and lord beyond 17.13b-14a; Y in the Moon frame; the Moon in 12.2b; the strict "every benefic" reading of 12.2b, which rarely fires; whether 70.1 (*śakti*) is a fair basis for the Sun's kāraka role beyond 32.34; whether the 6th lord's period (48.4b) should carry a caution.
- **OQ-DT-16.** Career: D10 is interpretation (7.3 says only *daśāṃśe mahat phalam*; no located verse gives D10 judging rules); PD 15.15 and 15.17 stay at review status draft until checked against a printed public-domain edition, and our emendations (`dvijejau` → इज्यौ, `syuvilagnAt` → स्युर्विलग्नात्) need that check.
- **OQ-DT-17.** Children: Saturn (32.20) and the chara putrakāraka (32.14) as alternative kārakas; the dropped 16.16 Jupiter clause and the wider question whether §2.2 should also cover bhava against karaka (the same overlap arises for Venus in marriage); 16.1b's lagna-lord clause; our reading of 16.8 *sute tasya*; 24.125 (11th lord in the 5th) as a B rule; reading *putra* as "children" throughout.
- **OQ-DT-18.** Education: the D24 (7.5); 41.20-21; PD 1.10 (learning in the 2nd); the Moon as kāraka of the 4th; the 5th lord in the 5th, which has no located learning verse; whether L4 should ever be able to decide without K (EDU-04).

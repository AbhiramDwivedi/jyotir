# Evidence families, frame de-duplication and domain decision tables (spec v0.2.0-draft, ADR 11)

Status: **draft, M0b**. Refines plan §6. This is the format plus DRAFT tables for **marriage** and **personality (lagna/Moon)**. The tables are our structuring of classical principles (plan §15). Each row cites the principle it encodes, and every cited verse was located in this session (see `sources.md`). They need review by a Jyotiṣa-literate human before M3 ships them.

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

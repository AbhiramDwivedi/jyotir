# Evidence families, frame de-duplication and domain decision tables (spec v0.1.0-draft, ADR 11)

Status: **draft, M0b**. Refines plan §6. This is the format plus DRAFT tables for **marriage** and **personality (lagna/Moon)**. The tables are our structuring of classical principles (plan §15). Each row cites the principle it encodes, and every cited verse was located in this session (see `sources.md`). They need review by a Jyotiṣa-literate human before M3 ships them.

Verse locators:
- BPHS: e-text numbering of `sanskrit/raw_etexts@1ee0342b` (`jyotiSham/parashara_hora_shastra.md`)
- BJ: Bṛhajjātaka in GRETIL `brhajj_u.htm` (via `wujastyk/GRETIL-mirror@0baf718`)

The Sanskrit is normalised for the e-text's systematic garbling only (see `functional-nature.md` §1). Translations are mine.

## 1. Vocabulary

| Term | Definition |
|---|---|
| **Rule** | Pure function `Facts → RuleMatch[]`, with a provenance record (`provenance.md`) |
| **Match** | `RuleMatch`: `{family, frame, direction: supports\|afflicts\|modifies, precedence: exception\|dignity\|placement\|aspect, exceptionOf?}` |
| **Family** | `bhava` (the house: occupants, aspects to it), `bhavesh` (its lord: placement, dignity, combustion, retrogression, functional nature), `karaka` (natural significator), `yoga` (named combinations), `strength` (Shadbala/Ashtakavarga, M5+) |
| **Frame** | The reference point the houses are counted from: `lagna`, `moon` (D1 counted from the Moon's sign), `D9`, `D10` |
| **Family verdict** | One state per (family, frame), computed by §2 |
| **D1 verdict** `D1(F)` | The family's lagna and Moon frame verdicts merged by §3 |
| **Domain verdict** | The first matching row of the domain's decision table (§5) |

### 1.1 The five verdict states

| State | Meaning | Family level | Domain level |
|---|---|---|---|
| `favourable` | The indications point to good results | yes | yes |
| `challenging` | The indications point to difficulty | yes | yes |
| `mixed` | Independent indications of the same rank point both ways; **shown, never averaged** | yes | yes |
| `insufficient` | A required fact is unavailable: unknown birth time (no lagna), or not yet computed (e.g. `strength` before M5) | yes | yes |
| `n/a` | No rule of this family applies in this frame (no indicator either way) | yes | **no**. A domain is never `n/a`; tables treat a family's `n/a` as "neither" |

## 2. Within a family: precedence, not counting

For one (family, frame), with matches `M`:

1. **Insufficient first.** If any rule needed a fact that is absent, and that rule could have changed the result, the verdict is `insufficient`. A rule declares this through `FACT_NOT_COMPUTED` / `TIME_UNKNOWN`.
2. **Exceptions.** Each match with `precedence = exception` and `exceptionOf = X` removes the matches of rule X from `M` and lists them in `overriddenBy`.
   - Direction `modifies` only cancels the target. Example: neecha bhanga cancels debilitation and does not by itself make the result favourable.
   - Direction `supports`/`afflicts` cancels the target and stays as a finding.
3. **Precedence ladder:** `exception` > `dignity` > `placement` > `aspect`. Take the **highest** rung that still has a `supports` or `afflicts` match.
   - All such matches on that rung agree → `favourable` / `challenging`.
   - Two **independent** matches on that rung disagree → `mixed`. Independent means they come from different rules and rest on different facts (`FactRef` paths do not overlap).
   - Lower rungs are kept in `because` for display but do not change the state.
4. **`modifies` on its own.** A rung holding only `modifies` matches is skipped. If no rung has `supports`/`afflicts`, the verdict is `n/a`.

The influence of a family therefore does **not** grow with its rule count. Ten aspect rules cannot outvote one dignity rule.

**Classical basis for "dignity outranks placement".** BPHS 18.2 makes the 7th lord's dusthāna placement harmful only "without own sign … without exaltation etc." (*vinā svarkṣaṃ … tathā tuṅgādikaṃ vinā*, quoted in §6.1). Dignity overriding placement is the verse's own structure. The ranking of `aspect` below `placement` is **editorial**, not verse-stated. It is listed for review as OQ-DT-1.

**Combustion.** BPHS 12.2 (lagna lord *astaṅgata*) and 18.5 (7th lord *aste*) treat combustion as an affliction. So a combust lord's own-sign dignity produces two matches:
- a `dignity: supports` match
- a `dignity: afflicts` match from the combustion rule, carrying `exceptionOf` = the own-sign rule and direction `modifies`

The own-sign support is cancelled and the combustion affliction remains. This is how plan §6.2 "reported modified, not supports" is realised. It is an **editorial** encoding and is listed as OQ-DT-2.

## 3. Across frames: de-duplication

### 3.1 Moon in the lagna sign

If `planets.Moon.sign == lagna.sign`, the Moon frame **is** the lagna frame: every house, lord and occupant counted from the Moon is the same. The engine then:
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
2. One `dignity`-rung match `…vargottama@1` is added in the D1 lagna frame, for each family in which that graha plays a role (lord or karaka), with direction `supports`, and `FamilyVerdict.vargottama` lists the graha.
3. The D9 frame's other findings for that graha (its D9 house, aspects in D9) are kept.

**Classical basis.** Bṛhajjātaka 1.14a: *vargottamāś cara-gṛhādiṣu pūrva-madhya-paryantataḥ śubha-phalā nava-bhāga-saṃjñāḥ*, "The navāṃśas called vargottama, in movable, [fixed and dual] signs the first, middle and last respectively, give auspicious results." This is GRETIL `BJ_01.14a`, located. The verse makes vargottama a single auspicious condition, not two independent dignities.

### 3.4 D9 and D10 frames

Each varga frame gets its own family verdicts; for marriage, the 7th house of D9, its lord, and Venus in D9. They are combined into one `D9` verdict with the §3.2 table (D9 houses treated as "lagna", no Moon frame in vargas). With unknown time the D9 lagna is absent, so D9 house-based families are `insufficient`. The D9 karaka finding (Venus's D9 sign) stays available.

## 4. Families do not outrank each other

There is no precedence **between** families. Only the decision table combines them, so each combination is a named, reviewable row. Display order in the report is bhava, bhavesh, karaka, yoga, strength.

## 5. Decision-table format

```yaml
table: marriage@0.1.0-draft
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
- The last row is always the catch-all, `otherwise → mixed`.
- Every row has ≥ 1 semantic fixture (`V3/semantic/<domain>/…`).
- Every row cites its principle by located verse, or says `editorial` with the reason.
- **No numeric weights.** Counts like "two of three" are allowed because they are over distinct families, which are a fixed small set. They are not votes within a family.
- The report shows `decisionRow` and `tableVersion` (`contracts.ts` `DomainVerdict`).

## 6. DRAFT table: marriage (`marriage@0.1.0-draft`)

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
| BJ 20.10 | suhṛd-ari-parakīya-sva-ṛkṣa-tuṅga-sthitānāṃ phalam anuparicintyaṃ lagna-deha-ādi-bhāvaiḥ / samupacaya-vipattī saumya-pāpeṣu satyaḥ kathayati viparītaṃ riḥpha-ṣaṣṭha-aṣṭa-bheṣu // | "The results of planets in friendly, enemy, other, own or exaltation signs are to be considered through the houses beginning with the lagna (body). Satya says: increase with benefics, ruin with malefics, and the reverse in the 12th, 6th and 8th." |

### 6.2 Inputs

| Symbol | Meaning | Rules feeding it (M3 drafts) |
|---|---|---|
| B | `D1(bhava)` for house 7 | benefic/malefic occupants and aspects of the 7th (BPHS 11.14–16, 18.16; BJ 20.10) |
| L | `D1(bhavesh)` for the 7th lord | dignity (18.1, 18.5), dusthāna placement (18.2, overridden by dignity), benefic association (18.4), malefic association (18.16), combustion (18.5), functional nature (`functional-nature.json`) |
| K | `D1(karaka)` Venus | Venus's dignity, combustion and association; 7th from Venus (32.23, 32.34) |
| N | D9 combined verdict | 7th of D9, its lord, Venus in D9 (vargottama handled per §3.3) |

### 6.3 Rows (first match fires)

| Id | Condition | State | Principle encoded |
|---|---|---|---|
| MAR-00 | lagna frame unavailable (time unknown) | insufficient | The 7th house is counted from the lagna (BPHS 11.8). Moon-frame findings are shown, not judged |
| MAR-01 | any of B, L, K is `insufficient` | insufficient | plan §6.4 |
| MAR-02 | B = L = K = favourable **and** N ∈ {favourable, mixed, n/a} | favourable | House, lord and kāraka all well disposed: BPHS 11.14–15 (house prospers by benefics and its lord), 18.1/18.4 (7th lord dignified or strong with benefics), 32.34 (Venus the kāraka). D9 must not contradict |
| MAR-03 | at least two of {B, L, K} = challenging **and** N = challenging | challenging | BPHS 18.18 denies marital happiness from a **conjunction** of 7th-house, 7th-lord and kāraka afflictions; 18.16 (house or lord with malefics). D9 confirms |
| MAR-04 | B = L = K = challenging **and** N ≠ favourable | challenging | BPHS 18.18 (all three afflicted), even with D9 neutral or mixed |
| MAR-05 | two of {B, L, K} = favourable, the third = n/a, **and** N = favourable | favourable | BPHS 11.14–15 (no contrary indicator; D9 supports). **Editorial**: the third family being silent is not counted against |
| MAR-99 | otherwise | mixed | plan §6.4: contradictions are shown, never averaged |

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
- the Moon-frame findings are given for both signs (`MaybeTwoValued`)
- `DomainVerdict.alternatives` is **not** used, because the state is already `insufficient` and cannot differ

### 6.6 Worked example M3: cancellation (structure only)

7th lord debilitated: `afflicts` on the dignity rung (BPHS 18.5). A neecha-bhanga rule fires: `exception`, `exceptionOf` = the debilitation rule, direction `modifies`. The affliction is cancelled, and the family verdict is decided by the next rung, e.g. placement. **The neecha-bhanga verse is NOT LOCATED in this session.** Searched: the BPHS e-text (no "नीचभङ्ग"); GRETIL Bṛhajjātaka not yet searched for an equivalent. The rule therefore stays `draft`, and the fixture asserts only the precedence mechanics.

## 7. DRAFT table: personality, lagna and Moon (`personality@0.1.0-draft`)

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
| PER-01 | B or L is `insufficient` | insufficient | plan §6.4 |
| PER-02 | L = favourable **and** B ∈ {favourable, n/a} **and** K ≠ challenging | favourable | BPHS 12.1b (lagna lord in kendra/trikoṇa gives bodily happiness), 12.4 (benefics on the lagna), 12.5 |
| PER-03 | L = challenging **and** B = challenging | challenging | BPHS 12.1a (lagna lord with malefics in 6/8/12), 12.3 (lagna/Moon with malefics, no benefic aspect) |
| PER-04 | L = challenging **and** B = n/a **and** K = challenging | challenging | BPHS 12.2 (afflicted lagna lord), with the kāraka afflicted (32.34; BJ 2.1). **Editorial**: K is used as the second witness when the house is silent |
| PER-99 | otherwise | mixed | plan §6.4 |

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
| karaka: Sun in Taurus (enemy sign by the natural relationship), Moon nearly full in own sign | Sun in enemy sign: afflicts (dignity). Moon in own sign: supports (dignity). Different grahas, so independent | **mixed** |

**Row fired.** PER-02 needs B ∈ {favourable, n/a}, but B is mixed, so it does not fire. PER-03 and PER-04 do not fire. **PER-99 → mixed.** The report shows:
- the lagna lord well placed (from lagna and Moon, the same sign)
- Jupiter's and Saturn's aspects as a contradiction, both visible

**What de-duplication prevented.** Without it, the Moon frame would re-count the same three findings: the lagna lord, now as "lord of the Moon sign", plus the same two aspects. A counting model would show "6 findings" where there are 3. Under the tables, the family verdicts are identical whether or not the frames were merged, but the report would list the same finding twice and the "time-sensitive" margin logic would run twice. The fixture `V3/semantic/personality/moon-in-lagna-1` asserts:
- one verdict per family
- `mergedFrames: ['moon']`
- `decisionRow: "PER-99"`

### 7.5 Worked example P2: two-valued Moon with a ± window

Birth time 06:00 ± 30 min. The Moon crosses from Gemini into Cancer at 06:10. The lagna stays Cancer throughout (margin > 30 min).
- Before 06:10, the Moon is in Gemini, a separate frame.
- After 06:10, the Moon is in Cancer, which merges with the lagna frame.

The engine evaluates both. If the states differ, `DomainVerdict.state` takes the state at the stated time and `alternatives` carries `{when: "if born after 06:10", state, decisionRow}`. `certainty` is `time-sensitive` (plan §7).

## 8. Semantic fixtures required before M3 passes (from plan §11)

| Fixture | Asserts |
|---|---|
| `V3/semantic/marriage/vargottama-1` | §6.4: MAR-02, `vargottama: ['Venus']`, no D9 karaka dignity match |
| `V3/semantic/marriage/unknown-time-1` | §6.5: MAR-00 |
| `V3/semantic/marriage/cancellation-1` | §6.6: precedence mechanics (rule draft; verse NOT LOCATED) |
| `V3/semantic/marriage/contradiction-1` | B favourable, L challenging, K favourable, N mixed → MAR-99 |
| `V3/semantic/personality/moon-in-lagna-1` | §7.4 |
| `V3/semantic/personality/two-valued-moon-1` | §7.5 |

## 9. Open questions on the tables

- **OQ-DT-1.** Should `aspect` rank below `placement` inside a family, or level with it? Editorial now.
- **OQ-DT-2.** Is the combustion-cancels-own-sign encoding acceptable? BPHS 12.2 and 18.5 name combustion as an affliction, but say nothing about how it interacts with own sign.
- **OQ-DT-3.** The spouse kāraka for a female native. BPHS 18 speaks of the wife. BPHS 32.20 reads शुक्रात् पतिः in the e-text, but the reading and its scope are uncertain, so it is treated as NOT LOCATED. Proposal: Venus for both until the strījātaka chapter (BPHS 80) is read.
- **OQ-DT-4.** Should a D9-favourable result lift MAR-99 to favourable when exactly one D1 family is mixed? Not done now.
- **OQ-DT-5.** "Strong" (*balasaṃyuta*, 18.4) needs Shadbala, which is M5. Until then, 18.4's strength clause is satisfied only by dignity (own/exalted/moolatrikona). The `strength` family stays `insufficient` and is not required by either table.

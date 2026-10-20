# M3d handoff: timing fixes from the second independent fixture set

Date: 2026-10-20. Branch `m3d/timing-fixes` from `origin/main` @18cb130. Scope: `packages/predict/**`, `fixtures/v3/**`, this file. `packages/web` was not touched (a sibling agent owns it). `pnpm verify` passes.

Sources re-read in this session: BPHS from `sanskrit/raw_etexts@1ee0342b` `jyotiSham/parashara_hora_shastra.md` (lines 508-514, 778-786, 1066-1108, 4636-4690, 6440-6460); BJ 1.14 from `wujastyk/GRETIL-mirror@0baf718` `brhajj_u.htm` (line 183). Sanskrit below is the e-text verbatim, then our normalised reading.

## 0. Counts

| Item                                      | Before                      | After                                                 |
| ----------------------------------------- | --------------------------- | ----------------------------------------------------- |
| Second-set cases marked `expectedFailure` | 8 (F01 1, F02 4, F03-F05 3) | 5 (F01 1, F02 4): editorial choices, kept on purpose  |
| `packages/predict` vitest                 | 1568                        | 1571 (2 new fixture cases, 1 report test)             |
| `pnpm verify` vitest (all packages)       | n/a                         | 1974 passed, 46 files; Python 35 passed               |
| Review outputs (`pnpm review`)            | n/a                         | regenerated, 8 of 9 files changed (timing lines only) |

## 1. Findings

| Finding | Rule                                                       | Decision                          | Test status                                                 |
| ------- | ---------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------- |
| F01     | `marriage.bhava.lord-in-or-aspecting-7th@1`                | kept (editorial), stated          | still `expectedFailure` (by design)                         |
| F02     | the four `*.vargottama@1`                                  | kept (editorial, OQ-DT-6), stated | still `expectedFailure` (by design)                         |
| F03     | `marriage.karaka.dasha-of-venus@1` (shared combination)    | fixed                             | passes; `expectedFailure` removed                           |
| F04     | `marriage.karaka.dasha-of-venus@1`                         | fixed                             | passes; `expectedFailure` removed; 2 older fixtures amended |
| F05     | `marriage.bhava.dasha-of-7th-lord-or-occupant@1` (+ Venus) | fixed                             | passes; `expectedFailure` removed; new own boundary case    |
| O1      | 48.5 on the 7th lord's period                              | honoured as a caution             | report test                                                 |
| O2      | 60.1 'svāntargate'                                         | generalisation recorded           | n/a (record text)                                           |

### F04: strength in BPHS 60.1

- E-text (6448-6449): «स्वान्तर्गते श्क्रुए\! लग्नात्केन्द्रत्रिकोणगे लाभे वा बलसंयुक्ते तद्भुक्तौ च श्भुं फलम् १». Normalised: अथ स्वान्तर्गते शुक्रे लग्नात् केन्द्रत्रिकोणगे । लाभे वा बलसंयुक्ते तद्भुक्तौ च शुभं फलम् ॥ (_atha svāntargate śukre lagnāt kendratrikoṇage | lābhe vā balasaṃyukte tadbhuktau ca śubhaṃ phalam_).
- Translation: "Now, in Venus's own sub-period [of its period], with Venus in a kendra or trikona from the lagna, or in the 11th, and endowed with strength, the sub-period gives good results."
- Decision: agree. Strength is a condition of the good result. Before M5 (no Shadbala), a lack of strength is read as debilitated, in an enemy's sign or combust. These are the markers BPHS 18.5 lists beside _nirbale_ («नीचे शत्रुगृहेऽस्ते वा निर्बले च कलत्रपे», lines 1074-1075), and the same proxy `marriage.yoga.moon-7th-lord-12th-weak-karaka@1` already uses for 18.18's _balahīna_. The positive OQ-DT-5 proxy (own, moolatrikona, exaltation) is not used here. In the decision tables it gates an extra 'supports' match; here strength gates a support the place already gives. It would also refuse 'lābhe vā' to a Venus in a neutral sign, which the second set's own boundary-1 (Venus in Scorpio, 11th) expects to support.
- Change: `timing/marriage.ts` adds a strength lean for Venus as karaka (`lacksStrength`, −1 when weak), so a weak Venus in a good place gives 'mixed'. `TimingReading.weakKaraka` gives the reason, and the why-line says it ("Venus is debilitated here, so it lacks the strength Parashara asks of it (BPHS 60.1)"). The record adds BPHS 18.5 and 48.18-20 as sources.
- Fixtures: `rules/…dasha-of-venus/boundary-1` and `rules-independent/…/independent-1` both had Venus in Leo (the Sun's sign, an enemy's) in the 11th from Libra and expected 'supports'. Neither applied 60.1's strength clause, so both now expect 'mixed', and each case's text says why it was amended. New `rules/…/boundary-2` (Capricorn lagna, Venus in Scorpio, neutral, the 11th) keeps 'lābhe vā' covered: it supports.

### F05: company of the lords of 3, 6, 11 (BPHS 48.18b)

- E-text (4680-4682): «त्रिषडायगतानां च त्रिषडायाधिपैर्युजम् १८ श्भुआ\!नामपि खेटानां दशा पापफलप्रदा». Normalised: त्रिषडायगतानां च त्रिषडायाधिपैर्युजाम् ॥ शुभानामपि खेटानां दशा पापफलप्रदा । (_triṣaḍāyagatānāṃ ca triṣaḍāyādhipair yujām | śubhānām api kheṭānāṃ daśā pāpaphalapradā_).
- Translation: "Of grahas gone to the 3rd, 6th or 11th, or joined with the lords of the 3rd, 6th and 11th, even of benefics, the period gives evil results."
- Decision: agree. The rule dropped the second half.
- Change: if a lord of the 3rd, 6th or 11th from the lagna (not the period lord itself) shares the period lord's D1 sign, that adds an afflicting lean. This applies to both timing rules. Only conjunction counts, as _yuj_ says; the period lord's own rulership of those houses is already in the functional nature (34.4). A good place still counts against the company: BPHS 32.37 says «एषां संयोगमात्रेण ह्यशुभोऽपि शुभो भवेत्» (by mere association with kendras and konas even the inauspicious becomes auspicious). So the second set's case (Mars, yogakaraka, in the 7th with Mercury, lord of the 3rd) gives 'mixed'. `TimingReading.joinedBy` lists the companions, and the why-line names them. New `rules/…dasha-of-7th-lord-or-occupant/boundary-2` covers the case for Libra.

### F03: the 'api' of 48.19

- Same verse as F05. _śubhānām api_ ("even of benefics") governs both halves.
- Decision: agree for the places 48.18b-20 name. A placement in the 3rd, 6th, 8th or 11th (the 8th is in 48.20, the same sentence group; the 11th does not count for Venus, by 60.1 'lābhe vā'), or the company in F05, cancels a functional-benefic lean, so the period afflicts. The 2nd and 12th stay an ordinary lean: 48.18b-20 do not name them, and 32.35-36 only calls them cruel houses. The rule is deliberately asymmetric. 48.8a «शुभस्थाने स्थितस्यापि शुभं फलम्» has only "even" in the text, and "[of a malefic]" is supplied (now marked so in the verse table). So a good place does not override a functional malefic. That reading would leave functional nature no part at all, against 34.2 and 48.12.
- Change: the override is in `combineLeans`, and both records describe the combination: any + with any − gives 'mixed', only + gives 'supports', only − gives 'afflicts', all 0 gives 'mixed'.

### F01: graha drishti in D9 (kept)

- E-text (782-783): «यो यो श्भुऐ\!र्युतो दृष्टो भावो वा पतिदृष्टयुक् युवा प्रवृद्धो राज्यस्थः कुमारो वाऽपि यत्पतिः १४». Normalised: यो यो शुभैर्युतो दृष्टो भावो वा पतिदृष्टयुक् । युवा प्रवृद्धो राज्यस्थः कुमारो वाऽपि यत्पतिः ॥. 7.3a (512): «नवमांशे कलत्राणां दशमांशे महत्फलम्».
- Translation: "Whatever house is joined or aspected by benefics, or is aspected by or joined with its own lord, or whose lord is youthful, mature, placed in the 10th (rājya) or adolescent —"; "In the navamsha [is the consideration] of wives; in the dashamsha, of great results."
- Decision: the finding is right that the verse does not limit the aspect to D1. The policy is kept: graha drishti is not read in vargas. The engine computes aspects for D1 only, and all rules use one convention. The record's interpretation now says this explicitly and calls reading the aspect in D9 a defensible alternative. The case stays `expectedFailure`, and the reasoning is in `_findings.json`.

### F02: debilitated vargottama (kept)

- BJ 1.14a (GRETIL line 183): «varga.uttamāś.cara.gṛha.ādiṣu.pūrva.madhya.paryantataḥ.śubha.phalā.nava.bhāga.saṃjñāḥ». Normalised: _vargottamāś cara-gṛhādiṣu pūrva-madhya-paryantataḥ śubha-phalā nava-bhāga-saṃjñāḥ_.
- Translation: "The navamshas called vargottama, in movable, [fixed and dual] signs the first, middle and last respectively, give auspicious results."
- Decision: the verse states no exception, so the finding's reading is open. OQ-DT-6 stays: the graha is listed only. The four records' interpretation and OQ-DT-6 dispute now state this as an editorial choice left to the human reviewer. The cases stay `expectedFailure`.

### O1: BPHS 48.5 on the 7th lord's period

- E-text (4649-4650): «सप्तमेशस्य पाके तु स्त्रीपीडा मृत्युतो भयम् अष्टमेशदशाकाले मृत्युभीतिर्धनक्षतिः ५». Normalised: सप्तमेशस्य पाके तु स्त्रीपीडा मृत्युतो भयम् । … (_saptameśasya pāke tu strīpīḍā mṛtyuto bhayam_).
- Translation: "In the ripening [period] of the 7th lord, trouble concerning the wife and fear of death; …"
- Decision: the verse's direction is honoured as a caution, without making every 7th-lord period afflicting (that would override 48.12). Every window whose lord owns the 7th carries `caution: true`. Its why-line adds: "Parashara also asks for care in married life in the period of the seventh lord (BPHS 48.5)." _mṛtyuto bhayam_ is never used (plan section 2), and there is no health wording. Dispute M3B-T1 is updated.

### O2: 60.1 is about Venus's own sub-period

- The verse is quoted under F04 (_svāntargate śukre_: Venus's sub-period within its own period).
- Decision: the generalisation is recorded rather than narrowed. Activation comes from 32.34 and 70.3, which are not limited to that sub-period. 60.1 is the only verse giving Venus-specific period conditions, so the rule reads its place and strength conditions for every Venus MD and AD. Narrowing would make the 11th afflicting for every other Venus period, and would break the second set's boundary-1, whose matcher takes any Venus AD. This is stated in the dasha-of-venus record and flagged for the reviewer.

## 2. Translation fixes (`scripts/provenance/verses.mjs`, records regenerated)

| Verse | Was                                                | Now                                                                                                                                |
| ----- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 11.14 | 'राज्यस्थः' as "in kingship"                       | "placed in the 10th (rājya)"; the uncertain reading notes it could also be an avastha name                                         |
| 18.4  | "… aspected by them, and is endowed with strength" | "… or aspected [by them], or [is] endowed with strength"; the ambiguity is noted, and the rule's 'and' reading (OQ-DT-5) is stated |
| 18.18 | "its lord in the sign of the 12th"                 | "… of the 12th [from the lagna, or from the 7th: the verse does not say]"; the rule reads it from the lagna                        |
| 48.8  | "even [of a malefic]"                              | "even [of a malefic: supplied, not in the text]", plus an uncertain-reading note                                                   |
| 7.3a  | 'महत्फलम्' as "of great deeds"                     | "of great results"                                                                                                                 |

`docs/handoff/M3b.md` and `docs/spec/decision-tables.md` still quote the old 18.4 wording. They are a historical handoff and a spec owned by the spec agent, so I left them unchanged.

## 3. Content and review

- `timing.marriage.why` has three new optional clauses: company of a 3rd/6th/11th lord, a weak Venus (60.1), and the 48.5 caution. `content.test.ts` placeholder policy is updated. Timing lines stay neutral: periods only, no event dates, no health or death words (checked by the new report test and by grep over `test/review/__out__`).
- `pnpm review` was regenerated. In the review charts, the changes are the 48.5 sentence on 7th-lord periods, the company sentence, the weak-Venus sentence, and a few Venus windows moving from 'mixed' to 'asking more patience' because of a 3rd/6th/11th lord's company.

## 4. Open for the human reviewer

The 18.5-based weakness proxy for 60.1 (vs OQ-DT-5's positive proxy); the 48.19 override limited to 3/6/8/11; the 60.1 generalisation (O2); 48.5 as a caution (M3B-T1); F01 and F02.

# M6a research: BPHS (and Phaladīpikā) verses for career, wealth, health, children, education

Research note, not a spec. Retrieved 2026-10-31.

- **BPHS source:** `sanskrit/raw_etexts@1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91`, `jyotiSham/parashara_hora_shastra.md`, fetched from raw.githubusercontent.com into an empty temp directory outside the repo (9162 lines, 946044 bytes). Refs use the e-text's own chapter.verse numbering (verse numbers are the Devanagari digits ending each verse). **Lines** are line numbers in that file, so every reading can be re-checked with `sed -n`.
- **E-text column:** the raw reading with its line breaks joined and the verse digit dropped. The e-text has no daṇḍas.
- **Normalised column:** fixes only the systematic garbling described in `functional-nature.md` §1: `श्भु`→शुभ, `श्क्रु`→शुक्र, `पिश्नु`→पिशुन, `श्नु`→शुन, `श्द्धु`→शुद्ध, and the stray `\!` with its vowel sign written after it (`श्भुआः\!` = शुभाः, `श्क्रुए\!` = शुक्रे, `श्भुऐ\!र्` = शुभैर्). Daṇḍas are added. Any other emendation is marked **[uncertain]**. Where the normalised text equals the e-text apart from daṇḍas, the column says "(as e-text)".
- **Translations** are my own and literal.
- **Safe?** asks whether the verse can back product text under the M6a constraints: tendencies only; no diagnosis, no death timing, no longevity, no event-at-an-age timing.

## 0. The sixteen vargas, their purposes, and the D7 and D10 rules (ch. 6 षोडशवर्गाध्यायः, ch. 7 वर्गविवेकाध्यायः)

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| 6.3 | 385-386 | क्षेत्रं होरा च द्रेष्काणस्तुर्यांशः सप्तमांशकः नवांशो दशमांशश्च सूर्याम्शः षोडशांशकः | क्षेत्रं होरा च द्रेष्काणस्तुर्यांशः सप्तमांशकः । नवांशो दशमांशश्च सूर्यांशः षोडशांशकः ॥ (`सूर्याम्शः` → सूर्यांशः) | "Kṣetra (D1), horā (D2), dreṣkāṇa (D3), turyāṃśa (D4), saptamāṃśa (D7), navāṃśa (D9), daśāṃśa (D10), sūryāṃśa (D12), ṣoḍaśāṃśa (D16)," | List of vargas. Safe |
| 6.4 | 387-388 | विंशांशो वेदवाह्वंशो भांशस्त्रिंशांशकस्ततः खवेदांशोऽक्षवेदांशः षष्ठ्यंशश्च ततः परम् | विंशांशो वेदबाह्वंशो भांशस्त्रिंशांशकस्ततः । खवेदांशोऽक्षवेदांशः षष्ठ्यंशश्च ततः परम् ॥ (`वाह्वंशो` → बाह्वंशो **[uncertain]**; 7.5 reads `बाह्वंशे`) | "viṃśāṃśa (D20), vedabāhvaṃśa (D24), bhāṃśa (D27), then triṃśāṃśa (D30), khavedāṃśa (D40), akṣavedāṃśa (D45), and after that ṣaṣṭyaṃśa (D60)." | Word-numerals read right to left: veda 4 + bāhu 2 = 24; kha 0 + veda 4 = 40; akṣa 5 + veda 4 = 45. Safe |
| **6.10** (D7) | 402-403 | सप्तांशपास्त्वोजगृहे गणनीया निजेशतः युग्मराशौ तु विज्ञेयाः सप्तमर्क्षादिनायकात् | (as e-text) | "In an odd sign the lords of the saptāṃśas are counted from its own lord; in an even sign they are to be known from the lord of the 7th sign onward." | **D7 rule:** odd sign → parts start from the sign itself; even sign → from the 7th sign from it, counting forward. The verse gives no arc; 30°/7 is implied by the name. Safe (computation) |
| 6.11 | 404-405 | क्षारक्षीरौ च दध्याज्यौ तथेक्षुरससम्भवः मद्यश्द्धुजलावोजे समे श्द्धुजलादिकाः | क्षारक्षीरौ च दध्याज्यौ तथेक्षुरससम्भवः । मद्यशुद्धजलावोजे समे शुद्धजलादिकाः ॥ | "Salt-water, milk, curd, ghee, sugar-cane juice, liquor and pure water in odd signs; in even signs, beginning from pure water." | Names of the D7 parts, reversed in even signs. Safe |
| **6.13** (D10) | 408-409 | दशमांशाः स्वतश्चौजे युग्म तन्नवमात् स्मृताः दश पूर्वादिदिक्पाला इन्द्राऽग्नियमराक्षसाः | दशमांशाः स्वतश्चौजे युग्मे तन्नवमात् स्मृताः । दश पूर्वादिदिक्पाला इन्द्राग्नियमराक्षसाः ॥ (`युग्म` → युग्मे **[uncertain]**) | "The daśāṃśas in an odd sign are [counted] from the sign itself; in an even sign, from the 9th from it. The ten guardians of the directions from the east [are their deities]: Indra, Agni, Yama, the Rākṣasa," | **D10 rule:** odd sign → from itself; even sign → from the 9th from it; 3° parts. Safe (computation) |
| 6.14 | 410-412 | वरुणो मारुतश्चैव कुबेरेशानपद्मजाः अनन्तश्च क्रमादोजे समे वा व्युत्क्रमेण तु | (as e-text) | "Varuṇa, Māruta, Kubera, Īśāna, Padmaja (Brahmā) and Ananta: in order in an odd sign, in reverse order in an even one." | Only the deity order reverses in even signs; the sign count still runs from the 9th. Safe |
| 7.1 | 507-508 | अथ षोडशवर्गेषु विवेकं च वदाम्यहम् लग्ने देहस्य विज्ञानं होरायां सम्पदादिकम् | (as e-text) | "Now I state the discrimination of the sixteen vargas: in the lagna (D1), knowledge of the body; in the horā (D2), wealth and the like." | D2 = wealth. Safe |
| 7.2 | 509-511 | द्रेष्काणे भ्रातृजं सौख्यं तुर्यांशे भाग्यचिन्तनम् पुत्रपौत्रादिकानां वै चिन्तनं सप्तमांशके | (as e-text) | "In the dreṣkāṇa, happiness from siblings; in the turyāṃśa, fortune; in the saptamāṃśa, consideration of sons, grandsons and the like." | **D7 = children and grandchildren.** Safe |
| 7.3 | 512-513 | नवमांशे कलत्राणां दशमांशे महत्फलम् द्वादशांशे तथा पित्रोश्चिन्तनं षोडशांशके | (as e-text) | "In the navāṃśa, [consideration] of wives; in the daśāṃśa, the great result; in the dvādaśāṃśa, of the parents; in the ṣoḍaśāṃśa —" | **D10 = "mahat phala", literally "great fruit".** The text does **not** say career/profession; that is an interpretation. Safe if labelled so |
| 7.4 | 514-515 | सुखाऽसुखस्य विज्ञानं वाहनानां तथैव च उपासनाया विज्ञानं साध्यं विंशतिभागके | (as e-text) | "— knowledge of happiness and unhappiness and of vehicles; in the viṃśāṃśa, knowledge of worship is to be gained." | D16 comforts/vehicles, D20 worship. Safe |
| **7.5** | 516-517 | विद्याया वेदबाह्वंशे भांशे चैव बलाऽबलम् त्रिंशांशके रिष्टफलं खवेदांशे श्भुआ\!ऽश्भुम् | विद्याया वेदबाह्वंशे भांशे चैव बलाबलम् । त्रिंशांशके रिष्टफलं खवेदांशे शुभाशुभम् ॥ | "Of learning, in the vedabāhvaṃśa (D24); in the bhāṃśa (D27), strength and weakness; in the triṃśāṃśa (D30), evil results; in the khavedāṃśa (D40), good and bad." | **D24 = vidyā.** D30 = riṣṭa: do not use for health |
| 7.6 | 518 | अक्षवेदांशके चैव षष्ट्यंशेऽखिलमीक्षयेत् … | | "In the akṣavedāṃśa and ṣaṣṭyaṃśa let one examine everything." | Safe |

## 1. Career (10th house)

### 1.1 Significations and kāraka

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| **11.11** | 776-777 | राज्यं चाकाशंवृत्तिं च मानं चैव पितुस्तथा प्रवासस्य ऋणस्यापि व्योमस्थानान्निरीक्षणम् | राज्यं चाकाशवृत्तिं च मानं चैव पितुस्तथा । प्रवासस्य ऋणस्यापि व्योमस्थानान्निरीक्षणम् ॥ (`चाकाशंवृत्तिं` → चाकाशवृत्तिं **[uncertain]**) | "Rulership, ākāśa-vṛtti [uncertain: 'sky-livelihood', i.e. elevated occupation?] and honour, likewise of the father; of living abroad and of debt: examination from the 10th (vyoma) house." | 10th = authority, occupation (vṛtti), honour. Safe |
| **32.34** | 2403-2404 | सूर्यो गुरुः कुजः सोमो गुरुर्भौभः सितः शनिः गुरुश्चन्द्रसुतो जीवो मन्दश्च भवकारकाः | सूर्यो गुरुः कुजः सोमो गुरुर्भौमः सितः शनिः । गुरुश्चन्द्रसुतो जीवो मन्दश्च भावकारकाः ॥ (`भौभः` → भौमः; `भवकारकाः` → भावकारकाः **[uncertain]**) | "Sun, Jupiter, Mars, Moon, Jupiter, Mars, Venus, Saturn, Jupiter, the Moon's son (Mercury), Jupiter, Saturn are the kārakas of the houses [1-12]." | **10th kāraka = Mercury only.** BPHS here names neither the Sun nor Saturn for the 10th (§6.1) |
| 32.26 | 2386-2387 | स्वर्क्षे स्वोच्चे च मित्रर्क्षे मिथः केन्द्रगता ग्रहाः ते सर्वे कारकास्तेषु कर्मगस्तु विशेषतः | (as e-text) | "Planets in own, exaltation or friend's sign that are in kendras from one another are all kārakas; among them, especially the one in the 10th." | Yoga-kāraka; supports standing. Safe |
| 32.27 | 2388-2390 | यथा लग्ने सुखे कामे स्वोर्क्षोच्चस्था ग्रहा द्विज भवन्ति कारकाख्यास्ते विशेषेण च खे स्थिताः | … स्वर्क्षोच्चस्था … (`स्वोर्क्ष` → स्वर्क्ष **[uncertain]**) | "As, O twice-born, planets in own or exaltation sign in the lagna, 4th or 7th are called kārakas, and especially those in the 10th (kha)." | Safe |

### 1.2 Chapter 21 (कर्मभावफलाध्यायः, lines 1276-1325)

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| 21.2 | 1279-1281 | सबले कर्मभावेशे स्वोच्चे स्वांशे स्वराशिगे जातस्तातसुखेनाढ्यो यशस्वी श्भुकर्मकृत् | … यशस्वी शुभकर्मकृत् ॥ | "When the 10th lord is strong, in exaltation, own aṃśa or own sign: rich in happiness from the father, famous, a doer of good works." | Safe |
| 21.3 | 1282-1284 | कर्माधिपो बलोनश्चेत् कर्मवैकल्यमादिशेत् सैहिः केन्द्रत्रिकोणस्थो ज्योतिष्टोमादियागकृत् | … सैंहिः … (`सैहिः` → सैंहिः **[uncertain]**, = Rahu) | "If the 10th lord lacks strength, declare deficiency in work. Rahu in a kendra/trikoṇa: performer of sacrifices like the jyotiṣṭoma." | First half safe as a tendency |
| 21.4 | 1285-1286 | कर्मेशे श्भुसंयुक्ते श्भुस्थानगते तथा राजद्वारे च वाणिज्ये सदा लाभोऽन्यथान्यथा | कर्मेशे शुभसंयुक्ते शुभस्थानगते तथा । राजद्वारे च वाणिज्ये सदा लाभोऽन्यथान्यथा ॥ | "10th lord with benefics and in a good house: always gain at the royal court and in trade; otherwise, otherwise." | Safe |
| 21.5 | 1287-1288 | दशमे पापसंयुक्ते लाभे पापसमन्विते दुष्कृतिं लभते मर्त्यः स्वजनानां विदूषकः | (as e-text) | "Malefics in the 10th and the 11th: the man gets bad deeds [uncertain: duṣkṛti] and reviles his own people." | Moral judgment; do not use |
| 21.6 | 1289-1290 | कर्मेशे नाशराशिस्थे राहुणा संयुते तथा जनद्वेषी महामूर्खो दुष्कृतिं लभते नरः | (as e-text) | "10th lord in the 8th with Rahu: hater of people, a great fool, gets bad deeds." | **Do not use** |
| 21.8 | 1293-1294 | तुङ्गराशिं समाश्रित्य कर्मेशे गुरुसंयुते भाग्येशे कर्मराशिस्थे मानैश्वर्यप्रतापवान् | (as e-text) | "10th lord exalted with Jupiter, and the 9th lord in the 10th: honour, power and splendour." | Safe |
| 21.9 | 1295-1296 | लाभेशे कर्मराशिस्थे कर्मेशे लग्नसंयुते तावुभौ केन्द्रगौ वापि सुखजीवनभाग् भवेत् | (as e-text) | "11th lord in the 10th and the 10th lord in the lagna, or both in kendras: a comfortable livelihood." | Safe |
| 21.14 | 1305-1307 | केन्द्रत्रिकोणगे कर्मनाथे स्वोच्चसमाश्रिते गुरुणा सहिते दृष्टे स कर्मसहितो भवेत् | (as e-text) | "10th lord in a kendra/trikoṇa, exalted, joined or aspected by Jupiter: he is endowed with work." | Safe |
| **21.15** | 1308-1309 | कर्मेशे लग्नभावस्थे लग्नेशेन समन्विते केन्द्रत्रिकोणगे चन्द्रे सत्कर्मनिरतो भवेत् | (as e-text) | "10th lord in the lagna, joined with the lagna lord, and the Moon in a kendra or trikoṇa: devoted to good work." | Safe. Conjunctive (three conditions). Added 2026-10-31; the review's locator "line 1305" is 21.14 |
| 21.16 | 1310-1311 | कर्मस्थानगते मन्दे नीचखेचरसंयुते कर्मांशे पापसंयुक्ते कर्महीनो भवेन्नरः | (as e-text) | "Saturn in the 10th with a debilitated planet, and the karmāṃśa [uncertain: 10th's navāṃśa or D10] with a malefic: without work." | Soften or do not use |
| 21.18 | 1315-1316 | कर्मेशे नीचराशिस्थे कर्मस्थे पापखेचरे कर्मभात्कर्मगे पापे कर्मवैकल्यमादिशेत् | (as e-text) | "10th lord debilitated, a malefic in the 10th and in the 10th from the 10th: declare deficiency in work." | Safe as a tendency |
| 21.19-21 | 1317-1322 | (good fame: `सत्कीर्तिसहितो`, `ख्यातनामा`) | | 10th-house combinations giving good fame | Safe |
| **21.22** | 1323-1324 | इति कर्मफलं प्रोक्तं सङ्क्षेपेण द्विजोत्तम लग्नकर्मेशसम्बन्धादूह्यमन्यदपि स्वयम् | (as e-text) | "Thus the results of the 10th told in brief; infer the rest yourself from the relation of the lagna lord and the 10th lord." | General rule. Safe |

### 1.3 10th lord in each house (ch. 24, e-text verses 109-120, lines 1638-1663)

| Ref | Lines | E-text | Translation | Safe? |
|---|---|---|---|---|
| 24.109 | 1638-1639 | कर्मेशे लग्नगे जातो विद्वान् ख्यातो धनी कवीः बाल्ये रोगी सुखी पश्चाद् धनवृद्धिर्दिने दिने | "In the lagna: learned, famous, wealthy, a poet [`कवीः` → कविः **[uncertain]**]; sickly in childhood, happy later, wealth growing day by day." | Drop "sickly in childhood" |
| 24.110 | 1640-1641 | राज्येशे धनभावस्थे धनवान् गुणसंयुतः राजमान्यो वदान्यश्च पित्रादिसुखसंयुतः | "In the 2nd: wealthy, virtuous, honoured by the king, generous, happy through father etc." | Safe |
| 24.111 | 1642-1644 | कर्मेशे सहजे जातो भ्रातृभृत्यसुखान्वितः विक्रमी गुणसम्पन्नः वाग्मी सत्यरतो नरः | "In the 3rd: happiness from brothers and servants, valorous, virtuous, eloquent, truthful." | Safe |
| 24.112 | 1645-1646 | कर्मेशे सुखभावस्थे सुखी मातृहिते रतः यानभूमिगृहाधीशो गुणवान् धनवानपि | "In the 4th: happy, devoted to the mother, owner of vehicles, land and house, virtuous, wealthy." | Safe |
| 24.113 | 1647-1648 | कर्मेशे सुतभावस्थे सर्वविद्यासमन्वितः सर्वदा हृर्षसंयुक्तो धनवान् पुत्रवानपि | "In the 5th: endowed with all learning, always joyful [`हृर्ष` → हर्ष], wealthy, with sons." | Safe (also education) |
| 24.114 | 1649-1650 | कर्मेशे रिपुभावस्थे पितृसौख्यविवर्जितः चतुरोऽपि धनैर्हीनः शत्रुभिः परिपीडितः | "In the 6th: without happiness from the father; clever yet without wealth; harassed by enemies." | Tendency only |
| 24.115 | 1651-1653 | राज्येशे दारभावस्थे जातो दारसुखान्वितः मनस्वी गुणवान् वाग्मी सत्यधर्मरतः सदा | "In the 7th: happiness from the wife; high-minded, virtuous, eloquent, devoted to truth and dharma." | Safe |
| 24.116 | 1654-1655 | कर्मेशे रन्ध्रभावस्थे कर्महीनो भवेन्नरः दीर्घायुरप्यसौ जातः परनिन्दापरायणः | "In the 8th: without work; long-lived too; given to blaming others." | Drop "long-lived"; soften the rest |
| 24.117 | 1656-1657 | राज्येशे भाग्यभे जातो राजा राजकुलोद्भवः तत्समोऽन्यकुलोत्पन्नो धनपुत्रादिसंयुतः | "In the 9th: a king if of royal birth, equal to one if of another family; with wealth and sons." | Safe (status) |
| 24.118 | 1658-1659 | कर्मेशे राज्यभावस्थे सर्वकर्मपटुः सुखी विक्रमी सत्यवक्ता च गुरुभक्तिरतो नरः | "In the 10th: skilled in all work, happy, valorous, truthful, devoted to elders." | Safe |
| 24.119 | 1660-1661 | राज्येशे लाभभावस्थे जातो धनसुतान्वितः हर्षवान् गुणवांश्चापि सत्यवक्ता सदा सुखी | "In the 11th: wealth and sons, joyful, virtuous, truthful, always happy." | Safe |
| 24.120 | 1662-1663 | राज्येशे व्ययभावस्थे तस्य राजगृहे व्ययः शत्रुतोऽपि भयं नित्यं चतुरश्चापि चिन्तितः | "In the 12th: his spending is at the royal house; constant fear from enemies; clever but anxious." | Tendency only |

These readings are e-text only; printed edition not checked (review V18; 24.114 and 24.115 in particular). Only 24.109, 24.110, 24.116, 24.117, 24.118 and 24.120 carry a work or status clause; 24.111-115 and 24.119 have none (spec v0.4.0-draft §11.1).

## 2. Wealth (2nd and 11th houses)

### 2.1 Significations and kāraka

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| 11.3 | 756-758 | धनधान्यं कुटुम्बांश्च मृत्युजालममित्रकम् धातुरत्नादिकं सर्वं धनस्थानान्निरीक्षयेत् | (as e-text) | "Wealth and grain, family, the net of death [uncertain], the unfriendly [uncertain], metals, gems and the like: examine all from the 2nd." | Wealth part safe. **`मृत्युजाल` must not be used** |
| 11.12 | 778-779 | नानावस्तुभवस्यापि पुत्रजायादिकस्य च आयं वृद्धिं पशूनां च भवस्थानान्निरीक्षणम् | (as e-text) | "Of the arising of various things, of son, wife etc., income, growth, and of cattle: examination from the 11th." | 11th = income/gain. Safe |
| 32.34 | 2403-2404 | (see §1.1) | | | **2nd and 11th kāraka = Jupiter** |
| 32.35-36 | 2405-2410 | पुनस्तन्वादयो भावः स्थाप्यास्तेषां श्भुआ\!ऽश्भुम् लाभस्तृतीयो रन्ध्रश्च शत्रुसञ्ज्ञधनव्ययाः / एते भावाः समाख्याताः क्रूराख्या द्विजसत्तम एषां योगेन यो भावस्तस्य हानिः प्रजायते | पुनस्तन्वादयो भावाः स्थाप्यास्तेषां शुभाशुभम् । लाभस्तृतीयो रन्ध्रश्च शत्रुसञ्ज्ञधनव्ययाः ॥ एते भावाः … ॥ (`भावः` → भावाः **[uncertain]**) | "Again the houses from the body onward are set out with their good and bad: the 11th, 3rd, 8th, and those called enemy (6th), wealth (2nd) and loss (12th) are called cruel; whatever house is joined with them suffers loss." | **Conflicts in tone with ch. 13/22** (§6.6). Do not cite as "2nd/11th links help" |

### 2.2 Chapter 13 (धनभावफलाध्यायः, lines 826-855)

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| 13.1-2 | 827-830 | धनभावफलं वच्मि शृणु त्वं द्विजसत्तम धनेशो धनभावस्थः केन्द्रकोणगतोऽपि वा / धनवृद्धिकरो ज्ञेयस्त्रिकस्थो धनहानिकृत् धनदश्च धने सौम्यः पापो धनविनाशकृत् | (as e-text) | "I tell the results of the 2nd. The 2nd lord in the 2nd, or in a kendra or koṇa, increases wealth; in a trika (6/8/12) it causes loss of wealth. A benefic in the 2nd gives wealth; a malefic destroys it." | **Core rule.** Safe as tendencies |
| 13.3 | 831-832 | धनाधिपो गुरुर्यस्य धनभावगतो भवेत् भौमेन सहितो वाऽपि धनवान् स नरो भवेत् | (as e-text) | "One whose 2nd lord is Jupiter placed in the 2nd, or joined with Mars: wealthy." | Safe |
| **13.4** | 833-834 | धनेशे लाभभावस्थे लाभेशे वा धनं गते तावुभौ केन्द्रकोणस्थौ धनवान् स नरो भवेत् | (as e-text) | "2nd lord in the 11th, or the 11th lord in the 2nd, [or] both in kendras/koṇas [uncertain: alternative or added condition]: wealthy." | **2nd-11th association.** Safe |
| 13.5 | 835-837 | धनेशे केन्द्रराशिस्थे लाभेशे तत्त्रिकोणगे गुरुश्क्रुयुते दृष्टे धनलाभमुदीरयेत् | … गुरुशुक्रयुते … | "2nd lord in a kendra, the 11th lord in a trikoṇa from it [uncertain: from what], joined or aspected by Jupiter and Venus: gain of wealth." | Safe |
| 13.6 | 838-840 | धनेशो रिपुभावस्थो लाभेशस्तद्गतो यदि धनायौ पापयुक्तौ वा दृष्टौ निर्धन एव सः | (as e-text) | "2nd lord in the 6th with the 11th lord there, or the 2nd and 11th joined/aspected by malefics: poor." | Soften ("financial strain") |
| 13.7 | 841-842 | धनलाभाधिपावस्तौ पापग्रहसमन्वितौ जन्मप्रभृतिदारिद्रयं भिक्षान्नं लभते नरः | … दारिद्र्यं … | "2nd and 11th lords combust and with malefics: poverty from birth; lives on begged food." | **Do not use** |
| 13.8 | 843-844 | षष्ठेऽष्टमे व्यये वाऽपि धनलाभाधिपौ यदि लाभे कुजोधने राहू राजदण्डाद् धनक्षयः | … लाभे कुजो धने राहू … (`राहू` read राहुः **[uncertain]**) | "2nd and 11th lords in 6/8/12, Mars in the 11th, Rahu in the 2nd: loss of wealth by royal punishment." | **Do not use** |
| 13.9 | 845-846 | लाभे जीवे धने श्क्रुए\! धनेशे श्भुसंयुते व्यये च श्भुसंयुक्ते धर्मकार्ये धनव्ययः | लाभे जीवे धने शुक्रे धनेशे शुभसंयुते । व्यये च शुभसंयुक्ते धर्मकार्ये धनव्ययः ॥ | "Jupiter in the 11th, Venus in the 2nd, the 2nd lord and the 12th with benefics: spending on religious works." | Safe |
| 13.10 | 847-848 | स्वभोच्चस्थे धनाधीशे जातको जनपोषकः परोपकारी ख्यातश्च विज्ञेयो द्विजसत्तम | (as e-text) | "2nd lord in own/exaltation sign: supports people, helps others, famous." | Safe |
| 13.11 | 849-851 | स्थिते पारावतांशादौ धनेशे श्भुसंयुते तद्गृहे सर्वसम्पत्तिर्विनायासेन जायते | … शुभसंयुते … | "2nd lord in pārāvatāṃśa or higher, with benefics: all prosperity in that house without effort." | Needs vaiśeṣikāṃśa (ch. 6, from line 486). Safe |
| 13.12 | 852-853 | नेत्रेशे बलसंयुक्ते शोभनाक्षो भवेन्नरः षष्ठाष्टमव्ययस्थे च नेत्रवैकल्यवान् भवेत् | (as e-text) | "Lord of the eyes (2nd) strong: fine eyes; in 6/8/12: an eye defect." | **Do not use** (body part) |
| 13.13 | 854-855 | धनेशे पापसंयुक्ते धने पापसमन्विते पिश्नुओ\!ऽसत्यवादी च वातव्याधिसमन्वितः | … पिशुनोऽसत्यवादी … | "2nd lord and the 2nd with malefics: slanderer, liar, afflicted with vāta disease." | **Do not use** |

### 2.3 Chapter 22 (लाभभावफलाध्यायः, lines 1326-1352)

| Ref | Lines | E-text | Translation | Safe? |
|---|---|---|---|---|
| 22.2 | 1329-1330 | लाभाधिपो यदा लाभे तिष्ठेत् केन्द्रत्रिकोणयोः बहुलाभं तदा कुर्यादुच्चे सूर्यांशगोऽपि वा | "11th lord in the 11th or in kendras/trikoṇas: much gain; also when exalted or in a sūryāṃśa [uncertain: D12]." | Safe |
| 22.3 | 1331-1333 | लाभेशे धनराशिस्थे धनेशे केन्द्रसंस्थिते गुरुणा सहिते भावे गुरुलाभं विनिर्दिशेत् | "11th lord in the 2nd, 2nd lord in a kendra, the house [uncertain: which] with Jupiter: great gain." | Safe |
| 22.4-8 | 1334-1346 | e.g. 22.4 `… षट्त्रिंशे वत्सरे प्राप्ते सहस्रद्वयनिष्कभाक्` | "… at 36, owner of 2000 niṣkas" (22.4, 22.5, 22.8 give ages; 22.6 a sum; 22.7 wealth and ornaments) | **Do not use** (sums and ages) |
| **22.9** | 1347-1348 | धनेशे लाभराशिस्थे लाभेशे धनराशिगे विवाहात्परतश्चैव बहुभाग्यं समादिशेत् | "2nd lord in the 11th and 11th lord in the 2nd (exchange): much fortune after marriage." | Safe; "after marriage" is light timing |
| 22.11 | 1351-1352 | लाभेशे नीचभेऽस्ते वा त्रिके पापसमन्विते कृते भूरिप्रयत्नेऽपि नैव लाभः कदाचन | "11th lord debilitated, combust, or in a trika with malefics: even with great effort, never gain." | Soften ("gains come slowly") |

### 2.4 2nd and 11th lords (ch. 24) and the dhana-yoga chapter (ch. 41)

| Ref | Lines | E-text | Translation | Safe? |
|---|---|---|---|---|
| 24.14 | 1415-1416 | धनेशे धनगे जातो धनवान् गर्वसंयुतः द्विभार्यो बहुभार्यो वा सुतहीनः प्रजायते | "2nd lord in the 2nd: wealthy, proud; two or many wives; without sons." | Wealth clause only |
| 24.16 | 1419-1421 | धनेशे सुखभावस्थे सर्वसम्पतसमन्वितः गुरुणा संयुते स्वोच्चे राजतुल्यो नरो भवेत् | "2nd lord in the 4th: all wealth [`सम्पत` → सम्पत्]; with Jupiter, exalted: like a king." | Safe |
| 24.18 | 1424-1425 | धनेशे रिपुभावस्थे सश्भुए\! शत्रुतो धनम् सपापे शत्रुतो हानिर्जङ्घावैकल्यवान् भवेत् | "2nd lord in the 6th: with a benefic, wealth from enemies; with a malefic, loss from enemies and a defect of the shanks." [`सश्भुए\!` → सशुभे] | Wealth clause only |
| 24.23 | 1436-1437 | धनेशे लाभभावस्थे सर्वलाभसमन्वितः सदोद्योगयुतो मानी कीर्तिमान् जायते नरः | "2nd lord in the 11th: all gains, always enterprising, honoured, famous." | Safe |
| 24.24 | 1438-1440 | धनेशे व्ययभावस्थे साहसी धनवर्जितः परभाग्यरतस्तस्य ज्येष्ठापत्यसुखं नहि | "2nd lord in the 12th: bold, without wealth, enjoying others' fortune; no happiness from the eldest child." | Soften the wealth clause |
| 24.121 | 1664-1666 | लाभेशे लग्नगे जातः सात्त्विको धनवान् सुखी समदृष्टिः कविर्वाग्मी सदा लाभसमन्वितः | "11th lord in the lagna: sāttvic, wealthy, happy, impartial, a poet, eloquent, always gaining." | Safe |
| 24.122 | 1667-1668 | लाभेशे धनभावस्थे जातः सर्वधनान्वितः सर्वसिद्धियुतो दाता धार्मिकश्च सुखी सदा | "11th lord in the 2nd: all wealth and accomplishments, generous, righteous, always happy." | Safe |
| 24.131 | 1686-1687 | लाभेशे लाभभावस्थे लाभः सर्वेषु कर्मसु पाण्डित्यं च सुखं तस्य वर्द्धते च दिने दिने | "11th lord in the 11th: gain in all undertakings; learning and happiness grow daily." | Safe |
| 41.1 | 3140-3141 | अथाऽतः सम्प्रवक्ष्यामि धनयोगं विशेषतः यस्मिन् योगे समुत्पन्नो निश्चितो धनवान् भवेत् | "Now I state the special wealth yogas, born in which one is surely wealthy." | Heading |
| 41.2-8 | 3142-3158 | e.g. 41.2 पञ्चमे भृगुजक्षेत्रे तस्मिन् श्क्रुए\!ण संयुते लाभे भौमेन संयुक्ते बहुद्रव्यस्य नायकः | "The 5th in Venus's sign with Venus in it, Mars in the 11th: master of much wealth" (seven such 5th-sign/11th-occupant pairs) | Safe |
| 41.9-15 | 3159-3174 | e.g. 41.9 भानुक्षेत्रगते लग्ने तस्मिन् भानुयुते पुनः भौमेन गुरुणा युक्ते दृष्टे जातो युतो धनैः | "Lagna in the Sun's sign with the Sun in it, joined/aspected by Mars and Jupiter: wealthy" (one per lagna sign-lord) | Safe |
| **41.16** | 3175-3176 | धनदौ धर्मधीनाथौ ये वा ताभ्यां युता ग्रहाः तेऽपि स्वस्वदशाकाले धनदा नाऽत्र संशयः | "The lords of the 9th and 5th give wealth, and so do planets joined with them, in their own daśās; no doubt." | **Wealth-givers = 5th and 9th lords** (§6.6). Natal half only; drop the daśā clause |
| 41.17 | 3177-3178 | ग्रहाणामुक्तयोगेषु क्रूरसौम्यविभागतः बलाबलविवेकेन फलमूह्यं विचक्षणैः | "In these yogas the wise infer the result by dividing cruel from benign and judging strength." | Grading by strength. Safe |

## 3. Health: tendencies only

**The 8th is not used.** In BPHS it is longevity, not illness: 11.9 (lines 771-772, `आयु रणं रिपुं चापि दुर्गं मृतधनं तथा गत्यनुकादिकं सर्वं पश्येद्रन्ध्राद्विचक्षणः`, "longevity, battle, enemy, fortress, wealth of the dead, and the course after death [uncertain: गत्यनुकादिकं]: see from the 8th"). Ch. 19 (आयुर्भावफलाध्यायः, from line 1161) is the same: 19.1-2, lines 1162-1165: `आयुःस्थानाधिपः केन्द्रे दीर्घमायुः प्रयच्छति` ("8th lord in a kendra gives long life"), and with malefics `करोत्यल्पायुषं` ("makes short-lived").

### 3.1 General statements (usable as tendencies)

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| 11.2 | 753-755 | (see decision-tables §7.1) | | "Body, appearance, knowledge, complexion, strength and weakness, happiness, sorrow, nature: from the lagna." | Lagna = body/vitality. Safe |
| 11.7 | 767-768 | मातुलान्तकशङ्कानां शत्रूंश्चैव व्रणादिकान् सपत्नीमातरं चापि षष्ठभावान्निरीक्षयेत् | (as e-text) | "Maternal uncle, fears of death (antaka-śaṅkā), enemies, wounds and the like, and the stepmother: from the 6th." | 6th = wounds/injury. **Drop antaka-śaṅkā** |
| 12.1 | 791-793 | सपापो देहपोऽष्टारिव्ययगो देहसौख्यहृत् केन्द्रे कोणे स्थितोऽङ्गेशः सदा देहसुखं दिशेत् | (as e-text) | "Lagna lord with a malefic or in the 8th/6th/12th takes away bodily happiness; in a kendra or koṇa it always gives bodily happiness." | Already in use. Safe |
| 12.2 | 794-795 | लग्नपोऽस्तङ्गतो नीचे शत्रुभे रोगकृद् भवेत् श्भुआः\! केन्द्रत्रिकोणस्था सर्वरोगहराः स्मृताः | … शुभाः केन्द्रत्रिकोणस्था सर्वरोगहराः स्मृताः ॥ | "Lagna lord combust, debilitated or in an enemy's sign causes illness; benefics in kendras/trikoṇas remove all illness." | General "roga", no named disease. Safe as a tendency |
| 12.3 | 796-797 | लग्ने चन्द्रेऽथव क्रूरग्रहैर्दृष्टेऽथवा युते श्भुदृष्टिविहीने च जन्तोर्देहसुखं न हि | लग्ने चन्द्रेऽथवा … शुभदृष्टिविहीने … | "Lagna or Moon aspected or joined by cruel planets with no benefic aspect: no bodily happiness." | Safe |
| 12.4 | 798-800 | लग्ने सौम्ये सुरूपः स्यात् क्रूरेरूपविवर्जितः सौम्यखेटैर्युते दृष्टे लग्ने देहसुखान्वितः | (as e-text) | "Benefic in the lagna: handsome; a cruel one: lacking looks; lagna with/aspected by benefics: bodily happiness." | Drop the looks clause |
| 12.5 | 801-803 | लग्नेशो ज्ञा गुरुर्वाऽपि श्क्रुओ\! वा केन्द्रकोणगः दीर्घायुर्धनवान् जातो बुद्धिमान् राजवल्लभः | … शुक्रो वा … | "Lagna lord Mercury, Jupiter or Venus in a kendra/koṇa: long-lived, wealthy, intelligent, dear to the king." | **Drop दीर्घायु** |
| 12.6 | 804-805 | लग्नेशे चरराशिस्थे श्भुग्रहनिरीक्षिते कीर्तिश्रीमान् महाभोगी देहसौख्यसमन्वितः | … शुभग्रहनिरीक्षिते … | "Lagna lord in a movable sign aspected by benefics: famous, prosperous, great enjoyer, with bodily happiness." | Safe |
| 17.1 | 1000-1001 | अथ विप्र फलं वक्ष्ये षष्ठभावसमुद्भवम् देहे रोगव्रणाद्यं तत् श्रूयतामेकचेतसा | (as e-text) | "Now I state the results arising from the 6th: disease, wounds and the like in the body." | Framing. Safe |
| 17.13b-14a | 1027-1029 | रोगस्थानगते पापे तदीशे पापसंयुते राहुणा संयुते मन्दे सर्वदा रोगसंयुतः | (as e-text) | "A malefic in the 6th, its lord with a malefic, Saturn with Rahu: always afflicted with illness." | General; soften "always" |
| 17.10 (end) | 1021-1022 | … बुधेन पित्तं गुरुणा रोगाभावं विनिर्दिशेत् | | "… with Mercury, bile; with Jupiter, declare absence of disease." | Part of a 17.9b combination; only the Jupiter clause is general |
| 24.61 | 1527-1529 | षष्ठेशे लग्नगे जातो रोगवान् कीर्तिसंयुतः आत्मशत्रुर्धनी मानी साहसी गुणवान् नरः | | "6th lord in the lagna: sickly, famous, his own enemy, wealthy, honoured, bold, virtuous." | General "rogavān". With care |
| 24.68 | 1544-1545 | षष्ठेशेऽष्टमगे जातो रोगी शत्रुर्मनीषिणाम् परद्रव्याभिलाषी च परदाररतोऽशुचिः | | "6th lord in the 8th: sickly, enemy of the wise, covets others' goods, adulterous, impure." | Insults; do not use |
| 24.126 | 1675-1676 | लाभेशे रोगभावस्थे जातो रोगसमन्वितः क्रूरबुद्धिः प्रवासी च शत्रुभि परिपीडितः | | "11th lord in the 6th: with illness, cruel-minded, living abroad, harassed by enemies." | With care |

### 3.2 Verses naming diseases or body parts (do not use)

| Ref | Lines | Content | Why not |
|---|---|---|---|
| 12.11b-15 | 816-825 | Body parts by drekkāṇa (head, eyes, ears, nose, cheeks, jaw, mouth; neck, shoulders, arms, sides, heart, chest, navel; bladder, genitals, anus, testicles, thighs, knees, shanks, feet). "In the part where a malefic sits, declare a wound; with benefics, a mark." | Wound/scar location |
| 13.12 | 852-853 | 2nd lord in 6/8/12 → eye defect | Organ defect |
| 13.13 | 854-855 | vāta-vyādhi | Named disease |
| 17.2-5 | 1002-1011 | Wounds (vraṇa) by planet: Sun head; Moon face; Mars neck; Mercury navel; Jupiter nose; Venus eyes; Saturn feet; Rahu belly; Ketu likewise [uncertain: line 1008 `मुखे कण्ठे भौमेन` pairs face with the Moon and neck with Mars] | Body-part diagnosis |
| 17.6 | 1012-1013 | mouth disease (`मुखरुक्`) | Named disease |
| 17.7-9a | 1014-1019 | kuṣṭha: generic, white, black, red | Named, stigmatising |
| 17.9b-12 | 1019-1026 | Fever and boils (`ज्वरगण्डः`), glands, weapon wounds, bile, kapha; harm from women, a caṇḍāla, water | Named diseases |
| 17.14b-25 | 1030-1054 | Disease **at ages**: fever at 6 and 12, kuṣṭha at 19 and 22, consumption (`क्षयरोगता`) at 26, gulma at 29/30, red kuṣṭha at 55, vāta at 59, fear of animals at 8, fire at 1-2, birds at 3, water at 5/9, eruptions at 10/30, gland/urinary trouble at 18/22 | Diagnosis plus timing. **Must not use** |
| 17.28 | 1061-1062 | fear of dogs at 10/19 (`श्नुकाद्भीति`) | Timing |
| 24.18b | 1424-1425 | shank defect (`जङ्घावैकल्य`) | Body part |
| 24.47 | 1493-1494 | 4th lord in the 11th → fear of a hidden disease (`गुप्तरोगभय`) | Insinuating |
| 24.56 | 1514-1516 | 5th lord in the 8th → cough and asthma (`कासश्वास`) | Named disease |
| 24.73 | 1555-1556 | 7th lord in the lagna → vāta disease (`वातरुज`) | Named disease |
| 24.123 | 1669-1670 | 11th lord in the 3rd → fear of colic (`शूलरोगभयं`) | Named disease |
| 24.133 | 1690-1691 | 12th lord in the lagna → kapha disease | Named disease |
| 3.23-31 | 138-157 | Planet constitutions (Sun/Mars pitta, Moon vāta-kapha, Mercury mixed, Jupiter kapha, Venus kapha-vāta, Saturn vāta) and 3.31 tissues (bone, blood, marrow, skin, fat, semen, sinew, Sun onward) | Invites diagnosis |

## 4. Children (5th house)

### 4.1 Significations and kārakas

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| 11.6 | 764-766 | यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् पुत्रराज्यापभ्रांशादीन् पश्येत् पुत्रालयाद् बुधः | … पुत्रराज्यापभ्रंशादीन् … (`भ्रांश` → भ्रंश **[uncertain]**) | "Yantra and mantra, learning, the working [uncertain: prabandhaka] of intellect, sons, loss of kingdom [uncertain] and the like: the wise see from the 5th." | 5th = children **and** learning. Safe |
| **32.23** | 2378-2379 | कुजात् तृतीयतो भ्राता बुधात् षष्ठे च मातुलः देवेज्यात् पञ्चमात् पुत्रो दाराः श्क्रुआ\!च्च सप्तमे | … दाराः शुक्राच्च सप्तमे ॥ | "From the 3rd from Mars, the brother; from the 6th from Mercury, the maternal uncle; from the 5th from Jupiter, the son; and the wife from the 7th from Venus." | Children counted from the 5th from Jupiter. Safe |
| 32.34 | 2403-2404 | (see §1.1) | | | **5th kāraka = Jupiter** |
| 32.33 | 2401-2402 | सुते सुतं विजानीयात् पत्नीं सप्तमभावतः सुतभवे ग्रहो यः स्यात् सोऽपि कारक उच्यते | … सुतभावे … (**[uncertain]**) | "Know the son from the 5th, the wife from the 7th; a planet in the 5th is also called a kāraka." | Safe |
| 32.20 | 2372-2373 | बुधान्मातृसजातीया मातुलाद्याश्च बान्धवाः गुरोः पितामहः श्क्रुआ\!त् पतिः पुत्रः शनैश्चरात् | … शुक्रात् पतिः पुत्रः शनैश्चरात् ॥ | "From Mercury, the mother's kin and the maternal uncle; from Jupiter, the paternal grandfather; from Venus, the husband; the son from Saturn." | **Sthira-kāraka list gives Saturn for the son** (§6.5). Do not use unresolved |
| 32.14 | 2360-2361 | तन्न्यूनांशः पितातस्मादल्पांशः पुत्रकारकः … | | "… the next lower in degrees is the putra-kāraka …" | The chara putrakāraka (Jaimini-style). Noted, not proposed |
| 7.2 / 6.10 | 509-511 / 402-403 | (see §0) | | D7 for children; D7 rule | Safe |

### 4.2 Chapter 16 (पञ्चमभावफलाध्यायः, lines 924-997)

| Ref | Lines | E-text | Translation | Note / safe? |
|---|---|---|---|---|
| 16.1-2 | 925-929 | अथ पञ्चमभावस्य कथयामि फलं द्विज लग्नपे सुतभावस्थे सुतपे च सुते स्थिते / केन्द्रत्रिकोणसंस्थे वा पूर्णं पुत्रसुखं वदेत् षष्ठाष्टमव्ययस्थे तु सुताधीशे त्वपुत्रता | "I tell the results of the 5th. Lagna lord in the 5th and 5th lord in the 5th, or in a kendra/trikoṇa: full happiness from children. 5th lord in 6/8/12: childlessness." | First half safe. **Never state "aputratā"**; at most "children's matters need care" |
| 16.3 | 930-931 | सुतेशेस्तङ्गते वाऽपि पापाक्रान्ते च निर्बले तदा न जायते पुत्रो जातो वा म्रियते ध्रुवम् | "5th lord combust, or overpowered by malefics and weak: no son is born, or one born surely dies." | **Must not use** |
| 16.4-6 | 932-937 | (`म्रियते प्रथमापत्यं`, `काकबन्ध्या`) | Firstborn dies; the wife bears only one child | **Must not use** |
| **16.7** | 938-940 | भाग्येशो मूर्तिवर्ती चेत् सुतेशो नीचगो यदि सुते केतुबुधौ स्यातां सुतं कष्टाद् विनिर्दिशेत् | "If the 9th lord is in the lagna, the 5th lord debilitated, and Ketu and Mercury in the 5th: declare a son with difficulty." | Conjunctive (three conditions). *kaṣṭāt* usable softly as "needs patience"; the debilitated 5th lord is one clause of it (editorial split) |
| 16.8 | 941-942 | षष्ठाष्टमव्ययस्थो वा नीचो वा शत्रुराशिगः सुतेशश्च सुते तस्य कष्टात् पुत्रं विनिर्दिशेत् | "[A graha] in the 6th, 8th or 12th, or debilitated, or in an enemy sign, and the 5th lord in the 5th [uncertain: subject of the first half]: declare a son with difficulty." | Subject uncertain; supports the debilitation clause only by analogy. Re-checked 2026-10-31 (the earlier locator 940-942 was wrong: 940 ends 16.7) |
| 16.9-11 | 943-948 | (`दत्तादयः सुताः`, `दत्तसुतोद्भवः`) | Adopted sons; raised by three mothers | Do not use |
| **16.12** | 949-951 | सुते ज्ञजीवश्क्रुऐ\!श्च सबलैरवलोकिते भवन्ति बहवः पुत्राः सुतेशे हि बलान्विते | "5th aspected by strong Mercury, Jupiter and Venus [`श्क्रुऐ\!श्च` → शुक्रैश्च], and the 5th lord strong: many sons." | Safe (as "well supported") |
| 16.13 | 952-954 | सुतेशे चन्द्रसंयुक्ते तद्द्रेष्काणगतेऽपि वा तदा हि कन्यकोत्पत्तिः प्रवदेद् दैवचिन्तकः | "5th lord with the Moon or in its drekkāṇa [uncertain]: the astrologer declares daughters." | **Do not use** (sex of child) |
| 16.14-15 | 955-958 | (`परजातं`) | Child begotten by another | **Must not use** |
| **16.16** | 959-961 | पुत्रस्थानाधिपे स्वोच्चे लग्नाद्वा द्वित्रिकोणगे गुरुणा संयुते दृष्टे पुत्रभाग्यमुपैति सः | "5th lord exalted, or in the 2nd or a trikoṇa from the lagna [uncertain: द्वित्रिकोणगे], joined or aspected by Jupiter: he gains the fortune of sons." | Safe |
| 16.17 | 962-963 | त्रिचतुःपापसंयुक्ते सुते सौम्याविवर्जिते सुतेशे नीचराशिस्थे नीचसंस्थौ भवेच्छिशुः | "5th with 3-4 malefics and no benefics, 5th lord debilitated: the child … [uncertain: नीचसंस्थौ]" | Unclear; do not use |
| 16.18-20 | 964-970 | birth of a son at 32/33, 30/36, 40 | | **Do not use** (age timing) |
| 16.21-23 | 971-977 | `पुत्रमृत्युदः`, `सुतक्षयः`, `पुत्रशोक` at given ages | | **Must not use** |
| 16.24-31 | 978-995 | 10, 9, 8, 7, 6 or one son; 16.29 `त्रिप्रजामृतिः`; sons by another wife | | Do not use |
| 16.32 | 996-997 | `जातं जातं शिशुंहन्ति दीर्घायुश्च स्वयं भवेत्` | "kills each child born; he himself is long-lived" | **Must not use** |

### 4.3 5th lord in houses (ch. 24, verses 49-60, lines 1498-1526)

| Ref | Lines | E-text | Translation | Safe? |
|---|---|---|---|---|
| 24.50 | 1500-1501 | सुतेशे धनगे जातो बहुपुत्रो धनान्वितः कुटुम्बपोषको मानी स्त्रीप्रियः सुयशा भुवि | "In the 2nd: many sons, wealthy, supports family, honoured, dear to women, famed." | Safe |
| 24.53 | 1507-1509 | सुतेशे सुतभावस्ते श्भुआ\!ढ्ये पुत्रवान् नरः पापाढ्येऽपत्यहीनोऽसौ गुणवान् मित्रवत्सलः | "In the 5th: with a benefic, has sons; with a malefic, without offspring; virtuous, fond of friends." [`सुतभावस्ते` → सुतभावस्थे **[uncertain]**; `श्भुआ\!ढ्ये` → शुभाढ्ये] | Benefic half only |
| 24.54 | 1510-1511 | सुतेशे रिपुभावस्थे पुत्रः शत्रुसमो भवेत् मृतापत्योऽथवा जातो दत्तक्रीतसुतोऽथवा | "In the 6th: the son is like an enemy; or children die; or adopted or bought sons." | **Do not use** |
| 24.55 | 1512-1513 | सुतेशे सप्तमे मानी सर्वधर्मसमन्वितः पुत्रादिसुखयुक्तश्च परोपकरणे रतः | "In the 7th: honoured, righteous, happy through children, helps others." | Safe |
| 24.57 | 1517-1519 | सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः | "In the 9th: the son becomes a king or like one; or he himself is an author, famous, the lamp of the family." | Safe |
| 24.58 | 1520-1521 | सुतेशे राज्यभावस्थे राजयोगो हि जायते अनेकसुखभोगी च ख्यातकीर्तिर्नरो भवेत् | "In the 10th: a rāja-yoga arises; many pleasures; renowned." | Safe |
| 24.60 | 1525-1526 | सुतेशे व्ययभावस्थे जातः पुत्रसुखोज्ज्ञितः दत्तपुत्रयुतो वाऽसौ क्रीतपुत्रान्वितोऽथवा | "In the 12th: without happiness from sons; adopted or bought son." | Do not use |
| 24.125 | 1673-1674 | लाभेशे सुतभावस्थे भवन्ति सुखिनः सुताः विद्यवन्तोऽपि सच्छीलाः स्वयं धर्मरतः सुखी | "11th lord in the 5th: the sons are happy, learned, well-conducted; he is righteous and happy." | Safe |

## 5. Education

**What BPHS says.** Learning (vidyā) belongs to the **5th** (11.6) and to the **D24** (7.5). The lagna gives "jñāna" (11.2). The 4th-house signification verse (11.5) does **not** list learning, and ch. 15 (सुख, lines 893-922) has no vidyā verse. The 4th connects to learning only through 4th-lord placements (24.37, 24.40, 24.43). Jupiter gives knowledge (3.13, 3.27); Mercury gives **speech** (3.12). **NOT LOCATED: a BPHS verse naming Mercury as significator of learning.** I searched `विद्य`, `बुद्धि`, `ज्ञान` and `शास्त्र` in ch. 3, 11-24 and 32; 3.26 (lines 145-146) gives only Mercury's appearance and doṣa. Phaladīpikā 15.15 does name Mercury for vidyā (§7).

| Ref | Lines | E-text | Normalised | Translation | Note / safe? |
|---|---|---|---|---|---|
| **11.6** | 764-766 | (see §4.1) | | "… learning, intellect … from the 5th." | **5th = learning.** Safe |
| 11.5 | 762-763 | वाहनान्यथ बन्धूंश्च मातृसौख्यादिकान्यपि निधि क्षेत्रं गृहं चापि चतुर्थात् परिचिन्तयेत् | … निधिं … (**[uncertain]**) | "Vehicles, relatives, the mother's happiness and the like, treasure, land and house: from the 4th." | **No vidyā in the 4th** |
| **7.5** | 516-517 | (see §0) | | "Of learning, in the D24." | Safe |
| 3.12 | 113-114 | सर्वात्मा च दिवानाथो मनः कुमुदबान्धवः सत्त्वं कुजो बुधैः प्रोक्तो बुधो वाणीप्रदायकः | (as e-text) | "The Sun is the soul of all, the Moon the mind; the wise call Mars strength; Mercury the giver of speech." | Mercury = speech/communication |
| **3.13** | 115-116 | देवेज्यो ज्ञानसुखदो भृगुर्वीर्यप्रदायकः ऋषिभिः प्राक्तनैः प्रोक्तश्छायासूनुश्च दुःखदः | (as e-text) | "Jupiter gives knowledge and happiness, Venus potency; Saturn, son of Chāyā, is called by the ancient sages the giver of sorrow." | **Jupiter = knowledge.** Safe |
| 3.14 | 117-118 | रविचन्द्रौ तु राजानौ नेता ज्ञेयो धरात्मजः बुधो राजकुमारश्च सचिवौ गुरुभार्गवौ | (as e-text) | "Sun and Moon kings, Mars the commander, Mercury the prince, Jupiter and Venus ministers." | Background |
| 3.27 | 147-149 | बृहद्गात्रो गुरुश्चैव पिङ्गलो मूर्द्धजेक्षणे कफप्रकृतिको धीमान् सर्वशास्त्रविशारदः | (as e-text) | "Jupiter: large-bodied, tawny hair and eyes, kapha nature, intelligent, expert in all śāstras." | Safe |
| 24.37 | 1469-1470 | सुखेशे लग्नगे जातो विद्यागुणविभूषितः भूमिवाहनसंयुक्तो मातुः सुखसमन्वितः | (as e-text) | "4th lord in the lagna: adorned with learning and virtues, land, vehicles, mother's happiness." | Safe |
| 24.40 | 1476-1478 | सुखेशे सुखभावस्थे मन्त्री सर्वधनान्वितः चतुरः शीलवान् मानी ज्ञानवान् स्त्रीप्रियः सुखी | (as e-text) | "4th lord in the 4th: a minister, wealthy, clever, well-conducted, honoured, knowledgeable, happy." | Safe |
| 24.43 | 1485-1486 | सुखेशे सप्तमे जातो बहुविद्यासमन्वितः पित्रार्जितधनत्यागी सभायां मूकवद् भवेत् | (as e-text) | "4th lord in the 7th: much learning; gives up the father's wealth; mute-like in assemblies." | First clause |
| 24.25, 24.35 | 1441-1443, 1464-1465 | … विद्याहीनोऽपि बुद्धिमान् / … विद्याहीनोऽपि मेधावी … | | "3rd lord in the lagna / 11th: though without learning, intelligent/clever." | Do not use the negative |
| 24.49 | 1498-1499 | सुतेशे लग्नगे जातो विद्यान् पुत्रसुखान्वितः कदर्यो वक्रचित्तश्च परद्रव्यापहारकः | | "5th lord in the lagna: learned [`विद्यान्` → विद्वान् **[uncertain]**], happy with sons; miserly, crooked, steals." | First clause only |
| 24.52 | 1504-1506 | सुतेशे सुखभावस्थे सुखी मातृसुखान्वितः लक्ष्मीयुक्तः सुबुद्धिश्च राज्ञोऽमात्योऽथवा गुरुः | | "5th lord in the 4th: happy, mother's happiness, prosperous, good intellect, a king's minister or a teacher." | Safe |
| 24.59 | 1522-1524 | सुतेशे लाभगे जातो विद्यावान् जनवल्लभः ग्रन्थकर्ता महादक्षो बहुपुत्रधनान्वितः | | "5th lord in the 11th: learned, popular, an author, very skilful, many sons and wealth." | Safe |
| 24.113 | 1647-1648 | (see §1.3) | | "10th lord in the 5th: all learning." | Safe |
| 24.131 | 1686-1687 | (see §2.4) | | "11th lord in the 11th: learning (pāṇḍitya) grows." | Safe |
| 41.20-21 | 3185-3188 | पारिजाते सुताधीशे विद्या चैव कुलोचिता उत्तमे चोत्तमा ज्ञेया गोपुरे भुवनाङ्किता / सिंहासने तथा वाच्या साचिव्येन समन्विता पारावते च विज्ञेया ब्रह्मविद्या द्विजोत्तम | (as e-text) | "5th lord in pārijāta: learning befitting the family; in uttama, excellent; in gopura, world-famed; in siṃhāsana, joined with ministership; in pārāvata, knowledge of Brahman." | Needs vaiśeṣikāṃśa counts (ch. 6, from line 486). Safe |

## 6. Disagreements between texts / ambiguities

1. **10th-house kāraka.** BPHS 32.34 gives **Mercury alone**. The owner's "Sun/Saturn/Mercury" matches none of the BPHS verses I found. It matches **Phaladīpikā 15.17**, which lists four for the 10th: Jupiter, Sun, Mercury, Saturn (`jIvabhAnuj~namandAH`). Citing BPHS means Mercury; citing PD means all four, including Jupiter, and the PD e-text has no clean licence (§7). **NOT LOCATED: a BPHS verse making the Sun or Saturn a 10th kāraka.** I searched the 32.22-34 kāraka lists and ch. 21.
2. **D10's purpose.** BPHS 7.3 says only "daśāṃśe mahat phalam". "Career" is a modern gloss, so label it.
3. **4th vs 5th for education.** BPHS 11.6 puts vidyā and buddhi in the **5th**; 11.5 gives the 4th none. PD 1.10 puts vidyā in the **2nd** (`vittaM vidyA …`); PD 1.12 gives the 5th dhī and śruti-smṛti. BPHS links the 4th to learning only through lord placements (24.37, 24.40, 24.43). BPHS also gives the **D24** for learning (7.5).
4. **Mercury and learning.** BPHS: Mercury gives speech (3.12) and is the 10th kāraka. PD 15.15: Mercury gives vidyā. BPHS's learning planet is Jupiter (3.13, 3.27).
5. **Children's kāraka.** Jupiter in 32.23 and 32.34. The sthira-kāraka verse 32.20 gives **Saturn** for the son (`पुत्रः शनैश्चरात्`), and 32.14 defines a chara putrakāraka. Recommendation: use Jupiter and mention the alternatives.
6. **Wealth-giving lords.** Ch. 13 and 22 use the 2nd and 11th lords (13.4, 22.9). 41.16 names the **5th and 9th lords** as dhanada. 32.35-36 puts the 2nd and 11th among the **krūra** houses, whose association harms another house. The ch. 13/22 rules concern the 2nd and 11th's own results, so this is not a strict contradiction. Still, never claim that 2nd/11th lords help other houses.
7. **32.32.** `धनभावं विजानीयाद् दारकारकमेव हि` (lines 2399-2400) seems to make the 2nd house the wife's kāraka, against 32.33 (wife from the 7th). It is probably corrupt; do not use.
8. **Numbering.** Ch. 24 runs 1-144 continuously in the e-text (12 lords × 12 houses); printed editions often number it per lord. Ch. 41's vaiśeṣikāṃśa verses depend on ch. 6's count (from line 486).
9. **Clauses needing a spec decision:** 13.4 `तावुभौ` (alternative or added condition), 13.5 `तत्त्रिकोणगे` (counted from what), 16.16 `द्वित्रिकोणगे`, 21.16 `कर्मांशे` (navāṃśa of the 10th or the D10), 22.3 `भावे` (which house). Record the choice as ours, not the text's.

## 7. Phaladīpikā (Mantreśvara): status

**Located, but no public-domain or clearly licensed e-text was found.** Every copy is the same Radu Canahai transliteration.

- sanskritdocuments.org: `https://sanskritdocuments.org/doc_z_misc_sociology_astrology/phaladIpika.itx`, fetched 2026-10-31. It is not a git repo, so there is no commit to pin; the file says "Latest update: August 28, 2021". The header says it is for personal study and research and "not to be copied or reposted … without permission".
- GitHub: `con-jo-ry/ilx_skt@895fc555503a37bd8dd40cfeeeb1c20d67218251`, `corpus/dharmanexus/SA_GS41_phaladipika.xml`. This is an IAST version (2002) of the same transliteration, via DharmaNexus. The header says the rights in the underlying printed editions remain with their holders. Its edition attribution (V. Subrahmanya Sastri) is flagged as LLM-assisted and unverified. A text copy also exists in `con-jo-ry/ilx_skt_training` (`li/sanskritdocuments.org/doc_z_misc_sociology_astrology/phaladIpika.txt`); its commit is not pinned.
- **Quality:** unproofed in places, e.g. 15.17 `dinakaradvijejau` and `syuvilagnAt`, and 5.1 `brhAtrA`.
- **Recommendation:** cross-check only, as sources.md does for its other secondary sources. Do not cite it as primary until the licence is cleared.

Verses from the `.itx` (ITRANS exactly as in the file; line numbers are in the `.itx`):

| Ref | Lines | ITRANS | Translation | Domain |
|---|---|---|---|---|
| PD 1.10 | 71-72 | lagnaM horA kalyadehodayAkhyaM rUpaM shirShaM vartamAnaM cha janma / vittaM vidyA svAnnapAnAti bhuktiM dakShAkShyAsyaM patrikA vAkkuTumbam | "[1st:] lagna, horā, kalya, deha, udaya, appearance, head, the present, birth. [2nd:] wealth, **learning**, one's food and drink, enjoyment, right eye, face, letters [uncertain: patrikā], speech, family." | Wealth; education |
| PD 1.12 | 75-76 | rAjyaM gomahiShasugandhavastrabhUShAH pAtAlaM hibukasukhAmbusetunadyaH / rAjA~NkaM sachivakarAtmadhIbhaviShyajjAnAsUn sutajaTarashrutismR^itIshcha | "[4th, cont.:] rājya [uncertain: probably corrupt], cattle, perfumes, clothes, ornaments, pātāla, hibuka, happiness, water, bridges, rivers. [5th:] royal insignia, minister, … intellect (dhī), knowledge of the future, life-breaths, sons, belly, śruti and smṛti." | Education; children |
| PD 1.13 | 77-78 | R^iNAstrachorakShatarogashatrUn j~nAtyAjiduShkR^ityAghabhItyavaj~nAH / … | "[6th:] debt, weapons, thieves, wounds, **disease**, enemies, kin, battle, evil deeds, sin, fear, insult." | Health (general) |
| PD 1.15 | 83-86 | vyApArAspadamAnakarmajayasatkIrtiM kratuM jIvanaM vyomAchAraguNapravR^ittigamanAnyAj~nAM cha meShUraNam / lAbhAyAgamanAptisiddhivibhavAn prAptiM bhavaM shlAdhyatAM jyeShThabhrAtaram… | "[10th:] business, position, honour, karma, victory, good fame, sacrifice, **livelihood**, sky, conduct, virtue, occupation, travel, command … [11th:] gain, income, arrival, attainment, success, prosperity, acquisition, esteem, elder brother …" | Career; wealth |
| PD 5.1 | 388-391 | arthAptI kathayedvilagnashashinoH prAbalyataH khechareH karmasthaiH pAtR^imAtR^ishAtravasuhR^idbrhAtrAdibhaH strIdhanAt / bhR^ityAdvA dinanAthalagnashashinAM madhye balIyAMstataH karmeshasthanavAmsharAshipavashAdvR^ittiM jagustadvidaH | "Declare acquisition of wealth from the planets in the 10th from the lagna or Moon, whichever is stronger: from father, mother, enemy, friend, brother etc., from women or from servants. Then, of Sun, lagna and Moon, take the strongest: from the lord of the navāṃśa sign occupied by the 10th lord, the experts declare the **livelihood**." | **Career** (karmājīva). Navāṃśa-of-10th-lord method |
| PD 5.2-8 | 392-405 | e.g. 5.5 kAvyAgamairlekhakalipyupAyairjyotirgaNaj~nAnavashAdbudhAMshe / parArthavedAdhyayanAjjapAchcha purohitavyAjavashAtpravR^ittiH | "In Mercury's aṃśa: through poetry, scripture, writing and scripts, astrology and mathematics, Veda study for others, japa, the guise of a priest." (one verse per navāṃśa lord, Sun to Saturn) | Career occupation lists |
| PD 15.15 | 1422-1425 | sUryAdAtmapitR^iprabhAvanivijAM shaktiM shriyaM chintayet / chetobuddhinR^ipaprasAdajananIsampatkarashchandramAH / satvaM rogaguNAnujAvaniripuj~nAtIndharAsUnunA / vidyAbandhuvivekamAtulasuhR^idvAkkarmakR^idbodhanaH | "From the Sun consider self, father, influence, strength, prosperity; the Moon gives mind, intellect, royal favour, mother, wealth; from Mars, courage, disease, qualities, younger siblings, land, enemies, kin; Mercury causes **learning**, relatives, discernment, maternal uncle, friends, speech, work." | **Mercury = vidyā (PD)** |
| PD 15.16 | 1426-1429 | praj~nAvittasharIrapuShTitanayaj~nAnAni vAgIshvarAt / patnIvAhanabhUShaNAni madanavyApArasaukhyaM bhR^igoH / AyurjIvanmR^ityukAraNavipadbhR^ityAMshcha mandAdvadet / … | "From Jupiter: wisdom, wealth, bodily nourishment, **sons**, knowledge. From Venus: wife, vehicles, ornaments, love, pleasure. From Saturn: longevity, livelihood, cause of death, misfortune, servants …" | Jupiter = wealth, children, knowledge. **Saturn clause: do not use** |
| **PD 15.17** | 1430-1433 | dyumaNiramantrI bhUsutaH saumasaumyau / gururinatanayArau bhArgavo bhAnuputraH / dinakaradvijejau jIvabhAnuj~namandAH / suragururinasUnuH kArakAH syuvilagnAt | "Sun; Jupiter (*amaramantrī*, reading `dyumaNiramaramantrI`: pāda 1 then has 15 syllables, a correct mālinī); Mars; Moon and Mercury; Jupiter; Saturn and Mars; Venus; Saturn; Sun and Jupiter (`dvijejau` read as दिनकरेज्यौ: a sense-only emendation, it does not scan); **Jupiter, Sun, Mercury, Saturn**; Jupiter; Saturn: the kārakas of the houses from the lagna." | **10th = Jupiter, Sun, Mercury, Saturn**; 2nd, 5th, 11th = Jupiter; 4th = Moon and Mercury; 6th = Saturn and Mars |

## 8. Verses we must not use

- **Death and longevity:** 11.3 (`मृत्युजाल`), 11.7 (`अन्तकशङ्का`), 11.8 (lines 769-770, `मरणं च स्वदेहस्य`), 11.9 (8th = āyu), all of ch. 19, the longevity clauses in 12.5, 16.32, 24.116 and 24.128 (`प्रथमं मरणं स्त्रियः`, the wife dies first), 24.32 (`राजद्वारे मृतिः`), 32.24 (`मन्दादष्टमतो मृत्युः`), and the Saturn clause of PD 15.16.
- **Child death, childlessness and paternity:** 16.2b, 16.3-6, 16.14-15, 16.21-32, 24.53b, 24.54, 24.60.
- **Named diseases, body parts, ages of illness:** 12.11b-15, 13.12b, 13.13, 17.2-12, 17.14b-25, 17.28, 24.18b, 24.47, 24.56, 24.73, 24.123, 24.133, 3.23-31, and D30 riṣṭa (7.5).
- **Events at ages:** 15.10-13 (vehicles at 12/32/42), 16.18-20, 17.26 (wealth loss at 31), 22.4-5, 22.8, and the daśā clause of 41.16.
- **Insults and stigmatising absolutes:** 13.7, 13.8, 21.5-6, 21.17, 24.49b, 24.68.
- **Sex of a child:** 16.13.
- **Probably corrupt:** 32.32.

## 9. Period verses: ch. 48 and ch. 70 (re-checked 2026-10-31)

Same pinned e-text. Every line number below was read off the file. Clauses marked "cut" carry death, disease or bodily-harm content (§8) and are never quoted or encoded; principle tables print them as "…".

### 9.1 Chapter 48 (अथ विशेषनक्षत्रदशाफलाध्यायः, header line 4639, verses 1-20 at lines 4640-4684)

| Ref | Lines | E-text (cut clauses as …) | Translation | Note / safe? |
|---|---|---|---|---|
| 48.1 | 4640-4641 | स्थानस्थितिवशेनैवं फलं प्रोक्तं पुरातनैः मिथो भावेशसम्बन्धात्फलानि कथयाम्यहम् | "So the ancients gave results by placement; now I tell results from the mutual relations of house lords." | Transition verse: says nothing about any period. Not a source for any line |
| 48.2a | 4642-4643 | लग्नेशस्य गशाकाले सत्कीतिर्देहजं सुखम् | "In the lagna lord's period: good fame, happiness *dehaja*." | `गशा` read दशा. *dehaja* = "of the body" or "son" **[uncertain]** |
| 48.2b | 4643-4644 | धनेशस्य दशायां तु … | "In the 2nd lord's period: …" | **Cut** (`क्लेशो वा मृत्युतो भयम्`) |
| 48.3a | 4645 | सहजेशदशाकाले ज्ञेयं पापफलं नृणाम् | "In the 3rd lord's period: know bad results for men." | Not used (no M6a house) |
| 48.3b | 4645-4646 | सुखाधीशदशायां तु गृहभूमिसुखं भवेत् | "In the 4th lord's period: happiness from house and land." | Safe; not used in M6a |
| 48.4a | 4647 | पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम् | "In the 5th lord's ripening: gain of learning, happiness from children." | Safe |
| 48.4b | 4647-4648 | रोगेशस्य दशाकाले … | "In the 6th lord's period: …" | **Cut** (`देहपीडा रिपोर्भयम्`) |
| 48.5 | 4649-4650 | … | 7th and 8th lords' periods | **Cut** whole verse (`स्त्रीपीडा मृत्युतो भयम्`, `मृत्युभीतिर्धनक्षतिः`) |
| 48.6 | 4651-4652 | धर्मेशस्य दशायां च भूरिल्लाभो यशःसुखम् दशमेशदशाकाले सम्मानं नृपसंसदि | "In the 9th lord's period: much gain, fame, happiness. In the 10th lord's period: honour in the king's assembly." | Safe |
| 48.7a | 4653 | लाभेशस्य दशाकाले लाभे बाधा … | "In the 11th lord's period: obstruction in gains …" | *lābhe bādhā* draft-flagged (owner O5); the rest **cut** (`रुजोभयम्`) |
| 48.7b | 4653-4654 | व्ययेशस्य दशा नृणां बहुकष्टप्रदा द्विज | "The 12th lord's period gives much trouble to men." | Not used |
| 48.8 | 4655-4656 | दशारम्भे श्भुस्थाने स्थितस्यापि श्भुं फलम् अश्भुस्थानगस्यैवं श्भुस्यापि न शोभनम् | "At the start of the period, a graha in a good place gives good results; even a benefic in a bad place gives nothing good." | `श्भु` read शुभ. Defines no good or bad house: our kendra/trikoṇa and 2/3/6/8/11/12 mapping is editorial |
| 48.9 | 4657-4659 | पञ्चमेशेन युक्तस्य कर्मेशस्य दशा शुभा नवमेशेन युक्तस्य कर्मेशस्यातिशोभना | "The period of the 10th lord joined with the 5th lord is good; joined with the 9th lord, very good." | Safe (garbled `श्भुआ\!`, `शभना` read शुभा, शोभना) |
| 48.10 | 4660-4661 | पञ्चमेशेन युक्तस्य ग्रहस्यापि दशा शुभा तथा धर्मपयुक्तस्य दशा परमशोभना | "The period of any graha joined with the 5th lord is good; joined with the 9th lord, excellent." | Safe |
| 48.11 | 4662-4663 | सुखेशसहितस्यापि धर्मेशस्य दशा शुभा पञ्चमस्थानगस्यापि मानेशस्य दशा शुभा | "The 9th lord's period, joined with the 4th lord, is good; so is the 10th lord's in the 5th." | Safe |
| 48.12 | 4664-4665 | एवं त्रिकोणनाथानां केन्द्रस्थानां दशाः शुभाः तथा कोणस्थितानां च केन्द्रेशानां दशाः शुभाः | "So the periods of trikoṇa lords in kendras are good, and of kendra lords in trikoṇas." | Safe |
| 48.13 | 4666-4669 | केन्द्रेशः कोणभावस्थः कोणेशः केन्द्रगो यदि तयोर्दशां शुभां प्राहुः… | "If a kendra lord is in a trikoṇa and a trikoṇa lord in a kendra, the astrologers call their periods good." | Safe |
| 48.14 | 4670-4671 | षष्ठाष्टमव्ययाधीशा अपि कोणेशसंयुता तेषां दशाऽपि शुभदा … | "Even the 6th, 8th and 12th lords, joined with a trikoṇa lord: their period too is good." | Safe |
| 48.15-16a | 4672-4675 | कोणेशो यदि केन्द्रस्थः केन्द्रेशो यदि कोणगः ताभ्यां युक्तस्य खेटस्य दृष्टियुक्तस्य चैतयोः दशां शुभप्रदां प्राहुः… | "With a trikoṇa lord in a kendra and a kendra lord in a trikoṇa, the period of a graha joined with or aspected by them is called good." | Safe |
| 48.16b-17a | 4675-4677 | लग्नेशो धर्मभावस्थो धर्मेशो लग्नगो यदि एतयोस्तु दशाकाले सुखधर्मसमुद्भवः | "If the lagna lord is in the 9th and the 9th lord in the lagna: in their periods, happiness and dharma arise." | Safe |
| 48.17b-18a | 4677-4679 | कर्मेशो लग्नराशिस्थो लग्नेशः कर्मभावगः तयोर्दशाविपाके तु राज्यलाभो भवेद्ध्रुवम् | "If the 10th lord is in the lagna sign **and** the lagna lord in the 10th: in their periods, gain of a kingdom is certain." | Joint condition (exchange). "Gain of position", never "kingdom" |
| 48.18b-19a | 4680-4682 | त्रिषडायगतानां च त्रिषडायाधिपैर्युजम् शुभानामपि खेटानां दशा पापफलप्रदा | "Benefics in the 3rd, 6th, 11th, or joined with their lords: their periods give bad results." | Safe |
| 48.19b | 4682 | मारकस्थानगानां च मारकेशयुजामपि | "So also those in māraka places or joined with māraka lords." | Not used (māraka is longevity content, §8) |
| 48.20a | 4683-4684 | रन्ध्रस्थानगतानां च दशाऽनिष्टफलप्रदा | "Those in the 8th give unwanted results." | Safe as stated; never shown as "8th" (decision-tables §10, D4) |
| 48.20b | 4684 | एवं भावेशसम्बन्धादूहनीयं दशाफलम् | "So infer period results from the relations of house lords." | `दूरनीयं` read ऊहनीयं. General method |

### 9.2 Chapter 70 (अथाऽष्टकवर्गफलाध्यायः, header line 7596): the opening kāraka verses only

The rest of ch. 70 is aṣṭakavarga and is not cited.

| Ref | Lines | E-text | Translation | Note / safe? |
|---|---|---|---|---|
| 70.1 | 7597-7599 | आत्मस्वभावशक्तिश्च पितृचिन्ता रवेः फलम् मनोबुद्धिप्रसादश्च मातृचिन्ता मृगाङ्कतः | "Self, nature, strength and the father: from the Sun. Mind, intellect, contentment and the mother: from the Moon." | Safe |
| 70.2a | 7600 | भ्रातृसत्त्वं गुणं भूमिं भौमेनैव विचिन्तयेत् | "Siblings, courage, quality, land: from Mars." | Safe; not used |
| 70.2b | 7601 | वाणिज्यकर्म वृत्तिश्च सुहृदं च बुधेन तु | "Trade, work, livelihood and friends: from Mercury." | Safe (career kāraka) |
| 70.3a | 7602-7603 | गुरुणा देहपुष्टिञ्च विद्या पुत्रार्थसम्पदः | "From Jupiter: nourishment of the body, learning, children, wealth." | *dehapuṣṭi* draft-flagged (owner O5) |
| 70.3b | 7603 | भृगोर्विवाहकर्माणि भोगस्थान च वाहनम् | "From Venus: marriage, enjoyment, vehicles." | Safe; marriage only |
| 70.4-5 | 7604-7606 | … | Venus (cont.) and Saturn | **Cut** (longevity, `मरणं`) |

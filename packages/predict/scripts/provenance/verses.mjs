/**
 * Every verse the M3b rules cite, read in this session (2026-10-20) from:
 * - BPHS: sanskrit/raw_etexts@1ee0342b jyotiSham/parashara_hora_shastra.md (e-text numbering)
 * - BJ: wujastyk/GRETIL-mirror@0baf718 .../8_jyot/brhajj_u.htm (GRETIL's own verse ids)
 *
 * `verbatim` is the e-text exactly (line breaks joined with one space), garbling included.
 * `sa` is our normalised reading; `normalisation` says what was corrected. The
 * translations are ours (CC BY-SA 4.0). BJ is quoted in the GRETIL file's IAST
 * (the file has no Devanagari); its '.' word separators are shown as spaces or hyphens.
 */

export const RETRIEVED = '2026-10-20';

export const BPHS = {
  text: 'Brihat Parashara Hora Shastra',
  url: 'https://github.com/sanskrit/raw_etexts/blob/1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91/jyotiSham/parashara_hora_shastra.md',
  commit: '1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91',
  licence: 'none stated (no LICENSE file or licence line in repository, checked 2026-10-20)',
  scheme: 'etext:sanskrit/raw_etexts@1ee0342b',
};

export const BJ = {
  text: 'Brihat Jataka',
  url: 'https://github.com/wujastyk/GRETIL-mirror/blob/0baf718d8e450821eb0403c03aacc9a4a82316d7/gretil.sub.uni-goettingen.de/gretil/1_sanskr/6_sastra/8_jyot/brhajj_u.htm',
  commit: '0baf718d8e450821eb0403c03aacc9a4a82316d7',
  licence:
    'File header: "THIS GRETIL TEXT FILE IS FOR REFERENCE PURPOSES ONLY! COPYRIGHT AND TERMS OF USAGE AS FOR SOURCE FILE."',
  scheme: 'etext:wujastyk/GRETIL-mirror@0baf718 brhajj_u.htm',
};

/** key -> verse. `src` is BPHS or BJ. */
export const VERSES = {
  'BPHS 3.11': {
    src: BPHS,
    chapter: 3,
    verse: '11',
    lines: '111-112',
    verbatim:
      'तत्रार्कशनिभूपुत्राः क्षीणेन्दुराहुकेतवः क्रूराः शेषग्रहा सौम्याः क्रूरः क्रूरयुतो बुधः ११',
    sa: 'तत्रार्कशनिभूपुत्राः क्षीणेन्दुराहुकेतवः । क्रूराः शेषग्रहा सौम्याः क्रूरः क्रूरयुतो बुधः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: ["'शेषग्रहा' (visarga dropped before s-) kept as in the e-text"],
    en: 'Among them the Sun, Saturn, Mars (the son of the earth), the waning Moon, Rahu and Ketu are cruel; the remaining grahas are gentle; Mercury joined with a cruel one is cruel.',
  },
  'BPHS 7.3': {
    src: BPHS,
    chapter: 7,
    verse: '3a',
    lines: '512',
    verbatim: 'नवमांशे कलत्राणां दशमांशे महत्फलम्',
    sa: 'नवमांशे कलत्राणां दशमांशे महत्फलम् ।',
    normalisation: 'daṇḍa added; no letters changed',
    uncertain: [
      "the verb is carried over from 7.2 ('चिन्तनं ... सप्तमांशके'): '[the consideration] of wives in the navamsha'",
    ],
    en: 'In the navamsha [is the consideration] of wives; in the dashamsha, of great results.',
  },
  'BPHS 11.2': {
    src: BPHS,
    chapter: 11,
    verse: '2',
    lines: '753-755',
    verbatim: 'देहं रूपं च ज्ञानं च वर्णं चैव बलाबलम् सुखं दुःखं स्वभावञ्च लग्नभावान्निरीक्षयेत् २',
    sa: 'देहं रूपं च ज्ञानं च वर्णं चैव बलाबलम् । सुखं दुःखं स्वभावञ्च लग्नभावान्निरीक्षयेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'Body, appearance, knowledge, complexion, strength and weakness, happiness, sorrow and one’s nature: let one examine these from the lagna.',
  },
  'BPHS 11.8': {
    src: BPHS,
    chapter: 11,
    verse: '8',
    lines: '769-770',
    verbatim: 'जायामध्वप्रयाणं च वाणिज्यं नष्टवीक्षणम् मरणं च स्वदेहस्य जायाभावान्निरीक्षयेत् ८',
    sa: 'जायामध्वप्रयाणं च वाणिज्यं नष्टवीक्षणम् । मरणं च स्वदेहस्य जायाभावान्निरीक्षयेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'Wife, journeys, trade, the finding of lost things, and the death of one’s own body: let one examine these from the house of the wife.',
  },
  'BPHS 11.16': {
    src: BPHS,
    chapter: 11,
    verse: '16',
    lines: '787-789',
    verbatim:
      'भावं न वीक्षते सम्यक् सुप्तो वृद्धोमृतोऽथवा पीडितो वाऽस्य भावस्य फलं नष्टं वदेद् ध्रुवम् १६',
    sa: 'भावं न वीक्षते सम्यक् सुप्तो वृद्धो मृतोऽथवा । पीडितो वाऽस्य भावस्य फलं नष्टं वदेद् ध्रुवम् ॥',
    normalisation: "e-text 'वृद्धोमृतोऽथवा' divided as 'वृद्धो मृतोऽथवा'",
    uncertain: ["'सुप्तो वृद्धो मृतः' are avastha names, not used by any rule"],
    en: '— or does not aspect the house properly, or is asleep, old or "dead" [avasthas], or afflicted: declare surely that the results of that house are lost.',
  },
  'BPHS 80.47': {
    src: BPHS,
    chapter: 80,
    verse: '47',
    lines: '8214-8215',
    verbatim: 'लग्ने व्यये सुखे वापि सप्तमे चाऽष्टमे कुजे श्भुदृग्योगहीने च पतिं हन्ति न संशयः ४७',
    sa: 'लग्ने व्यये सुखे वापि सप्तमे चाऽष्टमे कुजे । शुभदृग्योगहीने च पतिं हन्ति न संशयः ॥',
    normalisation: "e-text 'श्भुदृग्योगहीने' read as 'शुभदृग्योगहीने'",
    uncertain: [],
    en: 'With Mars in the lagna, the 12th, the 4th, the 7th or the 8th, and without the aspect or company of a benefic, [the girl] kills the husband, no doubt.',
  },
  'BPHS 11.14': {
    src: BPHS,
    chapter: 11,
    verse: '14',
    lines: '782-783',
    verbatim:
      'यो यो श्भुऐ\\!र्युतो दृष्टो भावो वा पतिदृष्टयुक् युवा प्रवृद्धो राज्यस्थः कुमारो वाऽपि यत्पतिः १४',
    sa: 'यो यो शुभैर्युतो दृष्टो भावो वा पतिदृष्टयुक् । युवा प्रवृद्धो राज्यस्थः कुमारो वाऽपि यत्पतिः ॥',
    normalisation: "e-text 'श्भुऐ\\!र्युतो' read as 'शुभैर्युतो'",
    uncertain: [
      "the avastha names 'युवा प्रवृद्धो राज्यस्थः कुमारो' are not used by any rule",
      "'पतिदृष्टयुक्' read as 'aspected by or joined with its lord'",
      "'राज्यस्थः' read as 'placed in the 10th (rājya, the house of kingship)'; it stands among the avastha names, so it could also be one of them",
    ],
    en: 'Whatever house is joined or aspected by benefics, or is aspected by or joined with its own lord, or whose lord is youthful, mature, placed in the 10th (rājya) or adolescent —',
  },
  'BPHS 11.15': {
    src: BPHS,
    chapter: 11,
    verse: '15',
    lines: '784-786',
    verbatim:
      'तदीक्षणवशात् तत्तद्भावसौख्यं वदेद् बुधः यद्यद् भावपतिर्नष्टस्त्रिकेशाद्यैश्च संयुतः १५',
    sa: 'तदीक्षणवशात् तत्तद्भावसौख्यं वदेद् बुधः । यद्यद्भावपतिर्नष्टस्त्रिकेशाद्यैश्च संयुतः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: '— by virtue of that aspect the wise declare the well-being of that house. Whatever house lord is "destroyed", or joined with the lords of the trika houses (6, 8, 12) and the like —',
  },
  'BPHS 12.1': {
    src: BPHS,
    chapter: 12,
    verse: '1',
    lines: '791-793',
    verbatim:
      'सपापो देहपोऽष्टारिव्ययगो देहसौख्यहृत् केन्द्रे कोणे स्थितोऽङ्गेशः सदा देहसुखं दिशेत् १',
    sa: 'सपापो देहपोऽष्टारिव्ययगो देहसौख्यहृत् । केन्द्रे कोणे स्थितोऽङ्गेशः सदा देहसुखं दिशेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      "whether 'सपापः' (with a malefic) and 'अष्टारिव्ययगः' (in the 8th, 6th or 12th) are alternatives or one joint condition; read as alternatives",
    ],
    en: 'The lord of the body (the lagna lord) with a malefic, or gone to the 8th, 6th or 12th, takes away bodily happiness. The lagna lord placed in a kendra or a trikona always gives bodily happiness.',
  },
  'BPHS 12.2': {
    src: BPHS,
    chapter: 12,
    verse: '2',
    lines: '794-795',
    verbatim:
      'लग्नपोऽस्तङ्गतो नीचे शत्रुभे रोगकृद् भवेत् श्भुआः\\! केन्द्रत्रिकोणस्था सर्वरोगहराः स्मृताः २',
    sa: 'लग्नपोऽस्तङ्गतो नीचे शत्रुभे रोगकृद् भवेत् । शुभाः केन्द्रत्रिकोणस्था सर्वरोगहराः स्मृताः ॥',
    normalisation: "e-text 'श्भुआः\\!' read as 'शुभाः'",
    uncertain: [],
    en: 'The lagna lord combust, in debilitation, or in an enemy’s sign causes illness. Benefics placed in kendras and trikonas are held to remove all illness.',
  },
  'BPHS 12.3': {
    src: BPHS,
    chapter: 12,
    verse: '3',
    lines: '796-797',
    verbatim:
      'लग्ने चन्द्रेऽथव क्रूरग्रहैर्दृष्टेऽथवा युते श्भुदृष्टिविहीने च जन्तोर्देहसुखं न हि ३',
    sa: 'लग्ने चन्द्रेऽथवा क्रूरग्रहैर्दृष्टेऽथवा युते । शुभदृष्टिविहीने च जन्तोर्देहसुखं न हि ॥',
    normalisation: "e-text 'चन्द्रेऽथव' read as 'चन्द्रेऽथवा'; 'श्भुदृष्टि' as 'शुभदृष्टि'",
    uncertain: [],
    en: 'When the lagna or the Moon is aspected by cruel grahas or joined with them, and is without the aspect of a benefic, the person has no bodily happiness.',
  },
  'BPHS 12.4': {
    src: BPHS,
    chapter: 12,
    verse: '4',
    lines: '798-800',
    verbatim:
      'लग्ने सौम्ये सुरूपः स्यात् क्रूरेरूपविवर्जितः सौम्यखेटैर्युते दृष्टे लग्ने देहसुखान्वितः ४',
    sa: 'लग्ने सौम्ये सुरूपः स्यात् क्रूरे रूपविवर्जितः । सौम्यखेटैर्युते दृष्टे लग्ने देहसुखान्वितः ॥',
    normalisation: "e-text 'क्रूरेरूपविवर्जितः' divided as 'क्रूरे रूपविवर्जितः'",
    uncertain: [],
    en: 'With a gentle graha in the lagna one is good-looking; with a cruel one, lacking in looks. With the lagna joined or aspected by gentle grahas, one is endowed with bodily happiness.',
  },
  'BPHS 12.5': {
    src: BPHS,
    chapter: 12,
    verse: '5',
    lines: '801-803',
    verbatim:
      'लग्नेशो ज्ञा गुरुर्वाऽपि श्क्रुओ\\! वा केन्द्रकोणगः दीर्घायुर्धनवान् जातो बुद्धिमान् राजवल्लभः ५',
    sa: 'लग्नेशो ज्ञो गुरुर्वाऽपि शुक्रो वा केन्द्रकोणगः । दीर्घायुर्धनवान् जातो बुद्धिमान् राजवल्लभः ॥',
    normalisation: "e-text 'ज्ञा' read as 'ज्ञो'; 'श्क्रुओ\\!' as 'शुक्रो'",
    uncertain: [],
    en: 'If the lagna lord is Mercury, Jupiter or Venus and is in a kendra or a trikona, one born with this placement is long-lived, wealthy, intelligent and dear to the king.',
  },
  'BPHS 12.11': {
    src: BPHS,
    chapter: 12,
    verse: '11a',
    lines: '816',
    verbatim: 'एवमेव फलं वाच्यं चन्द्रादपि सदा बुधैः अथ',
    sa: 'एवमेव फलं वाच्यं चन्द्रादपि सदा बुधैः ।',
    normalisation: "daṇḍa added; the following 'अथ' opens 12.11b and is not quoted",
    uncertain: [],
    en: 'In the same way the wise should always declare results from the Moon too.',
  },
  'BPHS 18.1': {
    src: BPHS,
    chapter: 18,
    verse: '1',
    lines: '1063-1065',
    verbatim:
      'जायाभावफलं वक्ष्ये स्रृणु त्वं द्विजसत्तम जायाधिपे स्वभे स्वोच्चे स्त्रीसुखं पूर्णमादिशेत् १',
    sa: 'जायाभावफलं वक्ष्ये शृणु त्वं द्विजसत्तम । जायाधिपे स्वभे स्वोच्चे स्त्रीसुखं पूर्णमादिशेत् ॥',
    normalisation: "e-text 'स्रृणु' read as 'शृणु'",
    uncertain: [],
    en: 'I shall tell the results of the house of the wife; listen, best of the twice-born. When the lord of the wife’s house is in its own sign or exaltation, declare full happiness from the wife.',
  },
  'BPHS 18.2': {
    src: BPHS,
    chapter: 18,
    verse: '2',
    lines: '1066-1068',
    verbatim:
      'कलत्रपो विना स्वर्क्षं व्ययषष्ठाष्टमस्थितः रोगिणीं कुरुते नारीं तथा तुङ्गादिकं विना २',
    sa: 'कलत्रपो विना स्वर्क्षं व्ययषष्ठाष्टमस्थितः । रोगिणीं कुरुते नारीं तथा तुङ्गादिकं विना ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: ["'तुङ्गादिकं' (exaltation and the like): read as exaltation or moolatrikona"],
    en: 'The lord of the 7th placed in the 12th, 6th or 8th, unless in its own sign, makes the wife sickly; likewise unless in exaltation and the like.',
  },
  'BPHS 18.4': {
    src: BPHS,
    chapter: 18,
    verse: '4',
    lines: '1071-1073',
    verbatim: 'जायाधीशः श्भुऐ\\!र्युक्तो दृष्टो वा बलसंयुतः तदा जातो धनी मानी सुखसौभाग्यसंयुतः ४',
    sa: 'जायाधीशः शुभैर्युक्तो दृष्टो वा बलसंयुतः । तदा जातो धनी मानी सुखसौभाग्यसंयुतः ॥',
    normalisation: "e-text 'श्भुऐ\\!र्युक्तो' read as 'शुभैर्युक्तो'",
    uncertain: [
      "whether 'बलसंयुतः' (endowed with strength) is a further condition ('and strong') or a third alternative after 'वा' ('or strong'); the verse does not settle it, so the translation keeps 'or'. The rule reads it as a further condition (decision-tables.md OQ-DT-5)",
    ],
    en: 'If the lord of the 7th is joined with benefics, or aspected [by them], or [is] endowed with strength [the connective is ambiguous: see uncertain readings], then the person is wealthy, honoured, and endowed with happiness and good fortune.',
  },
  'BPHS 18.5': {
    src: BPHS,
    chapter: 18,
    verse: '5',
    lines: '1074-1076',
    verbatim:
      'नीचे शत्रुगृहेऽस्ते वा निर्बले च कलत्रपे तस्यापि रोगिणी भार्या बहुभार्यो नरो भवेत् ५',
    sa: 'नीचे शत्रुगृहेऽस्ते वा निर्बले च कलत्रपे । तस्यापि रोगिणी भार्या बहुभार्यो नरो भवेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'When the lord of the 7th is in debilitation, in an enemy’s house, or set (combust), or without strength, his wife too is sickly, and the man may have several wives.',
  },
  'BPHS 18.16': {
    src: BPHS,
    chapter: 18,
    verse: '16',
    lines: '1100-1101',
    verbatim: 'कलत्रे तत्पतौ वापि पापग्रहसमन्विते भार्याहानिं वदेत् तस्य निर्बले च विशेषतः १६',
    sa: 'कलत्रे तत्पतौ वापि पापग्रहसमन्विते । भार्याहानिं वदेत् तस्य निर्बले च विशेषतः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      "'हानि' may mean harm or loss; the product renders it only as strain in married life (plan section 2)",
    ],
    en: 'When the 7th house or its lord is joined with malefic grahas, declare harm to his wife, especially when [the lord is] weak.',
  },
  'BPHS 18.18': {
    src: BPHS,
    chapter: 18,
    verse: '18',
    lines: '1104-1106',
    verbatim: 'कलत्रस्थानगे चन्द्रे तदीशे व्ययराशिगे कारको बलहीनश्च दारसौख्यं न विद्यते १८',
    sa: 'कलत्रस्थानगे चन्द्रे तदीशे व्ययराशिगे । कारको बलहीनश्च दारसौख्यं न विद्यते ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      "'व्ययराशिगे' (gone to the sign of loss, the 12th) does not say from where: the 12th from the lagna, or the 12th from the 7th (its own house, i.e. the 6th from the lagna). The rule reads the 12th from the lagna",
    ],
    en: 'When the Moon is in the 7th, its lord in the sign of the 12th [from the lagna, or from the 7th: the verse does not say], and the karaka is devoid of strength, there is no happiness from the wife.',
  },
  'BPHS 32.23': {
    src: BPHS,
    chapter: 32,
    verse: '23',
    lines: '2378-2379',
    verbatim:
      'कुजात् तृतीयतो भ्राता बुधात् षष्ठे च मातुलः देवेज्यात् पञ्चमात् पुत्रो दाराः श्क्रुआ\\!च्च सप्तमे २३',
    sa: 'कुजात् तृतीयतो भ्राता बुधात् षष्ठे च मातुलः । देवेज्यात् पञ्चमात् पुत्रो दाराः शुक्राच्च सप्तमे ॥',
    normalisation: "e-text 'श्क्रुआ\\!च्च' read as 'शुक्राच्च'",
    uncertain: [],
    en: 'From the 3rd from Mars, the brother; from the 6th from Mercury, the maternal uncle; from the 5th from Jupiter, the son; and from the 7th from Venus, the wife.',
  },
  'BPHS 32.34': {
    src: BPHS,
    chapter: 32,
    verse: '34',
    lines: '2403-2404',
    verbatim:
      'सूर्यो गुरुः कुजः सोमो गुरुर्भौभः सितः शनिः गुरुश्चन्द्रसुतो जीवो मन्दश्च भवकारकाः ३४',
    sa: 'सूर्यो गुरुः कुजः सोमो गुरुर्भौमः सितः शनिः । गुरुश्चन्द्रसुतो जीवो मन्दश्च भावकारकाः ॥',
    normalisation: "e-text 'भौभः' read as 'भौमः'; 'भवकारकाः' as 'भावकारकाः'",
    uncertain: [
      "'भवकारकाः' / 'भावकारकाः': the metre allows either; the sense (house karakas) needs bhava",
    ],
    en: 'The Sun, Jupiter, Mars, the Moon, Jupiter, Mars, Venus, Saturn, Jupiter, Mercury, Jupiter and Saturn are the karakas of the houses [1 to 12].',
  },
  'BPHS 32.35-37': {
    src: BPHS,
    chapter: 32,
    verse: '35-37',
    lines: '2405-2412',
    verbatim:
      'पुनस्तन्वादयो भावः स्थाप्यास्तेषां श्भुआ\\!ऽश्भुम् लाभस्तृतीयो रन्ध्रश्च शत्रुसञ्ज्ञधनव्ययाः ३५ एते भावाः समाख्याताः क्रूराख्या द्विजसत्तम एषां योगेन यो भावस्तस्य हानिः प्रजायते ३६ भावा भद्राश्च केन्द्रारव्याः कोणाख्यौ द्विजसत्तम एषां संयोगमात्रेण ह्वश्भुओ\\!ऽपि श्भुओ\\! भवेत् ३७',
    sa: 'पुनस्तन्वादयो भावाः स्थाप्यास्तेषां शुभाशुभम् । लाभस्तृतीयो रन्ध्रश्च शत्रुसञ्ज्ञधनव्ययाः ॥ एते भावाः समाख्याताः क्रूराख्या द्विजसत्तम । एषां योगेन यो भावस्तस्य हानिः प्रजायते ॥ भावा भद्राश्च केन्द्राख्याः कोणाख्यौ द्विजसत्तम । एषां संयोगमात्रेण ह्यशुभोऽपि शुभो भवेत् ॥',
    normalisation:
      "e-text 'भावः' read as 'भावाः'; 'श्भुआ\\!ऽश्भुम्' as 'शुभाशुभम्'; 'केन्द्रारव्याः' as 'केन्द्राख्याः' (र+व for ख); 'ह्वश्भुओ\\!ऽपि श्भुओ\\!' as 'ह्यशुभोऽपि शुभो'",
    uncertain: ["'कोणाख्यौ' (dual): the two trikonas, the 5th and the 9th"],
    en: 'Again, the houses beginning with the body are to be set out as auspicious and inauspicious. The 11th, the 3rd, the 8th, and those called enemy (6th), wealth (2nd) and loss (12th): these houses are declared "cruel", best of the twice-born; the house joined with these suffers loss. The houses called kendras are auspicious, and the two called konas, best of the twice-born; by mere association with them even the inauspicious becomes auspicious.',
  },
  'BPHS 34.2': {
    src: BPHS,
    chapter: 34,
    verse: '2',
    lines: '2638-2640',
    verbatim:
      'केन्द्राधिपतयः सौम्या न दिशन्ति श्भुं फलम् क्रूरा नैवाऽश्भुं कुर्युः श्भुदाश्च त्रिकोणपाः २',
    sa: 'केन्द्राधिपतयः सौम्या न दिशन्ति शुभं फलम् । क्रूरा नैवाशुभं कुर्युः शुभदाश्च त्रिकोणपाः ॥',
    normalisation:
      "e-text 'श्भुं' read as 'शुभं'; 'नैवाऽश्भुं' as 'नैवाशुभं'; 'श्भुदाश्च' as 'शुभदाश्च'",
    uncertain: [],
    en: 'Gentle grahas that rule kendras do not give good results; cruel ones [ruling kendras] do no harm; and the lords of trikonas give good.',
  },
  'BPHS 34.3-4': {
    src: BPHS,
    chapter: 34,
    verse: '3-4',
    lines: '2641-2644',
    verbatim:
      'लग्नं केन्द्रत्रिकोणत्वाद् विशेषेण श्भुप्रदम् पञ्चमं नवमं चैव विशेषधनमुच्यते ३ सप्तमं दशमं चैव विशेषसुखमुच्यते त्रिषडायाधिपाः सर्वे ग्रहाः पापफलाः स्मृताः ४',
    sa: 'लग्नं केन्द्रत्रिकोणत्वाद् विशेषेण शुभप्रदम् । पञ्चमं नवमं चैव विशेषधनमुच्यते ॥ सप्तमं दशमं चैव विशेषसुखमुच्यते । त्रिषडायाधिपाः सर्वे ग्रहाः पापफलाः स्मृताः ॥',
    normalisation: "e-text 'श्भुप्रदम्' read as 'शुभप्रदम्'",
    uncertain: [],
    en: 'The lagna, being both a kendra and a trikona, gives especially good; the 5th and the 9th are called especially [houses of] wealth; the 7th and the 10th especially [of] happiness. All grahas ruling the 3rd, 6th and 11th are held to give evil results.',
  },
  'BPHS 48.1': {
    src: BPHS,
    chapter: 48,
    verse: '1',
    lines: '4640-4641',
    verbatim: 'स्थानस्थितिवशेनैवं फलं प्रोक्तं पुरातनैः मिथो भावेशसम्बन्धात्फलानि कथयाम्यहम् १',
    sa: 'स्थानस्थितिवशेनैवं फलं प्रोक्तं पुरातनैः । मिथो भावेशसम्बन्धात् फलानि कथयाम्यहम् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      'chapter 48 is headed विशेषनक्षत्रदशाफलाध्यायः in the e-text; its verses 2-20 give the results of periods',
    ],
    en: 'Thus the results [of periods] by virtue of placement in the houses have been told by the ancients; now I shall tell the results from the mutual relations of the house lords.',
  },
  'BPHS 48.5': {
    src: BPHS,
    chapter: 48,
    verse: '5',
    lines: '4649-4650',
    verbatim: 'सप्तमेशस्य पाके तु स्त्रीपीडा मृत्युतो भयम् अष्टमेशदशाकाले मृत्युभीतिर्धनक्षतिः ५',
    sa: 'सप्तमेशस्य पाके तु स्त्रीपीडा मृत्युतो भयम् । अष्टमेशदशाकाले मृत्युभीतिर्धनक्षतिः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'In the ripening [period] of the 7th lord, trouble concerning the wife and fear of death; in the period of the 8th lord, fear of death and loss of wealth.',
  },
  'BPHS 48.8': {
    src: BPHS,
    chapter: 48,
    verse: '8',
    lines: '4655-4656',
    verbatim: 'दशारम्भे श्भुस्थाने स्थितस्यापि श्भुं फलम् अश्भुस्थानगस्यैवं श्भुस्यापि न शोभनम् ८',
    sa: 'दशारम्भे शुभस्थाने स्थितस्यापि शुभं फलम् । अशुभस्थानगस्यैवं शुभस्यापि न शोभनम् ॥',
    normalisation: "e-text 'श्भु' read as 'शुभ' (three times)",
    uncertain: [
      "'दशारम्भे' (at the start of the period): read as 'in judging the period', i.e. by the graha's natal placement",
      "'स्थितस्यापि': the text has only 'even' (अपि); '[of a malefic]' is supplied from the parallel 'शुभस्यापि' (even of a benefic) in the second half",
    ],
    en: 'At the start of the period, the result of [a graha] standing in an auspicious place is good, even [of a malefic: supplied, not in the text]; likewise for one gone to an inauspicious place, even of a benefic, it is not good.',
  },
  'BPHS 48.12': {
    src: BPHS,
    chapter: 48,
    verse: '12',
    lines: '4664-4665',
    verbatim:
      'एवं त्रिकोणनाथानां केन्द्रस्थानां दशाः श्भुआः\\! तथा कोणस्थितानां च केन्द्रेशानां दशाः श्भुआः\\! १२',
    sa: 'एवं त्रिकोणनाथानां केन्द्रस्थानां दशाः शुभाः । तथा कोणस्थितानां च केन्द्रेशानां दशाः शुभाः ॥',
    normalisation: "e-text 'श्भुआः\\!' read as 'शुभाः' (twice)",
    uncertain: [],
    en: 'So the periods of trikona lords standing in kendras are good; likewise the periods of kendra lords standing in konas.',
  },
  'BPHS 48.18-20': {
    src: BPHS,
    chapter: 48,
    verse: '18b-20',
    lines: '4680-4684',
    verbatim:
      'त्रिषडायगतानां च त्रिषडायाधिपैर्युजम् १८ श्भुआ\\!नामपि खेटानां दशा पापफलप्रदा मारकस्थानगानां च मारकेशयुजामपि १९ रन्ध्रस्थानगतानां च दशाऽनिष्टफलप्रदा एवं भावेशसम्बन्धादूरनीयं दशाफलम् २०',
    sa: 'त्रिषडायगतानां च त्रिषडायाधिपैर्युजाम् ॥ शुभानामपि खेटानां दशा पापफलप्रदा । मारकस्थानगानां च मारकेशयुजामपि ॥ रन्ध्रस्थानगतानां च दशाऽनिष्टफलप्रदा । एवं भावेशसम्बन्धादूहनीयं दशाफलम् ॥',
    normalisation:
      "e-text 'युजम्' read as 'युजाम्'; 'श्भुआ\\!नामपि' as 'शुभानामपि'; 'दूरनीयं' as 'दूहनीयं' (र for ह)",
    uncertain: ["'ऊहनीयं' (to be inferred) is an emendation of the e-text 'ऊरनीयं'"],
    en: 'Of grahas gone to the 3rd, 6th or 11th, or joined with the lords of the 3rd, 6th and 11th, even of benefics, the period gives evil results; [so too] of those in the maraka places or joined with maraka lords; and of those gone to the 8th the period gives unwanted results. Thus the results of a period are to be inferred from the relations of the house lords.',
  },
  'BPHS 60.1': {
    src: BPHS,
    chapter: 60,
    verse: '1',
    lines: '6447-6449',
    verbatim:
      'अथ स्वान्तर्गते श्क्रुए\\! लग्नात्केन्द्रत्रिकोणगे लाभे वा बलसंयुक्ते तद्भुक्तौ च श्भुं फलम् १',
    sa: 'अथ स्वान्तर्गते शुक्रे लग्नात् केन्द्रत्रिकोणगे । लाभे वा बलसंयुक्ते तद्भुक्तौ च शुभं फलम् ॥',
    normalisation: "e-text 'श्क्रुए\\!' read as 'शुक्रे'; 'श्भुं' as 'शुभं'",
    uncertain: [],
    en: 'Now, in Venus’s own sub-period [of its period], with Venus in a kendra or trikona from the lagna, or in the 11th, and endowed with strength, the sub-period gives good results.',
  },
  'BPHS 60.4': {
    src: BPHS,
    chapter: 60,
    verse: '4',
    lines: '6454-6455',
    verbatim: 'नूतनालयनिर्माणं नित्यं मिष्ठान्नभोजनम् कलत्रपुत्रविभवं मित्रसंयुक्तभोजनम् ४',
    sa: 'नूतनालयनिर्माणं नित्यं मिष्टान्नभोजनम् । कलत्रपुत्रविभवं मित्रसंयुक्तभोजनम् ॥',
    normalisation: "e-text 'मिष्ठान्न' read as 'मिष्टान्न'",
    uncertain: [],
    en: 'The building of a new house, daily meals of sweet food, prosperity of wife and children, meals in the company of friends.',
  },
  'BPHS 70.3': {
    src: BPHS,
    chapter: 70,
    verse: '3',
    lines: '7602-7603',
    verbatim: 'गुरुणा देहपुष्टिञ्च विद्या पुत्रार्थसम्पदः भृगोर्विवाहकर्माणि भोगस्थान च वाहनम् ३',
    sa: 'गुरुणा देहपुष्टिञ्च विद्यापुत्रार्थसम्पदः । भृगोर्विवाहकर्माणि भोगस्थानं च वाहनम् ॥',
    normalisation: "e-text 'भोगस्थान' read as 'भोगस्थानं'",
    uncertain: [
      "the verb ('निरीक्षयेत्', consider) comes in 70.4; the chapter is the ashtakavarga-phala chapter, where each graha's significations are listed",
    ],
    en: 'By Jupiter [consider] nourishment of the body, learning, children and wealth; from Venus, the affairs of marriage, places of enjoyment and vehicles.',
  },
  'BJ 1.14': {
    src: BJ,
    chapter: 1,
    verse: '14a',
    lines: '183',
    verbatim:
      'BJ_01.14a/.varga.uttamāś.cara.gṛha.ādiṣu.pūrva.madhya.paryantataḥ.śubha.phalā.nava.bhāga.saṃjñāḥ/',
    sa: 'vargottamāś cara-gṛhādiṣu pūrva-madhya-paryantataḥ śubha-phalā nava-bhāga-saṃjñāḥ /',
    normalisation:
      "GRETIL IAST; '.' separators resolved by sandhi; 'varga.uttamāś' joined as 'vargottamāś'",
    uncertain: [],
    en: 'The navamshas called vargottama, in movable, [fixed and dual] signs the first, middle and last respectively, give auspicious results.',
  },
  'BJ 2.1': {
    src: BJ,
    chapter: 2,
    verse: '1a',
    lines: '215',
    verbatim:
      'BJ_02.01a/.kāla.ātmā.dina.kṛn.manas.tuhinaguḥ.satvaṃ.kujo.jño.vaco.jīvo.jñāna.sukhe.sitaś.ca.madano.duḥkhaṃ.dina.īśa.ātmajaḥ/',
    sa: 'kālātmā dinakṛn manas tuhinaguḥ satvaṃ kujo jño vaco jīvo jñāna-sukhe sitaś ca madano duḥkhaṃ dineśātmajaḥ /',
    normalisation: "GRETIL IAST; '.' separators resolved by sandhi",
    uncertain: ["'satvaṃ' as in the file (for sattvaṃ, strength)"],
    en: 'Of Kala (time), the soul is the Sun, the mind the Moon, strength Mars, speech Mercury, knowledge and happiness Jupiter, desire Venus, and sorrow Saturn (the son of the lord of the day).',
  },
  'BJ 2.5': {
    src: BJ,
    chapter: 2,
    verse: '5b',
    lines: '233',
    verbatim:
      'BJ_02.05b/.prāg.ādyā.ravi.śukra.lohita.tamaḥ.saura.indu.vit.sūrayaḥ.kṣīṇa.indv.arka.mahī.suta.arka.tanayāḥ.pāpā.budhas.tair.yutaḥ//(śā.vi.)',
    sa: 'prāg-ādyā ravi-śukra-lohita-tamaḥ-saurendu-vit-sūrayaḥ kṣīṇendv-arka-mahīsutārka-tanayāḥ pāpā budhas tair yutaḥ //',
    normalisation: "GRETIL IAST; '.' separators resolved by sandhi; metre tag '(śā.vi.)' omitted",
    uncertain: [],
    en: 'The lords of the directions from the east onwards are the Sun, Venus, Mars, Rahu, Saturn, the Moon, Mercury and Jupiter. The waning Moon, the Sun, Mars and Saturn are malefic, and Mercury joined with them.',
  },
  'BJ 20.10': {
    src: BJ,
    chapter: 20,
    verse: '10',
    lines: '1318-1320',
    verbatim:
      'BJ_20.10a/.suhṛd.ari.parakīya.sva.ṛkṣa.tuṅga.sthitānāṃ.phalam.anuparicintyaṃ.lagna.deha.ādi.bhāvaiḥ/ BJ_20.10b/.samupacaya.vipattī.saumya.pāpeṣu.satyaḥ.kathayati.viparītaṃ.riḥpha.ṣaṣṭha.aṣṭa.bheṣu//(mālinī)',
    sa: 'suhṛd-ari-parakīya-sva-ṛkṣa-tuṅga-sthitānāṃ phalam anuparicintyaṃ lagna-deha-ādi-bhāvaiḥ / samupacaya-vipattī saumya-pāpeṣu satyaḥ kathayati viparītaṃ riḥpha-ṣaṣṭha-aṣṭa-bheṣu //',
    normalisation: "GRETIL IAST; '.' separators shown as spaces or hyphens; metre tag omitted",
    uncertain: [],
    en: 'The results of grahas in friendly, enemy, neutral (another’s), own or exaltation signs are to be considered through the houses beginning with the lagna (the body). Satya says: increase with benefics and ruin with malefics, and the reverse in the 12th, 6th and 8th.',
  },
  'BJ 20.11': {
    src: BJ,
    chapter: 20,
    verse: '11',
    lines: '1322-1324',
    verbatim:
      'BJ_20.11a/.ucca.tri.koṇa.sva.suhṛc.chatru.nīca.gṛha.arkagaiḥ/ BJ_20.11b/.śubhaṃ.sampūrṇa.pāda.ūna.dala.pāda.alpa.niṣphalam//(anuṣṭubh)E20',
    sa: 'ucca-trikoṇa-sva-suhṛc-chatru-nīca-gṛhārkagaiḥ / śubhaṃ sampūrṇa-pādona-dala-pāda-alpa-niṣphalam //',
    normalisation:
      "GRETIL IAST; '.' separators resolved by sandhi; metre tag and chapter end mark 'E20' omitted",
    uncertain: [
      "seven positions but six grades: 'nīca-gṛha' and 'arkaga' (with the Sun, i.e. combust) are read as both 'fruitless'",
    ],
    en: 'With grahas in exaltation, moolatrikona, own sign, a friend’s sign, an enemy’s sign, the sign of debilitation, or gone to the Sun, the good is respectively complete, three-quarters, half, a quarter, little, and fruitless.',
  },
};

/**
 * What the Why? panel shows of each verse (R1a B1): `en` is a faithful translation of only the
 * clause the rules use, and `omitted` is true when the verse says more than that. The full
 * `en` above stays in the records for developers and is not shipped to readers. A verse
 * missing here is shown whole. Records may narrow it further (records.mjs `shown`).
 * Clauses on death, longevity, the spouse's health or several spouses are never shown
 * (plan section 2); nor is the bracketed note on 18.4's connective (a developer note).
 */
export const SHOWN = {
  'BPHS 7.3': { en: 'In the navamsha [is the consideration] of wives.', omitted: true },
  'BPHS 11.14': {
    en: 'Whatever house is joined or aspected by benefics, or is aspected by or joined with its own lord —',
    omitted: true,
  },
  'BPHS 11.15': {
    en: '— by virtue of that aspect the wise declare the well-being of that house.',
    omitted: true,
  },
  'BPHS 12.2': {
    en: 'The lagna lord combust, in debilitation, or in an enemy’s sign causes illness.',
    omitted: true,
  },
  'BPHS 12.3': {
    en: 'When the lagna or the Moon is aspected by cruel grahas or joined with them, and is without the aspect of a benefic, …',
    omitted: true,
  },
  'BPHS 12.5': {
    en: 'If the lagna lord is Mercury, Jupiter or Venus and is in a kendra or a trikona, one born with this placement is wealthy, intelligent and dear to the king.',
    omitted: true,
  },
  'BPHS 18.1': {
    en: 'When the lord of the wife’s house is in its own sign or exaltation, declare full happiness from the wife.',
    omitted: true,
  },
  'BPHS 18.2': {
    en: 'The lord of the 7th placed in the 12th, 6th or 8th, unless in its own sign, or likewise unless in exaltation and the like, …',
    omitted: true,
  },
  'BPHS 18.4': {
    en: 'If the lord of the 7th is joined with benefics, or aspected [by them], or [is] endowed with strength, then the person is wealthy, honoured, and endowed with happiness and good fortune.',
    omitted: false,
  },
  'BPHS 18.5': {
    en: 'When the lord of the 7th is in debilitation, in an enemy’s house, or set (combust), or without strength, …',
    omitted: true,
  },
  'BPHS 18.16': {
    en: 'When the 7th house or its lord is joined with malefic grahas, especially when [the lord is] weak, …',
    omitted: true,
  },
  'BPHS 32.23': { en: '… and from the 7th from Venus, the wife.', omitted: true },
  'BPHS 48.5': {
    en: 'In the ripening [period] of the 7th lord, trouble concerning the wife …',
    omitted: true,
  },
  'BPHS 48.18-20': {
    en: 'Of grahas gone to the 3rd, 6th or 11th, or joined with the lords of the 3rd, 6th and 11th, even of benefics, the period gives evil results; and of those gone to the 8th the period gives unwanted results. Thus the results of a period are to be inferred from the relations of the house lords.',
    omitted: true,
  },
  'BPHS 80.47': {
    en: 'With Mars in the lagna, the 12th, the 4th, the 7th or the 8th, and without the aspect or company of a benefic, …',
    omitted: true,
  },
};

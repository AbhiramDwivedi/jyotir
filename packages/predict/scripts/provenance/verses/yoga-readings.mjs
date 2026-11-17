/**
 * Verses cited only by the yoga rules of the career and health readings
 * (docs/handoff/yogas-in-readings.md, unit U2). BPHS: the same e-text as ../verses/sources.mjs,
 * read again on 2026-11-16 (lines are the e-text's own); `verbatim` is the e-text with the
 * verse numbers cut. Merged by ../verses.mjs.
 */
import { BPHS } from './sources.mjs';
import { PD } from './career.mjs';

export const VERSES = {
  'BPHS 34.11-12': {
    src: BPHS,
    chapter: 34,
    verse: '11-12',
    lines: '2659-2663',
    verbatim:
      'केन्द्रकोणपती स्यातां परस्परगृहोपगौ एकभे द्वौ स्थितौ वापि ह्येकभेऽन्यतरः स्थितः पूर्णदृष्ट्येक्षितौ वापि मिथो योगकारौ तदा योगेऽस्मिन् जायते भूपो विख्यातो वा जनो भवेत्',
    sa: 'केन्द्रकोणपती स्यातां परस्परगृहोपगौ । एकभे द्वौ स्थितौ वापि ह्येकभेऽन्यतरः स्थितः ॥ पूर्णदृष्ट्येक्षितौ वापि मिथो योगकारौ तदा । योगेऽस्मिन् जायते भूपो विख्यातो वा जनो भवेत् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'ह्येकभेऽन्यतरः स्थितः' is read as 'one of them in the sign (of the other)'; the yogas section reads it as 'each in a sign of the other' (catalog id raja-yoga)",
    ],
    en: 'If the lords of a kendra and a trikona are in each other’s houses, or both stand in one sign, or one of them stands in the sign of the other, or they look at each other with full aspect, they give a yoga; in this yoga one is born a king or a renowned person.',
    retrieved: '2026-11-16',
  },
  'BPHS 34.13': {
    src: BPHS,
    chapter: 34,
    verse: '13',
    lines: '2664-2665',
    verbatim: 'कोणेशत्वे यदैकस्य केन्द्रेशत्वं च जायते केन्द्रे कोणे स्थितो वाऽसौ विशेषाद्योगकारकः',
    sa: 'कोणेशत्वे यदैकस्य केन्द्रेशत्वं च जायते । केन्द्रे कोणे स्थितो वाऽसौ विशेषाद्योगकारकः ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'When one graha is the lord of a trikona and also of a kendra, it is a yogakaraka, and especially so when it stands in a kendra or a trikona.',
    retrieved: '2026-11-16',
  },
  'BPHS 34.17': {
    src: BPHS,
    chapter: 34,
    verse: '17',
    lines: '2673-2674',
    verbatim: 'यदि केन्द्रे त्रिकोणे वा निवसेतां तमोग्रहौ नाथेनान्यतरेणाढ्यौ दृष्टौ वा योगकारकौ',
    sa: 'यदि केन्द्रे त्रिकोणे वा निवसेतां तमोग्रहौ । नाथेनान्यतरेणाढ्यौ दृष्टौ वा योगकारकौ ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'नाथेनान्यतरेण' is read as 'the lord of the other kind of house' (a trikona lord for a node in a kendra, a kendra lord for a node in a trikona), as the yogas section reads it",
    ],
    en: 'If Rahu and Ketu stand in a kendra or a trikona, joined or aspected by the lord of one (the other kind of house), they act as yogakarakas.',
    retrieved: '2026-11-16',
  },
  'BPHS 37.5': {
    src: BPHS,
    chapter: 37,
    verse: '5',
    lines: '2962-2964',
    verbatim:
      'चन्द्राद्रन्ध्रारिकामस्थै सौम्यैः स्याधियोगकः तत्र राजा च मन्त्री च सेनाधीशश्च बलक्रमात्',
    sa: 'चन्द्राद्रन्ध्रारिकामस्थैः सौम्यैः स्यादधियोगकः । तत्र राजा च मन्त्री च सेनाधीशश्च बलक्रमात् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'सौम्यैः' is read as the three benefics Mercury, Jupiter and Venus together, as the yogas section reads it",
    ],
    en: 'With benefics in the 8th, 6th and 7th from the Moon there is the Adhi yoga; of one born in it, according to his strength, he is a king, a minister or a commander of the army.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.17': {
    src: BPHS,
    chapter: 39,
    verse: '17',
    lines: '3028-3029',
    verbatim:
      'श्भुए\\! लग्ने श्भुए\\! त्वर्थे तृतीये पापखेचरे चतुर्थे च श्भुए\\! प्राप्ते राजा वा तत्समोऽपि वा',
    sa: 'शुभे लग्ने शुभे त्वर्थे तृतीये पापखेचरे । चतुर्थे च शुभे प्राप्ते राजा वा तत्समोऽपि वा ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'A benefic in the lagna, a benefic in the 2nd, a malefic in the 3rd and a benefic in the 4th: one is a king or equal to a king.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.19': {
    src: BPHS,
    chapter: 39,
    verse: '19',
    lines: '3032-3033',
    verbatim:
      'षष्ठेऽष्टमे तृतीये वा स्वस्वनीचगता ग्रहाः लग्नं पश्येत् स्वभोच्चस्थो लग्नपो राज्ययोगदः',
    sa: 'षष्ठेऽष्टमे तृतीये वा स्वस्वनीचगता ग्रहाः । लग्नं पश्येत् स्वभोच्चस्थो लग्नपो राज्ययोगदः ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'Grahas in their own sign of debilitation in the 6th, 8th or 3rd, with the lagna lord in its own sign or in exaltation looking at the lagna, give a yoga of rulership.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.20': {
    src: BPHS,
    chapter: 39,
    verse: '20',
    lines: '3034-3035',
    verbatim:
      'षष्ठाऽष्टमव्ययाधीशा नीचस्था रिपुभेऽस्तगाः स्वोच्चस्वभगलग्नेशो लग्नं पश्यंश्च राज्यदः',
    sa: 'षष्ठाष्टमव्ययाधीशा नीचस्था रिपुभेऽस्तगाः । स्वोच्चस्वभगलग्नेशो लग्नं पश्यंश्च राज्यदः ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'The lords of the 6th, 8th and 12th, in debilitation, in an enemy’s sign or set (combust), with the lagna lord in exaltation or in its own sign looking at the lagna, give rulership.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.21': {
    src: BPHS,
    chapter: 39,
    verse: '21',
    lines: '3036-3037',
    verbatim:
      'स्वोच्चस्वभस्थराज्येशो लग्नं पश्यंश्च राज्यदः श्भुआः\\! केन्द्रस्थिता वाऽपि राज्यदः नाऽत्र संशयः',
    sa: 'स्वोच्चस्वभस्थराज्येशो लग्नं पश्यंश्च राज्यदः । शुभाः केन्द्रस्थिता वाऽपि राज्यदाः नात्र संशयः ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'शुभाः केन्द्रस्थिताः' (the second half) is not used by the yogas section's raja-10th-lord-aspects-lagna",
    ],
    en: 'The lord of the 10th in exaltation or in its own sign, looking at the lagna, gives rulership; or benefics standing in the kendras give rulership; there is no doubt.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.28': {
    src: BPHS,
    chapter: 39,
    verse: '28',
    lines: '3052-3054',
    verbatim:
      'दुःस्थानेशोऽपि नीचस्थो यदि लग्नं प्रपश्यति तदाऽपि राजयोगः स्यादिति ज्ञेयं द्विजोत्तम',
    sa: 'दुःस्थानेशोऽपि नीचस्थो यदि लग्नं प्रपश्यति । तदापि राजयोगः स्यादिति ज्ञेयं द्विजोत्तम ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'Even the lord of a difficult house, if debilitated and looking at the lagna: then also there is a raja yoga; so know, best of the twice-born.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.29-30': {
    src: BPHS,
    chapter: 39,
    verse: '29-30',
    lines: '3055-3058',
    verbatim:
      'चतुर्थदशमार्थायपतिदृष्टे विलग्नभे पदाल्लाभे तु श्क्रुए\\!ण दृष्टेऽप्यारूढभे श्भुए\\! राजा वा तत्समो वापि जातको जायते ध्रुवम् षष्ठाष्टमगते नीचे लग्नं पश्यति वा तथा',
    sa: 'चतुर्थदशमार्थायपतिदृष्टे विलग्नभे । पदाल्लाभे तु शुक्रेण दृष्टेऽप्यारूढभे शुभे ॥ राजा वा तत्समो वापि जातको जायते ध्रुवम् । षष्ठाष्टमगते नीचे लग्नं पश्यति वा तथा ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      'the clause on the pada and the arudha, and the last half-line (a debilitated graha in the 6th or 8th), are not used; the e-text numbers the verses 29 and then runs 30 into 31',
      "the word order of the first line is garbled; it is read as the lords of the 4th, 10th, 2nd and 11th (the yogas section's raja-lords-aspect-lagna)",
    ],
    en: 'When the lagna is aspected by the lords of the 4th, 10th, 2nd and 11th (and when the 11th from the pada, or the arudha, is aspected by Venus or a benefic), one is surely a king or equal to a king; so also when a debilitated graha in the 6th or 8th aspects the lagna.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.35': {
    src: BPHS,
    chapter: 39,
    verse: '35',
    lines: '3069-3070',
    verbatim: 'वाहनेशस्तथा माने मानेशो वाहने स्थितः बुद्धिधर्माधिपाभ्यां तु दृष्टश्चेदिह राज्यभाक्',
    sa: 'वाहनेशस्तथा माने मानेशो वाहने स्थितः । बुद्धिधर्माधिपाभ्यां तु दृष्टश्चेदिह राज्यभाक् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'The lord of the 4th in the 10th and the lord of the 10th in the 4th, aspected by the lords of the 5th and the 9th: here one shares in rulership.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.36': {
    src: BPHS,
    chapter: 39,
    verse: '36',
    lines: '3071-3072',
    verbatim: 'सुतकर्मसुहृल्लग्ननाथा धर्मपसंयुताः यस्य जन्मनि भूपोऽसौ कीर्त्या ख्यातो दिगन्तरे',
    sa: 'सुतकर्मसुहृल्लग्ननाथा धर्मपसंयुताः । यस्य जन्मनि भूपोऽसौ कीर्त्या ख्यातो दिगन्तरे ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'सुहृत्' is read as the 4th house (the house of the friend, 'suhrid'), as the yogas section reads it",
    ],
    en: 'He in whose birth the lords of the 5th, 10th, 4th and the lagna are joined with the lord of the 9th is a king, famed for his renown to the ends of the quarters.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.37': {
    src: BPHS,
    chapter: 39,
    verse: '37',
    lines: '3073-3074',
    verbatim: 'सुखकर्मादिपौ वापि मन्त्रिनाथेन संयुतौ धर्मनाथेन वा युक्तौ जातश्चेदिह राज्यभाक्',
    sa: 'सुखकर्मादिपौ वापि मन्त्रिनाथेन संयुतौ । धर्मनाथेन वा युक्तौ जातश्चेदिह राज्यभाक् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'Or the lords of the 4th and the 10th joined with the lord of the 5th (the house of the counsellor), or joined with the lord of the 9th: here one shares in rulership.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.38': {
    src: BPHS,
    chapter: 39,
    verse: '38',
    lines: '3075-3077',
    verbatim: 'सुतेशे धर्मनाथेन युते लग्नेश्वरेण वा लग्ने सुखेऽथवा माने स्थिते जातो नृपो भवेत्',
    sa: 'सुतेशे धर्मनाथेन युते लग्नेश्वरेण वा । लग्ने सुखेऽथवा माने स्थिते जातो नृपो भवेत् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'The lord of the 5th joined with the lord of the 9th or with the lagna lord, standing in the lagna, the 4th or the 10th: one becomes a king.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.39': {
    src: BPHS,
    chapter: 39,
    verse: '39',
    lines: '3078-3079',
    verbatim: 'धर्मस्थाने स्थिते जीवे स्वगृहे भृगुसंयुते पञ्चमाधिपयुक्ते वा जातश्चेदिह राजभाक्',
    sa: 'धर्मस्थाने स्थिते जीवे स्वगृहे भृगुसंयुते । पञ्चमाधिपयुक्ते वा जातश्चेदिह राजभाक् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'Jupiter in the 9th house in its own sign, joined with Venus or with the lord of the 5th: here one shares in rulership.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.43': {
    src: BPHS,
    chapter: 39,
    verse: '43',
    lines: '3087-3089',
    verbatim:
      'उत्तमांशगते लग्ने चन्द्रान्यैश्चतुरादिभिः ग्रहैर्दृष्टेऽपि यो जातः सोऽपि भूमिपतिर्भवेत्',
    sa: 'उत्तमांशगते लग्ने चन्द्रान्यैश्चतुरादिभिः । ग्रहैर्दृष्टेऽपि यो जातः सोऽपि भूमिपतिर्भवेत् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'With the lagna in a vargottama navamsa, aspected by four or more grahas other than the Moon, he too becomes a lord of the earth.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.44-46': {
    src: BPHS,
    chapter: 39,
    verse: '44-46',
    lines: '3090-3095',
    verbatim:
      'त्र्यल्पैरुच्चस्थितैः खेटे राजा राजकुलोद्भवः अन्यवंशभवस्तत्र राजतुल्यो धनैर्युतः चतुर्भिः पञ्चभिर्वाऽपि खेटैः स्वोच्चत्रिकोणगैः हीनवंशभवश्चापि राजा भवति निश्चितः षड्भिरुच्चगतैः खेटैश्चक्रवर्तित्वमाप्नुयात् एवं बहुविधा राजयोगा ज्ञेया द्विजोत्तम',
    sa: 'त्र्यल्पैरुच्चस्थितैः खेटै राजा राजकुलोद्भवः । अन्यवंशभवस्तत्र राजतुल्यो धनैर्युतः ॥ चतुर्भिः पञ्चभिर्वाऽपि खेटैः स्वोच्चत्रिकोणगैः । हीनवंशभवश्चापि राजा भवति निश्चितः ॥ षड्भिरुच्चगतैः खेटैश्चक्रवर्तित्वमाप्नुयात् । एवं बहुविधा राजयोगा ज्ञेया द्विजोत्तम ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'त्र्यल्पैः' is read as 'three or so'; 'स्वोच्चत्रिकोणगैः' is read as 'in exaltation or in the moolatrikona'; the yogas section counts exalted grahas only",
    ],
    en: 'With three or so grahas in exaltation, one of a royal family is a king; one of another family is equal to a king, rich. With four or five grahas in exaltation or in the trikona (moolatrikona) even one of low family surely becomes a king. With six in exaltation he becomes an emperor. Know many such raja yogas, best of the twice-born.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.47': {
    src: BPHS,
    chapter: 39,
    verse: '47',
    lines: '3096-3097',
    verbatim:
      'एको गुरुर्भृगुर्वापि बुधो वा स्वोच्चसंस्थितः श्भुग्रहयुते केन्द्रे राजा वा तत्समो भवेत्',
    sa: 'एको गुरुर्भृगुर्वापि बुधो वा स्वोच्चसंस्थितः । शुभग्रहयुते केन्द्रे राजा वा तत्समो भवेत् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'Jupiter, or Venus, or Mercury alone in exaltation, joined by a benefic in a kendra: one is a king or equal to a king.',
    retrieved: '2026-11-16',
  },
  'BPHS 39.48': {
    src: BPHS,
    chapter: 39,
    verse: '48',
    lines: '3098-3099',
    verbatim:
      'केन्द्रेस्थितैः श्भुऐः\\! सर्वैः पापैश्च त्रिषडायगैः हीनवंशोऽपि यो जातः स राजा भवति ध्रुवम्',
    sa: 'केन्द्रस्थितैः शुभैः सर्वैः पापैश्च त्रिषडायगैः । हीनवंशोऽपि यो जातः स राजा भवति ध्रुवम् ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [],
    en: 'With all the benefics in the kendras and the malefics in the 3rd, 6th and 11th, even one born in a low family surely becomes a king.',
    retrieved: '2026-11-16',
  },
  'BPHS 40.2': {
    src: BPHS,
    chapter: 40,
    verse: '2',
    lines: '3105-3106',
    verbatim: 'लाभेशवीक्षिते लाभे पापदृग्योगवर्जिते राज्यभावे तदा विप्र प्रधानत्वं नृपालये',
    sa: 'लाभेशवीक्षिते लाभे पापदृग्योगवर्जिते । राज्यभावे तदा विप्र प्रधानत्वं नृपालये ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'लाभे' is read as the 11th house aspected by its lord and 'राज्यभावे' as the 10th house free of malefics, as the yogas section reads it",
    ],
    en: 'When the 11th house is aspected by its lord, and the 10th house (the house of rule) is free of the aspect and company of malefics, then, brahmin, one is a chief in the king’s court.',
    retrieved: '2026-11-16',
  },
  'BPHS 40.15': {
    src: BPHS,
    chapter: 40,
    verse: '15',
    lines: '3135-3137',
    verbatim:
      'लग्नेशे कारके वाऽपि पञ्चमेशेन संयुते केन्द्रे कोणे स्थिते तस्मिन् राजमित्रं भवेन्नरः',
    sa: 'लग्नेशे कारके वाऽपि पञ्चमेशेन संयुते । केन्द्रे कोणे स्थिते तस्मिन् राजमित्रं भवेन्नरः ॥',
    normalisation:
      'daṇḍas added; e-text garbles of श्भु-, श्क्रु- (शुभ-, शुक्र-) and the stray backslash-and-exclamation marks read as in the neighbouring verses',
    uncertain: [
      "'कारके वाऽपि' ('or the significator') is not used; only the lagna lord is read, as the yogas section reads it",
    ],
    en: 'The lagna lord (or the significator) joined with the lord of the 5th, and standing in a kendra or a trikona: the man becomes a friend of kings.',
    retrieved: '2026-11-16',
  },
  // Phaladeepika 6.42 (the Adhi yoga from the lagna) is cited by the yogas catalog from an English
  // translation (wisdomlib, Subrahmanya Sastri); the Devanagari was not retrieved here, so the
  // locator is the catalog's and the verse text below is not a transcription.
  'PD 6.42': {
    src: PD,
    chapter: 6,
    verse: '42',
    sa: '(Devanagari not retrieved)',
    normalisation:
      'Not read from the e-text (the .itx could not be fetched on 2026-11-16); the English reading is the yogas catalog’s (wisdomlib, Subrahmanya Sastri translation, ch. 6)',
    uncertain: [
      'the verse number 6.42 is the catalog’s, checked against that English translation only; the Sanskrit is not transcribed here',
    ],
    en: 'Benefics (Mercury, Jupiter and Venus) in the 6th, 7th and 8th from the lagna: a leader, with lasting means.',
    retrieved: '2026-11-16',
  },
  // Phaladeepika ch. 6, Harsha yoga: the yogas catalog cites only the chapter. No verse number
  // was found, so the locator is NOT LOCATED (provenance.schema.json) and the rule stays draft.
  'PD 6.NOT LOCATED': {
    src: PD,
    chapter: 6,
    verse: 'NOT LOCATED',
    searched:
      'The yogas catalog cites Phaladeepika ch. 6 for Harsha yoga without a verse number; the sanskritdocuments .itx could not be fetched on 2026-11-16, so the verse was not searched for. BPHS ch. 36 and 39 have no harsha clause (searched in the pinned e-text).',
    normalisation: 'Not read from the e-text; no verse text is quoted.',
    uncertain: [
      'the verse number is unknown; the reading (the 6th lord in the 6th, 8th or 12th) is the catalog’s',
    ],
    retrieved: '2026-11-16',
  },
};

export const SHOWN = {
  'PD 6.NOT LOCATED': {
    en: 'The lord of the 6th house in one of the difficult houses: [read as strength against illness and rivals]. The verse itself is not yet found.',
    omitted: true,
  },
  'BPHS 34.11-12': {
    en: 'The lords of a kendra and a trikona in each other’s houses, in one sign, or aspecting each other: [one is born a king or a renowned person].',
    omitted: true,
  },
  'BPHS 39.21': {
    en: 'The lord of the 10th in exaltation or in its own sign, looking at the lagna: [gives rulership].',
    omitted: true,
  },
  'BPHS 39.29-30': {
    en: 'The lagna aspected by the lords of the 4th, 10th, 2nd and 11th: [one is a king or equal to a king].',
    omitted: true,
  },
  'BPHS 39.44-46': {
    en: 'Three, four or five, or six grahas in exaltation: [one is a king, equal to a king, or an emperor, by their number].',
    omitted: true,
  },
  'PD 6.42': {
    en: 'Benefics in the 6th, 7th and 8th from the lagna: [a leader, with lasting means].',
    omitted: true,
  },
};

/**
 * Verses (and what the Why? panel shows of them) cited by the children rules (M6a, spec
 * decision-tables.md section 14.1) that no other module defines. Read 2026-10-31 from the same
 * pinned BPHS e-text as ./sources.mjs; line numbers per docs/spec/research-M6a-verses.md.
 * Verses already in common.mjs, marriage.mjs or personality.mjs (11.14, 11.15, 11.16, 32.23,
 * 32.34, 48.8, 48.18-20, 70.3, BJ 20.11) are not repeated.
 * Clauses on a child's death, childlessness, number or sex, adoption or age are never shown
 * (16.2b, 16.3-6, 16.9-11, 16.13-15, 16.17-32, 24.53b, 24.54, 24.60 are not cited at all).
 */
import { BPHS } from './sources.mjs';

export const VERSES = {
  'BPHS 6.10': {
    src: BPHS,
    chapter: 6,
    verse: '10',
    lines: '402-403',
    verbatim:
      'सप्तांशपास्त्वोजगृहे गणनीया निजेशतः युग्मराशौ तु विज्ञेयाः सप्तमर्क्षादिनायकात् १०',
    sa: 'सप्तांशपास्त्वोजगृहे गणनीया निजेशतः । युग्मराशौ तु विज्ञेयाः सप्तमर्क्षादिनायकात् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      'the verse gives no arc; 30 degrees divided by 7 is implied by the name saptāṃśa',
    ],
    en: 'In an odd sign the lords of the saptāṃśas are counted from its own lord; in an even sign they are to be known from the lord of the 7th sign onward.',
  },
  'BPHS 7.2': {
    src: BPHS,
    chapter: 7,
    verse: '2',
    lines: '509-511',
    verbatim:
      'द्रेष्काणे भ्रातृजं सौख्यं तुर्यांशे भाग्यचिन्तनम् पुत्रपौत्रादिकानां वै चिन्तनं सप्तमांशके २',
    sa: 'द्रेष्काणे भ्रातृजं सौख्यं तुर्यांशे भाग्यचिन्तनम् । पुत्रपौत्रादिकानां वै चिन्तनं सप्तमांशके ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'In the dreṣkāṇa, happiness from siblings; in the turyāṃśa, consideration of fortune; in the saptamāṃśa, consideration of sons, grandsons and the like.',
  },
  'BPHS 11.6': {
    src: BPHS,
    chapter: 11,
    verse: '6',
    lines: '764-766',
    verbatim:
      'यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् पुत्रराज्यापभ्रांशादीन् पश्येत् पुत्रालयाद् बुधः ६',
    sa: 'यन्त्रमन्त्रौ तथा विद्यां बुद्धेश्चैव प्रबन्धकम् । पुत्रराज्यापभ्रंशादीन् पश्येत् पुत्रालयाद् बुधः ॥',
    normalisation: "e-text 'भ्रांश' read as 'भ्रंश'; daṇḍas added",
    uncertain: [
      "'भ्रंश' (loss of kingdom): the e-text reading 'भ्रांश' is emended",
      "'प्रबन्धकम्' (the working of the intellect): sense uncertain",
    ],
    en: 'Yantra and mantra, learning, the working of the intellect, sons, loss of kingdom and the like: the wise see from the 5th house.',
  },
  'BPHS 16.1': {
    src: BPHS,
    chapter: 16,
    verse: '1b-2a',
    lines: '925-929',
    verbatim: 'लग्नपे सुतभावस्थे सुतपे च सुते स्थिते केन्द्रत्रिकोणसंस्थे वा पूर्णं पुत्रसुखं वदेत्',
    sa: 'लग्नपे सुतभावस्थे सुतपे च सुते स्थिते । केन्द्रत्रिकोणसंस्थे वा पूर्णं पुत्रसुखं वदेत् ॥',
    normalisation:
      'daṇḍas added; no letters changed. Only the clause 16.1b-2a is stored: the second half of verse 2 (the e-text lines 925-929 span both verses) is not used and not stored',
    uncertain: [
      "'वा' (or) after 'केन्द्रत्रिकोणसंस्थे': read as 'the 5th lord in the 5th, or in a kendra or trikoṇa' (editorial, decision-tables section 14.6)",
      'the line range 925-929 covers verses 1-2 whole; the clause alone is not given a finer range',
    ],
    en: 'The lagna lord in the 5th and the 5th lord in the 5th, or placed in a kendra or a trikoṇa: one should declare full happiness from children.',
  },
  'BPHS 16.7': {
    src: BPHS,
    chapter: 16,
    verse: '7',
    lines: '938-940',
    verbatim:
      'भाग्येशो मूर्तिवर्ती चेत् सुतेशो नीचगो यदि सुते केतुबुधौ स्यातां सुतं कष्टाद् विनिर्दिशेत् ७',
    sa: 'भाग्येशो मूर्तिवर्ती चेत् सुतेशो नीचगो यदि । सुते केतुबुधौ स्यातां सुतं कष्टाद् विनिर्दिशेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      'the three conditions (9th lord in the lagna, 5th lord debilitated, Ketu and Mercury in the 5th) read as joint; the rule uses the debilitation clause alone (editorial split)',
    ],
    en: 'If the 9th lord is in the lagna, the 5th lord has gone to debilitation, and Ketu and Mercury are in the 5th, one should declare a son with difficulty.',
  },
  'BPHS 16.8': {
    src: BPHS,
    chapter: 16,
    verse: '8',
    lines: '941-942',
    verbatim:
      'षष्ठाष्टमव्ययस्थो वा नीचो वा शत्रुराशिगः सुतेशश्च सुते तस्य कष्टात् पुत्रं विनिर्दिशेत् ८',
    sa: 'षष्ठाष्टमव्ययस्थो वा नीचो वा शत्रुराशिगः । सुतेशश्च सुते तस्य कष्टात् पुत्रं विनिर्दिशेत् ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      'the subject of the first half is not stated (read as a graha, perhaps the 5th lord); cited for debilitation by analogy only',
    ],
    en: '[A graha] in the 6th, 8th or 12th, or debilitated, or gone to an enemy’s sign, and the 5th lord in the 5th: one should declare a son with difficulty.',
  },
  'BPHS 16.12': {
    src: BPHS,
    chapter: 16,
    verse: '12',
    lines: '949-951',
    verbatim:
      'सुते ज्ञजीवश्क्रुऐ\\!श्च सबलैरवलोकिते भवन्ति बहवः पुत्राः सुतेशे हि बलान्विते १२',
    sa: 'सुते ज्ञजीवशुक्रैश्च सबलैरवलोकिते । भवन्ति बहवः पुत्राः सुतेशे हि बलान्विते ॥',
    normalisation: "e-text 'श्क्रुऐ\\!श्च' read as 'शुक्रैश्च'; daṇḍas added",
    uncertain: [
      'a verse about the number of sons; the rules read it only as the 5th being well supported by strong benefics and a strong 5th lord (editorial, owner O11), never as a number',
    ],
    en: 'When the 5th is looked upon by strong Mercury, Jupiter and Venus, and the 5th lord is endowed with strength, sons are many.',
  },
  'BPHS 24.50': {
    src: BPHS,
    chapter: 24,
    verse: '50',
    lines: '1500-1501',
    verbatim: 'सुतेशे धनगे जातो बहुपुत्रो धनान्वितः कुटुम्बपोषको मानी स्त्रीप्रियः सुयशा भुवि ५०',
    sa: 'सुतेशे धनगे जातो बहुपुत्रो धनान्वितः । कुटुम्बपोषको मानी स्त्रीप्रियः सुयशा भुवि ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [
      'the verse states a count (बहुपुत्रः); the children reading of the 5th lord in the 2nd is an inference from it (editorial), and no count is ever used',
    ],
    en: 'With the 5th lord in the 2nd, the person has many sons, is wealthy, supports the family, is honoured, dear to women and well known on earth.',
  },
  'BPHS 24.53': {
    src: BPHS,
    chapter: 24,
    verse: '53a',
    lines: '1507-1508',
    verbatim: 'सुतेशे सुतभावस्ते श्भुआ\\!ढ्ये पुत्रवान् नरः',
    sa: 'सुतेशे सुतभावस्थे शुभाढ्ये पुत्रवान् नरः',
    normalisation:
      "e-text 'सुतभावस्ते' read as 'सुतभावस्थे'; 'श्भुआ\\!ढ्ये' as 'शुभाढ्ये'. Only 24.53a is stored; 24.53b is not used",
    uncertain: [
      "'सुतभावस्ते' is emended to 'सुतभावस्थे'",
      'the second half of the verse (a malefic in the 5th) is omitted: it is not used',
    ],
    en: 'With the 5th lord in the 5th, joined by a benefic, the man has sons.',
  },
  'BPHS 24.55': {
    src: BPHS,
    chapter: 24,
    verse: '55',
    lines: '1512-1513',
    verbatim: 'सुतेशे सप्तमे मानी सर्वधर्मसमन्वितः पुत्रादिसुखयुक्तश्च परोपकरणे रतः ५५',
    sa: 'सुतेशे सप्तमे मानी सर्वधर्मसमन्वितः । पुत्रादिसुखयुक्तश्च परोपकरणे रतः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'With the 5th lord in the 7th, the person is honoured, endowed with all dharma, possessed of happiness from sons and the like, and given to helping others.',
  },
  'BPHS 24.57': {
    src: BPHS,
    chapter: 24,
    verse: '57',
    lines: '1517-1519',
    verbatim:
      'सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः ५७',
    sa: 'सुतेशे भाग्यगे पुत्रो भपो वा तत्समो भवेत् । स्वयं वा ग्रन्थकर्ता च विख्यातः कुलदीपकः ॥',
    normalisation: 'daṇḍas added; no letters changed',
    uncertain: [],
    en: 'With the 5th lord in the 9th, the son becomes a king or like one; or he himself is an author, famous, the lamp of the family.',
  },
  'BPHS 32.33': {
    src: BPHS,
    chapter: 32,
    verse: '33',
    lines: '2401-2402',
    verbatim:
      'सुते सुतं विजानीयात् पत्नीं सप्तमभावतः सुतभवे ग्रहो यः स्यात् सोऽपि कारक उच्यते ३३',
    sa: 'सुते सुतं विजानीयात् पत्नीं सप्तमभावतः । सुतभावे ग्रहो यः स्यात् सोऽपि कारक उच्यते ॥',
    normalisation: "e-text 'सुतभवे' read as 'सुतभावे'; daṇḍas added",
    uncertain: [
      "'सुतभवे' is emended to 'सुतभावे'",
      'the second half (a planet in the 5th is also called a kāraka) is not used',
    ],
    en: 'Know the son from the 5th, the wife from the 7th house; a planet that is in the 5th is also called a kāraka.',
  },
  'BPHS 48.4': {
    src: BPHS,
    chapter: 48,
    verse: '4a',
    lines: '4647',
    verbatim: 'पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम्',
    sa: 'पञ्चमेशस्य पाके च विद्याप्तिः पुत्रजं सुखम्',
    normalisation:
      'no letters changed. Only 48.4a is stored; 48.4b (the 6th lord) carries content that is never used',
    uncertain: [],
    en: 'In the ripening [period] of the 5th lord, gain of learning and happiness from children.',
  },
};

export const SHOWN = {
  'BPHS 6.10': {
    en: 'In an odd sign the saptāṃśas are counted from the sign itself; in an even sign, from the 7th sign onward.',
    omitted: true,
  },
  'BPHS 7.2': {
    en: '… in the saptamāṃśa, consideration of sons, grandsons and the like.',
    omitted: true,
  },
  'BPHS 11.6': { en: '… sons … the wise see from the 5th house.', omitted: true },
  'BPHS 16.1': {
    en: 'The 5th lord in the 5th, or placed in a kendra or a trikoṇa: one should declare full happiness from children.',
    omitted: true,
  },
  'BPHS 16.7': {
    en: '… the 5th lord has gone to debilitation … one should declare children with difficulty.',
    omitted: true,
  },
  'BPHS 16.8': {
    en: '… or debilitated, or gone to an enemy’s sign … one should declare children with difficulty.',
    omitted: true,
  },
  'BPHS 16.12': {
    en: 'When the 5th is looked upon by strong Mercury, Jupiter and Venus, and the 5th lord is endowed with strength …',
    omitted: true,
  },
  'BPHS 24.50': { en: 'With the 5th lord in the 2nd …', omitted: true },
  'BPHS 24.53': {
    en: 'With the 5th lord in the 5th, joined by a benefic, the man has sons.',
    omitted: true,
  },
  'BPHS 24.55': {
    en: 'With the 5th lord in the 7th, the person is … possessed of happiness from sons and the like …',
    omitted: true,
  },
  'BPHS 24.57': {
    en: 'With the 5th lord in the 9th, the son becomes a king or like one …',
    omitted: true,
  },
  'BPHS 32.33': { en: 'Know the son from the 5th …', omitted: true },
  'BPHS 48.4': {
    en: 'In the ripening [period] of the 5th lord … happiness from children.',
    omitted: true,
  },
};

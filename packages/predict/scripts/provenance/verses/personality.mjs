/** Verses (and what the Why? panel shows of them) cited by the personality rules. Merged by ./index.mjs. */
import { BJ, BPHS } from './sources.mjs';

export const VERSES = {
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
};

export const SHOWN = {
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
};

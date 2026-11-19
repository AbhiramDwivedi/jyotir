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
  'BPHS 37.7': {
    src: BPHS,
    chapter: 37,
    verse: '7',
    lines: '2967-2968',
    verbatim:
      'चन्द्रात् स्वान्त्योभयस्थे हि ग्रहे सूर्यं बिना क्रमात् सुनफाख्तोऽनफाख्यश्च योगो दुरधराह्वयः ७',
    sa: 'चन्द्रात् स्वान्त्योभयस्थे हि ग्रहे सूर्यं बिना क्रमात् सुनफाख्तोऽनफाख्यश्च योगो दुरधराह्वयः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "the e-text 'सुनफाख्तोऽनफाख्यश्च' is read as 'सुनफाख्योऽनफाख्यश्च' (Sunapha, Anapha)",
    ],
    en: 'When a graha other than the Sun stands in the 2nd from the Moon, in the 12th, or on both sides, the yoga is called in turn Sunapha, Anapha and Durudhara.',
  },
  'BPHS 37.10': {
    src: BPHS,
    chapter: 37,
    verse: '10',
    lines: '2973-2974',
    verbatim: 'उत्पन्नसुखभुग् दाता धनवाहनसंयुतः सद्भृत्यो जायते नूनं जनो दुरधराभवः १०',
    sa: 'उत्पन्नसुखभुग् दाता धनवाहनसंयुतः सद्भृत्यो जायते नूनं जनो दुरधराभवः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [],
    en: 'One born in the Durudhara yoga enjoys comforts of his own making, is generous, has wealth and vehicles, and has good servants.',
  },
  'BPHS 37.11-12': {
    src: BPHS,
    chapter: 37,
    verse: '11-12',
    lines: '2975-2978',
    verbatim:
      'चन्द्रादाद्यधनाऽन्त्यस्थो विना भानुं न चेद्ग्रहः कश्चित् स्याद्वा विना चन्द्रं लग्नात् केन्द्रगतोऽथ वा ११ योगः केमद्रुमो नाम तत्र जातोऽतिगर्हितः बुद्धिविद्याविहीनश्च दरिद्रापत्तिसंयुतः १२',
    sa: 'चन्द्रादाद्यधनाऽन्त्यस्थो विना भानुं न चेद्ग्रहः कश्चित् स्याद्वा विना चन्द्रं लग्नात् केन्द्रगतोऽथ वा ॥ योगः केमद्रुमो नाम तत्र जातोऽतिगर्हितः बुद्धिविद्याविहीनश्च दरिद्रापत्तिसंयुतः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'वा विना चन्द्रं लग्नात् केन्द्रगतोऽथ वा' is read (owner decision) as a second formation route: no graha but the Moon in a kendra from the lagna (the Sun counts, the nodes do not); the catalog reads both routes",
      "'ग्रहः कश्चित्' is read as any of Mars, Mercury, Jupiter, Venus, Saturn, the Sun being excepted by 'विना भानुं'",
    ],
    en: 'If no graha apart from the Sun stands in the 2nd or the 12th from the Moon, or if no graha apart from the Moon stands in a kendra from the lagna, the yoga is called Kemadruma. One born in it is much despised, without intelligence or learning, and falls into poverty.',
  },
  'BPHS 75.1-2': {
    src: BPHS,
    chapter: 75,
    verse: '1-2',
    lines: '7905-7910',
    verbatim:
      'अथ वक्ष्याम्यहं पञ्चमहापुरुषलक्षणम् स्वभोच्चगतकेन्द्रस्थैर्बलिभिश्च कुजादिभिः १ क्रमशो रुचको भद्रो हंसो मालव्य एव च शशश्चैते बुधैः सर्वैर्महान्तः पुरुषाः स्मृताः २',
    sa: 'अथ वक्ष्याम्यहं पञ्चमहापुरुषलक्षणम् स्वभोच्चगतकेन्द्रस्थैर्बलिभिश्च कुजादिभिः ॥ क्रमशो रुचको भद्रो हंसो मालव्य एव च शशश्चैते बुधैः सर्वैर्महान्तः पुरुषाः स्मृताः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'कुजादिभिः' (Mars and the rest) is read as Mars, Mercury, Jupiter, Venus, Saturn in that order",
    ],
    en: 'Now I tell the marks of the five great men. With Mars and the rest strong, standing in their own sign or exaltation sign and in a kendra, there arise in order Ruchaka, Bhadra, Hamsa, Malavya and Shasha; the wise call them all great men.',
  },
  'BPHS 75.3-7': {
    src: BPHS,
    chapter: 75,
    verse: '3-7',
    lines: '7911-7920',
    verbatim:
      'दीर्घाननो महोत्साहो स्वच्छकान्तिर्महाबलः चारुभ्रूर्नीलकेशश्च सुरुचिश्च रणप्रियः ३ रक्तश्यामोऽरिहन्ता च मन्त्रविच्चोरनायकः क्रूरोभर्ता मनुष्याणां क्षामाऽङ्घ्रिर्द्विजपूजकः ४ वीणावज्रधनुःपाशवृषचक्राङ्कितः करे मन्त्राभिचारकुशली दैर्ध्ये चैव शताङ्गुलः ५ मुखदैर्घ्यसमं मध्यं तस्य विज्ञैः प्रकीर्तितम् तुल्यस्तुलासहस्रेण रुचको द्विजपुङ्गव ६ भुनक्ति विन्ध्यसह्याद्रिप्रदेशं सप्ततिं समाः शस्त्रेण वह्निना वापि स प्रयाति सुरालयम् ७',
    sa: 'दीर्घाननो महोत्साहो स्वच्छकान्तिर्महाबलः चारुभ्रूर्नीलकेशश्च सुरुचिश्च रणप्रियः ॥ रक्तश्यामोऽरिहन्ता च मन्त्रविच्चोरनायकः क्रूरोभर्ता मनुष्याणां क्षामाऽङ्घ्रिर्द्विजपूजकः ॥ वीणावज्रधनुःपाशवृषचक्राङ्कितः करे मन्त्राभिचारकुशली दैर्ध्ये चैव शताङ्गुलः ॥ मुखदैर्घ्यसमं मध्यं तस्य विज्ञैः प्रकीर्तितम् तुल्यस्तुलासहस्रेण रुचको द्विजपुङ्गव ॥ भुनक्ति विन्ध्यसह्याद्रिप्रदेशं सप्ततिं समाः शस्त्रेण वह्निना वापि स प्रयाति सुरालयम् ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'चोरनायकः' (leader of robbers) and 'क्रूरोभर्ता' (stern, cruel) are read as in the e-text",
      "'मुखदैर्घ्यसमं मध्यं' (the middle equal to the length of the face) is read loosely",
      "'तुल्यस्तुलासहस्रेण' (equal to a thousand tulas) is read as a weight",
    ],
    en: 'Long-faced, very energetic, of clear complexion and great strength, with fine eyebrows and dark hair, of good taste and fond of battle; red-dark in colour, a destroyer of enemies, knowing mantras, a leader of robbers, stern, a protector of men, thin in the legs, a worshipper of the twice-born; marked on the hand with a lute, a thunderbolt, a bow, a noose, a bull and a wheel, skilled in mantras and rites, a hundred finger-breadths tall; his middle equal to the length of his face, equal to a thousand tulas in weight: such is Ruchaka. He rules the Vindhya and Sahya mountain regions for seventy years and goes to the world of the gods by a weapon or by fire.',
  },
  'BPHS 75.8-12': {
    src: BPHS,
    chapter: 75,
    verse: '8-12',
    lines: '7921-7931',
    verbatim:
      'शार्दूलप्रतिभः पीनवक्षा गजगतिः पुमान् पीनाजानुभुजः प्राज्ञश्चतुरस्रश्च योगवित् ८ सात्त्विकः शोभनाङ्घ्रश्च शोभनश्मश्रुसंयुतः कामी शङ्खगदाचक्रशरकुञ्जरचिह्नकैः ९ ध्वजलाङ्गलचिह्नैश्च चिह्निताङ्घ्रिकराम्बुजः सुनासश्शास्त्रविद् धीरः कृष्णाकुञ्चितकेशभृत् १० स्वतन्त्रः सर्वकार्येषु स्वजनप्रीणनक्षमः ऐश्वर्यं भुज्यते चास्य नित्यं मित्रजनैः परैः ११ तुलया तुलितो भारप्रमितः स्त्रीसुतान्वितः सक्षेमो भूपतिः पाति मध्यदेशं शतं समाः १२',
    sa: 'शार्दूलप्रतिभः पीनवक्षा गजगतिः पुमान् पीनाजानुभुजः प्राज्ञश्चतुरस्रश्च योगवित् ॥ सात्त्विकः शोभनाङ्घ्रश्च शोभनश्मश्रुसंयुतः कामी शङ्खगदाचक्रशरकुञ्जरचिह्नकैः ॥ ध्वजलाङ्गलचिह्नैश्च चिह्निताङ्घ्रिकराम्बुजः सुनासश्शास्त्रविद् धीरः कृष्णाकुञ्चितकेशभृत् ॥ स्वतन्त्रः सर्वकार्येषु स्वजनप्रीणनक्षमः ऐश्वर्यं भुज्यते चास्य नित्यं मित्रजनैः परैः ॥ तुलया तुलितो भारप्रमितः स्त्रीसुतान्वितः सक्षेमो भूपतिः पाति मध्यदेशं शतं समाः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'सात्त्विकः' (of a gentle, sattvic nature) is read as in the e-text",
      "'भारप्रमितः' (his weight a load) is read loosely",
    ],
    en: 'Lion-like, broad-chested, with an elephant’s gait, thick in the knees and arms, wise, square-built, a knower of yoga; of a gentle nature, with fine feet and a fine moustache, amorous; marked with a conch, a mace, a wheel, an arrow and an elephant, and with a banner and a plough on the hands and feet; with a fine nose, learned in the scriptures, steady, with dark curling hair; independent in all undertakings, able to please his own people, always enjoying lordship together with friends and others; weighed on a scale, his weight a full load, with wife and sons, secure, a king, he protects the middle country for a hundred years.',
  },
  'BPHS 75.13-16': {
    src: BPHS,
    chapter: 75,
    verse: '13-16',
    lines: '7932-7939',
    verbatim:
      'हंसो हंसस्वरो गौरः सुमुखोन्नतनासिकः श्लेष्मलो मधुपिङ्गाक्षो रक्तवर्णनखः सुधीः १३ पीनगण्डस्थलो वृत्तशिराः सुचरणो नृपः मत्स्याऽङ्कुशधनुःशङ्खकञ्जखट्वाङ्गचिह्नकैः १४ चिह्नताङ्घ्रिकरः स्त्रीषु कामार्तो नैति तुष्टताम् षण्ण्वत्यङ्गुलो दैर्घ्ये जलक्रीडारतः सुखी १५ गङ्गायमुनयोर्मध्यदेशं पाति शतं समाः वनान्ते निधनं याति भुक्त्वा सर्वसुखं भुवि १६',
    sa: 'हंसो हंसस्वरो गौरः सुमुखोन्नतनासिकः श्लेष्मलो मधुपिङ्गाक्षो रक्तवर्णनखः सुधीः ॥ पीनगण्डस्थलो वृत्तशिराः सुचरणो नृपः मत्स्याऽङ्कुशधनुःशङ्खकञ्जखट्वाङ्गचिह्नकैः ॥ चिह्नताङ्घ्रिकरः स्त्रीषु कामार्तो नैति तुष्टताम् षण्ण्वत्यङ्गुलो दैर्घ्ये जलक्रीडारतः सुखी ॥ गङ्गायमुनयोर्मध्यदेशं पाति शतं समाः वनान्ते निधनं याति भुक्त्वा सर्वसुखं भुवि ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [],
    en: 'Hamsa has a swan’s voice and a fair colour, a fine face and a high nose, is phlegmatic, with honey-yellow eyes and red nails, wise; with full cheeks and a round head, fine feet, a king, marked with a fish, a goad, a bow, a conch, a lotus and a khatvanga; fond of women and never satisfied, ninety-six finger-breadths tall, fond of water-sport, happy. He protects the land between the Ganga and the Yamuna for a hundred years and dies at the forest’s edge, having enjoyed every pleasure on earth.',
  },
  'BPHS 75.17-19': {
    src: BPHS,
    chapter: 75,
    verse: '17-19',
    lines: '7940-7946',
    verbatim:
      'समौष्ठः कृशमध्यश्च चन्द्रकान्तिरुचिः पुमान् सुगन्धो नातिरक्ताङ्गो न ह्रस्वो नातिदीर्घकः १७ समस्वच्छरदो हस्तिनाद आजानुबाहुधृक् मुखं विश्वाङ्गुलं दैर्घ्ये विस्तारे च दशाङ्गुलम् १८ मालव्यो मालवाख्यं च देशं पाति ससिन्धुकम् सुखं सप्ततिवर्षान्तं भुक्त्वा याति सुरालयम् १९',
    sa: 'समौष्ठः कृशमध्यश्च चन्द्रकान्तिरुचिः पुमान् सुगन्धो नातिरक्ताङ्गो न ह्रस्वो नातिदीर्घकः ॥ समस्वच्छरदो हस्तिनाद आजानुबाहुधृक् मुखं विश्वाङ्गुलं दैर्घ्ये विस्तारे च दशाङ्गुलम् ॥ मालव्यो मालवाख्यं च देशं पाति ससिन्धुकम् सुखं सप्ततिवर्षान्तं भुक्त्वा याति सुरालयम् ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'समस्वच्छरदो हस्तिनाद' is read as 'even and clear teeth, an elephant’s voice'; 'विश्वाङ्गुलं' (a face of thirteen finger-breadths?) is read loosely",
    ],
    en: 'Even lips, a slender waist, the radiance of the moon, a man; fragrant, neither very red-limbed nor short nor tall; even and clear teeth, a voice like an elephant’s; arms reaching to the knees, a face of fixed length and ten finger-breadths in breadth. Malavya protects the Malava country along with Sindhu, enjoys happiness for seventy years and goes to the world of the gods.',
  },
  'BPHS 75.20-22': {
    src: BPHS,
    chapter: 75,
    verse: '20-22',
    lines: '7947-7952',
    verbatim:
      'तनुद्विजमुखः शूरो नातिह्रस्वः कृशोदरः मध्ये क्षामः सुजङ्घश्च मतिमान् पररन्ध्रवित् २० शक्तो वनाद्रिदुर्गेषु सेनानीर्दन्तुरः शशः चञ्चलो धातुवादी च स्त्रीशक्तोऽन्यधानान्वितः २१ मालावीणामृदङ्गाऽस्त्ररेखाङ्कितकराङ्घ्रिकः भूपोऽयं वसुधा पाति जीवन् खाद्रिसमाः सुखी २२',
    sa: 'तनुद्विजमुखः शूरो नातिह्रस्वः कृशोदरः मध्ये क्षामः सुजङ्घश्च मतिमान् पररन्ध्रवित् ॥ शक्तो वनाद्रिदुर्गेषु सेनानीर्दन्तुरः शशः चञ्चलो धातुवादी च स्त्रीशक्तोऽन्यधानान्वितः ॥ मालावीणामृदङ्गाऽस्त्ररेखाङ्कितकराङ्घ्रिकः भूपोऽयं वसुधा पाति जीवन् खाद्रिसमाः सुखी ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'तनुद्विजमुखः' is read as 'thin-faced, small-toothed'",
      "'खाद्रिसमाः' (kha 0, adri 7) is read as seventy years",
      "'अन्यधानान्वितः' is read as 'with the grain of others'",
    ],
    en: 'Thin-faced with small teeth, brave, not very short, lean in the belly and the middle, with fine shanks, intelligent, a knower of others’ secrets; able in forests, mountains and strongholds, a commander of armies, with prominent teeth, hare-like; fickle, an alchemist, devoted to women, with the grain of others; the hands and feet marked with a garland, a lute, a drum, a weapon and lines. This one is a king, protects the earth, and lives happily for seventy years.',
  },
  'BPHS 79.2-4': {
    src: BPHS,
    chapter: 79,
    verse: '2-4',
    lines: '8081-8087',
    verbatim:
      'चतुरादिभिरेकस्थैः प्रव्रज्या बलिभिः समाः रव्यादिभिस्तपस्वी च कपाली रक्तवस्त्रभृत् २ एकदण्डी यतिश्चक्रधरो निर्ग्रन्थिकः क्रमात् ज्ञेया वीर्याधिकस्यैव सबलेषु बहुष्वपि ३ सूर्येणाऽस्तं गतास्ते चेदपि वीर्यसमन्विताः अदीक्षितास्तदा ज्ञेया जनास्तद्गतभक्तयः ४',
    sa: 'चतुरादिभिरेकस्थैः प्रव्रज्या बलिभिः समाः रव्यादिभिस्तपस्वी च कपाली रक्तवस्त्रभृत् ॥ एकदण्डी यतिश्चक्रधरो निर्ग्रन्थिकः क्रमात् ज्ञेया वीर्याधिकस्यैव सबलेषु बहुष्वपि ॥ सूर्येणाऽस्तं गतास्ते चेदपि वीर्यसमन्विताः अदीक्षितास्तदा ज्ञेया जनास्तद्गतभक्तयः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'सूर्येणाऽस्तं गतास्ते' is read as combust, in the Sun's rays",
      "the catalog's yoga reads four or more of the seven grahas in one house, strength not tested",
    ],
    en: 'When four or more strong grahas stand in one house, renunciation arises. In order by the Sun and the rest: an ascetic, a skull-bearer, one in red cloth, a carrier of one staff, a recluse, a wheel-bearer, a naked ascetic, according to the strongest when several are strong. If they have gone to the Sun [are combust] though strong, the people are uninitiated and devoted to those [orders].',
  },
  'BPHS 79.6-7': {
    src: BPHS,
    chapter: 79,
    verse: '6-7',
    lines: '8090-8093',
    verbatim:
      'जन्मभेशोऽन्यखेटैश्चेददृष्टः शनिमीक्षते तयोर्बलवशात्तत्र प्रव्रज्यामाप्नुयान्नरः ६ निर्बलो जन्मभेशश्चेत् केवलेनार्किणेक्षितः तदा शनिभवमेव प्रव्रज्यां आप्नुयाज्जनः ७',
    sa: 'जन्मभेशोऽन्यखेटैश्चेददृष्टः शनिमीक्षते तयोर्बलवशात्तत्र प्रव्रज्यामाप्नुयान्नरः ॥ निर्बलो जन्मभेशश्चेत् केवलेनार्किणेक्षितः तदा शनिभवमेव प्रव्रज्यां आप्नुयाज्जनः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: ["'जन्मभेश' (lord of the birth sign) is read as the lord of the Moon's sign"],
    en: 'If the lord of the birth sign is aspected by no other graha but looks at Saturn, the person attains renunciation according to the strength of the two. If the lord of the birth sign is weak and aspected by Saturn alone, the person attains renunciation of Saturn’s kind.',
  },
  'BPHS 79.14': {
    src: BPHS,
    chapter: 79,
    verse: '14',
    lines: '8107-8108',
    verbatim:
      'दृष्टेष्विन्द्विज्यलग्नेषु शनिना नवमे गुरुः राजयोगेऽत्र जातोऽसौ तीर्थकृन्नात्र संशयः १४',
    sa: 'दृष्टेष्विन्द्विज्यलग्नेषु शनिना नवमे गुरुः राजयोगेऽत्र जातोऽसौ तीर्थकृन्नात्र संशयः ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: [
      "'तीर्थकृत्' (ford-maker) is read as a founder or leader of a religious path; 'दृष्टेषु ... शनिना' is read as aspected by Saturn",
    ],
    en: 'With the Moon, Jupiter and the lagna aspected by Saturn, and Jupiter in the 9th, in this raja yoga one is born a tirthakrit (a founder of a path), without doubt.',
  },
  'BPHS 79.15': {
    src: BPHS,
    chapter: 79,
    verse: '15',
    lines: '8109-8111',
    verbatim: 'धर्मस्थानगते मन्दे ग्रहदृष्टिविवर्जिते राजयोगेऽत्र यो जातः स राजा दीक्षितो भवेत् १५',
    sa: 'धर्मस्थानगते मन्दे ग्रहदृष्टिविवर्जिते राजयोगेऽत्र यो जातः स राजा दीक्षितो भवेत् ॥',
    normalisation: 'verse numbers replaced by daṇḍas; no letters changed',
    uncertain: ["'दीक्षितः' (initiated) is read as bound to a formal spiritual commitment"],
    en: 'With Saturn in the 9th house, free from the aspect of any graha, in this raja yoga one born is a king, initiated.',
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
  'BPHS 37.11-12': {
    en: 'If no graha apart from the Sun stands in the 2nd or the 12th from the Moon, … the yoga is called Kemadruma. One born in it is without intelligence and learning and falls into poverty.',
    omitted: true,
  },
  'BPHS 75.1-2': {
    en: 'With Mars and the rest strong, in their own sign or exaltation sign and in a kendra, there arise in order Ruchaka, Bhadra, Hamsa, Malavya and Shasha; the wise call them all great men.',
    omitted: true,
  },
  'BPHS 75.3-7': {
    en: 'Very energetic, great in strength, of clear complexion, a conqueror of enemies, knowing mantras, a protector of men, skilled in rites: such is Ruchaka.',
    omitted: true,
  },
  'BPHS 75.8-12': {
    en: 'Wise, steady, learned in the scriptures, independent in all undertakings, able to please his own people, enjoying lordship with friends and others, a king with wife and sons: such is Bhadra.',
    omitted: true,
  },
  'BPHS 75.13-16': {
    en: 'Hamsa is fair, with a swan’s voice, wise, a king, fond of water-sport and happy; he protects the land between the Ganga and the Yamuna and enjoys every pleasure on earth.',
    omitted: true,
  },
  'BPHS 75.17-19': {
    en: 'Fragrant, with the radiance of the moon, even and clear teeth and long arms: Malavya protects the Malava country, enjoys happiness for seventy years and goes to the world of the gods.',
    omitted: true,
  },
  'BPHS 75.20-22': {
    en: 'Brave, intelligent, a knower of others’ secrets, able in forests, mountains and strongholds, a commander, a king who protects the earth and lives happily for seventy years: such is Shasha.',
    omitted: true,
  },
  'BPHS 79.2-4': {
    en: 'When four or more strong grahas stand in one house, renunciation arises: in order by the Sun and the rest, an ascetic, a skull-bearer, one in red cloth, a carrier of one staff, a recluse, a wheel-bearer, a naked ascetic, according to the strongest.',
    omitted: true,
  },
};

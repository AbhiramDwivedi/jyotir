# M2b handoff: panchang at birth, Avakhada, Ashtakoota with exceptions, mangal dosha

Date: 2026-10-20. Branch `m2b/panchang-match` from `origin/main` @1a3b128. Scope: the basic panchang
at a birth instant, the Avakhada, Ashtakoota matching ported from `reference/python/horoscope/match.py`
with the Muhurta Chintamani exceptions as cited findings, and mangal dosha. A sibling agent is
building `packages/engine/src/uncertainty/**` in parallel; this leg did not touch it.

## 1. What was built

| Item              | Where                                                                                                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Profile additions | `src/profile/north-indian.ts`: `sunrise: { disc, refraction }` (default upper limb + refraction), `waningMoon: 'krishna-paksha'`, `kootaExceptions` (the enabled exception ids)               |
| Panchang names    | `src/panchang/tables.ts`: tithi, yoga, karana, vara names; `karanaOf(halfTithi)`                                                                                                              |
| Panchang at birth | `src/panchang/panchang.ts`: `computePanchang({jdUt, lat, lon}, profile, swe)` returns `Result<BirthPanchang>` (contracts `Panchang` plus tithi/yoga names, `sunsetUtc`, `nextSunriseUtc`)     |
| Avakhada          | `src/avakhada/{tables,avakhada}.ts`: `avakhada(moonLon)` (contracts `Avakhada` plus `moonDegInSign`), `avakhadaChakra(moon, panchang, lagnaSign?)`                                            |
| Ashtakoota        | `src/match/{tables,kootas,ashtakoota}.ts`: `rawKootas` (exact match.py port), `ashtakoota(groom, bride, profile)`, `matchSegments(MatchInput, profile)` (every pair of segments)              |
| Exceptions        | `src/match/exceptions.ts`: `EXCEPTION_RULES`, `kootaExceptions()`; each finding has id, koota, condition, source locator with e-text lines, `tradition: 'classical'`, `reviewStatus: 'draft'` |
| Mangal dosha      | `src/match/mangal.ts`: `mangalDosha(input, profile)`, `mangalFromChart(chartFacts, profile)`, `mangalMatch(groom, bride)`, `naturalBenefics()`                                                |
| V2 generator      | `tools/fixtures/gen_match_fixtures.py` writes `fixtures/v2/match.json`                                                                                                                        |
| Tests             | `packages/engine/test/{panchang, avakhada, match, match-fidelity, mangal}.test.ts`                                                                                                            |
| Exports           | additive lines at the end of `src/index.ts` (panchang, avakhada, match)                                                                                                                       |

The 36-point score is itemised and is never changed by an exception. Each koota carries `dosha`
(the raw dosha, see §2.5), `exceptions` (cited findings), `unevaluated` (located verses that
could not be evaluated for this pair) and `doshaCancelled`. `nadiDosha` and `bhakootDosha` are
the raw match.py flags.

**Minimal `contracts.ts` change.** `Panchang.sunriseDefinition` gained `'upper-limb-geometric'`.
The profile field the brief asked for is `{disc, refraction}`, whose four combinations the old
three-value union could not all name. Nothing else in `contracts.ts` changed. `BirthPanchang`,
`AvakhadaFacts`, `AvakhadaChakra`, `MatchPartner` (= `KootaInputs` plus an optional
`moonNavamsa`) and the result types live in the engine modules.

## 2. Conventions chosen

1. **Sunrise.** `swe_rise_trans` at sea level, standard atmosphere (1013.25 hPa, 15 °C) for
   refraction, no local horizon. The default is the upper limb with refraction, which is the
   common modern drik convention and the USNO definition in `fixtures/v1/sunrise.json`. Centre of
   disc sets `SE_BIT_DISC_CENTER`; no refraction sets `SE_BIT_NO_REFRACTION`.
   `SE_BIT_GEOCTR_NO_ECL_LAT` (part of SE's "Hindu rising") is not set. At the time of M2b this
   default was not yet validated against a published panchang (drikpanchang could not be fetched
   from that session). **Validated in M2bc-fixes** against reviewer-fetched drikpanchang values
   and USNO (open issue 1, `fixtures/v1/panchang-drik.json`).
2. **Vara.** The weekday of the most recent sunrise at or before the birth instant, so a birth
   before local sunrise belongs to the previous weekday. A birth exactly at sunrise belongs to
   the new day. The weekday is that of the sunrise's local mean time date (longitude/15 h), so no
   time zone is needed (sunrise is never near local midnight). Polar day or night gives a
   `HIGH_LATITUDE` error, not a guess.
3. **Tithi, karana, yoga, nakshatra.**
   - Tithi = elongation (Moon − Sun) in units of 12°, index 1..30. The ayanamsa cancels.
   - Half-tithi = elongation in units of 6° (1..60); the tithi is derived from it, so the two
     always agree.
   - Karana: half-tithi 1 Kimstughna; 2..57 the seven movable karanas cycling from Bava; 58
     Shakuni, 59 Chatushpada, 60 Naga.
   - Yoga = sum of the sidereal Sun and Moon in units of 13°20′ (index 0..26), with the
     `x*3/40` trick from `zodiac.ts`.
   - End times are found by Newton iteration on the angle using the ephemeris speeds. They stop
     when the step is under ~1 ms; a JD ulp near 2.4e6 is ~40 µs.
4. **Avakhada.** Moon sign and its lord, nakshatra, pada and its lord, varna, vashya, yoni,
   gana, nadi (match.py tables), plus tithi, vara, yoga and karana in the chakra.
   **Omitted** because the traditions vary and no source was located this session:
   - paya (silver/copper/gold/iron, counted from the Moon in different ways)
   - the naming syllable (avakahada letters; MC 6.37 is a varga-of-letters rule for a different
     purpose)
   - tatva, varga, yunja, hamsa
5. **Dosha definitions per koota** (`DOSHA_RULES` in `kootas.ts`). Exceptions attach only to a
   koota whose raw dosha holds:
   - Varna: score 0 (MC 6.22)
   - Vashya: score 0
   - Tara: score 0 (MC 6.24)
   - Yoni: score 0, i.e. the MC 6.26 enemy pairs
   - Graha Maitri: either rashi lord counts the other an enemy (_kheṭāritva_, MC 6.33)
   - Gana: one partner Rakshasa and the other not (MC 6.30: death with Manushya, enmity with
     Deva)
   - Bhakoot and Nadi: as match.py
6. **"Friendship" of lords** (MC 6.32 _sauhṛda_, MC 6.33 _maitrī_) = the same graha, or each the
   other's natural (naisargika) friend. Tatkalika/panchadha friendship is not used (M5).
7. **Waning Moon** (BPHS 3.11 _kṣīṇendu_) = krishna paksha (elongation ≥ 180°). Editorial,
   in the profile.
8. **Benefic influence on Mars** (BPHS 80.47) = a BPHS 3.11 benefic in Mars's sign
   (conjunction), or a benefic whose full graha drishti (whole sign, `profile.grahaDrishti`)
   falls on Mars.

## 3. Verses

E-texts: https://github.com/sanskrit/raw_etexts at commit `1ee0342b08fd823dcc7e4261cf43a3b8e4b6cc91`.

- `jyotiSham/muhurta_chintamani.md`, sha256 `0995573c…22259fa2`, _vivāhaprakaraṇa_ 6 at L686–1035
- `jyotiSham/parashara_hora_shastra.md`, sha256 `f2333cb9…547ce6`

Sanskrit is quoted **verbatim from the e-text**, including its transliteration garbling
(`श्भु` for शुभ, `बुÞय` for बुध्न्य, `सस्रिते`). Normalised readings are given in brackets. Verse
numbers are the e-text's own numerals; MC 6.23 has no numeral in the e-text, and its number is
inferred from position. **Numbering has not been checked against a printed edition**
(`docs/spec/sources.md` §1.6). All translations are ours (CC BY-SA), draft, not reviewed by a
Sanskritist.

### 3.1 Located and implemented as exceptions (each a separate finding)

**MC 6.32** (L781–785):

> प्रोक्ते दुष्टभकूटके परिणयस्त्वेकाधिपत्ये शुभो ऽथो राशीश्वरसौहृदेऽपि गदितो नाड्यृक्षशुद्धिर्यदि
> अन्यर्क्षैऽशपयोर्बलित्वसस्रिते [°सखिते] नाड्यृक्षशुद्धौ तथा ताराशुद्धिवशेन राशिवशताभावे निरुक्तो बुधैः ३२

Our translation: "When an evil bhakoot is found, the marriage is auspicious if the two signs
have one lord. It is also declared so when the sign lords are friends, if there is purity of
nadi and nakshatra. Otherwise, when the navamsa lords have strength and friendship, with purity
of nadi and nakshatra, likewise. And by the learned it is declared [acceptable], through purity
of tara, when the vashya of the signs is absent."

| id                              | Implemented as                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mc6.32-bhakoot-same-lord`      | Bhakoot dosha and both Moon signs have one lord (Aries/Scorpio, Taurus/Libra, Capricorn/Aquarius)                                                                                                                                                                                                                                                                               |
| `mc6.32-bhakoot-friendly-lords` | Bhakoot dosha, different lords that are mutual natural friends, **and no Nadi dosha**                                                                                                                                                                                                                                                                                           |
| `mc6.32-bhakoot-navamsa-lords`  | **Located, not evaluated.** Reported in `unevaluated` (`FACT_NOT_COMPUTED`) when Bhakoot dosha holds, there is no Nadi dosha (_nāḍyṛkṣaśuddhau_) and neither the one-lord nor the friendly-lord clause cancelled (_anya_ = otherwise); in those cases it is not applicable and gives no finding (M2bc-fixes). The strength (_balitva_) of the navamsa lords needs Shadbala (M5) |
| `mc6.32-vashya-tara`            | Vashya score 0 and Tara full (both taras auspicious, 3/3)                                                                                                                                                                                                                                                                                                                       |

Readings chosen (editorial, open for review):

- _nāḍyṛkṣaśuddhi_ is read as "the nakshatras are not of one nadi", i.e. no Nadi dosha. A
  dvandva reading (nadi purity **and** nakshatra/tara purity) would add a tara condition.
- The _yadi_ clause is attached to the friendship case only, not to _ekādhipatya_, following
  the word order (_atho … api … yadi_).
- _tārāśuddhi_ is read as both taras auspicious.
- **Scope of the vashya-tara clause (ambiguous).** The verse opens _prokte duṣṭabhakūṭake_ ("when
  an evil bhakoot is found"), and the last pāda (_tārāśuddhivaśena rāśivaśatābhāve_) may continue
  that frame, i.e. be one more way of accepting an evil bhakoot when vashya is absent but tara is
  pure. We attach it to **Vashya** instead (a Vashya dosha cancelled by tara purity), applied
  whatever the bhakoot. Under the other reading it would be a Bhakoot exception requiring both an
  evil bhakoot and Vashya 0. Editorial; a Sanskritist should decide.
- Each finding that rests on one of these readings carries `reading: { editorial: true, note }`
  (`mc6.32-bhakoot-same-lord`, `mc6.32-bhakoot-friendly-lords`, `mc6.32-vashya-tara`), so the
  report can show that the cancellation depends on our reading.

**MC 6.33** (L786–787):

> मैत्र्यां राशिस्वामिनोरंशनाथद्वन्द्वस्यापि स्याद्गणानां न दोषः
> खेटारित्वं नाशयेत्सद्भकूटं खेटप्रीतिश्चापि दुष्टं भकूटम् ३३

Our translation: "When the sign lords are friends, or also the pair of navamsa lords, there is
no gana dosha. A good bhakoot destroys the enmity of the grahas, and the friendship of the
grahas [destroys] an evil bhakoot."

| id                                   | Implemented as                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `mc6.33-gana-friendly-lords`         | Gana dosha and the Moon-sign lords are friendly (same graha or mutual friends)                                     |
| `mc6.33-gana-friendly-navamsa-lords` | Gana dosha and the lords of both Moon navamsa signs are friendly; `unevaluated` when `moonNavamsa` is not supplied |
| `mc6.33-maitri-good-bhakoot`         | Graha Maitri dosha (enmity) and no Bhakoot dosha                                                                   |

The last clause (_kheṭaprītiś cāpi duṣṭaṃ bhakūṭam_) is read as restating MC 6.32's
friendship case. It is **not** implemented as a separate unconditional exception, so MC 6.32's
nadi condition governs. This is editorial. An unconditional reading would let friendly lords
cancel Bhakoot dosha even with Nadi dosha.

**MC 6.35** (L793–795):

> राश्यैक्ये चेद्भिन्नमृक्षं द्वयोः स्यान्नक्षत्रैक्ये राशियुग्मं तथैव नाडीदोषो नो गणानां च दोषो नक्षत्रैक्ये पादभेदे शुभं स्यात् ३५

Our translation: "If the sign is one but the nakshatras of the two differ, or the nakshatra is
one but the signs are two, then there is no nadi dosha and no gana dosha. With one nakshatra
and different padas it is auspicious."

| id                                      | Implemented as                                                  |
| --------------------------------------- | --------------------------------------------------------------- |
| `mc6.35-same-rashi-different-nakshatra` | on Nadi and on Gana, when that koota's dosha holds              |
| `mc6.35-same-nakshatra-different-rashi` | on Nadi and on Gana (Gana dosha cannot hold with one nakshatra) |
| `mc6.35-same-nakshatra-different-pada`  | on Nadi                                                         |

### 3.2 Located and used to check the tables (V3)

| Locator              | Lines   | Sanskrit (e-text)                                                                                                         | Our translation / use                                                                                                                                                                                                |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MC 6.21              | 744–745 | वर्णो वश्यं तथा तारा योनिश्च ग्रहमैत्रकम् गणमैत्रं भकूटं च नाडी चैते गुणाधिकाः २१                                         | "Varna, vashya, tara, yoni, graha maitri, gana maitri, bhakoot and nadi: these, each one guna more." Order and maxima 1..8                                                                                           |
| MC 6.22              | 746–747 | द्विजा झषालिकर्कटास्ततो नृपा विशॐऽघ्रिजाः [विशोऽङ्घ्रिजाः] वरस्य वर्णतोऽधिका वधूर्न शस्यते बुधैः २२                       | "Pisces, Scorpio, Cancer are Brahmins; then Kshatriya, Vaishya, Shudra. A bride of higher varna than the groom is not commended." Matches match.py                                                                   |
| MC 6.23 (no numeral) | 748–750 | हित्वा मृगेन्द्रं नरराशिवश्याः सर्वे तथैषां जलजास्तु भक्ष्याः सर्वेऽपि सिंहस्य वशे विनाऽलिं ज्ञेयं नराणां व्यवहारतोऽन्यत् | "Except Leo, all are subject to the human signs; of these the water-born are food; all are under Leo except Scorpio; the rest is to be known from human dealings." **Differs from match.py's 5-group table**: see §6 |
| MC 6.24              | 750–752 | कन्यर्क्षाद्वरभं यावत् कन्याभं वरभादपि गणयेन्नवहृच्छेषे त्रीष्वद्रिभमसत्स्मृतम् २४                                        | "Count from the bride's nakshatra to the groom's, and from the groom's to the bride's; divide by nine; a remainder of three, five or seven is held inauspicious." Matches match.py                                   |
| MC 6.25–26           | 753–762 | अश्विन्यभ्युपयोर्हयो … योनिः पादगयोः परस्परमहावैरं भयोन्योस्त्यजेत् २६                                                    | Nakshatra → yoni (all 27 match match.py; Abhijit is the 28th), and "the two yonis in each quarter are great mutual enemies; avoid them": exactly the 7 zero entries of `YONI_TABLE`                                  |
| MC 6.27–28           | 763–770 | मित्राणि द्युमणेः कुजेज्यशशिनः शुक्रार्कजौ वैरिणौ …                                                                       | Natural friends and enemies of the seven grahas: equal to `chart/tables.ts` FRIENDS/ENEMIES                                                                                                                          |
| MC 6.29              | 771–773 | रक्षोनराऽमरगणाः क्रमतो मघाहिवस्विन्द्रमूलवरुणानलतक्षराधाः …                                                               | Rakshasa / Manushya / Deva nakshatras: equal to match.py NAK_GANA                                                                                                                                                    |
| MC 6.30              | 774–776 | निजनिजगणमध्ये प्रीतिरत्युत्तमा …                                                                                          | "Within one's own gana, the best affection; Deva-Manushya middling; Rakshasa-Manushya death; Rakshasa-Deva enmity." The **points** (6/5/1/0) are match.py's; the verse gives no points                               |
| MC 6.31              | 777–780 | मृत्युः षडष्टके ज्ञेयोऽपत्यहानिर्नवात्मजे द्विर्द्वादशे निर्धनत्वं द्वयोरन्यत्र सौख्यकृत् ३१                              | "6/8 death, 9/5 loss of children, 2/12 poverty; otherwise happiness." Matches match.py's bad set                                                                                                                     |
| MC 6.34              | 788–792 | ज्येष्ठारौद्रार्यमाम्भःपतिभयुगयुगं दास्रभं चैकनाडी … दम्पत्योरेकनाड्यां परिणयनमसन्मध्यनाड्यां हि मृत्युः ३४               | The three nadis (pairs of pairs plus one) equal match.py's zig-zag; "marriage in one nadi is bad, in the middle nadi death"                                                                                          |
| BPHS 3.11            | 111–112 | तत्रार्कशनिभूपुत्राः क्षीणेन्दुराहुकेतवः क्रूराः शेषग्रहा सौम्याः क्रूरः क्रूरयुतो बुधः ११                                | "The Sun, Saturn, Mars, the waning Moon, Rahu and Ketu are malefic; the other grahas benefic; Mercury joined with a malefic is malefic." `naturalBenefics()`                                                         |

### 3.3 Mangal dosha (located)

**BPHS 80.47** (_strījātakādhyāya_, numbered ८० in the e-text; L8214–8215):

> लग्ने व्यये सुखे वापि सप्तमे चाऽष्टमे कुजे श्भुदृग्योगहीने [शुभदृग्योगहीने] च पतिं हन्ति न संशयः ४७

"When Mars is in the lagna, the 12th, the 4th, the 7th or the 8th, devoid of a benefic's aspect
or conjunction, she destroys her husband, no doubt."

**BPHS 80.48–49** (L8216–8220):

> यस्मिन् योगे समुत्पन्ना पतिं हन्ति कुमारिका तस्मिन् योगे समुत्पन्नो पत्नीं हन्ति नरोऽपि च ४८
> स्त्रीहन्त्रा परिणीता चेत् पतिहन्त्री कुमारिका तदा वैधव्ययोगस्य भङ्गो भवति निश्चयात् ४९

"The yoga under which a girl is born who destroys her husband: a man born under the same yoga
destroys his wife. If the husband-destroying girl is married to a wife-destroying man, then the
widowhood yoga is surely cancelled."

**Implemented:**

- **Classical.** The houses {1, 4, 7, 8, 12} come from `profile.mangalHouses`; they match the
  verse exactly. They are counted **from the lagna only**, with the benefic condition. The
  state is `present` / `absent` / `insufficient` (unknown time).
- **Both partners.** "Both partners manglik cancels" is implemented for the classical yoga
  (`mangalMatch`, state `cancelled-both`, cited BPHS 80.48–49).
- **Raw frames.** The `raw` block reproduces chart.py: lagna, Moon and Venus frames, no benefic
  condition. It is V2-tested.
- **Popular.** Counting from the Moon and Venus, and dropping the benefic condition, is not in
  the verse. The `popular` block is labelled `tradition: 'popular'`, "Popular tradition, not in
  classical texts" (plan §2). When both partners are popular-manglik it carries a labelled note
  that popular practice treats this as matched, which BPHS 80.49 states only for the classical
  yoga.

### 3.4 Located but not used

- **MC 6.46** (L826–827): "जन्मलग्नभयोर्मृत्युशाशौ नेष्टः करग्रहः एकाधिपत्ये राशीशमैत्र्ये वानैव दोषकृत्".
  In context (vv. 43–47, the marriage lagna) it is about the 8th and 6th from the birth lagna and
  rashi for the **wedding muhurta**, not about matching. It is relevant to M7.

### 3.5 NOT LOCATED (not implemented)

How the e-texts were searched:

- **MC** _vivāhaprakaraṇa_ (L686–1035): read in full around L744–830.
- **Both e-texts**: grep for नाडी / नाड्य / भकूट / गण / योनि / वश्य / मैत्र / राशीश / अंशनाथ / दोष, and
  for कुज / भौम / मङ्गल with दोष / पाताले / जामित्र / वैधव्य / विधवा / पतिघ्नी / पतिहन्त्री.

| Commonly cited exception                                                                                                                         | Result                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Nadi dosha cancelled when the sign lords are the same or friends                                                                                 | **NOT LOCATED.** MC 6.32 runs the other way: nadi purity is a condition for the bhakoot exception |
| Nadi dosha cancelled when the nakshatra lords are the same                                                                                       | **NOT LOCATED**                                                                                   |
| Nadi dosha exempt for particular nakshatras (lists with Rohini, Mrigashira, Ardra, Jyeshtha, Krittika, Pushya, Shravana, Revati, U. Bhadrapada…) | **NOT LOCATED**                                                                                   |
| Bhakoot 6/8 or 2/12 "auspicious" (_shubha shadashtaka_) for particular sign pairs                                                                | **NOT LOCATED** beyond MC 6.32/6.33                                                               |
| Doshas of varna, vashya and yoni ignored when graha maitri / bhakoot is good                                                                     | **NOT LOCATED** (only MC 6.32's vashya-tara and MC 6.33's maitri-bhakoot)                         |
| Kuja dosha cancelled by Mars in own sign, exaltation, Aries/Scorpio/Capricorn, or by sign/lagna-specific rules                                   | **NOT LOCATED** in BPHS or MC                                                                     |
| Kuja dosha counted from the Moon and Venus                                                                                                       | **NOT LOCATED** (popular block)                                                                   |
| Kuja dosha in the 2nd house (South Indian set)                                                                                                   | **NOT LOCATED** (and outside the North Indian profile)                                            |
| Kuja dosha lapses after age 28                                                                                                                   | **NOT LOCATED**                                                                                   |

## 4. Tests

`pnpm verify` passes: format, lint, typecheck, dependency-cruiser, vitest (298 tests; 88 new in
this leg) and pytest (35).

| File                     | Tests | Contract                             | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------ | ----- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `panchang.test.ts`       | 22    | V1 + properties                      | Karana at half-tithi 1, 2, 8, 9, 57, 58, 59, 60; 11 karanas partition the 60 half-tithis. Over 31 days at 3-hour steps, via the engine: all 30 tithis, all 60 half-tithis and all 11 karanas, in order. Tithi = tropical elongation (ayanamsa-independent). Yoga = sidereal sum, all 27 occur. End times are the boundaries (±1 min). Sunrise vs USNO within 1 min. Vara before/after sunrise (New Delhi, 2024-01-01 07:00 / 07:30 IST: Sunday / Monday; small hours still Monday). J2000.0 was a Saturday. Profile definition ordering. Polar night → `HIGH_LATITUDE` |
| `avakhada.test.ts`       | 15    | V3 (verses)                          | Varna (MC 6.22), yoni for all 27 (MC 6.25–26), gana (MC 6.29), nadi (MC 6.34), friendships (MC 6.27–28) against `chart/tables.ts`; Avakhada of 0° Aries; Vashya half signs; chakra                                                                                                                                                                                                                                                                                                                                                                                     |
| `match.test.ts`          | 24    | V3 + exception fixtures + properties | The hand-checked pair (24.5, itemised); same nakshatra → Nadi 0; Yoni symmetric with zeros = the 7 MC 6.26 enemy pairs; tara counting; maxima 1..8. One positive and one negative fixture per exception id (navamsa clauses: unevaluated, and evaluated with supplied navamsas); profile switch-off. fast-check (2,000 runs each): totals 0..36 and equal to the sum, exceptions never change any score and attach only to a raw dosha                                                                                                                                 |
| `match-fidelity.test.ts` | 4     | **V2 fidelity (not correctness)**    | 116 Moon points: Avakhada attributes; all 13,456 ordered pairs, 148,016 values (8 scores, total, 2 flags), **0 differ**; mangal houses and flags for 200 seeded charts (1800–2100, ±60°) equal chart.py                                                                                                                                                                                                                                                                                                                                                                |
| `mangal.test.ts`         | 23    | V3 (verses)                          | BPHS 3.11 benefics (waxing/waning Moon, Mercury joined with a malefic); Mars in 1/4/7/8/12 present, the other 7 houses absent; benefic aspect / conjunction removes it, Mercury with Mars does not; waxing vs waning Moon; unknown time → insufficient; popular block labels; profile house set; BPHS 80.48–49 both-partners cancellation; `mangalFromChart`                                                                                                                                                                                                           |

There is no V2 for the exceptions, because the Python oracle implements no cancellations.

## 5. Re-run

```bash
corepack enable && pnpm install && pnpm verify
uv run --project reference/python python tools/fixtures/gen_match_fixtures.py   # regenerate V2
pnpm exec vitest run packages/engine/test/{panchang,avakhada,match,match-fidelity,mangal}.test.ts
```

## 6. Open issues

1. **Sunrise definition: resolved (M2bc-fixes).** The default (upper limb, standard refraction,
   sea level) was compared with published drikpanchang values for Delhi on 2024-01-01,
   2024-03-15 and 2025-08-20 (`fixtures/v1/panchang-drik.json`): sunrise within 0.6 min, every
   tithi/nakshatra/yoga/karana end within 1.1 min, all names equal; and with USNO for
   2024-03-15 (rise/set within 0.5 min). Plan §17 is ticked. `SE_BIT_GEOCTR_NO_ECL_LAT` stays
   unset; nothing in the comparison calls for it.
2. **The Vashya scheme differs from MC 6.23.** match.py's 5-group table (Chatushpada / Manava /
   Jalachara / Vanachara / Keeta, with the Sagittarius/Capricorn half signs) was ported exactly,
   as instructed. MC 6.23 gives a sign-to-sign subjection scheme instead: everything subject to
   the human signs except Leo, water signs as food, everything under Leo except Scorpio. The
   owner should decide whether matching should follow the verse (with a scoring source) or the
   popular table (and label it).
3. **The Gana points (6/5/1/0) and the other point tables are not in the verses.** The verses
   give only qualitative grades. The points are match.py's "standard North Indian tables". A
   textbook locator for the point tables (V3-KOOTA) is still needed.
4. **Ambiguous readings** (§3.1): _nāḍyṛkṣaśuddhi_, the scope of _yadi_, _tārāśuddhi_, and MC
   6.33's last clause read as a restatement. All are editorial; a Sanskritist should review.
5. **The navamsa-lord clauses.** MC 6.32's needs strength, which needs Shadbala (M5), and is
   always reported `unevaluated`. MC 6.33's needs each partner's Moon navamsa, which is an
   optional `MatchPartner.moonNavamsa` (from `vargas.D9`). The contracts owner should decide
   whether `KootaInputs` adopts `moonNavamsa`.
6. **Uncertainty.** `computePanchang`, `avakhada` and `ashtakoota` are per-instant functions.
   Wrapping them as `Segmented<Panchang>` / `Segmented<Avakhada>` over the birth window is left to
   the uncertainty leg. `matchSegments` already evaluates every pair of segments.
   `Panchang.*.endsUtc` gives the bisection a starting point for tithi, karana, yoga and
   nakshatra boundaries.
7. **Rounding versus match.py.** match.py's real pipeline (`moon_of`) feeds the chart's
   6-decimal rounded degree; the TS uses the raw longitude. They can differ in Vashya only
   within 5e-7° of 15° in Sagittarius/Capricorn. The fixtures feed both sides the same raw value.
8. **The classical mangal check uses natural (BPHS 3.11) benefics and full whole-sign graha
   drishti only.** Sphuta (partial) aspects are not considered. The verse says "devoid of a
   benefic's aspect or conjunction" without degrees.
9. **Merge-conflict risk with the uncertainty leg.** Both legs append to `src/index.ts`. This
   leg also changed `contracts.ts` (one union member) and `profile/north-indian.ts` (three
   fields). Resolve by keeping both sides' lines.
10. **Mutation testing** (StrykerJS, ≥ 80% on koota and exceptions) was not run; Stryker is not
    installed. The exception fixtures are written to kill condition mutants: each has a negative
    case that differs in exactly one condition.
11. **No published worked example** of Ashtakoota with exceptions (V3-KOOTA) was available from
    this session. The 24.5 pair is the existing hand-checked case.
12. `fixtures/v2/match.json` includes a `generated` date (as in M2a), so re-running the generator
    changes that one field.

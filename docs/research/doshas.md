# Doshas: classical sources, popular items and a staged plan

Research note, November 2026. This is research and planning only. No code or content catalog changes are proposed here, apart from one STYLE.md diff that is flagged for the user to decide.

## 1. What I could read, and how far to trust it

The short version is that I read the BPHS chapters through two web sources and no printed book. Every chapter and verse number below should be checked against a printed edition before a rule cites it.

I could not use the project's usual BPHS e-text. The repository's `docs/spec/sources.md` names `sanskrit/raw_etexts` (B1) on GitHub as the BPHS and Muhurta Chintamani source, but a project hook blocks every command that references a GitHub host, and no local copy of those e-texts exists on this machine. `sanskritdocuments.org` returned HTTP 403. So the sources I actually read are these three.

1. **"ELS"**: the site enjoylearningsanskrit.com, which shows BPHS chapter by chapter with Devanagari, a transliteration, word meanings and an English translation. It names no edition, no translator and no publisher. I read it through a fetch tool that summarises the page, so for most verses I saw a paraphrase of the site's translation, not the site's own words. For two verses (83.10 and 83.78) I read the Sanskrit and the word list directly.
2. **"S-etext"**: the Internet Archive text `ParasharaHoraSastra/BrihatParasharaHoraSastraVedicAstrologyEbook_djvu.txt`. It is an OCR of an English translation whose editorial notes refer to Santhanam. I believe it is R. Santhanam's translation (Ranjan Publications), but the front matter is not in the OCR, so that is an inference. I also read it through the summarising fetch tool, and the OCR is garbled in places.
3. **Girish Chand Sharma** (Sagar Publications, 2006): I saw only chapter titles and page ranges on wisdomlib.org. I did not read any of its text.

I did not read Phaladeepika, Jataka Parijata, Saravali, Brihat Jataka or Muhurta Chintamani for this note. Muhurta Chintamani is the obvious second source for gandanta, Yamaghanta and Dagdha yoga, and it is blocked for the same GitHub reason.

### Chapter numbering differs between editions

ELS and S-etext agree on every chapter number in this run. Sharma's numbering runs two higher where I could check it. A 2025 journal article (Krishnamoorthy N, Anantaa Journal 11(6)) cites the progeny-curse chapter as chapter 74, "Pūrvajanma-śāpa-varṇana", which suggests a third edition with yet another numbering. I did not see that edition.

| Topic                                       | ELS and S-etext | Sharma 2006 (title page only) |
| ------------------------------------------- | --------------- | ----------------------------- |
| Curses in the previous birth                | 83              | 85 (pp. 718-738)              |
| Remedies for malevolent planets             | 84              | not checked                   |
| Inauspicious births (the list)              | 85              | not checked                   |
| Amavasya birth                              | 86              | 88 (pp. 747-749)              |
| Krishna chaturdashi birth                   | 87              | not checked                   |
| Bhadra and inauspicious yogas               | 88              | not checked                   |
| Birth in a relative's nakshatra             | 89              | not checked                   |
| Sankranti birth                             | 90              | not checked                   |
| Eclipse birth                               | 91              | not checked                   |
| Gandanta birth                              | 92              | not checked                   |
| Abhukta Mula birth                          | 93              | not checked                   |
| Jyeshtha gandanta birth                     | 94              | 96 (pp. 771-773)              |
| A son after three daughters, and vice versa | 95              | not checked                   |
| Unusual deliveries                          | 96              | not checked                   |

The "+2 in Sharma" pattern holds for three chapters. Applying it to the others is a guess.

The requester's chapter numbers from memory were not given to me as numbers, so there was nothing specific to confirm or refute. The numbers above come from the sources, not from memory.

## 2. What the engine can already compute

I read `packages/engine/src/contracts.ts`, `facts.ts`, `chart/facts.ts`, `chart/margin.ts`, `panchang/panchang.ts` and `packages/predict/src/api.ts`. This is what exists today.

- The lagna frame gives the 12 houses, the lordship of every house and the house of every graha (`LagnaFrame`).
- Each graha has longitude, sign, nakshatra, pada, speed, retrograde and combust flags, and a dignity state that includes `debilitated` (`PlanetFact`).
- Graha drishti (`aspects`), rashi drishti and conjunctions (`conjunctions`) are separate facts.
- Varga charts exist, including the navamsa signs of every graha (`vargas`).
- `margins` gives, for every point including the lagna, the distance in degrees and in birth-time minutes to the nearest sign, nakshatra and pada boundary. `ascendantRate` gives the lagna's speed.
- The birth panchang gives the tithi index (1 to 30) with paksha and its end time, the nakshatra index with its end time, the yoga index (0 to 26) with its end time and name, the karana name (including `Vishti`) with its end time, the vara, sunrise, sunset and the next sunrise (`BirthPanchang`).
- Shadbala and ashtakavarga exist under `engine/src/strength/`.
- Every fact is `Segmented` over the birth-time window, so a dosha that holds for only part of the window can be reported as uncertain, as the mangal block already does.

These do not exist. There is no Gulika or Mandi. There is no eclipse search, because `swe-wasm` wraps no eclipse function (its `Swe` interface has `calcUt`, `housesEx`, `riseTrans`, `solcrossUt` and a few others). The panchang has no start time for the tithi or nakshatra, only end times. There is no Yamaghanta or Dagdha yoga table. There is nothing about a parent's or sibling's chart, or the order of children in a family.

## 3. Classical doshas

### 3.1 The curses that cause loss of progeny (BPHS 83 in ELS and S-etext, 85 in Sharma)

The chapter is framed as Shiva answering Parvati. Its subject is _santāna-hāni_, the loss of children, and each verse ends in _sutakṣaya_ ("loss of sons") or _anapatyatā_ ("childlessness"), ascribed to a curse (_śāpa_) from a past life. S-etext adds an editorial note after verse 33 that "childlessness" here means having no male child, because a son performs the last rites. That note matters for wording, because the text is about sons.

Verses 7 and 8 give general childlessness yogas with no curse named. Verse 7 has Jupiter, the lagna lord, the 7th lord and the 5th lord all weak. Verse 8 has the Sun, Mars, Rahu and Saturn strong in the 5th.

Most curse verses join two or three conditions with "and". A few offer alternatives with "or". Every list below comes from the ELS reading unless I say otherwise.

**Sarpa shapa, a serpent's curse (83.9-16; remedy 83.17-19).**

- 83.9: Rahu in the 5th aspected by Mars, or Rahu in a sign of Mars.
- 83.10: The 5th lord joined with Rahu, and Saturn in the 5th joined with or aspected by the Moon. I read this verse in Sanskrit: _putreśe rāhusaṃyukte putrasthe bhānunandane / candreṇa saṃyute dṛṣṭe sarpaśāpāt sutakṣayaḥ_. The S-etext summary gave "the Moon in the 5th aspected by Saturn", which reverses the roles. The Sanskrit supports the ELS reading.
- 83.11: Jupiter joined with Rahu, the 5th lord weak, and the lagna lord with Mars.
- 83.12: Jupiter joined with Mars, Rahu in the lagna, and the 5th lord in the 6th, 8th or 12th (S-etext names the three houses; ELS says "badly placed").
- 83.13: Mercury as 5th lord in a navamsa of Mars and joined with Mars, with Rahu and Mandi (Gulika) in the lagna. The ELS translation says Jupiter, but its own Sanskrit has _somanandana_, the son of the Moon, which is Mercury. S-etext also has Mercury.
- 83.14: The 5th house in a sign of Mars (Aries or Scorpio), and its lord with Rahu. ELS adds "even if benefics join or aspect it". S-etext says "with Rahu or Mercury".
- 83.15: Several planets in the 5th (the readings differ on which), with the 5th lord and the lagna lord both weak.
- 83.16: The lagna or Jupiter joined with Rahu, and the 5th lord joined with Mars.
- Remedy (83.17-19): worship of the Nagas, a gold image of the serpent king consecrated by the family's own Grihya rite, and gifts of a cow, land, sesame and gold according to means.

**Pitri shapa, the father's curse (83.20-30; remedy 83.31-32).**

- 83.20: The Sun debilitated in the 5th, in a navamsa of Saturn, hemmed in by malefics.
- 83.21: The Sun as 5th lord in a trikona, joined with, hemmed in by and aspected by malefics.
- 83.22: Jupiter in Leo, the 5th lord with the Sun, and malefics in the 5th and lagna.
- 83.23: The lagna lord weak in the 5th, the 5th lord with the Sun, and malefics in the 5th and lagna.
- 83.24: The 9th lord in the 5th or the 5th lord in the 10th, with malefics afflicting the 5th and lagna.
- 83.25: Mars as 9th lord with the 5th lord, and malefics in the lagna, 5th and 9th. No curse is named; the result is "destruction of progeny".
- 83.26: The 9th lord badly placed, Jupiter in a malefic's sign, and the 5th and lagna lords with malefics.
- 83.27: The Sun, Mars and Saturn in the lagna and 5th, with Rahu and Jupiter in the 8th and 12th.
- 83.28: The Sun in the 8th, Saturn in the 5th, the 5th lord with Rahu, and a malefic in the lagna. No curse is named.
- 83.29: The 12th lord in the lagna, the 8th lord in the 5th and the 9th lord in the 8th.
- 83.30: The 6th lord in the 5th, the 9th lord badly placed and Jupiter with Rahu.
- Remedy (83.31-32): a shraddha at Gaya, feeding Brahmins (1,000 or 10,000 in ELS; 10,000, 1,000 or 100 in S-etext), and the gift of a maiden in marriage (_kanyādāna_) and of a cow. S-etext adds a note after 83.94 that _kanyādāna_ here means helping an unrelated girl to marry.

**Matri shapa, the mother's curse (83.34-46; remedy 83.47-50).** The Moon is central. Examples are 83.34 (the Moon as 5th lord debilitated or hemmed in by malefics, with a malefic in the 4th or 5th), 83.38 (the Moon as 5th lord with Saturn, Rahu and Mars in the 5th or 9th), 83.44 (Cancer lagna with Mars and Rahu in it, and the Moon and Saturn in the 5th) and 83.46 (Jupiter in the 12th with Mars and Rahu, and Saturn and the Moon in the 5th). Verse 39 names no curse. One verse (83.37) depends on "the Moon with a malefic in a divisional chart" without naming the chart. The remedy is a bath at Setu (Rameswaram), a lakh of Gayatri recitations, a diet of milk, gifts of silver, feeding Brahmins and walking around a pipal tree 1,008 times.

**Bhratri shapa, a brother's curse (83.51-61; remedy 83.62-64).** The 3rd lord and Mars recur. Examples are 83.52 (the 3rd lord in the 5th with Mars and Rahu, and the 5th and lagna lords in the 8th) and 83.59 (the lagna lord in the 3rd, the 3rd lord in the 5th, and a malefic in the lagna, 3rd or 5th). ELS calls the Sanskrit of 83.58 ambiguous. The remedy is hearing the Harivamsha, a Chandrayana fast, planting a pipal tree, a gift of ten cows and a gift of fertile land made by husband and wife together.

**Matula shapa, a maternal uncle's curse (83.65-66; remedy 83.69-70).** 83.65 has Mercury and Jupiter in the 5th with Mars and Rahu, and Saturn in the lagna. 83.66 has the lagna and 5th lords in the 5th with Mercury, Mars and Saturn. Verses 67 and 68 give two more yogas with no curse named. The remedy is installing an image of Vishnu and digging wells, ponds and tanks.

**Brahma shapa, a Brahmin's curse (83.71-78; remedy 83.79-81).** 83.71 is a moral statement about disrespecting Brahmins and has no chart condition. 83.72-78 give chart conditions, mostly Jupiter debilitated or afflicted, the 9th lord weak and Rahu linked to the 5th or lagna. I read 83.78 in Sanskrit: _lagne guruyute mande bhāgye rāhusamanvite / vyaye vā gurusaṃyukte brahmaśāpāt sutakṣayaḥ_. It reads as Saturn with Jupiter in the lagna, or Saturn with Rahu in the 9th, or Saturn with Jupiter in the 12th. The grammar allows a reading in which these are cumulative rather than alternatives, and that choice would need a decision. The remedy is a Chandrayana fast, three Brahmakricchra penances, the gift of a cow with its fee, five jewels with gold and feeding Brahmins.

**Patni shapa, a wife's curse (83.82-92; remedy 83.93-94).** Venus, the 7th lord and the 12th recur. Examples are 83.82 (the 7th lord in the 5th, its navamsa lord Saturn, and the 5th lord in the 12th) and 83.89 (Saturn and Venus in the 7th, the 8th lord in the 5th with the Sun, and Rahu in the lagna). Verse 87 names no curse. The remedy is the gift of a daughter in marriage, or a gold image of Vishnu and Lakshmi, a bed, ten cows, ornaments and clothes to a Brahmin couple.

**Preta shapa, a departed spirit's curse (83.95-105; remedy 83.106-108).** 83.95-96 explain the cause as neglected shraddha for a dead relative. 83.97-105 give chart conditions. Examples are 83.97 (Saturn and the Sun in the 5th, a weak Moon in the 7th, Rahu in the lagna and Jupiter in the 12th), 83.100 (Rahu in the lagna, Saturn in the 5th and Jupiter in a dusthana) and 83.104 (Saturn and Mandi in the lagna). The remedy is a shraddha at Gaya, a Rudrabhisheka, an image of Brahma, and gifts of a cow, a silver vessel and a blue sapphire.

Verses 109-111 add short remedies by planet and close with hearing the Harivamsha.

**Can the engine compute it?** Most of it, yes. The verses need house occupancy, house lordship, conjunction, graha drishti, debilitation, navamsa sign, sign rulership and "hemmed in by malefics" (papakartari, derivable from `planetHouses`). All of these exist. Three things do not.

1. Mandi or Gulika appears in 83.13 and 83.104. The engine has neither, and its definition (which part of the day, which planet's portion, and whether the start or middle of that portion) is itself contested.
2. "Weak" or "devoid of strength" appears in 83.7, 83.11, 83.15, 83.23 and others. The text does not define it. Shadbala exists, but choosing a threshold is a judgement call.
3. "Badly placed", "a loss house" and "a malefic house" need one fixed reading. The dusthanas 6, 8 and 12 are the usual one, and S-etext states it for 83.12.

**Two warnings follow from the structure.** First, several verses are close to universal on their own. Rahu in a sign of Mars (83.9, second half) holds for about a sixth of all charts by itself. A product that lists "you have sarpa shapa" from one clause would flag a large share of readers. Second, the two readings differ in roughly one verse in five (83.10, 83.13, 83.14 and 83.15 among the sarpa verses alone). Each verse would need a reading decision recorded in its provenance note before it ships.

### 3.2 The inauspicious-birth chapters (BPHS 85-96 in ELS and S-etext)

BPHS 85.1-4 is the list. Its wording differs slightly between the two readings. ELS (with its Sanskrit terms) has birth on the new moon (_darśa_), on Krishna chaturdashi, in Vishti, in a sibling's or the father's nakshatra (_sodarabhe_, _pitṛbhe_), at a solar ingress (_sūryasaṃkrānti_), at _pāta_, at a solar or lunar eclipse, in Vyatipata "and other bad yogas", in the threefold gandanta, in Yamaghanta, in an inauspicious nakshatra, in Dagdha yoga, and in _trītarajanma_. S-etext also lists the mother's nakshatra, Krishna paksha in general, tithi kshaya, a son after three daughters or a daughter after three sons, and freak births. Verse 4 says these births are inauspicious even when the lagna and grahas are good, and that shanti averts the harm. The remedies follow in chapters 86-96.

**Gandanta (BPHS 92.1-11).** The chapter defines three kinds.

- Tithi gandanta (92.2): the junction of a Purna tithi (5th, 10th, 15th) and the following Nanda tithi (1st, 6th, 11th). It lasts two ghatis (48 minutes) before and two after the junction.
- Nakshatra gandanta (92.3): the junctions Revati/Ashvini, Ashlesha/Magha and Jyeshtha/Mula, with the same two ghatis each side.
- Lagna gandanta (92.4): the sign junctions Pisces/Aries, Cancer/Leo and Scorpio/Sagittarius, with half a ghati (12 minutes) each side.
- 92.1 says gandanta at birth, travel or marriage can be fatal. That clause is never rendered under the current STYLE.md section 2.
- Remedy (92.6-11): the father does not see the child until the shanti, done at the end of the sutaka or on a good day. The gift is a bull for tithi gandanta, a cow with calf (S-etext) or a bow (ELS) for nakshatra gandanta, and gold for lagna gandanta. The child is bathed with the father for a birth in the first half of the junction and with the mother for the second half. Puja, homa and feeding Brahmins follow.

The text measures the nakshatra and tithi spans in ghatis of clock time, not in degrees. That matters for the build.

**Mula and abhukta Mula (BPHS 92.5 and 93.1-20).** 92.5 defines _abhuktamūla_ as the end of Jyeshtha and the start of Mula. ELS gives five ghatis of Jyeshtha and eight of Mula. S-etext gives six and eight. This needs the Sanskrit of 92.5 read directly before any rule uses it. BPHS 93.2 says the child may be given up, or the father should not see the child for eight years. That clause should never be rendered. The remedy (93.3-20) is a Mula shanti on the 12th day, on the next return of the birth nakshatra or in the eighth year, with a gold image of Nirriti (the Rakshasa ruling Mula), a kalasha, 1,008 or 108 oblations with the Mrityunjaya mantra, a bath for the parents and the gift of a cow with calf.

I found no BPHS verse that treats every Mula birth as a dosha. The texts I read speak of the gandanta portion only.

**Jyeshtha gandanta (BPHS 94.1-13).** The rite mirrors 93 with Indra as chief deity. 94.8-9 scale the fallback gift of cows by junction: three for Jyeshtha/Mula and Ashlesha/Magha, two for Revati/Ashvini and one for other gandantas or bad yogas. 94.10-13 are about marriage. A girl born in Jyeshtha is said to harm her husband's elder brother, one born in the last pada of Vishakha his younger brother, and births in certain padas of Ashlesha and Mula a parent-in-law. These clauses predict harm to a named relative, and I recommend never rendering them, in line with the existing rule on death and widowhood.

**Amavasya birth (BPHS 86.1-9).** 86.1 names _darśajāta_, birth on the new moon, and says it can bring hardship to the parents. The remedy is a kalasha with leaves of five trees, gold, silver and copper images of the Sun and Moon, a homa and an abhisheka for the parents. I did not find a definition of which part of the amavasya counts.

**Krishna chaturdashi birth (BPHS 87.1-13).** 87.1-3 divide the 14th tithi of the dark half into six equal parts. ELS says the first part is auspicious and parts two to five are linked to harm to the father, mother, maternal uncle or lineage. The sixth part is linked to loss of wealth or harm to the person. The remedy is a gold image of Shiva, the Tryambaka mantra, the Purusha Sukta, a homa of 108 or 28 oblations and an abhisheka of the child and parents.

**Bhadra (Vishti) karana and bad yogas (BPHS 88.1-5).** S-etext lists Bhadra, tithi kshaya, Vyatipata, Parigha, Vajra and Yamaghanta. ELS lists Bhadra, Avama (tithi kshaya), Vyatipata and Yamaghanta. The remedy is done when the same yoga recurs: Vishnu puja, a ghee lamp in a Shiva temple, an abhisheka of the linga, walking around a pipal tree 108 times and 108 or 1,008 oblations with a Vishnu mantra. **Vaidhriti was not named** in either reading of 85 or 88. 85.1 has _pāte_, which may mean Vaidhriti (one of the two _pāta_ yogas), but that reading is my guess.

**Birth in a parent's or sibling's nakshatra (BPHS 89.1-7).** Two brothers, or a father and son, born in the same nakshatra. The text says one of them will face death or great suffering. The remedy is an image of the nakshatra on a kalasha, 108 oblations with its mantra, and a bath for both people. The rite avoids rikta tithis and Vishti.

**Sankranti birth (BPHS 90.1-18).** Birth at the Sun's entry into a sign. 90.1-2 name kinds of sankranti by the weekday on which they fall (Ghora, Dhvankshi, Mahodari, Manda, Mandakini, Mishra and Rakshasi in the ELS reading). The remedy is a navagraha rite with the Sun as chief deity and the Mrityunjaya mantra. The text I saw does not say how close to the ingress a birth must be.

**Eclipse birth (BPHS 91.1-14).** Birth during a solar or lunar eclipse. The remedy uses gold images of the Sun or Moon, a lead image of Rahu and an image of the nakshatra lord, with homa and abhisheka.

**Birth order (BPHS 95.1-9).** A son born after three daughters, or a daughter after three sons. The remedy is worship of Brahma, Vishnu, Shiva and Indra.

**Unusual deliveries (BPHS 96.1-10).** Premature or late births and birth defects. This chapter is outside what a birth chart can know and should stay out of the product.

**Can the engine compute it?** The table in section 5 gives the answer per item. In short, the tithi, karana and yoga items are computable now. Nakshatra and lagna gandanta are computable now with a small addition. Sankranti and eclipse birth need new facts. The family items need input the site does not collect.

## 4. Popular doshas

My verdict scale has three values. "Classical-sourced" means a classical text states the condition. "Later-traditional with a named source" means a datable post-classical author states it. "No source found" means my searches found no text that states it.

**Kaal Sarp (all grahas between Rahu and Ketu).** BPHS 35.3, 35.8 and 35.22 define a _sarpa_ (or _bhujaṅga_) yoga, but it is a Nabhasa yoga of three malefics in three kendras. It has nothing to do with the nodes, and no verse in BPHS 35 mentions Rahu or Ketu (ELS). The earliest datable mention I found is B. V. Raman, _Three Hundred Important Combinations_ (first edition 1947), quoted by the barbarapijan.com Kala Sarpa page as saying "No single yoga, including Kala Sarpa Yoga, is capable of marring or making a horoscope" (p. 327) and that it "plays an important role in mundane astrology". I did not see the book, and the page number may belong to a later edition. Several popular sites say the yoga is absent from BPHS, Brihat Jataka, Phaladeepika, Saravali and Jataka Parijata, and I found nothing that contradicts that. The verdict is **later-traditional with a named source** in the weak sense that Raman discusses it. It is **not classical**. Whether Raman counts as a strong enough source for the product is a user decision.

**Popular pitra dosha (Sun with Rahu, or affliction of the 9th).** The classical pitri shapa is BPHS 83.20-30, above. None of its eleven verses, in either reading, is "Sun joined with Rahu" or "Rahu in the 9th". The nearest are 83.27 (Rahu in the 8th or 12th with Sun, Mars and Saturn in the lagna and 5th) and 83.30 (Jupiter with Rahu). One blog quotes a Sanskrit verse on Sun and Rahu in the 9th and attributes it to BPHS, but it gives no chapter, and I did not find it. The verdict for the Sun/Rahu and 9th-house forms is **no source found**. The product can offer the classical pitri shapa instead, under its BPHS conditions.

**Guru Chandal (Jupiter with Rahu).** I found no classical text that names a Guru Chandala yoga. Jupiter with Rahu is one clause inside longer classical conditions: 83.11 and 83.16 (sarpa shapa) and 83.30 (pitri shapa). It is never a dosha on its own there. The verdict is **no source found**.

**Shrapit (Saturn with Rahu).** I found no classical text that names it. Saturn with Rahu in the 9th is one alternative in BPHS 83.78 (brahma shapa), which is the closest classical anchor. Popular sites disagree on whether it needs a conjunction, the same sign or an aspect, and one site's claim of a BPHS chapter 82 source does not match chapter 82 in ELS or S-etext (moles and marks). The verdict is **no source found**.

**Angarak (Mars with Rahu).** I found no classical text that names it. Mars and Rahu appear together as clauses in BPHS 83.9 (Rahu in the 5th aspected by Mars), 83.38 and 83.52, never as a standalone dosha. The verdict is **no source found**.

Under the rule that an item enters the product only when a real source turns up, none of the last four should be added as a dosha. Kaal Sarp is the user's call.

What I searched: web searches for each term with "classical source", "origin", "BPHS" and "Saravali", the ELS text of BPHS 35 and 83, the S-etext of BPHS 83, and the barbarapijan.com Kala Sarpa page. I did not search Hindi or Sanskrit-language sources, and I read no printed book.

## 5. Summary per dosha

| Dosha                     | Source found (locator, edition)         | Verdict                       | Computable now?                                        |
| ------------------------- | --------------------------------------- | ----------------------------- | ------------------------------------------------------ |
| Sarpa shapa               | BPHS 83.9-19 (ELS, S-etext; Sharma 85)  | Classical                     | Mostly; 83.13 needs Mandi; "weak" needs a threshold    |
| Pitri shapa (classical)   | BPHS 83.20-33                           | Classical                     | Yes, given readings for "weak" and "badly placed"      |
| Matri shapa               | BPHS 83.34-50                           | Classical                     | Mostly; 83.37 names an unspecified divisional chart    |
| Bhratri shapa             | BPHS 83.51-64                           | Classical                     | Mostly; 83.58 has an ambiguous reading                 |
| Matula shapa              | BPHS 83.65-70                           | Classical                     | Yes                                                    |
| Brahma shapa              | BPHS 83.71-81                           | Classical                     | Yes, after deciding the 83.78 grammar                  |
| Patni shapa               | BPHS 83.82-94                           | Classical                     | Yes (navamsa lord needed for 83.82; it exists)         |
| Preta shapa               | BPHS 83.95-108                          | Classical                     | Mostly; 83.104 needs Mandi                             |
| Nakshatra gandanta        | BPHS 92.3, 92.6-11; 94.8-9              | Classical                     | Nearly; Moon margin in minutes exists, needs side test |
| Tithi gandanta            | BPHS 92.2                               | Classical                     | Needs the tithi start time (end time exists)           |
| Lagna gandanta            | BPHS 92.4                               | Classical                     | Yes, from the lagna margin in minutes                  |
| Abhukta Mula              | BPHS 92.5, 93                           | Classical; span disputed      | Nearly, once 5 versus 6 ghatis is settled              |
| Jyeshtha gandanta         | BPHS 94.1-9                             | Classical                     | As nakshatra gandanta                                  |
| Amavasya birth            | BPHS 85.1, 86                           | Classical                     | Yes (tithi 30)                                         |
| Krishna chaturdashi birth | BPHS 85.1, 87                           | Classical                     | Tithi 29 yes; the sixth-part split needs its start     |
| Vishti (Bhadra) karana    | BPHS 85.1, 88                           | Classical                     | Yes (`karana.name === 'Vishti'`)                       |
| Vyatipata, Parigha, Vajra | BPHS 85.1, 88 (Parigha, Vajra: S-etext) | Classical                     | Yes (yoga index)                                       |
| Vaidhriti                 | Not named; 85.1 _pāte_ may mean it      | Guess                         | Yes (yoga index 26), if adopted                        |
| Tithi kshaya (Avama)      | BPHS 85, 88                             | Classical                     | Needs a sunrise-to-sunrise tithi check (inputs exist)  |
| Yamaghanta, Dagdha yoga   | Named in BPHS 85, 88; not defined there | Classical name, no table read | No; needs a muhurta-text table                         |
| Sankranti birth           | BPHS 85.1, 90                           | Classical; window undefined   | Sun sign margin exists; window is a decision           |
| Eclipse birth             | BPHS 85.1, 91                           | Classical                     | No; needs an eclipse search in swe-wasm                |
| Relative's nakshatra      | BPHS 85.1, 89                           | Classical                     | No; needs family birth data                            |
| Birth order               | BPHS 85, 95                             | Classical                     | No; needs family data                                  |
| Unusual delivery          | BPHS 96                                 | Classical                     | No, and out of scope                                   |
| Kaal Sarp                 | Raman 1947, as quoted secondhand        | Later-traditional (weak)      | Yes (node longitudes exist)                            |
| Popular pitra dosha       | None found                              | No source found               | Would be easy; not recommended                         |
| Guru Chandal              | None found                              | No source found               | Would be easy; not recommended                         |
| Shrapit                   | None found                              | No source found               | Would be easy; not recommended                         |
| Angarak                   | None found                              | No source found               | Would be easy; not recommended                         |

## 6. Wording

The user's position is that readers are adults and nothing should be hidden. The current STYLE.md section 1 bans the word "curse" outright, and section 2 bans death, widowhood and longevity. BPHS 83 is a chapter about curses and the loss of sons, so the two collide.

My proposal keeps the facts and drops the threat. The text names the Sanskrit term, glosses it once with its literal meaning attributed to Parashara, states what the condition is in the reader's chart, states the text's own remedy as the text's remedy and not as advice, and keeps the site's disclaimer. Three limits stay. Death, harm to a named relative and abandonment of a child are never rendered. Childlessness is never stated as a fact about fertility, because that is a medical matter. Popular items keep their existing label.

An example line, for illustration only:

> Parashara names this pattern _sarpa shapa_, literally "a serpent's curse" carried from a past life, and reads it as a difficulty in having children (BPHS 83.9). Rahu sits in your fifth house, the house of children, and Mars aspects it. For it the text prescribes worship of the Nagas and gifts of a cow, land, sesame and gold (BPHS 83.17-19). This is the text's own remedy, given here so that you know what it says; it is not a statement about fertility.

The proposed STYLE.md change follows. **It is for the user to decide.** I have not edited STYLE.md.

```diff
--- a/packages/predict/content/en/STYLE.md
+++ b/packages/predict/content/en/STYLE.md
@@ section 1
-- **No fear.** A difficult placement is described as a difficulty to be met, with the reason, never as a threat. No "doom", "curse", "danger", "beware".
+- **No fear.** A difficult placement is described as a difficulty to be met, with the reason, never as a threat. No "doom", "danger", "beware". "Curse" appears only as the literal gloss of a Sanskrit _shapa_ term the text itself uses, attributed to the author, once per paragraph: "Parashara names this _sarpa shapa_, literally 'a serpent's curse'". Never "you are cursed", "your curse" or "a curse on you".
@@ section 2
+- **Shapa and anishta janma (BPHS 83, 85-95).** Name the term, gloss it once, say what in the chart fires it, and give the text's own remedy as the text's ("for it the text prescribes …"), never as advice ("you should …"). Render _sutakshaya_ and _anapatyata_ as "a difficulty in having children" and say that this is not a statement about fertility. Never render a clause about death, harm to a named relative (BPHS 89.1, 92.1, 94.10-13), giving up a child or a father not seeing the child (BPHS 93.2). The text speaks of sons; product text says "children". Each such block ends with the site line "Do not base medical, financial or legal decisions on it."
@@ section 4
-Words: delve, tapestry, …
+Words: delve, tapestry, … (unchanged). "Curse" is allowed only within eight words of "shapa" and only in a sentence that names the author; the lint enforces this.
```

The last hunk abbreviates the banned-word list with "…" so the diff stays short. The real edit would leave that list as it is and only append the sentence on "curse".

Two points in the diff are judgement calls in themselves. Rendering "loss of sons" as "a difficulty in having children" softens the text. The literal phrase is in the Why? panel translation, which already follows the "only the clause a rule uses" rule (R1a). The alternative is to print "loss of sons" in the reading itself, which is more literal but reads as a prediction about a child's death.

## 7. A staged plan

### Stage 1: panchang doshas from existing facts

Build Amavasya (tithi 30), Krishna chaturdashi (tithi 29), Vishti karana, and Vyatipata, Parigha and Vajra (indices 16, 18 and 14 in the 0-based `YOGA_NAMES` table, which I checked). Add lagna gandanta from the lagna's sign margin in minutes and the side of the boundary, and nakshatra gandanta from the Moon's nakshatra margin in minutes. Each item gets a provenance record on BPHS 85.1 and its remedy chapter.

Tests should use independent published panchangs. A printed or official panchang for a given date and place (for example the Rashtriya Panchang, or a published almanac page) gives the tithi, karana and yoga with end times. A test picks a birth time inside Vishti and one outside and checks the flag against that page. For gandanta, a published Moon ingress time into Ashvini or Magha gives the junction, and the test checks that 47 minutes after it flags and 49 minutes after it does not. These are facts about the sky, so they meet the project's rule that tests use independent facts.

The segmented facts already handle an uncertain birth time. A dosha that holds for part of the window is reported as "depends on the exact birth time", the way mangal already is.

### Stage 2: the shapa yogas

Encode BPHS 83 verse by verse, with a provenance record for each verse that records which reading it follows. Start with the verses that need nothing new: 83.9, 83.10, 83.12, 83.14, 83.16, 83.20-22, 83.24, 83.27-30, 83.34, 83.38, 83.44-46, 83.52, 83.59, 83.65-66, 83.72-78 and 83.82-92. Leave out 83.13 and 83.104 until Mandi exists.

Tests for this stage are harder. A published example of "this chart has sarpa shapa by BPHS 83.x" is rare. Santhanam's notes and Sharma's commentary may contain worked charts, and the Anantaa Journal article may too, but I did not see any. Without one, tests can only check that a hand-built chart meeting the verse's literal condition fires and that a near miss does not. That is a test of the encoding, not of the astrology. Rates over a random sample of charts are a useful sanity check, because a clause that fires for half of all charts should be a warning.

### Stage 3: new facts

Add, in roughly this order, the tithi and nakshatra start times (a boundary search the panchang already does for end times), tithi kshaya, Sankranti birth, an eclipse search (new swe-wasm bindings for `swe_sol_eclipse_when_glob` and `swe_lun_eclipse_when`, which I have not checked in the wasm build), and Mandi or Gulika. Eclipse tests can use NASA's published eclipse catalogue. Sankranti tests can use published ingress times.

### Stage 4: family items, only if wanted

Birth in a parent's or sibling's nakshatra (89) and birth order (95) need data about other people. I would not collect it without a clear reason, and I recommend leaving these out.

### Decisions the user needs to make

1. Whether the product shows shapa at all, and if so whether the STYLE.md change above is acceptable.
2. Whether a single verse firing is reported as the dosha, or whether a dosha needs more than one verse, given how often single clauses fire.
3. What "weak" means for BPHS 83 (a shadbala threshold, debilitation only, or dusthana placement), and what "badly placed" means.
4. Which reading to follow where the editions differ (83.10, 83.13, 83.14, 83.15, 83.78, and the abhukta Mula span in 92.5).
5. Whether Kaal Sarp goes in as a popular-tradition item on the strength of Raman's discussion, or stays out.
6. The Sankranti window (birth on the day of ingress, or within some number of ghatis of it), which the text I read does not give.
7. Whether to buy or borrow a printed BPHS (Santhanam or Sharma) so that every locator can be checked against a page, since nothing here was read from a printed copy.

## 8. Gaps

- I read no printed edition. Both BPHS sources are web texts, and I saw most verses only through a summarising fetch tool.
- The project's GitHub-hosted e-texts were blocked by a hook, so I did not read Muhurta Chintamani, and I could not cross-check BPHS against B1.
- I did not read Phaladeepika, Jataka Parijata, Saravali or Brihat Jataka for any of these doshas.
- Yamaghanta and Dagdha yoga have no definition in the BPHS chapters I read.
- I did not find a worked example chart for any shapa.

## Sources

- enjoylearningsanskrit.com, Parashara Hora Shastra chapters 35, 83-96: https://enjoylearningsanskrit.com/scriptures/parashara/chapter-83 (and the sibling chapter and verse pages).
- Internet Archive, `BrihatParasharaHoraSastraVedicAstrologyEbook_djvu.txt`: https://archive.org/stream/ParasharaHoraSastra/BrihatParasharaHoraSastraVedicAstrologyEbook_djvu.txt
- wisdomlib.org pages for Girish Chand Sharma's BPHS (Sagar, 2006): https://www.wisdomlib.org/shop/books/jyotisha/brihat-parashara-hora-shastra/doc234258.html (ch. 85), doc234261.html (ch. 88), doc234269.html (ch. 96).
- Krishnamoorthy N, Anantaa Journal 11(6), 2025: https://www.anantaajournal.com/archives/2025/vol11issue6/PartB/11-5-86-964.pdf (seen in search results only).
- barbarapijan.com, Kala Sarpa Yoga: https://barbarapijan.com/bpa/Graha/Rahu/Kala_Sarpa_Yoga.htm

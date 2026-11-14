# ADR 0025: Raja yogas of BPHS 39-40 and Adhi yoga

Status: Accepted (group C2; wired into the catalog by ADR 0027)

## Context

The yoga catalog has the kendra-trikona raja yoga, yogakaraka and the node yogakaraka of BPHS 34, and the dhana, parivartana, viparita and neecha bhanga yogas. BPHS has two further chapters of named raja yogas. In the e-text (https://enjoylearningsanskrit.com/scriptures/parashara/chapter-39 and chapter-40, Santhanam numbering) chapter 39 is the raja yogas (48 verses) and chapter 40 is the yogas for royal association (15 verses). Adhi yoga is BPHS 37.5, in the Chandra yoga chapter. Phaladipika 6.42 gives it from the Moon or the lagna. I read all four locations in this session. The code is `packages/predict/src/yogas/raja-extended.ts`, with groups `raja-extended` and `adhi`.

## Decision

We implement each verse rule that can be evaluated from D1 signs, lordship from the lagna and the engine's graha drishti, one definition per rule. BPHS 39.43 also reads the D9 lagna, which the FactsView gives. Benefic and malefic are natural nature by BPHS 3.10-11 (`view.nature`), so a waning Moon and a Mercury joined by a malefic count as malefic. Dignity is sign-level from `EXALT` and `SIGN_LORDS`, as in `detect.ts`.

1. **39.17.** At least one benefic in each of houses 1, 2 and 4, and at least one malefic in house 3. Rahu and Ketu count as malefics here.
2. **39.19 and 39.20.** "The lagna lord in its own or exaltation sign aspecting the lagna" is read with graha drishti on the lagna sign. A lagna lord in the lagna does not aspect it. This leaves the yoga possible only where a special aspect reaches the lagna, such as Mars exalted in Capricorn for an Aries lagna. In 39.20, the lagna lord is left out of "the lords of the 6th, 8th and 12th" (Aries and Libra lagnas), and "astaga" is read as combust.
3. **39.21.** Only the first half is implemented, the dignified 10th lord aspecting the lagna. The second half, "benefics in kendras", gives no count and would fire on most charts. BPHS 39.48 states the strict form, and we implement that one.
4. **39.29.** All four lords of houses 2, 4, 10 and 11 must aspect the lagna. The verse's second half (the 11th from the pada) is left out.
5. **39.30-31.** A debilitated graha in house 3, 6, 8 or 11, or aspecting the lagna. The "or" reading follows from the grammar and from the fact that no graha in the 8th can aspect the lagna.
6. **39.35.** "Buddhi" is read as the 5th house, so the exchange of the 4th and 10th lords must be aspected by the 5th and 9th lords, each aspecting at least one of the pair. It is not read as Mercury.
7. **39.36.** "Suhrt" is read as the 4th house, so the lords of 1, 4, 5 and 10 are all in the 9th lord's sign.
8. **39.37.** The 5th or 9th lord must be a third graha, different from the 4th and 10th lords.
9. **39.39.** Jupiter in its own sign in the 9th is possible only for Leo and Scorpio lagnas. In both, Jupiter is itself the 5th lord, so "or with the 5th lord" adds nothing. The rule is Jupiter there with Venus.
10. **39.41.** "Tribhava" is read as each in the 3rd or 11th from the other. The alternative is mutual graha drishti.
11. **39.44-46.** These verses form one definition, counting exaltation signs only. The grade is three exalted, four or five, or six or more. Verse 45 also counts moolatrikona, which needs degrees, so it is not counted.
12. **39.48.** Rahu and Ketu are left out. They are always 7 signs apart, so they could never both be in the 3rd, 6th or 11th, and including them would make the yoga impossible.
13. **40.2.** The 11th lord aspects the 11th house, and no malefic occupies or aspects the 10th.
14. **40.15.** Only the lagna lord half is implemented. The "or the karaka" half needs Jaimini chara karakas.
15. **Adhi yoga (BPHS 37.5).** All three natural benefics (Mercury, Jupiter and Venus) must be in houses 6, 7 or 8 from the Moon, in any distribution. These three are fixed here, without the nature test. BPHS grades the result by strength (_balakramāt_): army chief, minister or ruler. Phaladipika 6.42 grades by which house the benefics hold. Neither grades by count, so we do not use the modern count grading. The grade is not evaluated, because strength is outside this scope. Phaladipika 6.42 adds the lagna as a second reference point, which we implement as `lagna-adhi`. I did not check Saravali.

### Left out

- **Need Jaimini karakas, the arudha padas or special lagnas.** These are BPHS 39.3-11, 39.13, 39.16, 39.22-27 and 39.29b, and 40.1 and 40.3-12, apart from 40.15's lagna lord half. 39.12 and 39.24 need the hora, ghati and kala lagnas.
- **Need strength or degrees.** These are 39.15 (drekkana), 39.42 ("sabale", a strong Moon) and 39.40 (birth within 2.5 nadikas of midday or midnight).
- **Too loose to report.** These are 39.21b and 39.31b, benefics in kendras with no count given.
- No yoga was left out for death, longevity or health content. Phaladipika 6.43 lists long life among Adhi yoga's results, and the meaning text leaves it out.

## Consequences

The ch. 39 rules overlap with each other and with the catalog. 39.28 is a special case of 39.30-31. 40.13 is a special case of maha parivartana. 39.33-34, 39.37 and 39.38 often fire together with the 34.x raja yoga. Each one cites its own verse, so the integrator may want to group them in the report. Some rules are common, especially 39.30-31 and 40.15. No published example chart was checked. Raman's "Three Hundred Important Combinations" was not available, so the test uses hand-built cases worked out from each verse.

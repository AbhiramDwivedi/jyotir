# ADR 0013: Shadbala variant

Status: Accepted (M5)

## Context

Shadbala (BPHS ch. 27) is computed differently by different texts and programs. The plan (section 4) records the variant in the convention profile, and M5 asks for an ADR. The code is `packages/engine/src/strength/shadbala.ts`. The profile field is `north-indian@1` `shadbala.variant = 'raman-bphs@1'`.

## Decision

We follow BPHS 27 as B.V. Raman reads it in "Graha and Bhava Balas". Where Raman's procedure needs data we do not have (Surya Siddhanta mean motions, Sripati bhavas), we make the choices below. Each one is a known source of difference from Raman's printed figures.

1. **Houses.** Kendradi bala uses whole-sign houses from the lagna, the project convention. Raman uses bhava cusps.
2. **Dig bala.** The arc from the powerless point divided by 3. The points of strength are the ascendant (Jupiter, Mercury), the MC (Sun, Mars), the descendant (Saturn) and the IC (Moon, Venus). The MC is the true meridian from Swiss Ephemeris (sidereal), not the 10th whole-sign house.
3. **Saptavargaja.** D1, D2, D3, D7, D9, D12 and D30 with Parashari definitions (BPHS 6). Moolatrikona (45) counts in D1 only. Own sign gives 30 in every varga. Otherwise the compound relationship to the varga sign's lord gives 22.5, 15, 7.5, 3.75 or 1.875, with the temporal relationship taken from D1 positions.
4. **Natonnata.** Midday is the midpoint of sunrise and sunset, and midnight is the midpoint of sunset and the next sunrise, using the profile's sunrise definition. Raman uses local mean time.
5. **Paksha.** Moon, Mercury, Jupiter and Venus count as benefics, and Sun, Mars and Saturn as malefics. Mercury is always benefic here; Raman makes it depend on its company. The Moon's paksha bala is doubled.
6. **Abda and masa.** We count the ahargana from the Kali Yuga epoch day (a Friday, JD 588465.5) to the local-mean-time day of the birth's sunrise. The year lord is the weekday lord of the day that started the current 360-day period, and the month lord is the weekday lord of the day that started the current 30-day period. This is the rule of Surya Siddhanta 1.52 (Burgess): divide the ahargana by 360 (or 30), multiply the quotient by 3 (or 2), add 1, divide by 7, and count the remainder from the Sun. That formula gives the weekday of the first day of the current period for an epoch that fell on a Sunday. From the Kali epoch, a Friday, the same rule reads (3q + 5) mod 7 and (2m + 5) mod 7, with 0 for Sunday. A test checks the code against this formula worked by hand for 2024-03-15 (ahargana 1,871,919, year lord Saturn, month lord Mercury). One question is open. Surya Siddhanta counts the ahargana from creation, not from the Kali epoch, and the two counts need not agree on where a 360-day period starts. We could not obtain Raman's "Graha and Bhava Balas" to see which epoch he uses, so the Kali epoch stays until someone checks the book.
7. **Hora.** Horas are 60 minutes from sunrise. The first belongs to the vara lord, and the rest follow the order Sun, Venus, Mercury, Moon, Saturn, Jupiter, Mars.
8. **Ayana.** The declination comes from the tropical longitude with latitude ignored, using the mean obliquity of date. The value is (24 + d) / 48 × 60, with d taken north-positive for Sun, Mars, Jupiter and Venus, south-positive for Moon and Saturn, and as an absolute value for Mercury. The Sun's ayana bala is doubled.
9. **Chesta.** For Mars to Saturn, chesta kendra = seeghrochcha − (mean + true) / 2, and chesta bala = kendra / 3. The mean longitudes are modern (Meeus, table 31.A) rather than Surya Siddhanta ones. The Sun's chesta is its ayana bala, and the Moon's is its paksha bala, each taken before the doubling that kala bala applies (item 5 and item 8) and capped at 60. So the Sun's chesta is (24 + d) / 48 × 60 and the Moon's is the folded elongation / 3. Kala bala keeps the doubled values, because that is where BPHS doubles them. Chesta, like every other chesta, therefore stays within 0 to 60. Before this change the Sun's chesta at a June solstice and the Moon's at a full moon reached about 120.
10. **Yuddha.** This is a simplified form. When two of Mars to Saturn are within 1 degree, the one with the larger sthana + dig + kala total wins. The difference is added to the winner and taken from the loser. We do not use the latitude and disc-diameter rule.
11. **Drik.** We use Sripati's drishti curve, plus the special aspects of Saturn (+45 on 3rd and 10th), Mars (+15 on 4th and 8th) and Jupiter (+30 on 5th and 9th). Benefics are Jupiter, Venus, Mercury and the waxing Moon. The value is (benefic − malefic) / 4.
12. **Required minimum.** Sun 6.5, Moon 6, Mars 5, Mercury 7, Jupiter 6.5, Venus 5.5 and Saturn 5 rupas. A graha below its minimum "lacks strength", and that is the only threshold the predict layer reads (plan section 6.4). The total in rupas is rounded to 0.01 for display, and the comparison uses that rounded value, so a total shown as 6.50 meets a minimum of 6.5. We chose this over showing more decimals because the shown figure and the verdict then can never disagree. The ratio to the minimum is rounded down to 0.01, so a ratio shown as 1.00 always meets the minimum.

## Consequences

Totals can differ from Raman's printed tables by a few virupas, mostly in chesta, natonnata and kendradi. The tolerances in `packages/engine/test/shadbala.test.ts` are 1 virupa per component against a published table, 5 for chesta and 2 for natonnata. No published table is checked yet. A different variant would be a new profile value and a new ADR, not a branch in the code.

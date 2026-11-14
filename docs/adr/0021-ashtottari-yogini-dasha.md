# ADR 0021: Ashtottari and Yogini dasha variants

Status: Accepted (stage B)

## Context

BPHS ch. 46 gives two conditional nakshatra dashas besides Vimshottari. Ashtottari is in verses 17 to 23. Yogini is in verses 196 to 200 as numbered in the Sanskrit e-text at enjoylearningsanskrit.com, which we checked in November 2026. We have not checked whether Santhanam numbers the Yogini verses the same way. Later texts and programs differ on several points, so this ADR records our reading. The code is `packages/engine/src/dasha/ashtottari.ts` and `packages/engine/src/dasha/yogini.ts`. Both follow `vimshottari.ts` in everything that is not specific to the dasha: the JD UT axis, the profile's `dasha.yearDays`, half-open spans, a first mahadasha that starts before birth, and generation until a mahadasha starts at or after birth plus 120 years.

## Decision

1. **Ashtottari lords and years.** The order is Sun, Moon, Mars, Mercury, Saturn, Jupiter, Rahu and Venus, with 6, 15, 8, 17, 10, 19, 12 and 21 years (46.19-20). Ketu has no period.
2. **Ashtottari nakshatras.** We count from Ardra in groups of four and three, alternately (46.18). The malefics Sun, Mars, Saturn and Rahu get four nakshatras and the benefics get three (46.21).
3. **Abhijit is counted.** The alternation needs 28 asterisms, and 46.21 gives Saturn, a malefic, four. Saturn's group is therefore Purvashadha, Uttarashadha, Abhijit and Shravana. Abhijit spans 276° 40′ to 280° 53′ 20″, the last pada of Uttarashadha plus the first fifteenth of Shravana, so those two nakshatras are shortened. That span is the usual muhurta definition, which we give from memory, not from BPHS. Some modern books, such as P.V.R. Narasimha Rao's, use 27 nakshatras with only three for Saturn. Our results differ from theirs only when the Moon is between 253° 20′ and 293° 20′.
4. **Ashtottari balance.** Each asterism of a group carries an equal share of the lord's years, a quarter or a third (46.21). The Moon's elapsed part is measured over its own asterism's arc. This is the same as measuring over the whole group, except in Saturn's group, where the arcs are unequal.
5. **Ashtottari sub-periods.** 46.22 says to proceed as in Vimshottari. An antardasha is MD years × AD years / 108, starting with the mahadasha lord, and pratyantardashas split each antardasha the same way. Some modern books start the antardashas from the next lord instead. We do not.
6. **Ashtottari applicability.** `ashtottariApplies()` implements 46.17: Rahu in a kendra or trikona (1, 4, 5, 7, 9, 10) counted by whole signs from the lagna lord, and not in the lagna. The dasha is computed whether or not it applies. The second condition in 46.23, a day birth in the dark fortnight or a night birth in the bright fortnight, is not implemented.
7. **Yogini order and lords.** The yoginis are Mangala, Pingala, Dhanya, Bhramari, Bhadrika, Ulka, Siddha and Sankata (46.196), with the planets Moon, Sun, Jupiter, Mars, Mercury, Saturn, Venus and Rahu (46.197-198). Their periods are 1 to 8 years, 36 in all (46.200). We do not split Sankata between Rahu and Ketu, which some writers do.
8. **Yogini start and balance.** The birth nakshatra number (Ashwini = 1) plus 3, divided by 8, gives the birth yogini, with a remainder of 0 counted as Sankata (46.199). The balance is the yogini's years times the unelapsed part of the nakshatra (46.200). Abhijit plays no part. The 36-year cycle repeats over the 120-year horizon.
9. **Yogini sub-periods.** Chapter 46 defers sub-periods (46.210). We use the proportional rule, MD years × AD years / 36, starting with the mahadasha's own yogini. This is the usual practice, for example in Rajeev Jhanji's introduction.

## Consequences

The tests in `packages/engine/test/dasha-ashtottari-yogini.test.ts` check the balance and the first mahadashas against two published worked examples. These are Narasimha Rao's Example 59 for Ashtottari and Jhanji's Anuradha example for Yogini. Neither example gives a birth date, so the dates are checked as offsets from the birth instant. Neither dasha is wired into Facts yet. A different variant would be a new profile value and a new ADR, not a branch in the code.

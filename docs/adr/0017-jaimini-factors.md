# ADR 0017: Chara karakas, arudha padas, argala and rashi drishti

Status: Accepted (stage A)

## Context

BPHS teaches several factors that later writers call "Jaimini": chara karakas (ch. 32), the karakamsha (ch. 33), arudha padas (ch. 29), argala (ch. 31) and rashi drishti (ch. 8). The text leaves some choices open. The code is in `packages/engine/src/jaimini/`. All verse numbers are Santhanam's, and the Sanskrit of chapters 8, 29, 31, 32 and 33 was checked against the e-text at enjoylearningsanskrit.com in November 2026.

## Decision

1. **Seven karakas by default.** BPHS 32.1-2 allows seven grahas (Sun to Saturn) or eight with Rahu, and verse 2 ends "thus seven karakas; some declare eight". We follow that wording and B.V. Raman ("Studies in Jaimini Astrology", art. 16), who reads Parashara the same way. The seven roles are atma, amatya, bhratri, matri, putra, gnati and dara, without pitri. The eight-karaka scheme is available as `charaKarakas(lons, 8)`, with Rahu's degrees taken from 30 (BPHS 32.5) and the order of BPHS 32.13-15, which includes pitri.
2. **Ranking and ties.** Grahas are ranked by degrees within the sign, then minutes, then seconds (BPHS 32.3-4). Two grahas tie only when they agree to the whole arc-second. Tied grahas share the higher role, and the next role is vacated (BPHS 32.16-17). In the seven scheme, Rahu fills the first vacated role (BPHS 32.2; Raman art. 16). Any other vacated role is returned as `lost`, and BPHS 32.17 says to read it from the sthira karaka. We do not compute sthira karakas here.
3. **Karakamsha** is the D9 sign of the atmakaraka (BPHS 33.1-2), using `navamsaSign`. When two grahas tie for atmakaraka, the caller gets the first in the usual graha order.
4. **Pada exceptions.** A pada that would fall in the house itself moves to the 10th from the house, and one that would fall in the 7th moves to the 4th from the house (BPHS 29.4-5). Both are the 10th from where the pada fell.
5. **Co-lords.** Ketu is co-lord of Scorpio and Rahu of Aquarius. BPHS 29.7 says to take the stronger lord of a two-lord house but gives no test. We use this order: if one lord is in the sign itself and the other is not, take the other; otherwise the lord sharing its sign with more grahas; otherwise the lord with more degrees in its sign, a node's degrees counted from 30. This follows the Jaimini Upadesa Sutras as Sanjay Rath teaches them. It is given from memory and not checked against a source, and the Jaimini strength tests have further steps (exaltation, natural strength) that we leave out.
6. **Graha padas** (BPHS 29.6) count from the graha to its own sign and as far again. For a graha with two signs, the sign holding more grahas is the stronger (BPHS 29.7). With equal numbers the choice is left open, and both padas are returned. The exceptions of BPHS 29.4-5 are not applied to graha padas, since the verse speaks of houses.
7. **Argala** follows BPHS 31.3-7. The pairs are 4th against 10th, 2nd against 12th, 11th against 3rd and 5th against 9th. More than two malefics in the 3rd give an unobstructed vipareeta argala. The malefics are the Sun, Mars, Saturn, Rahu and Ketu. Argala is obstructed when the obstructors outnumber the causers. With equal numbers BPHS 31.4 lets strength decide, and we return `equal` without judging it.
8. **Nodes in argala.** BPHS 31.6 says the argala arising from the nodes is reckoned in reverse. We read this literally: a node is placed by counting backwards from the reference sign, so a node in the 10th causes argala and a node in the 4th obstructs. Many teachers instead count backwards only when the reference is Ketu (Jaimini 1.1.8). A different reading would be a new ADR.
9. **Rashi drishti** follows BPHS 8.2-3: movable signs aspect the fixed signs and fixed signs the movable signs, except the adjacent sign, and dual signs aspect the other dual signs.

## Consequences

Callers pass sidereal longitudes, the lagna sign and, if they want other lords, a lords table. `computeFacts` wires them into `FullFacts.bphs.jaimini` (docs/handoff/bphs-a.md). The tests in `packages/engine/test/jaimini.test.ts` check the karakas, the karakamsha lord, the AL and the sign aspects against Raman's Standard Horoscope in "Studies in Jaimini Astrology" (examples 1, 2, 13 and 31). No published worked example of the upapada by the BPHS rule was found, so the UL test applies the two examples of BPHS 29.5. Raman's argala example uses Jaimini's longitude rule for obstruction rather than BPHS 31.4's count, so argala is tested on a case built from the verses.

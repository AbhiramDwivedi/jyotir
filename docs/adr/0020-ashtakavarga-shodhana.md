# ADR 0020: Ashtakavarga shodhana variant

Status: Proposed (stage A)

## Context

BPHS ch. 67-69 reduce each graha's bhinnashtakavarga by trikona and ekadhipatya shodhana and then form the shodhya pinda. Chapters 70 and 72 build predictions on the result. The code is `packages/engine/src/strength/ashtakavarga-shodhana.ts`. The ekadhipatya verses (68.2-5) are terse, and translators read them differently. Santhanam's own notes to ch. 68 are not consistent with each other: his rules say "give both the smaller number", but his worked illustration subtracts the smaller number instead.

## Decision

1. **Trikona.** Subtract each triad's minimum from all three signs (67.4-5). A triad with a 0 is unchanged and equal counts all go to 0, which the subtraction gives without special cases.
2. **Ekadhipatya, the "equal to the smaller" reading.** 68.4 says _ūnena samam_, "equal to the lesser". So when one sign is occupied and has fewer bindus, the empty sign is made equal to it. When both are empty and unequal, the larger is made equal to the smaller (68.2). We do not use the subtraction in Santhanam's ch. 68 illustration.
3. **Zero rule.** When either sign of a pair has no bindu, there is no reduction. BPHS does not say this, so we take it from Phaladeepika 24.22. It is also what Santhanam's ch. 69 example needs: Sagittarius keeps its 1 against an empty Pisces with 0.
4. **Occupancy.** Only the seven grahas occupy a sign for these rules. Rahu, Ketu and the lagna do not.
5. **Cancer and Leo** are never reduced by ekadhipatya (68.6).
6. **Multipliers.** The rashi and graha gunakaras are those of 69.2-4. The graha pinda uses the reduced bindus of the sign each of the seven grahas occupies.
7. **Kakshya.** BPHS has no kakshya verse. We use Phaladeepika 23.16 and 23.19: eight parts of 3° 45′, ruled by Saturn, Jupiter, Mars, the Sun, Venus, Mercury, the Moon and the lagna. A transit has a bindu when that part's lord gave one in the transiting graha's prastara.
8. **SAV bands.** BPHS 72.3-4 and 72.29 give more than 40 as excellent, 31-40 as good, 25-30 as middling and below 25 as weak. The popular "28 or more" rule is Phaladeepika 23.20, which says "more than 28". We return it as a separate transit flag and leave exactly 28 neutral.
9. **BAV used by the ch. 70 rules.** The zero-bindu signs (70.19, 70.21, 70.43) and the 3rd, 4th and 5th house counts (70.24, 70.28, 70.30-31) use the unreduced BAV, because 70.31 drops contributors and so needs the prastara. 70.25 says "after trikona shodhana", so it uses that row.
10. **Left out.** Every use of the shodhya pinda in the text times harm or death through Saturn's transit (70.5-11, 22-23, 27, 29, 32-33, 36, 41-42). The illness years of 70.38-39 add up to the death year of 70.40. Chapter 71 is ayurdaya. These stay out until the user decides on longevity.

## Consequences

The code reproduces Santhanam's ch. 67-69 example for the Sun's ashtakavarga exactly: rashi pinda 100, graha pinda 48 and shodhya pinda 148. In that example ekadhipatya changes nothing, so cases (c) to (g) of item 2 rest on the verse alone, not on a worked example. A program that follows Santhanam's subtraction would give different reduced rows and pindas wherever an occupied sign has fewer bindus than its empty partner, or where both signs are empty and unequal.

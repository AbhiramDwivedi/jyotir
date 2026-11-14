# ADR 0015: Shodashavarga and Vimshopaka variants

Status: Accepted (stage A)

## Context

BPHS ch. 6 defines the sixteen vargas and ch. 7 the Vimshopaka bala built on them. In a few places the text gives two rules side by side, or leaves a detail open. The code is `packages/engine/src/varga/varga.ts`, `packages/engine/src/varga/shodasha.ts` and `packages/engine/src/strength/vimshopaka.ts`. Verse numbers are Santhanam's. We checked them against the Sanskrit e-text at enjoylearningsanskrit.com (chapters 6 and 7) and against the archive.org scan of Santhanam's BPHS vol. 1 (Ranjan, 1992). The two agree on every verse number used here.

## Decision

1. **Hora.** We use the Sun/Moon hora of 6.5. In an odd sign the first 15 degrees are the Sun's (Leo) and the second the Moon's (Cancer), and the order is reversed in an even sign. Verse 6.6 also describes 24 horas running in two cycles from Aries, the parivritti hora. We do not use it, because 7.13-14 judge results by the Sun's and the Moon's hora, which only makes sense with 6.5. Shadbala's saptavargaja already uses the 6.5 hora.
2. **Drekkana.** We use 6.8: the sign itself, its 5th and its 9th. Verse 6.7 describes 36 drekkanas in three cycles from Aries. We set it aside for the same reason as the parivritti hora. The 1-5-9 rule is also the one every commentary uses.
3. **Trimshamsha.** BPHS gives one rule only (6.27). In odd signs the parts are Mars 5, Saturn 5, Jupiter 8, Mercury 7 and Venus 5 degrees, and in even signs the order of lords and spans is reversed. The existing `trimsamsaSign` already matches it. We use no other variant.
4. **Chaturvimshamsha (D24).** We count from Leo in odd signs and from Cancer in even signs (6.22), straight through. Verse 6.23 reverses the deities in even signs, but not the signs, so we do not reverse the signs.
5. **Bhamsha (D27).** Verse 6.26 counts from Aries and the movable signs in order. We read this as Aries, Cancer, Libra and Capricorn for fiery, earthy, airy and watery signs. That equals one unbroken count of 27 parts per sign from Aries.
6. **Shashtyamsha (D60).** Verse 6.33 doubles the degrees in the sign, divides by 12 and counts the remainder plus one "from that sign". We count from the occupied sign, not from Aries. The deity names (6.34-40) follow Santhanam's list of 60, reversed in even signs. Verse 6.37 has one word, "mukhya", that his list folds into the name before it. We follow his list.
7. **Vimshopaka weights.** We use the gross (sthula) weights of 7.17-24. The saptavarga weights are read in the order of the vargas in 6.3-4, so the saptamsha gets 2.5 and the navamsha 4.5. K.S. Charak's "A Study of the Vargas" gives the same values. Santhanam's printed table in the notes swaps some rows of the saptavarga column. His verse translation agrees with ours.
8. **Dignity points.** We use 7.24-25: own varga 20, adhimitra 18, mitra 15, sama 10, shatru 7 and adhishatru 5. Adhimitra and adhishatru exist only in the compound (panchadha) relationship of BPHS 3.55-57, so we use `compoundRelation` from shadbala.ts. Its temporal part comes from the D1 signs, as in Santhanam's note and worked example. The verse names only "own" for 20, so exaltation and moolatrikona earn no extra points. An exalted graha scores by its relation to the lord of the sign it occupies. The subtle method of 7.11-16 runs from full strength at exaltation to none at debilitation. We do not implement it.
9. **Grades.** Verses 7.26-27 give the result as nothing below 5, a little above 5, medium above 10 and full above 15. A boundary value goes to the higher grade, so exactly 5 counts as "little".
10. **Grahas.** Vimshopaka covers the seven grahas from the Sun to Saturn. Rahu and Ketu own no sign in BPHS 3, so they have no compound relations to score.

## Consequences

The varga test checks the new vargas against Charak's printed varga tables for D4, D16, D20 and D27. The scan's tables for D24, D40, D45 and D60 do not read cleanly, so those vargas are tested on cases taken directly from the verses. The Vimshopaka test reproduces Santhanam's worked shadvarga table for Venus (vol. 1, pp. 98-99) exactly. A different hora, drekkana or dignity scale would need a new profile value and a new ADR, not a branch in the code.

# ADR 0019: Bhava bala variant

Status: Accepted (stage A)

## Context

Bhava bala, the strength of the twelve bhavas, is given in BPHS 27.26-31. B.V. Raman works it in "Graha and Bhava Balas", ch. IX (arts. 124-133, example 59), the same book ADR 0013 follows for Shadbala. The project assigns grahas to houses by whole signs from the lagna. Raman measures bhava strength at the bhava madhyas of Sripati's system. The code is `packages/engine/src/strength/bhava-bala.ts`.

## Decision

1. **Bhava madhyas.** Bhava bala uses Sripati's madhyas, as Raman does. Bhava I is the ascendant and X the MC, IV and VII are their opposites, and each quadrant is split into three equal parts. This is a strength measure only. House assignment everywhere else stays whole-sign from the lagna. Bhava n's strength is reported as the strength of house n.
2. **Bhavadhipati bala.** This is the Shadbala pinda of the lord of the madhya's sign (Raman art. 125; BPHS 27.29). The caller passes the pindas. Two madhyas can fall in one sign, and then both bhavas have the same lord.
3. **Digbala.** We follow Raman art. 131. Each sign class has a bhava where it is powerless: Scorpio at bhava 1, the quadruped signs at bhava 4, the human signs at bhava 7 and the water signs at bhava 10. The strength is 10 virupas per sign counted the short way from that bhava, so 0 to 60. Raman puts Cancer with the water signs. A literal reading of BPHS 27.27 ("karka-vṛścikato lagnam") puts Cancer with Scorpio. Raman's printed values for bhavas VI and VII, both in Cancer, follow his grouping, so we keep it. BPHS 27.28 may also be read as a degree-based arc divided by 3. Raman counts whole bhavas, and we do the same.
4. **Drishti.** Each graha's drishti on the madhya is taken with Sripati's curve and the special aspects, as in Shadbala's drik bala (ADR 0013 item 11). Mercury's and Jupiter's drishti count in full and as benefic. A quarter of the others counts, added for Venus and the waxing Moon and taken away for the Sun, Mars, Saturn and the waning Moon (BPHS 27.28-29; Raman art. 132). Raman too treats Mercury as a full benefic here, whatever his company, so ADR 0013 item 5 gives no difference.
5. **BPHS 27.30-31.** Raman's example leaves these out. We add them as separate fields and include them in `total`, while `raman` keeps his sum. A bhava gains 60 virupas if Mercury or Jupiter is in it and loses 60 if Saturn, Mars or the Sun is in it. Each applies once, however many such grahas there are, because the verse says "by one". A graha is in the Sripati bhava whose sandhis enclose it, and a sandhi is the midpoint of two adjacent madhyas. We use the bhava span rather than the whole sign, so that every part of bhava bala uses one bhava system. A bhava gains 15 virupas, a quarter rupa, when its madhya is in a sirshodaya sign by day, in Pisces (ubhayodaya) at twilight, or in a prishtodaya sign by night. Twilight means within one ghati (24 minutes) of sunrise or sunset. This span is our choice, because the verse does not define it.

## Consequences

With Raman's own longitudes and pindas, the madhyas, lords and digbala of all twelve bhavas match example 59 exactly. Net drishti and Raman's total agree within 0.25 virupa. The largest gap is bhava XI, where Raman prints Jupiter's drishti as 20.00 for a kendra of 159° 52', which gives 19.74. Two of his printed totals are addition slips: bhava IV (404.15 against 404.25 from his own components) and bhava XII (426.76 against 526.76). The test is `packages/engine/test/bhava-bala-raman.test.ts`. A different variant would be a new profile value and a new ADR, not a branch in the code.

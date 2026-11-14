# ADR 0022: Chara and Narayana dasha variants

Status: Proposed (stage B, B2)

## Context

Chara and Narayana dasha are Jaimini sign dashas. BPHS 46.155-167 gives the chara dasha years rule but leaves the order and the sub-periods open, and the schools differ. The code is in `packages/engine/src/dasha/` (`rashi-dasha.ts`, `chara.ts`, `narayana.ts`). Neither dasha is wired into Facts yet.

## Decision

1. **Years (both dashas).** We follow BPHS 46.155-165. Count from the sign to its lord, forward for an odd-footed sign (Ar, Ta, Ge, Li, Sc, Sg) and backward for an even-footed one, and subtract one. A lord in its own sign gives 12 years. For Scorpio (Mars, Ketu) and Aquarius (Saturn, Rahu) we apply BPHS 46.158-163: both lords in the sign give 12; one in the sign means the other counts; otherwise the lord with more grahas, then the lord in a movable over a fixed over a dual sign, then the lord giving more years.
2. **Exaltation adjustment.** BPHS 46.164-165 adds a year for an exalted lord and takes one off for a debilitated lord. We apply it by default in both dashas, because the text says so. K.N. Rao and P.V.R. Narasimha Rao leave it out of chara dasha, so `charaDasha` takes `exaltationAdjust: false`. We apply it to counted years only, so a lord in its own sign stays at 12, and to the seven grahas only, because the nodes' exaltation signs are disputed. A dasha that comes to 0 years is left out.
3. **Chara order.** The sequence starts from the lagna (BPHS 46.167). It runs forward when the 9th sign from the start is odd-footed and backward otherwise, which is K.N. Rao's reading. A caller may pass another start sign for schools that start from the stronger of lagna, Moon and Sun.
4. **Chara cycles.** After the twelve signs, the same years repeat until 120 years are covered. This follows K.N. Rao's worked chart of Chandra Shekhar. Other schools use 12 minus the first-cycle years.
5. **Chara antardashas.** There are twelve equal ADs. They start with the sign after the MD sign, run in the MD direction and end with the MD sign. This is K.N. Rao's rule as we remember it; we did not check it against his book.
6. **Narayana.** We follow P.V.R. Narasimha Rao's "Vedic Astrology: An Integrated Approach". The seed is the stronger of the lagna and the 7th. The strength ladder is: more grahas; more of Jupiter, Mercury and the sign's lord in or aspecting the sign; lord in exaltation, moolatrikona or own sign; dual over fixed over movable; lord in a sign of the other oddity; lord further advanced in its sign. A full tie goes to the lagna. Direction comes from the 9th-from-seed footedness. Saturn in the seed makes the order regular and forward, and Ketu in the seed reverses the direction; if both are there, Saturn wins (our choice). A movable seed steps one sign, a fixed seed every 6th sign, and a dual seed through trines in groups of three. The second cycle is 12 minus the first-cycle years. The twelve equal ADs start from the sign that holds the lord of the stronger of the MD sign and its 7th, and run forward from an odd sign and backward from an even one.

## Consequences

The chara test reproduces Narasimha Rao's example 1 ("Parasara's Chara Dasa") exactly in signs and years, with start dates within one day, since he uses another year length. The Narayana order matches the book's examples 63 to 65. We found no published Narayana example with years, so its years, seed and AD start are checked on a hand-built chart taken from the rules. Rath's Narayana school takes the direction from the seed's odd or even sign rather than the 9th's footedness. That would be a new profile value and a new ADR, not a branch in the code.

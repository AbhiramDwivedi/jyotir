# ADR 0026: Pravrajya, daridra and arishta yogas

Status: Accepted (group C3)

## Context

BPHS gives the pravrajya (renunciation) yogas in ch. 79 and the daridra (poverty) yogas in ch. 42, in Santhanam's numbering. I read both chapters in the Sanskrit e-text (enjoylearningsanskrit.com, parashara chapter-79 and chapter-42) in November 2026, so every locator carries `locatorChecked: true`. Chapters 76 to 78 hold other topics (the elemental shadows, the gunas and lost birth times). BPHS's arishta chapters are ch. 9 (ariṣṭa, mostly early death and harm to parents) and ch. 10 (ariṣṭa-bhaṅga, their cancellation). The code is `packages/predict/src/yogas/pravrajya-daridra.ts`, with the groups `pravrajya` and `daridra`.

## Decision

1. **Arishta is excluded.** Nothing from BPHS ch. 9 or ch. 10 is implemented. Their results are early death and longevity, which the content rules forbid (STYLE.md section 2). Their cancellations are left out too, since a cancellation means nothing without the yoga it cancels.
2. **The main pravrajya yoga (79.2-4).** Four or more of the seven grahas, Sun to Saturn, in one sign. The nodes are not counted. The verse says the grahas are strong, but the code does not require that, so the yoga does not appear and vanish with the birth time. The kind of renunciant (79.2-3) is named by the graha with the highest Shadbala total in virupas (BPHS 27, ADR 0013). When strength is unknown or two grahas tie, the yoga is reported without a kind. When the deciding graha is combust, the finding adds 79.4's reading of devotion without formal initiation. Brihat Jataka ch. 15 and Saravali give closely related rules; we follow BPHS because it speaks directly.
3. **The Moon-sign lord (79.6-7)** are one yoga with two clauses. The lord of the Moon's sign must be aspected by no graha except Saturn. Then either it aspects Saturn (79.6), or it lacks Shadbala strength while Saturn aspects it (79.7). It is skipped when that lord is the Moon or Saturn. The kind follows "the stronger of the two", which we do not name.
4. **79.14 and 79.15** are read as yogas in their own right. We take "rājayoge'tra" as "born in this royal combination" and do not ask for a separate raja yoga.
5. **Drishti for "unaspected"** counts only the seven grahas, because the engine's node aspects are editorial and BPHS 26 gives none.
6. **The mārakeśa of ch. 42** is the lord of the 2nd or the 7th, as Raman reads it in "Three Hundred Important Combinations" (combinations 148-157). It must be a different graha from the lords it joins or aspects. Product text never uses the word maraka.
7. **Daridra readings where the verse is terse:**
   - 42.2 and 42.3 accept a link to either of the two exchanged lords.
   - 42.4 is kept as one yoga, as the verse states it. Raman splits it into two.
   - 42.5 reads "ripubhe nīce" as an enemy sign or debilitation.
   - 42.6 reads the verse conjunctively: a trika lord joined, then a malefic aspect or Saturn joined, and no benefic aspect.
   - 42.7 asks for each of the two lords to be aspected.
   - 42.8 follows Raman: a malefic that owns neither the 9th nor the 10th.
   - 42.9 needs the host house's lord to be a different graha.
   - 42.12 uses the seven grahas, with good houses as the kendras and trikonas.
   - Malefic and benefic come from `view.nature` (BPHS 3.11).
8. **The second-house verses (42.16-18)** report poverty only. Mars and Saturn in the 2nd with Mercury's aspect turn to wealth, and so does the Sun in the 2nd without Saturn's aspect. Those are not reported here.
9. **Not implemented, because the brief limits detection to D1 signs, lordship and drishti:** 42.10 and 42.11 (they need navamsa lords) and 79.8 (it needs the Moon's drekkana and navamsa). Also not implemented: 42.13 and 79.10-13, which are dasha results; 42.14-15, which need the Jaimini karaka; and 79.9, which is planetary war.

## Consequences

Both groups are described as tendencies. Pravrajya is a leaning toward a spiritual or withdrawn life, and daridra is financial strain to be met with care. The integrator must widen `YogaId`, `YogaGroup` and the catalog with these definitions. The pravrajya kind uses `FactsView.shadbala`, and `yogaReport`'s `checked` status should treat the main pravrajya yoga as evaluated without the lagna.

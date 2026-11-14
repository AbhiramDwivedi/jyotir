# ADR 0028: Lord in house (bhavesha phala)

Status: Accepted (group D, descriptive content)

## Context

BPHS gives the result of each house lord placed in each house in chapter 24 (Santhanam numbering, "Effects of the bhava lords"). We checked the chapter number and every verse locator against the public e-text at enjoylearningsanskrit.com/scriptures/parashara/chapter-24 in November 2026. Verses 1 to 144 run lord by lord: verse (L - 1) × 12 + P is the lord of house L placed in house P. Verses 145 to 148 say how to weigh the results by strength and are not entries. The code is `packages/predict/src/descriptive/lord-in-house.ts` and the text is `packages/predict/content/en/descriptive/lord-in-house.json`.

## Decision

1. **Frame.** Lords and houses are counted whole-sign from the lagna, the project convention. Without a lagna the module returns nothing. Rahu and Ketu rule no sign, so every chart has exactly twelve lords.
2. **Conditions are not evaluated.** Several verses add a condition: a benefic or malefic in company or aspect (24.6, 24.7, 24.12, 24.15, 24.16, 24.18, 24.19, 24.29, 24.53, 24.91, 24.94, 24.95, 24.96) or the lord's strength (24.92). The text gives the unconditional core and, where the condition matters, says so in plain words ("when the placement is under strain"). Verses 145 to 148 make every result scale with strength anyway, so a later change may grade the entries by the lord's strength.
3. **24.37.** The e-text reads _sukheśe dhanage_ (4th lord in the 2nd) at both 24.37 and 24.38. The chapter's order puts the 4th lord in the lagna at 24.37, so we read it that way.
4. **One verse has no entry.** 24.92 (the 8th lord in the 8th) gives long life, an average life when weak, and theft and slander. Nothing remains once the lifespan and stigmatising clauses go, so there are 143 entries. A chart with its 8th lord in the 8th gets eleven entries.
5. **What we cut.** Each entry's `omitted` field names the clause left out. The cuts fall into these groups.
   - Death and lifespan: the spouse's death (24.7, 24.128), a child's death (24.5, 24.54, 24.75), the mother's loss (24.88), death at the king's gate (24.32), and long, average or short life (24.89, 24.95, 24.96, 24.116, 24.128, 24.140).
   - Health from the 8th house: every health or bodily-strength clause in an entry that involves the 8th, as lord or as placement (24.8, 24.56, 24.68, 24.85, 24.86, 24.87, 24.90). Health is never read from the 8th (STYLE.md section 2).
   - Named ailments and body parts elsewhere (24.18, 24.26, 24.73, 24.76, 24.79, 24.123, 24.133, 24.139). Where the verse's sense is illness, the text keeps a plain tendency ("your health may need some care"). Verses that say the person is sickly in childhood (24.21, 24.109) say that early years may ask more care for health.
   - The spouse's health (24.78, 24.80), rendered as strain in married life, as STYLE.md does for BPHS 18.5.
   - Several spouses or partners (24.1, 24.2, 24.3, 24.11, 24.14, 24.22, 24.74, 24.81, 24.91, 24.132), as the Why? panel rule in STYLE.md section 2 requires.
   - Stigmatising labels: adultery, theft, impurity, sin, harming living beings, reviling the gods, virility, foolishness and keeping disreputable company. The spouse's character ("wicked", "disobedient", "unchaste") becomes patience in married life.
6. **Softened readings.** Royal standing becomes "high standing", the Brahmin of 24.103 becomes "a learned and devout bent", and Vishnu-bhakti becomes "devout". Poverty and loss are tendencies to meet ("money may be tight").
7. **Voice.** Every text passes the impact-layer lint (`impactProblems`), so it names no house, lord or text and cites nothing. The id and the `source` carry the placement and the verse for the panel that shows it.

## Consequences

All 143 locators are checked against the e-text. Every entry is classical. The integrator needs only `FactsView.lagnaSign`, `houseLord('lagna', h)` and `houseOf('lagna', g)`, which exist today. The texts are our own renderings from the Sanskrit sense, with no wording taken from a published English translation.

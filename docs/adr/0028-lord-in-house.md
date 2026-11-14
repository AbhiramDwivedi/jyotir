# ADR 0028: Lord in house (bhavesha phala)

Status: Accepted (group D, descriptive content)

## Context

BPHS gives the result of each house lord placed in each house in chapter 24 (Santhanam numbering, "Effects of the bhava lords"). We checked the chapter number and every verse locator against the public e-text at enjoylearningsanskrit.com/scriptures/parashara/chapter-24 in November 2026. Verses 1 to 144 run lord by lord: verse (L - 1) × 12 + P is the lord of house L placed in house P. Verses 145 to 148 say how to weigh the results by strength and are not entries. The code is `packages/predict/src/descriptive/lord-in-house.ts` and the text is `packages/predict/content/en/descriptive/lord-in-house.json`.

## Decision

1. **Frame.** Lords and houses are counted whole-sign from the lagna, the project convention. Without a lagna the module returns nothing. Rahu and Ketu rule no sign, so every chart has exactly twelve lords.
2. **Conditions are not evaluated.** Several verses add a condition: a benefic or malefic in company or aspect (24.6, 24.7, 24.12, 24.15, 24.16, 24.18, 24.19, 24.29, 24.53, 24.91, 24.94, 24.95, 24.96) or the lord's strength (24.92). The text gives the unconditional core and, where the condition matters, says so in plain words ("when the placement is under strain"). Verses 145 to 148 make every result scale with strength anyway, so a later change may grade the entries by the lord's strength.
3. **24.37.** The e-text reads _sukheśe dhanage_ (4th lord in the 2nd) at both 24.37 and 24.38. The chapter's order puts the 4th lord in the lagna at 24.37, so we read it that way.
4. **Two verses have no entry.** 24.92 (the 8th lord in the 8th) gives long life, an average life when weak, and theft and slander. 24.75 (the 7th lord in the 3rd) speaks of the loss of children, a child's death. Nothing remains of either once the banned and stigmatising clauses go, so there are 142 entries. A chart with one of these placements gets eleven entries.
5. **What we cut.** Each entry's `omitted` field names the clause left out. The cuts fall into these groups.
   - Death and lifespan: the spouse's death (24.7, 24.128), a child's death (24.5, 24.54, 24.75), the mother's loss (24.88), death at the king's gate (24.32), and long, average or short life (24.89, 24.95, 24.96, 24.116, 24.128, 24.140).
   - Health from the 8th house: every health or bodily-strength clause in an entry that involves the 8th, as lord or as placement (24.8, 24.56, 24.68, 24.85, 24.86, 24.87, 24.90). Health is never read from the 8th (STYLE.md section 2).
   - Named ailments and body parts elsewhere (24.18, 24.26, 24.73, 24.76, 24.79, 24.123, 24.133, 24.139). Where the verse's sense is illness, the text keeps a plain tendency ("your health may need some care"). Verses that say the person is sickly in childhood (24.21, 24.109) say that early years may ask more care for health.
   - The spouse's health (24.78, 24.80), rendered as strain in married life, following the rule STYLE.md section 2 sets for BPHS 18.2 and 18.5.
   - Several spouses or partners (24.1, 24.2, 24.3, 24.11, 24.14, 24.22, 24.74, 24.81, 24.91, 24.132), as the Why? panel rule in STYLE.md section 2 requires.
   - Stigmatising labels: adultery, theft, impurity, sin, harming living beings, reviling the gods, virility, foolishness and keeping disreputable company. The spouse's character ("wicked", "disobedient", "unchaste") is left out with nothing in its place.
6. **Softened readings.** Royal standing becomes "high standing", the Brahmin of 24.103 becomes "a learned and devout bent", and Vishnu-bhakti becomes "devout". Poverty and loss are tendencies to meet ("money may be tight").
7. **Voice.** Every text passes the impact-layer lint (`impactProblems`), so it names no house, lord or text and cites nothing. The id and the `source` carry the placement and the verse for the panel that shows it.

## Revisions (integration)

The user's rule is "Leave out, do not soften." Only death, lifespan and widowhood are banned outright. A substitute the verse does not support is deleted.

- `3.4`, `3.5`, `7.4`, `7.10`, `8.9`: the spouse's character had become "married life may ask for patience" or "give and take". That sentence is now left out. `3.5` also reads "Children and good qualities tend to be yours."
- `7.3` (24.75): "Children may come with difficulty and ask for patience, and a daughter is more likely" stood in for the loss of children. The verse is about a child's death, so the entry is removed (point 4). This rests on our reading of the verse's sense, which the integrator may want checked against the e-text.
- `7.6`, `7.8` (24.78, 24.80): kept as strain in married life under the STYLE.md 18.2 and 18.5 rule, and the `omitted` field now says so. In `7.8` the spouse's character is left out.
- `8.4` (24.88): "friendships may ask more loyalty and care" stood in for betraying friends. It is now left out.
- `4.12` (24.48): "habits may need watching" stood in for bad habits. It is now left out.
- `4.8` (24.44): "your parents may find life less easy" now reads "ties with your parents may give less happiness", closer to the verse.
- `1.7`, `5.10`: "This placement is read as a life of …" and "read as one of rise and distinction" now say "is linked with".

## Revisions (follow-up, en@0.4.1-r8)

Advice the verse does not give ("may need watching", "may need care" for a trait, "asks for patience") is rephrased as the trait the verse names or dropped. "Your health may need some care" stays where the verse speaks of illness, as point 3 allows, and so does "married life may ask more patience" under the STYLE.md 18.2 and 18.5 rule.

- `1.8`, `1.12`, `4.6`, `5.8`, `6.3`, `7.6`, `12.6`, `12.12`: "a quick temper may need care" and its variants now say "you may be quick to anger" or "short-tempered", and "contentment may ask more effort" says contentment "may come less easily".
- `3.2`, `6.4`, `6.8`: "a check on envy", "may need watching" and "may need checking" now state the trait ("you may envy what others have", "a jealous and changeable streak", "you may want what others own").
- `6.5`: "ties with children and friends may need care" now says they "may be strained", as 24.65 has enmity with them.
- `8.7`, `9.6`, `11.6`, `11.8`: "may ask for caution", "may ask for resilience", "may need softening" and "which ask for patience" are dropped, leaving the verse's own claim.

We checked 24.48, 24.75 and 24.88 against the enjoylearningsanskrit.com e-text, whose numbering matches Santhanam's.

- 24.75 (`7.3`) reads _dāreśe sahaje jāto mṛtāpatyo hi mānavaḥ, kadācij jāyate putrī yatnāt putro'pi jīvati_: children who die, sometimes a daughter, and a son who survives only with effort. Every clause concerns a child's death or survival, so the entry stays removed.
- 24.88 (`8.4`) has three clauses: the mother's loss, no comfort from home and land, and betraying friends. The text keeps the second, and the call stands.
- 24.48 (`4.12`) reads _gṛhādisukhavarjitaḥ … durvyasanī mūḍhaḥ sadālasyasamanvitaḥ_. "Drive may come slowly" was a soft stand-in for _sadā ālasya_, constant idleness, so the text now says "you tend towards idleness". Bad habits and foolishness stay left out.

## Consequences

All 142 locators are checked against the e-text. Every entry is classical. The integrator needs only `FactsView.lagnaSign`, `houseLord('lagna', h)` and `houseOf('lagna', g)`, which exist today. The texts are our own renderings from the Sanskrit sense, with no wording taken from a published English translation.

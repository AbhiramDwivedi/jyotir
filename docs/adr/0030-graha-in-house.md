# ADR 0030: Graha in house

Status: Accepted (group D, descriptive content)

## Context

The report needs one short reading for each of the nine grahas in the house it occupies, counted whole-sign from the lagna. That is 108 placements. The code is `packages/predict/src/descriptive/graha-in-house.ts`, and the text is `packages/predict/content/en/descriptive/graha-in-house.json`. Ids are `graha-in-house.<graha>.<house>`.

## Decision

1. **Main source.** Phaladipika chapter 8 (Mantreswara) covers every graha in every house, Rahu and Ketu included, so it is the source for 105 entries. The verse numbers follow V. Subrahmanya Sastri's edition (1950). I checked them against two archive.org scans of it (`Phaladeepika2ndEd.1950ByVSubrahmanyaSastri` and `in.ernet.dli.2015.92117`), whose chapter table and verse headings agree. The verses are Sun 8.1-4, Moon 8.5-7, Mars 8.8-10, Mercury 8.11-13, Jupiter 8.14-16, Venus 8.17-19, Saturn 8.20-24, Rahu 8.25-27 and Ketu 8.28-33. Other editions may number them differently by a verse.
2. **BPHS where it speaks.** I read BPHS chapters 12 to 23 in the enjoylearningsanskrit.com e-text (Santhanam numbering). Only three verses give a usable result for one graha in one house: 18.7 (the Moon in the 7th), 18.8 (Jupiter in the 7th) and the first half of 18.3 (Venus in the 7th). Those three entries cite BPHS instead of Phaladipika.
3. **BPHS verses left aside.** 14.14 says the Sun, Saturn and Mars in the 3rd "kill" (_hanti_) elder or younger siblings. Its only result is a death, so Phaladipika is used for those houses. 18.7 to 18.9 grade the partner's class or body for the Sun, Mars, Mercury, Saturn, Rahu and Ketu in the 7th, and 18.9 gives the wife's illness for Saturn. None of that can be rendered, so Phaladipika is used there too. The other hits in chapters 12 to 23 need a second condition (a lord, a sign, another graha) or give diseases at stated ages, and they are out of scope.
4. **Lifespan and death.** Every clause on long life, short life, a parent's or sibling's loss, the loss of a wife or killing is left out, and the entry's `omitted` field names it. The 8th-house verses keep only their remainder: money strain for the Sun, Mars and Saturn, renown and command for Mercury, wealth for Venus, modest means for Jupiter, questionable conduct for Rahu, and quarrels and setbacks for Ketu. The Moon in the 8th has no remainder, so its text says only that the reading is left out.
5. **Health.** Disease names and body parts are dropped. Where Phaladipika gives illness outside the 8th house (the Moon in the 6th, Mars in the 7th, Saturn in the 4th, Rahu in the 1st), the text says "a time to look after your health" or "a need to look after your health".
6. **Softened readings.** "Without a wife" becomes patience in married life. "Childless" and "loss of children" become patience in matters of children. Words such as sinful, wicked and outcast become a plain tendency (conduct that may need watching, feeling out of place). Each is recorded in `omitted`.
7. **Conditional verses.** Phaladipika 8.5 splits the Moon in the 1st by paksha, and 8.20 splits Saturn in the 1st by sign. Both texts state the condition in plain words (waxing or waning, Libra, Capricorn or Aquarius), so each placement keeps one entry. The sign variants of the Sun in the 1st (8.1, eye clauses for Cancer, Aries and Leo, and poverty for Libra) are left out.
8. **Tradition.** Every entry is `classical`, because both sources are classical texts. No popular material is used.

## Consequences

The text cannot say "house", "lord", "texts" or an author's name, because it must pass `impactProblems` (`test/lint.ts`). Each entry therefore opens "The Sun here is read as …", and the report must show the placement beside it. Every locator is marked `locatorChecked: true`. The three BPHS entries rest on the e-text, and the Phaladipika ones on the scans named above. The source type adds `'Phaladipika'` beside `'BPHS'` for the integrator to unify.

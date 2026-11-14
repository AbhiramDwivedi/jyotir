# ADR 0030: Graha in house

Status: Accepted (group D, descriptive content)

## Context

The report needs one short reading for each of the nine grahas in the house it occupies, counted whole-sign from the lagna. That is 108 placements. The code is `packages/predict/src/descriptive/graha-in-house.ts`, and the text is `packages/predict/content/en/descriptive/graha-in-house.json`. Ids are `graha-in-house.<graha>.<house>`.

## Decision

1. **Main source.** Phaladipika chapter 8 (Mantreswara) covers every graha in every house, Rahu and Ketu included, so it is the source for 105 entries. The verse numbers follow V. Subrahmanya Sastri's edition (1950). I checked them against two archive.org scans of it (`Phaladeepika2ndEd.1950ByVSubrahmanyaSastri` and `in.ernet.dli.2015.92117`), whose chapter table and verse headings agree. The verses are Sun 8.1-4, Moon 8.5-7, Mars 8.8-10, Mercury 8.11-13, Jupiter 8.14-16, Venus 8.17-19, Saturn 8.20-24, Rahu 8.25-27 and Ketu 8.28-33. Other editions may number them differently by a verse.
2. **BPHS where it speaks.** I read BPHS chapters 12 to 23 in the enjoylearningsanskrit.com e-text (Santhanam numbering). Only three verses give a usable result for one graha in one house: 18.7 (the Moon in the 7th), 18.8 (Jupiter in the 7th) and the first half of 18.3 (Venus in the 7th). Those three entries cite BPHS instead of Phaladipika.
3. **BPHS verses left aside.** 14.14 says the Sun, Saturn and Mars in the 3rd "kill" (_hanti_) elder or younger siblings. Its only result is a death, so Phaladipika is used for those houses. 18.7 to 18.9 grade the partner's class or body for the Sun, Mars, Mercury, Saturn, Rahu and Ketu in the 7th, and 18.9 gives the wife's illness for Saturn. None of that can be rendered, so Phaladipika is used there too. The other hits in chapters 12 to 23 need a second condition (a lord, a sign, another graha) or give diseases at stated ages, and they are out of scope.
4. **Lifespan and death.** Every clause on long life, short life, a parent's or sibling's loss, the loss of a wife or killing is left out, and the entry's `omitted` field names it. The 8th-house verses keep only their remainder: money strain for the Sun, Mars and Saturn, renown and command for Mercury, wealth for Venus, modest means for Jupiter, questionable conduct for Rahu, and quarrels and setbacks for Ketu. The Moon in the 8th (Phaladipika 8.7) has no remainder, so it has no entry: there are 107 entries, and a chart with the Moon in the 8th gets eight.
5. **Health.** Disease names and body parts are dropped. Where Phaladipika gives illness outside the 8th house (the Moon in the 6th, Mars in the 7th, Saturn in the 4th, Rahu in the 1st), the text says "a time to look after your health" or "a need to look after your health".
6. **Plain readings, no substitutes.** "Without a wife" is said plainly as marriage that may come late or not at all. "Childless" and "without sons" are said as difficulty or delay in having children. "Loss of children" is a child's death, so it is left out with nothing in its place. Words such as sinful, wicked, cruel and outcast are left out rather than softened. Each is recorded in `omitted`. See the revisions below.
7. **Conditional verses.** Phaladipika 8.5 splits the Moon in the 1st by paksha, and 8.20 splits Saturn in the 1st by sign. Both texts state the condition in plain words (waxing or waning, Libra, Capricorn or Aquarius), so each placement keeps one entry. The sign variants of the Sun in the 1st (8.1, eye clauses for Cancer, Aries and Leo, and poverty for Libra) are left out.
8. **Tradition.** Every entry is `classical`, because both sources are classical texts. No popular material is used.

## Revisions (integration)

The user's rule is "Leave out, do not soften." Only death, lifespan and widowhood are banned outright. Childlessness and not marrying are said plainly, in the hedged register. A substitute the verse does not support is deleted.

- All entries: "The Sun here is read as children, vehicles and praise" was not grammatical. Each text now says "is linked with", "gives", "makes" or "points to".
- `moon.8`: removed (no entry, see point 4).
- `sun.7`, `mars.12`, `venus.3`: "Married life may ask more patience" now reads "Marriage may come late or not at all."
- `sun.5`, `sun.12`, `mars.5`, `jupiter.12`, `rahu.5`, `saturn.5`, `saturn.9`, `saturn.12`: patience in matters of children now reads as difficulty or delay in having children. For `sun.12`, `saturn.9` and `saturn.12` the childless clause had been cut or blurred and is now said.
- `ketu.5`: "loss of children" is a child's death, so the patience substitute is gone and nothing replaces it.
- `mars.7`, `ketu.7`: "Married life may ask more patience" stood in for the loss of a wife (widowhood). It is gone.
- `saturn.7`: "Married life may ask more patience" stood in for "a bad wife". It is gone.
- `sun.3`: "inimical to relations" now reads "Ties with your kin may be strained", a plain rendering, in place of patience with kin.
- `mars.10`: "stern in command" stood in for "cruel". It is gone.
- `jupiter.3`, `jupiter.8`: "cut moral corners" and "conduct that may need watching" stood in for sinful. Both are gone.
- `venus.6`, `venus.11`: "unwise attachments" and "a liking for company" stood in for clauses about women. Both are gone.
- `saturn.2`: "a wayward course" stood in for "evil courses". It is gone.
- `ketu.1`: "feel out of place" stood in for "outcast". It is gone, and losing standing stays.
- `ketu.10`: "good works may meet obstacles" stood in for "impure, vile acts". It is gone.

## Revisions (follow-up, en@0.4.1-r8)

We checked two calls against the OCR text of Subrahmanya Sastri's 1950 second edition on archive.org (item `Phaladeepika2ndEd.1950ByVSubrahmanyaSastri`). Its Sanskrit is garbled in the OCR, so the check rests on the edition's English.

- `ketu.10` (8.32): the edition gives "obstacles to the performance of good acts", "impure", "vile acts", and "energetic, bold and widely renowned". The obstacles clause is the verse's own, not a stand-in, so it is restored ("though good works may meet obstacles"). "Impure" and "vile acts" stay left out.
- `sun.12` (8.4): the edition gives hatred of the father, defective eyesight, and being without wealth and children. The text renders these as strained ties with the father, tight money and difficulty or delay in having children, with the eyesight clause left out. The call stands. The `omitted` note now says "without children", as the edition does, not "without sons".
- `moon.1` (8.5): "A waning Moon asks more care in these same matters" was advice. It now says "A waning Moon gives less of them".

## Consequences

The text cannot say "house", "lord", "texts" or an author's name, because it must pass `impactProblems` (`test/lint.ts`). Each entry therefore opens "The Sun here is linked with …" or a similar plain verb, and the report must show the placement beside it. Every locator is marked `locatorChecked: true`. The three BPHS entries rest on the e-text, and the Phaladipika ones on the scans named above. The source type adds `'Phaladipika'` beside `'BPHS'` for the integrator to unify.

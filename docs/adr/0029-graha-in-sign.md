# ADR 0029: Graha in sign

Status: Accepted (descriptive content, group D)

## Context

The report needs a short reading of each graha in its sign. BPHS has no full chapter for this. Brihat Jataka gives one: chapter 17 for the Moon in each sign (verses 1-12) and chapter 18 for the Sun, Mars, Mercury, Jupiter, Venus and Saturn (verses 1-19). The code is `packages/predict/src/descriptive/graha-in-sign.ts`, and the text is `packages/predict/content/en/descriptive/graha-in-sign.json`.

## Decision

1. **Source.** Every one of the 84 entries cites Brihat Jataka by chapter and verse. We checked each locator in November 2026 against N. Chidambaram Aiyar's edition (Madras, 1905, archive.org item `brihatjataka00varaiala`), so every `locatorChecked` is true. Chapter 18 covers all twelve signs for each of the six grahas, so Saravali was not needed. Where a verse is terse (Venus in Virgo, 18.15, says only "hard work"), the entry stays terse rather than borrowing from another text.
2. **Shared verses.** Brihat Jataka often pairs signs: Mars in Aries or Scorpio, Mercury in Capricorn or Aquarius, and so on. Each sign of a pair gets its own id with the same locator and the same text apart from the sign name.
3. **Jupiter in Aquarius.** Verse 18.13 gives Jupiter in Aquarius the results of the Moon in Cancer (17.4). We use only the temperament and wealth clauses of 17.4 and cite 18.13.
4. **Sun in Aries.** Verse 18.1 reads the Sun in Aries "not in its exaltation degree". The commentator's separate reading for the exaltation degree is not split out, so the one entry covers the whole sign.
5. **Sun in Scorpio.** Verse 18.3 has two readings: earning through poison, or earnings that come to nothing. We use the second, since the first names poison.
6. **Rahu and Ketu.** Neither chapter reads the nodes in signs, so they have no entries. Readings of the nodes in signs come from later popular works, and we leave them out rather than label them popular.
7. **Strength.** Verse 17.13 says the results come in full only when the graha, its sign and the sign's lord are strong. The catalogue does not grade this yet. Every chart gets the plain reading for each graha.
8. **Voice.** Each text is written in our own words in the second person ("With Mars in Leo, you tend to ..."). Texts pass the impact lint, which forbids author names and citations in reader text. The citation lives in `source` only.

## Omissions

The `omitted` field of each entry names what it leaves out. The rules behind them are these.

- **Death.** Verse 18.19 says Saturn in Sagittarius or Pisces brings "an excellent death". That clause is dropped from both entries.
- **The body.** The Moon verses (17.1-12) are mostly about bodily features and marks, and 18.4 places a mole. None of these are rendered (STYLE.md: no body parts).
- **Health.** Illness in youth (17.8) and sickliness (17.7) are not rendered from a sign placement. Jupiter in Taurus or Libra (18.12), "free from disease", becomes "good health".
- **Several spouses.** The clauses on many or two wives (18.8, 18.12, 18.16, 18.18) are dropped.
- **Stigma.** Theft, deceit, liquor, cruelty and the clauses on other people's spouses are dropped or rendered as a tendency to watch ("conduct may need watching", "relationships may need care"). The word for a fool becomes "book learning may come less easily" or "judgement may take time to build". Imprisonment (18.17) becomes "times of restriction".

## Consequences

`describeGrahaInSign(view)` returns seven entries, Sun to Saturn, from the D1 signs only. It needs no lagna, so it also works when the birth time is unknown. Adding the strength grading of 17.13 later would be a new decision, not a branch in this module.

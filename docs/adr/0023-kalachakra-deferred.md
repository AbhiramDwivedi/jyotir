# ADR 0023: Kalachakra dasha deferred

Status: Accepted (stage A, group B)

## Context

The rule for this feature is to build Kalachakra dasha (BPHS, Kalachakra dasha chapters) only if a published worked example exists to test it against. Such an example must give a birth chart (the Moon's nakshatra and pada, or its longitude) and the resulting sign sequence with years. If none exists, we record why we left it out.

Chapter numbers for the Kalachakra material differ between sources. Search results show chapter 46 verses on Kalachakra results in the enjoylearningsanskrit.com e-text, while other tables of contents place Kalachakra dasha in chapters 49 or 51. Any future work must fix the locator against the Santhanam edition first. Santhanam volume 2 places the rules in chapter 46, verses 54 to 91 (read through a summariser, not checked against the page images).

## Decision

We do not implement Kalachakra dasha. No code was written.

## Reason

We found no published worked example that pins down both the sequence and the years.

The only worked example we found is on the Saravali website (pages "Balance at Birth Time" and "Cycles of the Chakra"). It names no book source. It contradicts itself, calling the same birth Purva Phalguni pada 3 in one place and pada 1 in another. It also compares the wrong figures when it picks the starting sign, and it never states the final balance or the later signs. Its other page gives three sign-sequence examples without birth data, and it presents them as rival methods.

The published systems also disagree on the points that decide the output.

1. End of cycle. The Saravali page lists four views: move to the next pada, stay in the same pada, move to the first pada of the same nakshatra, or always restart at the first dasha of a pada (said to be used in South India).
2. Deha and jiva. Authors differ on what happens when the sequence reaches the last sign of the group. Shakti Mohan Singh's critical review, as quoted in a search snippet, says the translators and commentators made mistakes in these methods. It also doubts that every native starts from the deha or jiva sign.
3. Gati. Manduka (a jump over one sign), markati (a step back) and simhavalokana (a jump to the 5th and 9th) are described by Sanskrit-based texts. We did not find a source that gives the exact trigger and the exact landing sign for each one, in agreement with the others.
4. Paramayus. Sources give 83, 85, 86 and 100 years depending on the pada. We did not check these against the verses.
5. An Indian software vendor argues that scholars have mistaken bhukti sequences for dasha sequences.

## Sources searched

Second pass (archive.org full text). We opened Santhanam's BPHS volume 2 (item BPHSEnglish, file "BPHS - 2 RSanthanam_djvu.txt"). It covers chapters 46 to 97 and its chapter 46 holds Kalachakra dasa, with pada tables in verses 54 to 82 and dasa years and balance in verses 83 to 91. We read it through a page summariser, not the raw text, so the figures below are second-hand and the OCR is poor. Two worked examples follow the verses.

1. Mrigasira pada 4, apsavya chakra. The Moon's longitude is not given. The text gives bhabhog 59/31 and bhayat 58/15 ghatis, an expired span of 90 years 9 months, and a balance of 2 years 3 months in Taurus. The expired span exceeds Taurus's 85 years, the Gemini figure used (77) differs from verse 89 (83), and a planetary 16 appears in a sign calculation. The arithmetic is garbled in the scan.
2. Krittika, Moon at 1 sign 4 deg 50 min (2090 kalas), expired 37 years 4 months 6 days, balance of Capricorn 3 years 7 months 24 days. The sign spans deducted (Aries 7, Pisces 10, Aquarius 4) conflict with verse 89 (100, 86, 83). The text also calls the nakshatra Bharani, and the chakra and the route to Capricorn are not stated.

So the one printed source with worked numbers does not agree with its own tables, and neither example gives a full sign sequence with years that we could test against. We did not read the raw OCR or the page images, so a human check of the scan could change this. Verse 89 gives the sign years as 100, 85, 83, 86 repeating every four signs, which matches the paramayus figures seen elsewhere.

First pass (web search). The Saravali website pages on Kalachakra (basics, cycle, balance), the Indian Astrology Software blog series "Kalachakra Dasa Demystified", the satyori.com and astrosight.ai explainers, Sanjay Rath's Kalachakra presentation (snippet only), and the Santhanam volume 1 PDF (contents only). Several Scribd copies of Kalachakra papers appeared in results and were not opened.

Archive.org title searches for Kalachakra, "Parasara Hora Sastra", Sastri, Raman and K.N. Rao returned Tibetan Buddhist Kalachakra material, other BPHS copies (a Girish Chand Sharma volume 1, a Sanskrit edition, an unnamed scan) and Sanjay Rath's "Crux of Vedic Astrology: Timing of Events". We found no scan of Raman, K.N. Rao or P.S. Sastri on Kalachakra dasa, and we did not open Rath's book. That is a gap in the search, not proof that none exists.

## What a future attempt needs

1. A careful reading of the raw text or page images of Santhanam's BPHS volume 2, chapter 46, verses 54 to 91, to fix the exact tables (sign sequence per pada, deha and jiva) and to check whether the two worked examples can be repaired from the scan.
2. At least one printed worked example with the birth Moon, the full sign sequence with years, and the balance at birth. P.S. Sastri's Kalachakra work and Sanjay Rath's Kalachakra text are the first places to look.
3. A decision on the end-of-cycle view and the gati rules, taken from that text, recorded in a new ADR.
4. Only then, a module `packages/engine/src/dasha/kalachakra.ts` that mirrors the span design of `vimshottari.ts`, with one test against that example.

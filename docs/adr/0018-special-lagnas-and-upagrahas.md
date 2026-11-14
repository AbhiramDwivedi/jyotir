# ADR 0018: Special lagnas, Gulika, Mandi and the aprakasha grahas

Status: Accepted (stage A)

## Context

BPHS gives three special lagnas, Gulika and the five aprakasha grahas. Some of the rules leave room for reading, and Mandi has no rule of its own in BPHS. The code is in `packages/engine/src/special/`. We checked the verses against the Sanskrit e-text at enjoylearningsanskrit.com and against R. Santhanam's translation and notes (vol. 1, archive.org item `BPHSEnglish`) in November 2026. Both use the same chapter numbers. The special lagnas are chapter 5 in that numbering, not chapter 4, which describes the signs.

## Decision

1. **Special lagnas (BPHS 5.1-8).** We add to the Sun's longitude at sunrise, as the verses say ("audayike"), not the Sun at birth. The ishta kala runs from the sunrise that starts the vara day. A ghati is 24 minutes of clock time, so the rates are one sign per 2 hours (bhava), per hour (hora) and per 24 minutes (ghati). We do not scale ghatis by the length of the day.
2. **Gulika (BPHS 3.66-70).** The day is sunrise to sunset and the night is sunset to the next sunrise, each cut into eight equal parts. Day parts start with the weekday lord. Night parts start with the fifth lord from it. Saturn's part is Gulika's. Verse 3.70 takes the lagna at Gulika's time without saying which instant. We use the start of the part, as Santhanam does. His worked example (notes to 4.25-30) matches the start within 0.12 degrees, and the middle would be about 10 degrees away.
3. **Mandi.** BPHS does not separate Mandi from Gulika. We use the ghati rule of the Kerala tradition, as M. Ramakrishna Bhat reports it in "Fundamentals of Astrology". On a 30-ghati day Mandi rises 26, 22, 18, 14, 10, 6 or 2 ghatis after sunrise, for Sunday to Saturday. On a 30-ghati night it rises 10, 6, 2, 26, 22, 18 or 14 ghatis after sunset. The ghatis scale with the real length of the day or night. We have not checked this table against the book or a Sanskrit verse.
4. **Aprakasha grahas (BPHS 3.61-64).** Dhuma = Sun + 133°20'. Vyatipata = 360° − Dhuma. Parivesha = Vyatipata + 180°. Indrachapa = 360° − Parivesha. Upaketu = Indrachapa + 16°40', which is always Sun − 30° (3.64). The Sun is taken at birth. Santhanam's notes print Vyatipata as Dhuma + 53°20'. That step is not in the verse, and his own Chapa and Upaketu follow only from the verse's rule, so we treat it as a slip.
5. **Ascendant.** Gulika and Mandi take the ascendant from a callback, so the engine's whole-sign `housesEx` call computes it, with the same ayanamsa as the chart.

## Consequences

Programs that take the Sun at birth for the special lagnas, or the middle or end of Saturn's part for Gulika, will differ from ours. Mandi rests on a secondary source until someone checks the Kerala verse. A different reading would be a new profile value and a new ADR. The test is `packages/engine/test/special.test.ts`.

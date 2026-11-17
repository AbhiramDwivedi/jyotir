/** Wording several domains' provenance records share (interpretation text, not rule content). */

export const MALEFIC_BPHS =
  'Malefic and benefic per BPHS 3.11 (FactsView.nature): the Sun, Mars, Saturn, Rahu, Ketu and the waning Moon (krishna paksha, profile north-indian@1) are malefic; Mercury is malefic when it shares a sign with any of them; the rest are benefic.';
export const MALEFIC_BESIDE =
  "Beside a subject graha, a Mercury cruel only through that graha's own company is no malefic (rules/common.ts maleficTo): 3.11 'krūraḥ krūrayuto budhaḥ', Mercury takes on its company's nature and does not act back on it.";
export const ASPECT =
  'Aspect = graha drishti of the engine (BPHS 26, whole-sign; node aspects are the profile’s).';
export const MOON_FRAME =
  'The Moon frame applies BPHS 12.11 (the same results are to be read from the Moon), so the house is also counted from the Moon’s sign.';
/**
 * The record of a neecha bhanga exception (docs/handoff/yogas-in-readings.md, unit U1;
 * rules/common.ts neechaBhangaException). `subject` names the graha for the interpretation
 * ('the lord of the 10th'), `who` and `what` for the reader's note ('the tenth lord', 'your
 * work'); `target` is the rule key it modifies.
 */
export const neechaBhangaRecord = ({ rule, family, frames, target, subject, who, what }) => ({
  rule,
  family,
  frames,
  direction: 'modifies',
  noteEn: `Phaladipika says a planet's fall is cancelled when the lord of its fall sign, or of its exaltation sign, stands in an angle from the lagna or the Moon. When this holds for ${who}, its fall no longer counts against ${what}, though it does not count as a strength either. Verse not yet checked against a printed edition.`,
  sources: ['PD 7.26'],
  exceptions: [target],
  interpretation: `Exception-rung 'modifies' over ${target}: when ${subject} is debilitated in D1 (dignity exactly 'debilitated', not an enemy's sign) and the debilitation is classically cancelled, PD 7.26: the lord of the debilitation sign or of the exaltation sign in a kendra from the lagna or the Moon (yoga catalog id 'neecha-bhanga', rules/yogas.ts classicalNeechaBhanga; the Moon is not counted from itself; the popular variant cancels nothing). The cancellation removes that rule's match for this graha, so the next rung decides; it does not make the graha favourable (spec section 6.6, decision 1). An enemy-sign match is not touched. Read only in the D1 frames the target reads (lagna, Moon): PD 7.26 is a rasi-chart rule, so there is no D7, D9 or D10 cancellation. Without the birth time the cancellation is checked from the Moon only, and the debilitation stands unless the Moon shows it. Base facts: (the debilitated graha, D1) first as the subject, then the cancelling lords (D1). No BPHS verse is located (spec section 6.6); PD 7.26 (Sloka 26 of the Maharajayoga chapter) was read in the Subrahmanya Sastri text and translation on wisdomlib on 2026-11-16 and matches this reading; it is not checked against the sanskritdocuments e-text or a printed edition, and the review status stays draft.${frames.includes('moon') ? ` ${MOON_FRAME}` : ''}`,
});

export const ASSOC =
  "Association rules list the associating grahas' base facts; the subject graha's own position is listed only when the rule also reads its dignity (handoff M3b A19).";

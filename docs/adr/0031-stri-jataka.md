# ADR 0031: Stri jataka (BPHS ch. 80)

Status: Accepted (draft content)

## Context

BPHS chapter 80 (strī-jātaka-adhyāya, 55 verses) gives readings for a woman's chart. We checked the chapter number and every verse cited below against the Sanskrit e-text at enjoylearningsanskrit.com (`scriptures/parashara/chapter-80`) in November 2026. The chapter mixes readings of temperament, marriage, family and fortune with many on widowhood, death, chastity and harm. The code is `packages/predict/src/descriptive/stri-jataka.ts`, the text `packages/predict/content/en/descriptive/stri-jataka.json`. `describeStriJataka(view)` does not check gender; the caller uses it only when the user marks the chart as a woman's. The texts read these results for the native herself (80.2-3), and 80.4's rule of transferring to the husband what cannot apply to a woman is not used.

## Decision

We include 19 entries. "Marriage sign" in the text means the 7th sign from the lagna.

1. **Temperament (80.5-7).** Lagna and Moon both in even signs: settled and gentle (80.5). Both even and both aspected by a natural benefic: pleasing presence and bodily comfort (80.6a). We read 80.6a as continuing the even case, since 80.6b pairs the odd case with malefic aspect. Both odd: a direct, assertive bearing (puruṣākārā, 80.6b). One odd and one even: mixed, the stronger leads (80.7). We do not compute which is stronger.
2. **Spouse by the 7th (80.22-25).** The lord of the 7th sign, and separately the lord of the 7th navamsa, each give their spouse entry. The 7th navamsa is the 7th from the D9 lagna: a point 180° on moves 54 navamsas, which is 6 signs. When the two lords differ both entries are returned (80.25b, mixed results).
3. **Marriage.** 80.17: the 7th in a movable sign and empty gives a travelling spouse. We drop the "not aspected by benefics" clause, which belongs to the kāpuruṣa reading we leave out. 80.19b: only benefics in the 7th. 80.35b: the 7th navamsa in a benefic's sign, read as a sign of Jupiter or Venus, the benefics whose nature never changes.
4. **Family and fortune.** 80.36: a sign of Mercury rising with the Moon and Venus in it. 80.37a: the Moon, Mercury and Venus in the lagna. 80.37b: Jupiter in the lagna, read on its own ("jīva tatra").
5. **Learning (80.52).** Mars, Mercury, Jupiter and Venus all strong, with an even sign rising. "Strong" means meeting the Shadbala minimum (ADR 0013); without Shadbala the entry does not fire.
6. **Renunciation (80.53).** A malefic in the 7th and any graha in the 9th, read as a pull toward a spiritual life, never as a loss.
7. Benefic and malefic follow BPHS 3.11 through `view.nature`.

## Excluded

- **Widowhood and death:** 80.4b (the 8th as widowhood), 80.18, 80.19a, 80.28, 80.42, 80.45, 80.47-49 (mangal dosha, already in `popular/mangal.ts`), 80.54-55. 80.40 (death of children) and 80.43-46 (viṣa-kanyā and its cancellation) go with them.
- **Chastity, fidelity and moral character:** 80.9-16 (the triṃśāṃśa readings, almost all verdicts on chastity; the few neutral words do not make a reading), 80.20-21, 80.50-51, and the character clauses inside 80.6-7.
- **Harm, hardship verdicts and bodily affliction:** 80.26-33 (planets in the 8th: poverty, illness, abandonment and character verdicts; in this chapter the 8th is the house of widowhood, so it gives no marriage-bond reading), 80.34, 80.38-39 and 80.41 (barrenness and miscarriage), 80.35a, and the disparaging spouse verdicts in 80.17 (kāpuruṣa, klība).
- **Softened inside an entry:** each entry's `omitted` field names the clause (for example "foolish" in 80.24, "favoured by women" in 80.23).

## Revisions (integration)

The user's rule is "Leave out, do not soften." A substitute the verse does not support is deleted.

- `spouse.sun` (80.24): "firm in manner" stood in for _ativāmṛduḥ_ ("very harsh"). It is a disparaging verdict on the spouse, so it is now left out like "foolish" in the same verse. The text keeps "a spouse who works very hard".
- `temperament.even`, `temperament.odd`, `marriage.gentle-occupants`, `family.mercury-rising-moon-venus`, `fortune.moon-mercury-venus-rising`, `fortune.jupiter-rising`, `learning.four-strong`, `calling.renunciation`: "This is read as <a noun>" was not grammatical. Each now says "This is linked with" or "This supports".

## Consequences

The entry text follows the impact lint (`test/lint.ts` `impactProblems`), so it carries no citations or technical words. The integrator shows the locator from `source`. Every locator is checked (`locatorChecked: true`). The entries are draft until a human has read them.

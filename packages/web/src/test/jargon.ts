/**
 * R2: the technical words the impact layer never shows (predict content/en/STYLE.md section 6;
 * the same list as predict's test/lint.ts JARGON). Used by the component tests and e2e to check
 * that the text a reader sees before opening a chevron has none of them.
 */
export const JARGON =
  /\b(lords?|lordship|houses?|lagnas?|navamsa|navamsha|D1|D9|D10|karakas?|significators?|dashas?|antardashas?|mahadashas?|debilitat\w*|exalt\w*|moolatrikona|own sign|enemy'?s? sign|sign of an enemy|kendras?|trikonas?|dusthanas?|malefics?|benefics?|functional\w*|aspects?|aspected|aspecting|combust\w*|retrograde|vakri|vargottama|ascendant|rising sign|nakshatras?|yogas?|grahas?|bhavas?)\b/i;

/** A verse citation ("BPHS 18.5", "Brihat Jataka 20.11"). */
export const CITATION = /\b(BPHS|Brihat Jataka|Muhurta Chintamani) \d+\.\d+/;

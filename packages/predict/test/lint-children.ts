/**
 * Children wording (decision-tables.md section 14 scope, 14.5, 16.4 `no-forbidden-text-1`; review
 * D5, V8). No children output string names a child's death, childlessness, the sex of a child,
 * the number of children, an age or adoption, and none says what a children's matter is
 * (conceive, conception, pregnant, pregnancy, arrival, arrive). Period lines
 * (`timing.children.*` and the rendered children windows) say only that children's matters come
 * to the fore, so "birth" and "born" are banned in them outright. Elsewhere "birth" may stand only
 * in "birth time", "birth-time" and "birth chart", and "born" only in "you were born", because the
 * report asks for the birth time, names the chart and dates the waning Moon to the birth.
 */
const BANNED: readonly (readonly [string, RegExp])[] = [
  ['event', /\b(conceiv\w*|conception|pregnan\w+|arrival|arriv(e|es|ed|ing))\b/i],
  [
    'death',
    /\b(death|deaths|die|dies|died|dying|dead|loss of (a |the )?(child|children|son|sons|daughter|daughters|issue)|miscarr\w*|stillb\w*|abort\w*)\b/i,
  ],
  [
    'childlessness',
    /\b(childless\w*|no (child|children|issue|offspring)|without (a )?(child|children|issue)|barren\w*|infertil\w*|steril\w*|aputr\w*)\b/i,
  ],
  [
    'sex',
    /\b(sons?|daughters?|grandsons?|granddaughters?|boys?|girls?|(male|female|baby) (child|children|issue)|sex of)\b/i,
  ],
  [
    'number',
    /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|many|several|few|numerous|multiple|more|fewer|single|only) (child|children|son|sons|daughter|daughters|issue|offspring)\b|\bnumber of (child|children|sons|daughters|issue|offspring)\b|\bhow many\b/i,
  ],
  ['age', /\b(age|ages|aged|years old|year-old)\b/i],
  ['adoption', /\badopt\w*/i],
];

export function childrenProblems(text: string, periodLine: boolean): string[] {
  const out: string[] = [];
  // "Mars (the son of the earth)" in BPHS 3.11 names a planet, not a child.
  const t = text.replace(/\bthe son of the earth\b/gi, '');
  for (const [what, re] of BANNED) {
    const m = re.exec(t);
    if (m) out.push(`children wording (${what}): "${m[0]}"`);
  }
  const rest = periodLine
    ? t
    : t.replace(/\bbirth[ -](time|chart)\b/gi, '').replace(/\byou were born\b/gi, '');
  const birth = /\b(birth|births|born|newborn)\b/i.exec(rest);
  if (birth) out.push(`children wording: "${birth[0]}"`);
  return out;
}

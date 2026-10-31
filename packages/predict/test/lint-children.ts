/**
 * Children wording (review D5, spec 14.5): the domain says only that children's matters come to
 * the fore, never what such a matter is. Banned everywhere in children content: conceive,
 * conception, pregnant, pregnancy, arrival. "birth" (and "born") is banned outright in period
 * lines (`timing.children.*`); elsewhere only the fixed phrases "birth time", "birth chart" and
 * "birth-time" may carry it, because the report asks for the birth time and names the chart.
 */
export function childrenProblems(text: string, periodLine: boolean): string[] {
  const out: string[] = [];
  const ban = /\b(conceive\w*|conception|pregnan\w+|arrival|arrive[sd]?)\b/i.exec(text);
  if (ban) out.push(`children wording: "${ban[0]}"`);
  const rest = periodLine ? text : text.replace(/\bbirth[ -](time|chart)\b/gi, '');
  const birth = /\b(birth|newborn)\b/i.exec(rest);
  if (birth) out.push(`children wording: "${birth[0]}"`);
  return out;
}

/** Banned-pattern lint for catalogue text and rendered reports (content/en/STYLE.md section 4). */

export const sentences = (s: string): string[] =>
  s.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((x) => x.trim().length > 0);

const BANNED_WORDS =
  /\b(delve\w*|tapestry|navigat\w*|journey\w*|embark\w*|realm\w*|testament|vibrant|unlock\w*|empower\w*|holistic|cosmic|death|deaths|die|dies|dying|dead|widow\w*|destroy\w*|kill\w*|longevity|long-lived|lifespan|fatal|maraka)\b/i;
const BANNED_PHRASES = [
  /it is important to note/i,
  /the universe has/i,
  /\bnot (just|only|merely|simply)\b[^.;:]{1,80}\bbut\b/i,
];
const AMERICAN =
  /\b(favor\w*|honor\w*|color\w*|center|centers|behavior\w*|recogniz\w*|judgment|program|traveling)\b/i;
const ADJ = /(ful|ous|ive|al|ic|ent|ant|able|ible|less|ly|y|ed|ing|ate|ish|ese|ar)$/i;
/** "warm, loving and generous": three single words in a row, at least two of them adjective-shaped. */
function adjectiveTriad(s: string): string | undefined {
  const m = s.match(/\b([a-z]+), ([a-z]+),? (?:and|or) ([a-z]+)\b/gi) ?? [];
  for (const hit of m) {
    const ws = hit
      .replace(/,|\b(and|or)\b/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    if (ws.filter((w) => ADJ.test(w)).length >= 2) return hit;
  }
  return undefined;
}

/** S7: software talk does not belong in reader text. */
const SOFTWARE =
  /\b(engine|computed|compute|computes|computing|software|algorithm\w*|margin of error|database)\b/i;

/** M8 (plan section 2): no statement about a spouse's health. 'health' within 8 words of a spouse word. */
export function healthNearSpouse(text: string): string | undefined {
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  const spouse =
    /^(spouse|spouses|spouse's|wife|wife's|wives|husband|husband's|husbands|partner|partner's|partners)$/;
  for (let i = 0; i < words.length; i++) {
    if (!/^health/.test(words[i] ?? '')) continue;
    const near = words.slice(Math.max(0, i - 8), i + 9);
    const hit = near.find((w) => spouse.test(w));
    if (hit) return `${words[i] ?? ''} ... ${hit}`;
  }
  return undefined;
}

/** M2: the same word twice in a row ("the the Sun"). */
export function doubledWord(text: string): string | undefined {
  return /\b(\w+)\s+\1\b/i.exec(text)?.[0];
}

export function lintProblems(text: string): string[] {
  const p: string[] = [];
  const sw = SOFTWARE.exec(text);
  if (sw) p.push(`software talk "${sw[0]}"`);
  const h = healthNearSpouse(text);
  if (h) p.push(`spouse health "${h}"`);
  const dw = doubledWord(text);
  if (dw) p.push(`doubled word "${dw}"`);
  const w = BANNED_WORDS.exec(text);
  if (w) p.push(`banned word "${w[0]}"`);
  for (const re of BANNED_PHRASES) if (re.test(text)) p.push(`banned phrase ${String(re)}`);
  const a = AMERICAN.exec(text);
  if (a) p.push(`American spelling "${a[0]}"`);
  const t = adjectiveTriad(text);
  if (t) p.push(`adjective triad "${t}"`);
  for (const s of sentences(text))
    if ((s.match(/—/g) ?? []).length > 1) p.push(`em-dash chain: "${s}"`);
  return p;
}

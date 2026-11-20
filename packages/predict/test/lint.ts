/** Banned-pattern lint for catalogue text and rendered reports (content/en/STYLE.md section 4). */

export const sentences = (s: string): string[] =>
  s.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((x) => x.trim().length > 0);

const BANNED_WORDS =
  /\b(delve\w*|tapestry|navigat\w*|journey\w*|embrac\w*|resonat\w*|foster\w*|multifaceted|showcas\w*|embark\w*|realm\w*|testament|vibrant|unlock\w*|empower\w*|holistic|cosmic|death|deaths|die|dies|dying|dead|widow\w*|destroy\w*|kill\w*|longevity|long-lived|lifespan|fatal|maraka)\b/i;
const BANNED_PHRASES = [
  /it is important to note/i,
  /it'?s important to note/i,
  /it is worth noting/i,
  /plays? a (crucial|vital|key|pivotal) role/i,
  /in today's world/i,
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

/**
 * R2: the words of the technical layer. The impact layer ("What this means for you", the plain
 * period lines, the popular block's first sentence, the headline) uses none of them: they stay
 * behind the chevron with the findings they come from.
 */
export const JARGON =
  /\b(lords?|lordship|houses?|lagnas?|navamsa|navamsha|D1|D9|D10|karakas?|significators?|dashas?|antardashas?|mahadashas?|debilitat\w*|exalt\w*|moolatrikona|own sign|enemy'?s? sign|sign of an enemy|kendras?|trikonas?|dusthanas?|malefics?|benefics?|functional\w*|aspects?|aspected|aspecting|combust\w*|retrograde|vakri|vargottama|ascendant|rising sign|nakshatras?|yogas?|grahas?|bhavas?)\b/i;
/** R2: a citation or an author's name; the impact layer cites nothing. */
const CITATION =
  /\b(BPHS|Brihat|Jataka|Phaladipika|Muhurta|Chintamani|Parashara|Varahamihira|verse|texts?)\b|\d+\.\d+/i;
/** R2: fate, certainty and absolutes: an impact sentence states a tendency, never an outcome. */
const FATE =
  /\b(fate\w*|fated|destin\w*|doom\w*|curse\w*|certain(ly)?|definitely|surely|guarante\w*|inevitabl\w*|always|never|will|must|bound to)\b/i;
/** R2: no divorce or separation; with BANNED_WORDS, no death or widowhood either. */
const PARTING =
  /\b(divorc\w*|separation|separated|break-?up|loss of (the|your) (spouse|partner))\b/i;
/** R2: health only as tendencies, never a named disease or a treatment (STYLE.md section 2). */
const ILLNESS = /\b(disease\w*|cure\w*|treatment\w*|surgery|chronic|disorder\w*)\b/i;
/** R2: stacked hedges. One qualifier per claim. */
const STACKED = /\b(may|might|could|can) (possibly|perhaps|potentially|tend)\b|\bperhaps\b/i;
/** R2: plain sentences, not run-ons (user's length decision, 2026-11: raised from 24). */
export const IMPACT_MAX_WORDS = 35;

/**
 * The user's length decision (2026-11, STYLE.md section 6): "What this means for you" is one real
 * paragraph. The minimum applies only to the domains whose rule and row impacts have been written
 * at the new length; each per-domain leg adds its domain here.
 */
export const LONG_IMPACT_DOMAINS: readonly string[] = [
  'personality',
  'career',
  'wealth',
  'health',
  'education',
  'marriage',
  'children',
];
/** The assembled "What this means for you" paragraph, in words (about 5 to 10 lines on screen). */
export const IMPACT_MIN_WORDS = 90;
export const IMPACT_MAX_PARAGRAPH_WORDS = 220;
/**
 * Review-chart paragraphs (`chart:domain`) known to exceed IMPACT_MAX_PARAGRAPH_WORDS. Keep it
 * empty; the test requires an exact match, so a listed paragraph that fits fails too.
 */
export const LONG_PARAGRAPHS_TODO: readonly string[] = [];
/**
 * A row that can fire with no deciding finding (every input n/a or insufficient) is the whole
 * paragraph then, so its impact alone must reach IMPACT_MIN_WORDS. Rows known to fall short go
 * here; keep it empty.
 */
export const SHORT_ROWS_TODO: readonly string[] = [];
/** A plain When line (2 to 3 lines on screen); the Now line has its own shape. */
export const WHEN_MIN_WORDS = 30;
export const WHEN_MAX_WORDS = 75;

export const wordCount = (s: string): number => s.split(/\s+/).filter(Boolean).length;

/** The impact-layer lint: the general lint, then jargon, citations, fate, parting, illness, hedges, length. */
export function impactProblems(text: string): string[] {
  const p = lintProblems(text);
  for (const [name, re] of [
    ['jargon', JARGON],
    ['citation', CITATION],
    ['fate or certainty', FATE],
    ['parting', PARTING],
    ['illness', ILLNESS],
    ['stacked hedge', STACKED],
  ] as const) {
    const m = re.exec(text);
    if (m) p.push(`${name} "${m[0]}"`);
  }
  if (text.includes('\u2014')) p.push('em dash');
  for (const s of sentences(text)) {
    const n = s.split(/\s+/).filter(Boolean).length;
    if (n > IMPACT_MAX_WORDS) p.push(`long sentence (${String(n)} words): "${s}"`);
  }
  return p;
}

/**
 * The user's decision (2026-11-16, STYLE.md section 6): "What this means for you" names no
 * planet, in any domain. Planet details belong in "Why we say this" (the entry's `text`). Whole
 * word and case-sensitive, so "honeymoon" or "sunny" do not trip it.
 */
const PLANET_NAME = /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b/;
/** A planet by another name: "a gentle planet", "the planet of love", "another planet". */
const PLANET_STAND_IN = /\b(a|the|another) (\w+ )?planet\b/i;

/**
 * The planet-name check for the impact layer: rule and row impacts, the assembled paragraph,
 * the headline and the popular block's first sentence. Not for When or Now lines, which name
 * the period's planet by design, and not for `text`.
 */
export function planetNameProblems(text: string): string[] {
  const p: string[] = [];
  const n = PLANET_NAME.exec(text);
  if (n) p.push(`planet name "${n[0]}"`);
  const s = PLANET_STAND_IN.exec(text);
  if (s) p.push(`planet stand-in "${s[0]}"`);
  return p;
}

/**
 * The "Now:" line and the plain When lines name the period's planet and the words mahadasha and
 * antardasha (coordinator, item B; the user's length decision, 2026-11); everything else in them
 * is the impact lint.
 */
export const nowProblems = (text: string): string[] =>
  impactProblems(text.replace(/\b(mahadasha|antardasha)\b/gi, 'period'));

/**
 * Plain language (owner's feedback, 2026-11-18; STYLE.md section 6, docs/research/plain-language.md).
 * The domains whose visible text has been rewritten to the plain standard. For these the checks
 * below apply on top of the impact lint, and the When and Now lines lose their period names. A
 * domain joins when its `rule.*`, `row.*` and `timing.<domain>.*` impacts are rewritten.
 */
export const PLAIN_DOMAINS: readonly string[] = [
  'marriage',
  'children',
  'education',
  'wealth',
  'health',
  'personality',
  'career',
];

/**
 * Stilted, translationese or vague words the audit found in the visible layer, each with a plain
 * replacement in STYLE.md's "say this, not that" table. Case-insensitive.
 */
const STILTED: readonly (readonly [string, RegExp])[] = [
  ['bears on', /\bbears?\b(?! arms)/i],
  ['bearing', /\bbearing\b/i],
  ['speaks well', /\bspeaks? (well|for|against|on)\b/i],
  ['under strain', /\bunder strain\b/i],
  ['governs', /\bgovern(s|ed|ing)?\b/i],
  ['stretch', /\bstretch(es)?\b/i],
  ['asks for more patience', /\basks? (for )?more patience\b/i],
  ['counts as', /\bcounts? (as|for|against)\b/i],
  ['read as', /\b(is|are|be) read as\b|\bread as\b/i],
  [
    'X matters',
    /\b(marriage|money|children's|health|career|work|learning) matters\b|\bmatters of\b/i,
  ],
  ['taken together', /\btaken together\b/i],
  ['settled reading', /\bsettled reading\b/i],
  ['deciding ones', /\bdeciding\b/i],
  ['signs (not zodiac)', /\bsigns?\b/i],
  ['in your chart', /\bin your chart\b/i],
  ['planet of', /\b(is the|one of the) planets? of\b/i],
  ['falls under', /\bfalls? under\b/i],
  ['which began', /\bwhich began\b/i],
  ['X before <date>', /\b(years?|months?|days?) before \d/i],
  ['the native', /\bthe native\b/i],
];
/** At most this many words in a visible sentence (GOV.UK and Plain English Campaign: 25). */
export const PLAIN_MAX_SENTENCE_WORDS = 25;
/** The visible paragraph's average sentence length (Plain English Campaign: 15 to 20). */
export const PLAIN_MAX_AVERAGE_WORDS = 20;
/** "tend(s) to" in one entry's impact (one branch as rendered), and in one domain's visible text. */
export const PLAIN_MAX_TEND_PER_ENTRY = 1;
export const PLAIN_MAX_TEND_PER_DOMAIN = 3;
/** A three-word sentence opening shared by more than this many visible sentences of one domain. */
export const PLAIN_MAX_SAME_OPENING = 3;
/** A plain When or Now line, in words: the dates, what the time is like, what helps. */
export const PLAIN_WHEN_MIN_WORDS = 15;
export const PLAIN_WHEN_MAX_WORDS = 40;

const TEND = /\btend(s|ed)? to\b/gi;
export const tendCount = (text: string): number => (text.match(TEND) ?? []).length;

/** The plain lint for one impact (any kind): the impact lint, stilted words, sentence length. */
export function plainProblems(text: string): string[] {
  const p = impactProblems(text);
  for (const [name, re] of STILTED) {
    const m = re.exec(text);
    if (m) p.push(`stilted "${m[0]}" (${name})`);
  }
  for (const s of sentences(text)) {
    const n = wordCount(s);
    if (n > PLAIN_MAX_SENTENCE_WORDS) p.push(`plain sentence over 25 (${String(n)} words): "${s}"`);
  }
  const t = tendCount(text);
  if (t > PLAIN_MAX_TEND_PER_ENTRY) p.push(`"tends to" ${String(t)} times`);
  return p;
}

/**
 * The words of the timing machinery: the visible When and Now lines say none of them (owner's
 * feedback, 2026-11-18). Period and planet names live behind the chevron.
 */
const TIMING_TERMS =
  /\b(mahadasha|antardasha|dasha|sub-?period|period of|lord|lords|ruler|rules|ruled|house|houses|karaka|functional|planets?|transit)\b/i;

/**
 * A When line said again short (`timing.again`, user feedback 2026-11: the full sentence once
 * per kind): "1916 to 1918: an ordinary time." Every other check stands.
 */
export const PLAIN_WHEN_SHORT_MIN_WORDS = 4;
export const PLAIN_WHEN_SHORT_MAX_WORDS = 25;

/**
 * The sentence a hard line ends with when an easier time follows (owner's feedback, 2026-11:
 * every hard line says when it is likely to get lighter). It is a fixed addition, so a line
 * carrying it may run over the full form's range by its length (6 words, 8 with a day).
 */
export const PLAIN_WHEN_EASE = /\bLife often feels lighter (?:from [^.]+|after that)\./;

/** The plain lint for a visible When or Now line; `short` for a line said again short. */
export function plainTimingProblems(text: string, short = false): string[] {
  const p = plainProblems(text);
  const t = TIMING_TERMS.exec(text);
  if (t) p.push(`timing term "${t[0]}"`);
  p.push(...planetNameProblems(text));
  const n = wordCount(text);
  const ease = PLAIN_WHEN_EASE.exec(text);
  const [min, max] = short
    ? [PLAIN_WHEN_SHORT_MIN_WORDS, PLAIN_WHEN_SHORT_MAX_WORDS]
    : [PLAIN_WHEN_MIN_WORDS, PLAIN_WHEN_MAX_WORDS + (ease ? wordCount(ease[0]) : 0)];
  if (n < min || n > max)
    p.push(
      `plain ${short ? 'short ' : ''}When line of ${String(n)} words, outside ${String(min)}-${String(max)}`,
    );
  return p;
}

/**
 * Living away from home (decision-tables.md section 11.7, owner's ruling 2026-11): the classical
 * lines say "away from home" and never promise foreign travel, settling or a move; foreign travel
 * appears only in the popular block, and every popular line says it is popular tradition.
 */
export const PRAVASA_CLASSICAL_BANNED =
  /\b(abroad|foreign\w*|overseas|emigrat\w*|settl\w*|visas?|will travel|will move)\b/i;

export function pravasaProblems(text: string, popular = false): string[] {
  const p: string[] = [];
  if (popular) {
    if (!/popular tradition/i.test(text)) p.push('popular line without "popular tradition"');
  } else {
    const b = PRAVASA_CLASSICAL_BANNED.exec(text);
    if (b) p.push(`classical away-from-home line says "${b[0]}"`);
  }
  return p;
}

const opening = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z' ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join(' ');

/**
 * The plain checks over one domain's whole visible text on one chart (paragraph, Now and When
 * lines): repeated openings, "tends to" overall, and the average sentence length of `paragraph`.
 */
export function plainDomainProblems(paragraph: string, lines: readonly string[]): string[] {
  const p: string[] = [];
  const all = [...sentences(paragraph), ...lines.flatMap(sentences)];
  const seen = new Map<string, number>();
  for (const s of all) {
    const o = opening(s);
    if (o.split(' ').length === 3) seen.set(o, (seen.get(o) ?? 0) + 1);
  }
  for (const [o, n] of seen)
    if (n > PLAIN_MAX_SAME_OPENING) p.push(`opening "${o}" on ${String(n)} sentences`);
  const t = tendCount([paragraph, ...lines].join(' '));
  if (t > PLAIN_MAX_TEND_PER_DOMAIN) p.push(`"tends to" ${String(t)} times in the domain`);
  const ps = sentences(paragraph);
  if (ps.length > 0) {
    const avg = wordCount(paragraph) / ps.length;
    if (avg > PLAIN_MAX_AVERAGE_WORDS)
      p.push(
        `average sentence of ${avg.toFixed(1)} words, over ${String(PLAIN_MAX_AVERAGE_WORDS)}`,
      );
  }
  return p;
}

/** A plain When line: the impact lint with the period words allowed, and its length. */
export function whenProblems(text: string): string[] {
  const p = nowProblems(text);
  const n = wordCount(text);
  if (n < WHEN_MIN_WORDS || n > WHEN_MAX_WORDS)
    p.push(
      `When line of ${String(n)} words, outside ${String(WHEN_MIN_WORDS)}-${String(WHEN_MAX_WORDS)}`,
    );
  return p;
}

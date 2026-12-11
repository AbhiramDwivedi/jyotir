/**
 * The MCP tools. Each one is read-only and stateless: the birth details come in with the call,
 * the engine runs, text goes back, nothing is kept.
 */
import type { PlaceSearch } from '@jyotir/places';
import {
  buildReport,
  chartTrace,
  domainTrace,
  mangalTrace,
  matchFromFacts,
  overviewTrace,
  TRACE_DOMAINS,
  yogasTrace,
  NORTH_INDIAN_V1,
  yogaReport,
  type BirthInput,
  type ChartTrace,
  type FullFacts,
  type JyotishWorkerApi,
  type TransitWindow,
} from '@jyotir/predict/src/api';
import { renderReportText } from '@jyotir/predict/src/report/render-text';
import {
  AS_OF_PROPERTY,
  BIRTH_PROPERTIES,
  findPlaces,
  resolveBirth,
  todayIn,
  ToolInputError,
  type ResolvedBirth,
} from './birth.js';
import { addYears, localDay, localMidnightUtc } from './dates.js';
import { chartText, conventionsNote, conventionsTrace, transitsText, zoneLabel } from './format.js';
import { TRACE_PROPERTY, traceMode, withTrace, type TraceMode } from './trace.js';

export interface ToolDeps {
  readonly api: () => Promise<JyotishWorkerApi>;
  readonly places: PlaceSearch;
  readonly now?: () => Date;
}

export interface ToolResult {
  readonly content: readonly { type: 'text'; text: string }[];
  readonly isError?: boolean;
}

export interface ToolDef {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
  readonly annotations: Record<string, unknown>;
  /** Relative cost, for quotas: 1 for a lookup, more for engine work. */
  readonly cost: number;
  readonly run: (args: Readonly<Record<string, unknown>>, deps: ToolDeps) => Promise<ToolResult>;
}

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

/** One text block per reply: see trace.ts for why there is no structuredContent. */
const text = (t: string): ToolResult => ({
  content: [{ type: 'text', text: t }],
});

export const errorResult = (t: string): ToolResult => ({
  content: [{ type: 'text', text: t }],
  isError: true,
});

/** Birth details only: transits and each partner of match_charts. */
const BIRTH_ONLY_SCHEMA = {
  type: 'object',
  properties: { ...BIRTH_PROPERTIES, ...AS_OF_PROPERTY },
  required: ['date'],
  additionalProperties: false,
} as const;

/** Birth details and the reasoning trace to return. */
const BIRTH_SCHEMA = {
  ...BIRTH_ONLY_SCHEMA,
  properties: { ...BIRTH_ONLY_SCHEMA.properties, ...TRACE_PROPERTY },
} as const;

const PRIVACY =
  ' Birth details are used for this call only and are not stored by the Jyotir server.';

async function chartFor(
  args: Readonly<Record<string, unknown>>,
  deps: ToolDeps,
): Promise<{ facts: FullFacts; birth: ResolvedBirth }> {
  let birth = await resolveBirth(args, deps.places, deps.now?.());
  const api = await deps.api();
  let r = await api.facts(birth.input, birth.options);
  const early = r.ok ? undefined : r.diagnostics.find((d) => d.code === 'ASOF_BEFORE_BIRTH');
  const latest = early?.data?.latestBirthUtc;
  if (early !== undefined && typeof latest === 'string') {
    // as_of is on the birth day (an as_of before it was refused in resolveBirth), or it
    // defaulted to today for a birth still to come: read the running periods at the birth
    // moment instead of failing.
    const z = birth.input.place.tz;
    const born = localDay(latest, z);
    birth = {
      ...birth,
      input: { ...birth.input, asOf: latest as BirthInput['asOf'] },
      asOfDate: born > birth.asOfDate ? born : birth.asOfDate,
      readAtBirth: true,
    };
    r = await api.facts(birth.input, birth.options);
  }
  if (!r.ok) {
    const msgs = r.diagnostics.map((d) => `${d.code}: ${d.message}`).join('; ');
    const dst = r.diagnostics.some((d) => d.code === 'TZ_AMBIGUOUS' || d.code === 'TZ_GAP');
    throw new ToolInputError(
      dst
        ? `${msgs}. The clock changed for daylight saving that night. Ask the person whether the earlier or later reading was meant and pass ambiguity_choice.`
        : msgs,
    );
  }
  return { facts: r.value, birth };
}

const traced = (t: string, trace: Record<string, unknown> | undefined): ToolResult =>
  text(withTrace(t, trace));

/** The chart part of a trace: conventions, sensitivity (only fragile points unless full), running periods. */
function chartContext(facts: FullFacts, mode: TraceMode): Record<string, unknown> {
  const c = chartTrace(facts);
  return {
    conventions: c.conventions,
    birthTime: c.birthTime,
    sensitivity: mode === 'full' ? c.sensitivity : c.sensitivity.filter((x) => x.fragile),
    dashaNow: c.dashaNow,
  };
}

/** The trace for one chart_reading topic. */
function readingTrace(
  facts: FullFacts,
  topic: Topic,
  asOf: string,
  mode: TraceMode,
): Record<string, unknown> | undefined {
  if (mode === 'none') return undefined;
  const ctx = chartContext(facts, mode);
  if (topic === 'overview')
    return { ...ctx, overview: overviewTrace(facts, asOf), mangalDosha: mangalTrace(facts) };
  if (topic === 'mangal_dosha') return { ...ctx, mangalDosha: mangalTrace(facts) };
  if (topic === 'placements') {
    const c = chartTrace(facts);
    return {
      ...ctx,
      ...(c.lagna ? { lagna: c.lagna } : {}),
      grahas: c.grahas,
      ...(c.yogakarakas ? { yogakarakas: c.yogakarakas } : {}),
    };
  }
  if (!TRACE_DOMAINS.includes(topic)) return ctx;
  const d = domainTrace(facts, topic, asOf, mode);
  return {
    ...ctx,
    ...(d ? { domain: d } : {}),
    ...(topic === 'marriage' ? { mangalDosha: mangalTrace(facts) } : {}),
  };
}

/** The conventions note as its own line with a blank line after, or nothing for the defaults. */
const conventionLine = (...facts: readonly FullFacts[]): string => {
  const n = conventionsNote(...facts);
  return n === undefined ? '' : `${n}\n`;
};

/**
 * The as_of date a reply is read for, with the zone it is read in, marked when the periods are
 * read at the birth moment: "2026-12-12 (Asia/Kolkata, at the birth moment)".
 */
const asOfLabel = (b: ResolvedBirth, facts: FullFacts): string =>
  `${b.asOfDate} (${zoneLabel(b.input.place.tz, facts.resolved.offsetSec)}${b.readAtBirth === true ? ', at the birth moment' : ''})`;

/** Whether a chart used the defaults, and the note when it did not, for birth_chart's trace. */
function conventionsFlags(facts: FullFacts): { defaults: boolean; note?: string } {
  const { defaults, note } = conventionsTrace(facts.provenance);
  return { defaults, ...(note === undefined ? {} : { note }) };
}

const header = (b: ResolvedBirth, facts: FullFacts): Parameters<typeof chartText>[1] => ({
  placeLabel: b.placeLabel,
  alternatives: b.alternatives,
  date: b.input.localDate,
  time:
    b.input.timeAccuracy === 'unknown'
      ? 'time unknown'
      : b.input.timeAccuracy === 'window'
        ? `${b.input.localTime} ± ${String(b.input.plusMinusMin)} min`
        : b.input.localTime,
  asOf: asOfLabel(b, facts),
  notes: b.notes,
  tz: b.input.place.tz,
});

/** Report sections by topic, matched on the start of their "## " heading. */
export const TOPICS = {
  overview: '',
  personality: 'Personality',
  career: 'Career',
  wealth: 'Wealth',
  health: 'Health',
  education: 'Learning',
  marriage: 'Marriage',
  children: 'Children',
  mangal_dosha: 'Mangal dosha',
  placements: 'Your placements',
} as const;
export type Topic = keyof typeof TOPICS;

/** Splits the rendered report into its "## " sections. */
export function reportSections(full: string): {
  preamble: string;
  sections: { heading: string; body: string }[];
} {
  const lines = full.split('\n');
  const sections: { heading: string; body: string[] }[] = [];
  const pre: string[] = [];
  for (const l of lines) {
    if (l.startsWith('## ')) sections.push({ heading: l.slice(3), body: [] });
    else if (sections.length > 0) sections[sections.length - 1]?.body.push(l);
    else pre.push(l);
  }
  return {
    preamble: pre.join('\n').trim(),
    sections: sections.map((s) => ({ heading: s.heading, body: s.body.join('\n').trim() })),
  };
}

/** The lines under a heading that name the placements and the running period behind it. */
const GROUNDS = /^(In your chart|Period now):/;

/**
 * Overview: each section's headline, its "In your chart" and "Period now" lines, and its
 * "What this means for you" paragraph only.
 */
function overview(sections: { heading: string; body: string }[]): string {
  const out: string[] = [];
  for (const s of sections) {
    if (s.heading.startsWith('Your placements')) continue;
    const paras = s.body.split('\n\n');
    const first = paras[0] ?? '';
    const grounded = first.split('\n').some((l) => GROUNDS.test(l));
    out.push(`## ${s.heading}`, ...(grounded ? [first, '', paras[1] ?? ''] : [first]), '');
  }
  out.push(
    'Where a summary mentions dates, they come with that topic: call chart_reading with the topic for its periods and the classical reasons behind each finding.',
  );
  return out.join('\n');
}

/** The birth-time checks under a chart: how far each key point is from changing, then the warnings. */
function birthChecks(c: ChartTrace): string {
  const out = ['Birth-time checks (minutes of birth-time error that would change each point):'];
  const line = (label: string, point: string, b: string): void => {
    const s = c.sensitivity.find((x) => x.point === point && x.boundary === b);
    if (!s) return;
    out.push(
      `- ${label}: ${s.value}, becomes ${s.becomes} if born ${String(s.minutes)} minutes ${s.ifBorn}${s.ambiguous ? ' (inside the given window, so uncertain)' : ''}`,
    );
  };
  line('Lagna sign', 'Lagna', 'sign');
  line('Navamsa lagna', 'Lagna', 'navamsa');
  line('Moon sign', 'Moon', 'sign');
  line('Moon nakshatra', 'Moon', 'nakshatra');
  if (c.warnings.length > 0) {
    out.push('', 'Warnings:');
    for (const w of c.warnings) out.push(`- ${w.text}`);
  }
  return out.join('\n');
}

export const TOOLS: readonly ToolDef[] = [
  {
    name: 'find_place',
    title: 'Find a birth place',
    description:
      'Looks up a town or city in the offline GeoNames gazetteer and returns its coordinates and time zone. Use it when a place name is ambiguous before computing a chart.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Place name, optionally with state and country, e.g. "Springfield, Illinois".',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 10,
          description: 'How many matches to return. Default 5.',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
    cost: 0,
    async run(args, deps) {
      const q = typeof args.query === 'string' ? args.query : '';
      const limit =
        typeof args.limit === 'number' ? Math.min(10, Math.max(1, Math.floor(args.limit))) : 5;
      const hits = await findPlaces(deps.places, q, limit);
      if (hits.length === 0) return text(`No place matched "${q}".`);
      const lines = hits.map(
        (h, i) =>
          `${String(i + 1)}. ${h.label} (${h.country}): ${h.lat.toFixed(4)}, ${h.lon.toFixed(4)}, ${h.tz}`,
      );
      return text(lines.join('\n'));
    },
  },
  {
    name: 'birth_chart',
    title: 'Compute a Vedic birth chart',
    description:
      'Computes a sidereal (Lahiri) birth chart with the Swiss Ephemeris: lagna, the nine grahas with sign, degree, house, nakshatra, navamsa and dignity, house lords, panchang and avakhada at birth, and the Vimshottari dasha periods running on a date. Use it whenever someone asks about their kundli, janam kundali or horoscope and gives birth details, instead of estimating positions yourself.' +
      PRIVACY,
    inputSchema: BIRTH_SCHEMA,
    annotations: READ_ONLY,
    cost: 1,
    async run(args, deps) {
      const mode = traceMode(args);
      const { facts, birth } = await chartFor(args, deps);
      const c = chartTrace(facts);
      const trace =
        mode === 'none'
          ? undefined
          : {
              ...c,
              // c.conventions already names the ayanamsa and nodes; add only defaults and note.
              conventions: { ...c.conventions, ...conventionsFlags(facts) },
              sensitivity:
                mode === 'full'
                  ? c.sensitivity
                  : c.sensitivity.filter(
                      (x) => x.fragile || x.point === 'Lagna' || x.point === 'Moon',
                    ),
            };
      return traced(`${chartText(facts, header(birth, facts))}\n\n${birthChecks(c)}`, trace);
    },
  },
  {
    name: 'chart_reading',
    title: 'Read a birth chart by topic',
    description:
      'Classical readings from the birth chart, weighed by rules from BPHS and Brihat Jataka with the verse cited for each finding, and the dasha periods that bring each theme forward. Start with topic "overview", then ask for one topic at a time. The reply ends with a reasoning trace: the decision-table row behind the verdict, the findings that decided it (rule, planet, house, verse), those outranked or overridden by an exception, and the periods with their reasons; base your answer on it rather than on your own reading of the chart.' +
      PRIVACY,
    inputSchema: {
      ...BIRTH_SCHEMA,
      properties: {
        ...BIRTH_SCHEMA.properties,
        topic: {
          type: 'string',
          enum: Object.keys(TOPICS),
          description: 'Which reading. "overview" gives each topic\'s headline and summary.',
        },
      },
      required: ['date', 'topic'],
    },
    annotations: READ_ONLY,
    cost: 2,
    async run(args, deps) {
      const topic = args.topic as Topic | undefined;
      if (topic === undefined || !(topic in TOPICS)) {
        throw new ToolInputError(`topic must be one of ${Object.keys(TOPICS).join(', ')}`);
      }
      const mode = traceMode(args);
      const { facts, birth } = await chartFor(args, deps);
      const r = buildReport(facts, NORTH_INDIAN_V1, 'en', {
        asOf: birth.asOfDate as BirthInput['asOf'],
        asOfIsToday: birth.asOfDate === todayIn(birth.input.place.tz, deps.now?.()),
        ...(birth.input.gender !== undefined ? { gender: birth.input.gender } : {}),
        zone: birth.input.place.tz,
      });
      if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
      const { preamble, sections } = reportSections(renderReportText(r.value));
      const reviewed = r.value.domains.every((d) => d.summary.status === 'reviewed');
      // The site's review banner stays on the site; the trace says the same thing as data.
      const pre = preamble
        .split('\n')
        .filter((l) => !l.startsWith('Draft: not yet reviewed'))
        .join('\n')
        .trim();
      const read = birth.notes.length > 0 ? `Input read as: ${birth.notes.join('; ')}.\n` : '';
      const intro = `${pre ? `${pre}\n` : ''}Chart for ${birth.input.localDate} at ${birth.placeLabel}, read on ${asOfLabel(birth, facts)}.\n${read}${conventionLine(facts)}\n`;
      const rt = readingTrace(facts, topic, birth.asOfDate, mode);
      const trace = rt && {
        conventionsUsed: conventionsTrace(facts.provenance),
        reading: {
          basis: 'classical texts',
          kind: 'tendencies, not certainties',
          reviewed,
        },
        ...rt,
      };
      if (topic === 'overview') return traced(intro + overview(sections), trace);
      const want = TOPICS[topic];
      const hit = sections.filter((s) => s.heading.startsWith(want));
      if (hit.length === 0) return traced(`${intro}This chart has no "${topic}" reading.`, trace);
      return traced(intro + hit.map((s) => `## ${s.heading}\n${s.body}`).join('\n\n'), trace);
    },
  },
  {
    name: 'yogas',
    title: 'Find yogas in a birth chart',
    description:
      'Lists the classical yogas (planetary combinations) present in a birth chart, such as the five great-person yogas, Gajakesari, raja and dhana yogas, with the grahas and houses that form each and its source.' +
      PRIVACY,
    inputSchema: BIRTH_SCHEMA,
    annotations: READ_ONLY,
    cost: 1,
    async run(args, deps) {
      const mode = traceMode(args);
      const { facts } = await chartFor(args, deps);
      const r = yogaReport(facts);
      if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
      const line = (y: (typeof r.value.found)[number]): string =>
        `- ${y.name} (${y.sanskrit}), ${y.tradition}: ${y.grahas.join(', ')} via ${y.via.join(', ')}. ${y.meaning} [${y.source.text} ${y.source.locator}]`;
      const note = conventionsNote(facts);
      const out = [
        '# Yogas present',
        ...(note === undefined ? [] : [note]),
        ...r.value.found.map(line),
      ];
      if (r.value.timeDependent.length > 0) {
        out.push(
          '',
          'Present for only part of the possible birth-time range:',
          ...r.value.timeDependent.map(line),
        );
      }
      out.push('', `${String(r.value.checked.length)} yogas were checked in all.`);
      return traced(
        out.join('\n'),
        mode === 'none'
          ? undefined
          : { conventions: conventionsTrace(facts.provenance), yogas: yogasTrace(r.value, mode) },
      );
    },
  },
  {
    name: 'transits',
    title: 'Transits over a birth chart',
    description:
      'Gochar: where each graha transits relative to the natal Moon and lagna over the two years from as_of (today by default), sign changes, retrograde stations, and Saturn periods such as Sade Sati, Kantaka and Ashtama Shani, past and present.' +
      PRIVACY,
    inputSchema: BIRTH_ONLY_SCHEMA,
    annotations: READ_ONLY,
    cost: 2,
    async run(args, deps) {
      const { facts, birth } = await chartFor(args, deps);
      const api = await deps.api();
      // Two years from the start of as_of in the birth place's zone (from the birth moment
      // for a birth on or after as_of), so the window never opens before the date asked about.
      const z = birth.input.place.tz;
      const off = facts.resolved.offsetSec;
      const start = localMidnightUtc(birth.asOfDate, z, off);
      const born = facts.resolved.window[1];
      const fromUtc = birth.readAtBirth === true && born > start ? born : start;
      const toUtc = localMidnightUtc(addYears(birth.asOfDate, 2), z, off);
      const t = await api.transits(birth.input, facts, {
        fromUtc: fromUtc as TransitWindow['fromUtc'],
        toUtc: toUtc as TransitWindow['toUtc'],
      });
      if (!t.ok) throw new Error(t.diagnostics.map((d) => d.message).join('; '));
      const note = conventionsNote(facts);
      const body = transitsText(t.value, {
        asOf: `${birth.asOfDate} (${zoneLabel(z, off)})`,
        tz: z,
        offsetSec: off,
      });
      // The note goes under the heading, where the other tools put it. transits has no trace
      // argument: its trace holds only the conventions used.
      const [heading, ...rest] = body.split('\n');
      return traced(note === undefined ? body : [heading, note, ...rest].join('\n'), {
        conventions: conventionsTrace(facts.provenance),
      });
    },
  },
  {
    name: 'match_charts',
    title: 'Match two charts (Ashtakoota)',
    description:
      "Ashtakoota (guna milan) marriage matching from two people's birth details: the eight kootas with scores out of 36, Nadi and Bhakoot dosha, and the classical exceptions that cancel a dosha." +
      PRIVACY,
    inputSchema: {
      type: 'object',
      properties: {
        groom: {
          ...BIRTH_ONLY_SCHEMA,
          description: 'Birth details of the groom (or first partner).',
        },
        bride: {
          ...BIRTH_ONLY_SCHEMA,
          description: 'Birth details of the bride (or second partner).',
        },
        node: {
          ...BIRTH_PROPERTIES.node,
          description:
            'Node for both partners: mean (default) or true. Give it here rather than for each partner.',
        },
        ayanamsa: {
          ...BIRTH_PROPERTIES.ayanamsa,
          description:
            'Ayanamsa for both partners: lahiri (default), raman, krishnamurti or yukteshwar. Give it here rather than for each partner.',
        },
        ...TRACE_PROPERTY,
      },
      required: ['groom', 'bride'],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
    cost: 2,
    async run(args, deps) {
      const g = args.groom;
      const b = args.bride;
      if (typeof g !== 'object' || g === null || typeof b !== 'object' || b === null) {
        throw new ToolInputError('groom and bride must each be an object of birth details');
      }
      // One ayanamsa and one node for the whole match: Moon nakshatras from two zodiacs, or
      // from the mean and the true node, are not comparable.
      const conventions = matchConventions(args, g, b);
      const [gc, bc] = await Promise.all([
        chartFor({ ...(g as Record<string, unknown>), ...conventions }, deps),
        chartFor({ ...(b as Record<string, unknown>), ...conventions }, deps),
      ]);
      const mode = traceMode(args);
      const pairs = matchFromFacts(gc.facts, bc.facts, NORTH_INDIAN_V1);
      const note = conventionsNote(gc.facts, bc.facts);
      const out: string[] = ['# Ashtakoota matching', ...(note === undefined ? [] : [note])];
      if (pairs.length > 1)
        out.push('The result depends on the exact birth times; each possibility is shown.');
      for (const p of pairs) {
        const m = p.result;
        out.push(
          '',
          `Groom: Moon in ${m.groom.sign}, ${m.groom.nakshatra}. Bride: Moon in ${m.bride.sign}, ${m.bride.nakshatra}.`,
        );
        out.push(`Total: ${String(m.total)} of ${String(m.max)}.`);
        for (const k of m.kootas) {
          const ex =
            k.exceptions.length > 0
              ? ` Dosha cancelled: ${k.exceptions.map((e) => `${e.condition} (${e.source.text} ${e.source.locator})`).join('; ')}.`
              : '';
          out.push(
            `- ${k.koota}: ${String(k.score)}/${String(k.max)}. ${k.detail}${k.dosha ? ' Dosha present.' : ''}${ex}`,
          );
        }
        out.push(
          `Nadi dosha: ${m.nadiDosha ? 'yes' : 'no'}. Bhakoot dosha: ${m.bhakootDosha ? 'yes' : 'no'}.`,
        );
      }
      out.push(
        '',
        'Guna milan is one traditional check among many and says nothing certain about a marriage.',
      );
      const trace =
        mode === 'none'
          ? undefined
          : {
              conventions: conventionsTrace(gc.facts.provenance),
              matches: pairs.map((p) => ({
                groomMoon: `${p.result.groom.sign}, ${p.result.groom.nakshatra}`,
                brideMoon: `${p.result.bride.sign}, ${p.result.bride.nakshatra}`,
                total: p.result.total,
                max: p.result.max,
                kootas: p.result.kootas.map((k) => ({
                  koota: k.koota,
                  score: k.score,
                  max: k.max,
                  ...(k.dosha ? { dosha: true } : {}),
                  ...(k.exceptions.length > 0
                    ? {
                        cancelledBy: k.exceptions.map(
                          (e) => `${e.condition} (${e.source.text} ${e.source.locator})`,
                        ),
                      }
                    : {}),
                })),
                nadiDosha: p.result.nadiDosha,
                bhakootDosha: p.result.bhakootDosha,
              })),
              mangalDosha: { groom: mangalTrace(gc.facts), bride: mangalTrace(bc.facts) },
            };
      return traced(out.join('\n'), trace);
    },
  },
];

/**
 * The ayanamsa and node for a match: the top-level choice, or one given for a partner. Two
 * different choices anywhere in the call are refused.
 */
function matchConventions(
  args: Readonly<Record<string, unknown>>,
  groom: object,
  bride: object,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of ['ayanamsa', 'node'] as const) {
    const given = [
      ['the match', args[key]],
      ['the groom', (groom as Record<string, unknown>)[key]],
      ['the bride', (bride as Record<string, unknown>)[key]],
    ].filter((e): e is [string, string] => typeof e[1] === 'string' && e[1] !== '');
    const values = [...new Set(given.map((e) => e[1]))];
    if (values.length > 1) {
      throw new ToolInputError(
        `match_charts takes one ${key} for both partners, but got ${given.map(([who, v]) => `${key} ${v} for ${who}`).join(' and ')}. Moon positions from two conventions are not comparable; pass one ${key} for the whole match.`,
      );
    }
    if (values.length === 1) out[key] = values[0];
  }
  return out;
}

/** Runs a tool by name; input problems come back as tool errors the model can act on. */
export async function callTool(
  name: string,
  args: Readonly<Record<string, unknown>>,
  deps: ToolDeps,
): Promise<ToolResult> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return errorResult(`Unknown tool ${name}`);
  try {
    return await tool.run(args, deps);
  } catch (e) {
    if (e instanceof ToolInputError) return errorResult(e.message);
    throw e;
  }
}

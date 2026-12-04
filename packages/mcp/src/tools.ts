/**
 * The MCP tools. Each one is read-only and stateless: the birth details come in with the call,
 * the engine runs, text goes back, nothing is kept.
 */
import type { PlaceSearch } from '@jyotir/places';
import {
  buildReport,
  matchFromFacts,
  NORTH_INDIAN_V1,
  yogaReport,
  type FullFacts,
  type JyotishWorkerApi,
} from '@jyotir/predict/src/api';
import { renderReportText } from '@jyotir/predict/src/report/render-text';
import {
  AS_OF_PROPERTY,
  BIRTH_PROPERTIES,
  findPlaces,
  resolveBirth,
  ToolInputError,
  type ResolvedBirth,
} from './birth.js';
import { chartData, chartText, transitsText } from './format.js';

export interface ToolDeps {
  readonly api: () => Promise<JyotishWorkerApi>;
  readonly places: PlaceSearch;
  readonly now?: () => Date;
}

export interface ToolResult {
  readonly content: readonly { type: 'text'; text: string }[];
  readonly structuredContent?: Record<string, unknown>;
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

const text = (t: string, structured?: Record<string, unknown>): ToolResult => ({
  content: [{ type: 'text', text: t }],
  ...(structured ? { structuredContent: structured } : {}),
});

export const errorResult = (t: string): ToolResult => ({
  content: [{ type: 'text', text: t }],
  isError: true,
});

const BIRTH_SCHEMA = {
  type: 'object',
  properties: { ...BIRTH_PROPERTIES, ...AS_OF_PROPERTY },
  required: ['date'],
  additionalProperties: false,
} as const;

const PRIVACY =
  ' Birth details are used for this call only and are not stored by the Jyotir server.';

async function chartFor(
  args: Readonly<Record<string, unknown>>,
  deps: ToolDeps,
): Promise<{ facts: FullFacts; birth: ResolvedBirth }> {
  const birth = await resolveBirth(args, deps.places, deps.now?.());
  const api = await deps.api();
  const r = await api.facts(birth.input);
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

const header = (b: ResolvedBirth): Parameters<typeof chartText>[1] => ({
  placeLabel: b.placeLabel,
  alternatives: b.alternatives,
  date: b.input.localDate,
  time:
    b.input.timeAccuracy === 'unknown'
      ? 'time unknown'
      : b.input.timeAccuracy === 'window'
        ? `${b.input.localTime} ± ${String(b.input.plusMinusMin)} min`
        : b.input.localTime,
  asOf: b.input.asOf,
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

/** Overview: each section's headline and its "What this means for you" paragraph only. */
function overview(sections: { heading: string; body: string }[]): string {
  const out: string[] = [];
  for (const s of sections) {
    if (s.heading.startsWith('Your placements')) continue;
    const firstPara = s.body.split('\n\n')[0] ?? '';
    out.push(`## ${s.heading}`, firstPara, '');
  }
  out.push(
    'Where a summary mentions dates, they come with that topic: call chart_reading with the topic for its periods and the classical reasons behind each finding.',
  );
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
      return text(lines.join('\n'), { places: hits });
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
      const { facts, birth } = await chartFor(args, deps);
      return text(chartText(facts, header(birth)), chartData(facts));
    },
  },
  {
    name: 'chart_reading',
    title: 'Read a birth chart by topic',
    description:
      'Classical readings from the birth chart, weighed by rules from BPHS and Brihat Jataka with the verse cited for each finding, and the dasha periods that bring each theme forward. Start with topic "overview", then ask for one topic at a time.' +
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
      const { facts, birth } = await chartFor(args, deps);
      const r = buildReport(facts, NORTH_INDIAN_V1, 'en', {
        asOf: birth.input.asOf,
        asOfIsToday: birth.input.asOf === (deps.now?.() ?? new Date()).toISOString().slice(0, 10),
        ...(birth.input.gender !== undefined ? { gender: birth.input.gender } : {}),
        zone: birth.input.place.tz,
      });
      if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
      const { preamble, sections } = reportSections(renderReportText(r.value));
      const intro = `${preamble ? `${preamble}\n` : ''}Chart for ${birth.input.localDate} at ${birth.placeLabel}, read on ${birth.input.asOf}.\n\n`;
      if (topic === 'overview') return text(intro + overview(sections));
      const want = TOPICS[topic];
      const hit = sections.filter((s) => s.heading.startsWith(want));
      if (hit.length === 0) return text(`${intro}This chart has no "${topic}" reading.`);
      return text(intro + hit.map((s) => `## ${s.heading}\n${s.body}`).join('\n\n'));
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
      const { facts } = await chartFor(args, deps);
      const r = yogaReport(facts);
      if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
      const line = (y: (typeof r.value.found)[number]): string =>
        `- ${y.name} (${y.sanskrit}), ${y.tradition}: ${y.grahas.join(', ')} via ${y.via.join(', ')}. ${y.meaning} [${y.source.text} ${y.source.locator}]`;
      const out = ['# Yogas present', ...r.value.found.map(line)];
      if (r.value.timeDependent.length > 0) {
        out.push(
          '',
          'Present for only part of the possible birth-time range:',
          ...r.value.timeDependent.map(line),
        );
      }
      out.push('', `${String(r.value.checked.length)} yogas were checked in all.`);
      return text(out.join('\n'));
    },
  },
  {
    name: 'transits',
    title: 'Transits over a birth chart',
    description:
      'Gochar: where each graha transits relative to the natal Moon and lagna over a two-year window, sign changes, retrograde stations, and Saturn periods such as Sade Sati, Kantaka and Ashtama Shani, past and present.' +
      PRIVACY,
    inputSchema: BIRTH_SCHEMA,
    annotations: READ_ONLY,
    cost: 2,
    async run(args, deps) {
      const { facts, birth } = await chartFor(args, deps);
      const api = await deps.api();
      const t = await api.transits(birth.input, facts);
      if (!t.ok) throw new Error(t.diagnostics.map((d) => d.message).join('; '));
      return text(transitsText(t.value, birth.input.asOf));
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
        groom: { ...BIRTH_SCHEMA, description: 'Birth details of the groom (or first partner).' },
        bride: { ...BIRTH_SCHEMA, description: 'Birth details of the bride (or second partner).' },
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
      const [gc, bc] = await Promise.all([
        chartFor(g as Record<string, unknown>, deps),
        chartFor(b as Record<string, unknown>, deps),
      ]);
      const pairs = matchFromFacts(gc.facts, bc.facts, NORTH_INDIAN_V1);
      const out: string[] = ['# Ashtakoota matching'];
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
      return text(out.join('\n'));
    },
  },
];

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

/**
 * The chart behind a domain's verdict, said where the reader sees it (2026-12, site readings).
 *
 * `grounds`: one "In your chart:" line under the headline that names the placements the verdict
 * rests on: the lord of each domain house and where it sits, with its dignity; the grahas in the
 * house; a karaka in a strong or weak sign; and the classical yogas that bear on the domain, each
 * with the grahas and houses that form it and its verse.
 *
 * `driver`: one "Period now:" line naming the mahadasha and antardasha running at asOf, how each
 * ruler is tied to the domain (rules or occupies a domain house, is its karaka, forms one of its
 * yogas) and, where the domain has period lines, how the period reads for it.
 *
 * Both are facts read off the chart (FactsView, the yoga report, the dasha), never a new rule: the
 * verdict and its findings are unchanged. Unlike "What this means for you" they name planets and
 * houses (STYLE.md section 6.5), because a reading the reader can check against the chart is the
 * point of them.
 */
import type { Graha, HouseNumber, Period } from '@jyotir/engine';
import type { DomainSpec } from '../domain/spec.js';
import type { TimingReading } from '../timing/period-lines.js';
import type { FactsView } from '../types.js';
import { yogaDefinition } from '../yogas/catalog.js';
import type { YogaFinding, YogaGroup, YogaId } from '../yogas/types.js';
import type { Catalog, Text } from './content.js';
import { render } from './content.js';

type Domain = DomainSpec['domain'];

/** "1st", "2nd", "10th". */
export function nth(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${String(n)}th`;
  const suffix = ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${String(n)}${n % 10 > 3 ? 'th' : suffix}`;
}

/** "the Sun", "the Moon", "Mars". */
const name = (g: Graha): string => (g === 'Sun' || g === 'Moon' ? `the ${g}` : g);
const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function listOf(items: readonly string[], and = 'and'): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1] ?? ''}`;
}

/**
 * A house never named for a domain: the 8th under health (decision-tables.md section 8; the
 * health text speaks of no 8th house, death or longevity).
 */
const hidden = (domain: Domain, h: HouseNumber): boolean => domain === 'health' && h === 8;

/** Dignities worth naming beside a graha: the strong and the weak, not the plain middle. */
const NOTABLE = new Set(['exalted', 'moolatrikona', 'own', 'enemy', 'debilitated']);

/**
 * The yoga groups (and single yogas) read for each domain. A yoga built on house lords also
 * counts for a domain when one of its lagna-frame houses is that domain's house.
 */
const YOGA_GROUPS: Readonly<Record<Domain, readonly YogaGroup[]>> = {
  personality: ['pancha-mahapurusha', 'gajakesari', 'surya', 'neecha-bhanga', 'pravrajya'],
  career: ['raja', 'raja-extended', 'adhi', 'pancha-mahapurusha', 'gajakesari', 'viparita-raja'],
  wealth: ['dhana', 'chandra', 'daridra'],
  health: [],
  education: [],
  marriage: [],
  children: [],
};
const YOGA_IDS: Readonly<Record<Domain, readonly YogaId[]>> = {
  personality: [],
  career: ['yogakaraka', 'node-yogakaraka'],
  wealth: [],
  health: [],
  education: [],
  marriage: [],
  children: [],
};
/** Yogas named under a domain, at most. */
const YOGAS_MAX = 3;
/** A yoga spread over more grahas than this (most nabhasa yogas) is not named here. */
const YOGA_GRAHAS_MAX = 3;

/** The yogas of a chart that bear on a domain, strongest claim first. */
export function domainYogas(
  spec: Pick<DomainSpec, 'domain' | 'houses'>,
  found: readonly YogaFinding[],
  view: FactsView,
): YogaFinding[] {
  const groups = YOGA_GROUPS[spec.domain];
  const ids = YOGA_IDS[spec.domain];
  // an exchange that takes in a domain house, or a yogakaraka that rules one
  const byHouse = (f: YogaFinding): boolean =>
    (f.group === 'parivartana' &&
      f.grahas.some((g) => {
        const h = view.houseOf('lagna', g);
        return h !== undefined && spec.houses.includes(h);
      })) ||
    (f.id === 'yogakaraka' &&
      f.grahas.some((g) => spec.houses.some((h) => view.houseLord('lagna', h) === g)));
  const fits = found.filter(
    (f) =>
      f.grahas.length > 0 &&
      !f.grahas.some((g) => {
        const h = view.houseOf('lagna', g);
        return h !== undefined && hidden(spec.domain, h);
      }) &&
      f.grahas.length <= YOGA_GRAHAS_MAX &&
      (groups.includes(f.group) || ids.includes(f.id) || byHouse(f)),
  );
  // classical before popular, a combination common to many charts last; within each, the
  // catalog order the report already uses
  const rank = (f: YogaFinding): number =>
    (f.tradition === 'classical' ? 0 : 1) + (yogaDefinition(f.id).common ? 2 : 0);
  // one yoga found for several grahas ("Raja yoga" for Jupiter, then for Mercury) is named once
  const byId = new Map<YogaId, YogaFinding>();
  for (const f of fits) {
    const seen = byId.get(f.id);
    if (!seen) byId.set(f.id, f);
    else {
      const grahas = [...seen.grahas];
      const houses = [...seen.houses];
      f.grahas.forEach((g, i) => {
        if (grahas.includes(g)) return;
        grahas.push(g);
        houses.push(f.houses[i] ?? 1);
      });
      byId.set(f.id, { ...seen, grahas, houses });
    }
  }
  return [...byId.values()].sort((a, b) => rank(a) - rank(b)).slice(0, YOGAS_MAX);
}

/** "Gajakesari yoga: the Moon in your 10th and Jupiter in your 1st (Phaladipika ch. 6)". */
export function yogaClause(cat: Catalog, f: YogaFinding, view: FactsView): string {
  const where = f.grahas.map((g, i) => {
    const h = view.houseOf('lagna', g);
    // without the lagna, the house the yoga counts from its own frame
    return h !== undefined
      ? `${name(g)} in your ${nth(h)}`
      : `${name(g)} in the ${nth(f.houses[i] ?? 1)} from the ${f.frame === 'sun' ? 'Sun' : 'Moon'}`;
  });
  return render(cat, 'label.grounds.yoga', {
    name: f.name,
    where: listOf(where),
    // "ch. 38 (sūrya yogas)" -> "ch. 38": the bracket would nest inside the clause's own
    source: `${f.source.text} ${f.source.locator.replace(/\s*\(.*\)$/, '')}`,
    popular: f.tradition === 'popular' ? 'yes' : 'no',
  }).text;
}

function dignityOf(view: FactsView, g: Graha): string {
  const d = view.planet(g).dignity;
  return NOTABLE.has(d) ? d : 'none';
}

/**
 * The placement clauses of one domain house: its lord and where it sits, then any other grahas
 * in it. Undefined without the lagna.
 */
function houseClauses(
  cat: Catalog,
  domain: Domain,
  view: FactsView,
  hs: readonly HouseNumber[],
): string[] {
  const [h] = hs;
  const lord = h === undefined ? undefined : view.houseLord('lagna', h);
  if (h === undefined || !lord) return [];
  const out: string[] = [];
  const at = view.houseOf('lagna', lord);
  const topic = (x: HouseNumber): string =>
    render(cat, 'label.grounds.house', { domain, houseKey: `h${String(x)}` }).text;
  out.push(
    render(cat, 'label.grounds.lord', {
      Lord: name(lord),
      house: listOf(hs.map(nth)),
      count: hs.length,
      topic: listOf(hs.map(topic)),
      same: at === undefined || hidden(domain, at) ? 'hidden' : hs.includes(at) ? 'yes' : 'no',
      at: at !== undefined ? nth(at) : '',
      dignity: dignityOf(view, lord),
    }).text,
  );
  for (const x of hs) {
    const others = (view.occupants('lagna', x) ?? []).filter((g) => g !== lord);
    if (others.length === 0) continue;
    out.push(
      render(cat, 'label.grounds.occupants', {
        grahas: listOf(
          others.map(
            (g) =>
              render(cat, 'label.grounds.graha', { graha: name(g), dignity: dignityOf(view, g) })
                .text,
          ),
        ),
        count: others.length,
        house: nth(x),
      }).text,
    );
  }
  return out;
}

/** Domain houses grouped by lord, in domain order: [[4, 5]] when one graha rules both. */
function lordGroups(view: FactsView, houses: readonly HouseNumber[]): HouseNumber[][] {
  const by = new Map<string, HouseNumber[]>();
  for (const h of houses) {
    const k = view.houseLord('lagna', h) ?? `h${String(h)}`;
    by.set(k, [...(by.get(k) ?? []), h]);
  }
  return [...by.values()].map((hs) => [...hs].sort((a, b) => a - b));
}

/** A karaka in a notable sign, unless a house clause already named it. */
function karakaClauses(
  cat: Catalog,
  spec: Pick<DomainSpec, 'domain' | 'karakas'>,
  view: FactsView,
  named: ReadonlySet<Graha>,
): string[] {
  return spec.karakas.flatMap((k) => {
    const dignity = dignityOf(view, k);
    if (named.has(k) || dignity === 'none') return [];
    const h = view.houseOf('lagna', k);
    return [
      render(cat, 'label.grounds.karaka', {
        Karaka: name(k),
        karakaKey: k.toLowerCase(),
        domain: spec.domain,
        dignity,
        placed: h !== undefined && !hidden(spec.domain, h) ? 'yes' : 'no',
        house: h !== undefined ? nth(h) : '',
      }).text,
    ];
  });
}

/** Grahas a clause list names, so a karaka is not named twice. */
function namedIn(view: FactsView, houses: readonly HouseNumber[]): Set<Graha> {
  const s = new Set<Graha>();
  for (const h of houses) {
    const l = view.houseLord('lagna', h);
    if (l) s.add(l);
    for (const g of view.occupants('lagna', h) ?? []) s.add(g);
  }
  return s;
}

/** The "In your chart:" line of a domain; undefined when the chart gives nothing to name. */
export function domainGrounds(
  cat: Catalog,
  spec: Pick<DomainSpec, 'domain' | 'houses' | 'karakas'>,
  view: FactsView,
  found: readonly YogaFinding[],
): Text | undefined {
  const lagna = view.lagnaSign() !== undefined;
  const items = [
    ...(lagna
      ? lordGroups(view, spec.houses).flatMap((hs) => houseClauses(cat, spec.domain, view, hs))
      : []),
    ...karakaClauses(cat, spec, view, lagna ? namedIn(view, spec.houses) : new Set()),
    ...domainYogas(spec, found, view).map((f) => yogaClause(cat, f, view)),
  ];
  if (items.length === 0) return undefined;
  return render(cat, 'label.grounds', { items: capitalise(items.join('; ')) });
}

/** How a period ruler is tied to a domain, in the order: rules, sits in, karaka, yoga. */
function ties(
  cat: Catalog,
  spec: Pick<DomainSpec, 'domain' | 'houses' | 'karakas'>,
  view: FactsView,
  yogas: readonly YogaFinding[],
  g: Graha,
): string[] {
  const out: string[] = [];
  if (view.lagnaSign() !== undefined) {
    const rules = spec.houses.filter((h) => view.houseLord('lagna', h) === g);
    if (rules.length > 0) out.push(`rules your ${listOf(rules.map(nth))}`);
    const at = view.houseOf('lagna', g);
    if (at !== undefined && spec.houses.includes(at)) out.push(`sits in your ${nth(at)}`);
  }
  if (spec.karakas.includes(g))
    out.push(
      render(cat, 'label.grounds.karakaRole', { domain: spec.domain, karakaKey: g.toLowerCase() })
        .text,
    );
  const yoga = yogas.find((f) => f.grahas.includes(g));
  if (yoga) out.push(`forms ${yoga.name}`);
  return out;
}

/** The "Period now:" line of a domain; undefined when no period runs at asOf. */
export function domainDriver(
  cat: Catalog,
  spec: Pick<DomainSpec, 'domain' | 'houses' | 'karakas'>,
  view: FactsView,
  found: readonly YogaFinding[],
  running: { readonly md: Period; readonly ad: Period } | undefined,
  until: (p: Period) => string,
  reading?: TimingReading['direction'],
): Text | undefined {
  if (!running) return undefined;
  const { md, ad } = running;
  const yogas = domainYogas(spec, found, view);
  const said = [ad.lord, ...(md.lord === ad.lord ? [] : [md.lord])].flatMap((g) => {
    const t = ties(cat, spec, view, yogas, g);
    return t.length > 0 ? [`${name(g)} ${listOf(t)}`] : [];
  });
  const joined = said.join('; ');
  return render(cat, 'label.driver', {
    md: md.lord,
    ad: ad.lord,
    mdUntil: until(md),
    adUntil: until(ad),
    ties: capitalise(joined),
    tied: said.length > 0 ? 'yes' : 'no',
    domain: spec.domain,
    reading: reading ?? 'none',
  });
}

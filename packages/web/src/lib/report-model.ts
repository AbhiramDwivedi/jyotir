/**
 * Pure view-model functions over FullFacts: what the report components display.
 * No React here, so they are unit-tested directly.
 */
import {
  GRAHAS,
  NAKSHATRAS,
  nakshatraLord,
  SIGNS,
  type BoundaryEvent,
  type BoundaryKind,
  type Diagnostic,
  type FullFacts,
  type Graha,
  type Period,
  type SignIndex,
  type TimeSegment,
  type CoreVargaId,
} from '@jyotir/predict/src/api';

export const SIGN_ABBR = [
  'Ari',
  'Tau',
  'Gem',
  'Can',
  'Leo',
  'Vir',
  'Lib',
  'Sco',
  'Sag',
  'Cap',
  'Aqu',
  'Pis',
] as const;

export const PLANET_ABBR: Readonly<Record<Graha, string>> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

export const signName = (s: SignIndex): string => SIGNS[s];
export const nakshatraName = (i: number): string => NAKSHATRAS[i] ?? `#${String(i)}`;
export const isNode = (g: Graha): boolean => g === 'Rahu' || g === 'Ketu';

// ------------------------------------------------------------------ time and numbers

const ms = (iso: string): number => Date.parse(iso);

/** The segment holding a UTC instant (the last one for the window end). */
export function segmentAt<T>(segs: readonly TimeSegment<T>[], isoUtc: string): TimeSegment<T> {
  const t = ms(isoUtc);
  const first = segs[0];
  if (first === undefined) throw new Error('empty Segmented');
  for (const s of segs) if (t >= ms(s.fromUtc) && t < ms(s.toUtc)) return s;
  return t < ms(first.fromUtc) ? first : (segs[segs.length - 1] ?? first);
}

/**
 * The instant the report shows by default: the stated birth time for an exact or +- time;
 * for an unknown time the window midpoint (never used as a birth time, only to pick which
 * segment the charts draw; the uncertainty panel lists every segment).
 */
export function displayInstant(f: FullFacts): string {
  if (f.lagnaFrame !== undefined) return f.resolved.utc;
  const [a, b] = f.uncertainty.window;
  return new Date((ms(a) + ms(b)) / 2).toISOString();
}

/** 12.5 -> "12°30′". */
export function fmtDeg(deg: number): string {
  const totalMin = Math.floor(deg * 60 + 1e-9);
  const d = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(d)}°${String(m).padStart(2, '0')}′`;
}

/** Seconds east of UTC -> "+05:30" or "+05:21:10". */
export function fmtOffset(sec: number): string {
  const sign = sec < 0 ? '-' : '+';
  const a = Math.abs(sec);
  const h = Math.floor(a / 3600);
  const m = Math.floor((a % 3600) / 60);
  const s = a % 60;
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${sign}${p(h)}:${p(m)}${s ? `:${p(s)}` : ''}`;
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** "1889-11-14" -> "14 Nov 1889". */
export function fmtDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  return `${String(Number(d))} ${MONTHS[Number(m) - 1] ?? '?'} ${y ?? ''}`;
}

/** "1889-11-14T23:28:55.779" -> "23:28" (or "23:28:55" with seconds). */
export function fmtClock(isoLocal: string, withSeconds = false): string {
  return isoLocal.slice(11, withSeconds ? 19 : 16);
}

/** A local ISO instant -> "14 Nov 1889, 23:28". */
export const fmtLocal = (isoLocal: string, withSeconds = false): string =>
  `${fmtDate(isoLocal)}, ${fmtClock(isoLocal, withSeconds)}`;

/** A UTC instant shown in a fixed local offset: "1889-11-14T23:30:00" (no zone). */
export function utcToLocalIso(isoUtc: string, offsetSec: number): string {
  return new Date(ms(isoUtc) + offsetSec * 1000).toISOString().slice(0, 19);
}

// ------------------------------------------------------------------ charts

export interface ChartModel {
  readonly varga: CoreVargaId;
  /** Absent for an unknown birth time. */
  readonly lagnaSign?: SignIndex;
  /** sign index -> labels in GRAHAS order, e.g. ["Ju", "Sa(R)"]. */
  readonly placements: Readonly<Partial<Record<SignIndex, readonly string[]>>>;
  /** The rows of the accessible table: sign -> full graha names. */
  readonly grahasBySign: Readonly<Partial<Record<SignIndex, readonly Graha[]>>>;
}

/** Chart contents at one instant (the D1 labels carry (R); D9/D10 labels do not, as in view.py). */
export function chartModel(f: FullFacts, varga: CoreVargaId, atUtc: string): ChartModel {
  const vseg = f.vargas[varga];
  const v = vseg === undefined ? undefined : segmentAt(vseg, atUtc).value;
  const placements: Partial<Record<SignIndex, string[]>> = {};
  const grahasBySign: Partial<Record<SignIndex, Graha[]>> = {};
  for (const g of GRAHAS) {
    const p = segmentAt(f.planets[g], atUtc).value;
    const sign = varga === 'D1' ? p.sign : v?.signs[g];
    if (sign === undefined) continue;
    const label = PLANET_ABBR[g] + (varga === 'D1' && p.retro && !isNode(g) ? '(R)' : '');
    (placements[sign] ??= []).push(label);
    (grahasBySign[sign] ??= []).push(g);
  }
  let lagnaSign: SignIndex | undefined = v?.lagnaSign;
  if (varga === 'D1' && f.lagnaFrame !== undefined)
    lagnaSign = segmentAt(f.lagnaFrame, atUtc).value.lagna.sign;
  return { varga, ...(lagnaSign !== undefined ? { lagnaSign } : {}), placements, grahasBySign };
}

// ------------------------------------------------------------------ planet table

export interface PlanetRow {
  readonly graha: Graha;
  readonly sign: string;
  readonly degree: string;
  readonly nakshatra: string; // "Pushya-2"
  readonly nakshatraLord: Graha;
  readonly dignity: string;
  readonly retro: boolean;
  readonly combust: boolean;
  readonly house?: number;
  /** Houses from the lagna this graha rules ("5, 8"); empty for the nodes. */
  readonly rules?: string;
}

const DIGNITY_LABEL: Readonly<Record<string, string>> = {
  exalted: 'Exalted',
  moolatrikona: 'Moolatrikona',
  own: 'Own sign',
  friend: 'Friendly',
  neutral: 'Neutral',
  enemy: 'Enemy',
  debilitated: 'Debilitated',
  none: '—',
};

export function planetRows(f: FullFacts, atUtc: string): PlanetRow[] {
  const frame = f.lagnaFrame === undefined ? undefined : segmentAt(f.lagnaFrame, atUtc).value;
  return GRAHAS.map((g) => {
    const p = segmentAt(f.planets[g], atUtc).value;
    const house = frame?.planetHouses[g];
    return {
      graha: g,
      sign: signName(p.sign),
      degree: fmtDeg(p.degInSign),
      nakshatra: `${nakshatraName(p.nakshatra)}-${String(p.pada)}`,
      nakshatraLord: nakshatraLord(p.nakshatra),
      dignity: DIGNITY_LABEL[p.dignity.state] ?? p.dignity.state,
      retro: p.retro,
      combust: p.combust,
      ...(house !== undefined ? { house } : {}),
      ...(frame !== undefined ? { rules: frame.lordship[g].join(', ') } : {}),
    };
  });
}

export interface LagnaRow {
  readonly sign: string;
  readonly degree: string;
  readonly nakshatra: string;
}

export function lagnaRow(f: FullFacts, atUtc: string): LagnaRow | undefined {
  if (f.lagnaFrame === undefined) return undefined;
  const l = segmentAt(f.lagnaFrame, atUtc).value.lagna;
  return {
    sign: signName(l.sign),
    degree: fmtDeg(l.degInSign),
    nakshatra: `${nakshatraName(l.nakshatra)}-${String(l.pada)}`,
  };
}

// ------------------------------------------------------------------ dasha

export interface MahaDasha {
  readonly md: Period;
  readonly antardashas: readonly Period[];
  /** The pratyantar periods of each antardasha, parallel to `antardashas`. */
  readonly pratyantars: readonly (readonly Period[])[];
}

/** MD list with their ADs and each AD's PDs. */
export function dashaTree(f: FullFacts, atUtc: string): MahaDasha[] {
  const periods = segmentAt(f.dasha.periods, atUtc).value;
  const out: { md: Period; antardashas: Period[]; pratyantars: Period[][] }[] = [];
  for (const p of periods) {
    const parent = out[out.length - 1];
    if (p.level === 'MD') out.push({ md: p, antardashas: [], pratyantars: [] });
    else if (p.level === 'AD') {
      if (parent && p.parentLords[0] === parent.md.lord) {
        parent.antardashas.push(p);
        parent.pratyantars.push([]);
      }
    } else parent?.pratyantars[parent.pratyantars.length - 1]?.push(p);
  }
  return out;
}

/** "14 Nov 1889" or "12 Nov 1889 – 16 Nov 1889" when the birth time is uncertain. */
export function fmtBounds(b: Period['start']): string {
  const e = b.earliest.slice(0, 10);
  const l = b.latest.slice(0, 10);
  return e === l ? fmtDate(e) : `${fmtDate(e)} – ${fmtDate(l)}`;
}

// ------------------------------------------------------------------ uncertainty

const KIND_LABEL: Readonly<Record<BoundaryKind, string>> = {
  'lagna-sign': 'Lagna',
  'moon-sign': 'Moon sign',
  'moon-nakshatra': 'Moon nakshatra',
  'moon-pada': 'Moon nakshatra pada',
  'saptamsa-sign': 'saptamsa (D7) sign',
  'navamsa-sign': 'navamsa (D9) sign',
  'dasamsa-sign': 'dasamsa (D10) sign',
  'dasha-lord': 'Dasha at birth',
  'dasha-current': 'Current dasha',
  'planet-sign': 'sign',
  'planet-nakshatra': 'nakshatra',
  retrograde: 'motion',
  combustion: 'combustion',
  dignity: 'dignity',
  tithi: 'Tithi',
  karana: 'Karana',
  yoga: 'Yoga',
  vara: 'Weekday (vara)',
  'moon-vashya': 'Moon vashya',
  'shadbala-minimum': 'Shadbala minimum',
  'varga-sign': 'divisional sign',
  'bphs-day': 'Birth-day division',
  baladi: 'Baladi avasthas',
  'chara-karaka': 'Chara karaka order',
  'dasha-other-current': 'Current dasha of another system',
};

const GRAHA_PREFIXED = new Set<BoundaryKind>([
  'saptamsa-sign',
  'navamsa-sign',
  'dasamsa-sign',
  'planet-sign',
  'planet-nakshatra',
  'retrograde',
  'combustion',
  'dignity',
  'shadbala-minimum',
  'varga-sign',
]);

/** What changed, e.g. "Lagna", "Moon navamsa (D9) sign", "Mars nakshatra". */
export function eventSubject(e: BoundaryEvent): string {
  const label = KIND_LABEL[e.kind];
  if (GRAHA_PREFIXED.has(e.kind) && e.graha !== undefined) return `${e.graha} ${label}`;
  return label;
}

/** "Lagna changes from Cancer to Leo at 23:28" (the date is added when it differs). */
export function describeEvent(e: BoundaryEvent, birthDate: string): string {
  const when = e.atLocal.slice(0, 10) === birthDate ? fmtClock(e.atLocal) : fmtLocal(e.atLocal);
  return `${eventSubject(e)} changes from ${e.from} to ${e.to} at ${when}`;
}

/**
 * Kinds summarised by a count instead of listed: the ~100 'dasha-current' events of a long
 * window, and the frequent detail changes of the twelve extra vargas (a D60 sign of the lagna
 * lasts about 2 minutes) and of the birth-day divisions (a ghati is 24 minutes).
 */
export const SUMMARISED_KINDS: ReadonlySet<BoundaryKind> = new Set<BoundaryKind>([
  'dasha-current',
  'dasha-other-current',
  'varga-sign',
  'bphs-day',
]);

/** Events worth listing (see SUMMARISED_KINDS). */
export function listedEvents(f: FullFacts): BoundaryEvent[] {
  return f.changes.filter((e) => !SUMMARISED_KINDS.has(e.kind));
}

/** How many events of `kinds` the window holds. */
export const countEvents = (f: FullFacts, kinds: readonly BoundaryKind[]): number =>
  f.changes.filter((e) => kinds.includes(e.kind)).length;

export interface LagnaSegment {
  readonly sign: string;
  readonly fromLocal: string;
  readonly toLocal: string;
}

export function lagnaSegments(f: FullFacts): LagnaSegment[] {
  if (f.lagnaFrame === undefined) return [];
  const off = f.resolved.offsetSec;
  // lagnaFrame segments also split on occupants and the lagna's pada; merge by lagna sign.
  const out: { sign: string; fromLocal: string; toLocal: string }[] = [];
  for (const s of f.lagnaFrame) {
    const sign = signName(s.value.lagna.sign);
    const last = out[out.length - 1];
    if (last?.sign === sign) last.toLocal = utcToLocalIso(s.toUtc, off);
    else
      out.push({
        sign,
        fromLocal: utcToLocalIso(s.fromUtc, off),
        toLocal: utcToLocalIso(s.toUtc, off),
      });
  }
  return out;
}

// ------------------------------------------------------------------ diagnostics

export interface Notice {
  readonly code: string;
  readonly tone: 'info' | 'warning' | 'error';
  readonly text: string;
}

/** Diagnostics a reader should see, in plain words. Routine info codes are dropped. */
export function notices(diags: readonly Diagnostic[]): Notice[] {
  const out: Notice[] = [];
  const near: Diagnostic[] = [];
  const seen = new Set<string>();
  for (const d of diags) {
    const key = `${d.code}|${d.path ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    switch (d.code) {
      case 'TZDATA_KNOWN_GAP':
        out.push({
          code: d.code,
          tone: 'warning',
          text:
            `The time-zone database may not match the local clock time used at this place and date. ` +
            `${d.message} You can set the offset by hand on the form ("UTC offset").`,
        });
        break;
      case 'LMT_USED':
        out.push({
          code: d.code,
          tone: 'info',
          text: 'Local mean time (longitude ÷ 15) was used for the birth time.',
        });
        break;
      case 'OFFSET_OVERRIDE_USED':
        out.push({ code: d.code, tone: 'info', text: 'Your UTC offset replaced the time zone.' });
        break;
      case 'TIME_UNKNOWN':
        out.push({
          code: d.code,
          tone: 'info',
          text: 'Birth time unknown: the lagna, houses and the D9/D10 lagnas are not shown, and Moon-based facts are checked across the whole day.',
        });
        break;
      case 'HIGH_LATITUDE':
      case 'DATE_OUT_OF_RANGE':
      case 'PLANET_STATIONARY':
      case 'SE_WARNING':
        out.push({ code: d.code, tone: 'warning', text: d.message });
        break;
      case 'BOUNDARY_NEAR':
        near.push(d);
        break;
      default:
        if (d.severity !== 'info') out.push({ code: d.code, tone: d.severity, text: d.message });
    }
  }
  const boundary = boundaryNotice(near);
  if (boundary !== undefined) out.push(boundary);
  return out;
}

interface NearData {
  readonly point?: string;
  readonly boundary?: string;
  readonly varga?: string;
  readonly minutes?: number;
}

/** What a BOUNDARY_NEAR diagnostic would change: "navamsa", "lagna's nakshatra", "Moon's sign". */
function nearSubject(n: NearData): string {
  if (n.varga === 'D7') return 'saptamsa';
  if (n.varga === 'D9') return 'navamsa';
  if (n.varga === 'D10') return 'dasamsa';
  const who = n.point === 'Lagna' ? "lagna's" : `${n.point ?? ''}'s`;
  return n.boundary === 'sign' ? `${who} sign` : `${who} nakshatra`;
}

const andList = (xs: readonly string[]): string =>
  xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1] ?? ''}`;

/**
 * Every BOUNDARY_NEAR diagnostic as one plain sentence, shown once: the smallest margin in
 * whole minutes (no decimals) and what would change, e.g. "…if it is off by about 3 minutes,
 * the navamsa reading changes."
 */
export function boundaryNotice(near: readonly Diagnostic[]): Notice | undefined {
  if (near.length === 0) return undefined;
  const data = near.map((d) => (d.data ?? {}) as NearData);
  const minutes = Math.max(1, Math.round(Math.min(...data.map((n) => n.minutes ?? Infinity))));
  const subjects = [...new Set(data.map(nearSubject))];
  const many = subjects.length > 1;
  return {
    code: 'BOUNDARY_NEAR',
    tone: 'warning',
    text:
      `Your birth time is close to a boundary; if it is off by about ${String(minutes)} ` +
      `minute${minutes === 1 ? '' : 's'}, the ${andList(subjects)} reading${many ? 's change' : ' changes'}.`,
  };
}

// ------------------------------------------------------------------ unknown time

/** Which position facts change during the window, per graha, e.g. ["Moon: nakshatra, dignity"]. */
export function changingPositions(f: FullFacts): string[] {
  const out: string[] = [];
  for (const g of GRAHAS) {
    const segs = f.planets[g];
    if (segs.length < 2) continue;
    const what: string[] = [];
    const differs = (k: (p: (typeof segs)[number]['value']) => string): boolean =>
      new Set(segs.map((s) => k(s.value))).size > 1;
    if (differs((p) => String(p.sign))) what.push('sign');
    if (differs((p) => `${String(p.nakshatra)}-${String(p.pada)}`)) what.push('nakshatra');
    if (differs((p) => p.dignity.state)) what.push('dignity');
    if (differs((p) => String(p.retro))) what.push('motion');
    if (differs((p) => String(p.combust))) what.push('combustion');
    if (what.length > 0) out.push(`${g}: ${what.join(', ')}`);
  }
  return out;
}

// ------------------------------------------------------------------ dasha display

/** The mahadasha (and antardasha) lords at the as-of date across the birth window, in order. */
export function currentOptions(f: FullFacts): { md: Graha[]; mdAd: string[] } {
  const md = [...new Set(f.dasha.currentAsOf.map((s) => s.value[0].lord))];
  const mdAd = [
    ...new Set(f.dasha.currentAsOf.map((s) => `${s.value[0].lord}/${s.value[1].lord}`)),
  ];
  return { md, mdAd };
}

/** How a period's start is shown: its dates, or relative to the birth when it began before it. */
export type PeriodStart =
  | { readonly kind: 'date'; readonly text: string }
  | { readonly kind: 'from-birth' }
  /** Began before the birth for some birth times, on this date at the latest for others. */
  | { readonly kind: 'from-birth-until'; readonly latest: string }
  | { readonly kind: 'before-birth' };

/** A period that began before the earliest possible birth is shown 'from birth' (or 'before birth' when it also ended before it). */
export function periodStart(p: Period, birthWindow: readonly [string, string]): PeriodStart {
  const w0 = ms(birthWindow[0]);
  if (ms(p.end.latest) <= w0) return { kind: 'before-birth' };
  if (ms(p.start.earliest) < w0)
    return ms(p.start.latest) <= w0
      ? { kind: 'from-birth' }
      : { kind: 'from-birth-until', latest: fmtDate(p.start.latest) };
  return { kind: 'date', text: fmtBounds(p.start) };
}

/** "3.2 years" or "0.0 to 6.0 years" (the balance of the first mahadasha at birth). */
export function fmtBalance(b: { yearsMin: number; yearsMax: number }): string {
  const a = b.yearsMin.toFixed(1);
  const z = b.yearsMax.toFixed(1);
  return a === z ? `${a} years` : `${a} to ${z} years`;
}

// ------------------------------------------------------------------ houses table

export interface HouseRow {
  readonly num: number;
  readonly sign: string;
  readonly lord: Graha;
  /** The sign and house the lord sits in. */
  readonly lordIn: { readonly sign: string; readonly house: number };
  readonly occupants: readonly Graha[];
  /** Grahas whose graha drishti (BPHS 26.3-4) falls on the house's sign. */
  readonly aspectedBy: readonly Graha[];
}

/**
 * The twelve houses from the lagna: sign, lord, where the lord sits, occupants, and the grahas
 * aspecting the house's sign. Empty when the lagna is unknown.
 */
export function houseRows(f: FullFacts, atUtc: string): HouseRow[] {
  if (f.lagnaFrame === undefined) return [];
  const frame = segmentAt(f.lagnaFrame, atUtc).value;
  const aspects = segmentAt(f.aspects, atUtc).value;
  return frame.houses.map((h) => {
    const lordHouse = frame.planetHouses[h.lord];
    const by = new Set(
      aspects.flatMap((a) =>
        a.target.kind === 'sign' && a.target.sign === h.sign ? [a.from] : [],
      ),
    );
    return {
      num: h.num,
      sign: signName(h.sign),
      lord: h.lord,
      lordIn: { sign: signName(frame.houses[lordHouse - 1]?.sign ?? h.sign), house: lordHouse },
      occupants: h.occupants,
      aspectedBy: GRAHAS.filter((g) => by.has(g)),
    };
  });
}

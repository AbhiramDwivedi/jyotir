/**
 * Pure view-model functions over FullFacts: what the report components display.
 * No React here, so they are unit-tested directly.
 */
import {
  GRAHAS,
  NAKSHATRAS,
  SIGNS,
  type BoundaryEvent,
  type BoundaryKind,
  type Diagnostic,
  type FullFacts,
  type Graha,
  type Period,
  type SignIndex,
  type TimeSegment,
  type VargaId,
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
  readonly varga: VargaId;
  /** Absent for an unknown birth time. */
  readonly lagnaSign?: SignIndex;
  /** sign index -> labels in GRAHAS order, e.g. ["Ju", "Sa(R)"]. */
  readonly placements: Readonly<Partial<Record<SignIndex, readonly string[]>>>;
  /** The rows of the accessible table: sign -> full graha names. */
  readonly grahasBySign: Readonly<Partial<Record<SignIndex, readonly Graha[]>>>;
}

/** Chart contents at one instant (the D1 labels carry (R); D9/D10 labels do not, as in view.py). */
export function chartModel(f: FullFacts, varga: VargaId, atUtc: string): ChartModel {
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
  readonly dignity: string;
  readonly retro: boolean;
  readonly combust: boolean;
  readonly house?: number;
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
      dignity: DIGNITY_LABEL[p.dignity.state] ?? p.dignity.state,
      retro: p.retro,
      combust: p.combust,
      ...(house !== undefined ? { house } : {}),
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
}

/** MD list with their ADs (PDs are not shown in M4a1). */
export function dashaTree(f: FullFacts, atUtc: string): MahaDasha[] {
  const periods = segmentAt(f.dasha.periods, atUtc).value;
  const out: { md: Period; antardashas: Period[] }[] = [];
  for (const p of periods) {
    if (p.level === 'MD') out.push({ md: p, antardashas: [] });
    else if (p.level === 'AD') {
      const parent = out[out.length - 1];
      if (parent && p.parentLords[0] === parent.md.lord) parent.antardashas.push(p);
    }
  }
  return out;
}

/** "1889-11-14" or "1889-11-12 .. 1889-11-16" when the birth time is uncertain. */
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
};

const GRAHA_PREFIXED = new Set<BoundaryKind>([
  'navamsa-sign',
  'dasamsa-sign',
  'planet-sign',
  'planet-nakshatra',
  'retrograde',
  'combustion',
  'dignity',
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

/** Events worth listing: the ~100 'dasha-current' events of a long window are summarised instead. */
export function listedEvents(f: FullFacts): BoundaryEvent[] {
  return f.changes.filter((e) => e.kind !== 'dasha-current');
}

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
        out.push({
          code: d.code,
          tone: 'warning',
          text: `Close to a boundary: ${d.message}. A few minutes of error in the birth time would change it.`,
        });
        break;
      default:
        if (d.severity !== 'info') out.push({ code: d.code, tone: d.severity, text: d.message });
    }
  }
  return out;
}

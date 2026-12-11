/**
 * Engine output as compact text for a language model to read. The facts carry every value
 * as segments over the possible birth instants; one segment means the value is certain, more
 * mean it depends on the exact time, and the text says so rather than picking one.
 */
import {
  GRAHAS,
  NAKSHATRAS,
  SIGNS,
  chartTrace,
  type ChartTrace,
  type FullFacts,
  type Period,
  type Segmented,
  type TransitReport,
} from '@jyotir/predict/src/api';

export const sign = (i: number): string => SIGNS[i] ?? `sign ${String(i)}`;
export const nakshatra = (i: number): string => NAKSHATRAS[i] ?? `nakshatra ${String(i)}`;

export function dms(deg: number): string {
  let d = Math.floor(deg);
  let m = Math.round((deg - d) * 60);
  if (m === 60) {
    d += 1;
    m = 0;
  }
  return `${String(d)}°${String(m).padStart(2, '0')}'`;
}

const day = (iso: string): string => iso.slice(0, 10);

/** The value's text, or "A or B (depends on the exact birth time)" when segments differ. */
export function seg<T>(s: Segmented<T> | undefined, f: (v: T) => string): string {
  if (s === undefined) return 'needs a birth time';
  const vals = [...new Set(s.map((x) => f(x.value)))];
  return vals.length === 1
    ? (vals[0] ?? '')
    : `${vals.join(' or ')} (depends on the exact birth time)`;
}

const first = <T>(s: Segmented<T>): T => s[0].value;

function period(p: Period): string {
  const end =
    p.end.earliest === p.end.latest
      ? day(p.end.earliest)
      : `${day(p.end.earliest)}..${day(p.end.latest)}`;
  const start =
    p.start.earliest === p.start.latest
      ? day(p.start.earliest)
      : `${day(p.start.earliest)}..${day(p.start.latest)}`;
  return `${p.lord} (${start} to ${end})`;
}

export interface ChartHeader {
  readonly placeLabel: string;
  readonly alternatives: readonly string[];
  readonly date: string;
  readonly time: string;
  readonly asOf: string;
}

/** The whole birth chart: lagna, planets, panchang, avakhada and Vimshottari periods. */
export function chartText(f: FullFacts, h: ChartHeader): string {
  const out: string[] = [];
  const r = f.resolved;
  const off = r.offsetSec;
  const offTxt = `UTC${off < 0 ? '-' : '+'}${String(Math.floor(Math.abs(off) / 3600)).padStart(2, '0')}:${String(Math.floor((Math.abs(off) % 3600) / 60)).padStart(2, '0')}`;
  out.push('# Vedic birth chart (Jyotir engine)');
  out.push(
    'Conventions: sidereal zodiac, Lahiri ayanamsa, whole-sign houses, mean nodes, Vimshottari dasha, North Indian profile.',
  );
  out.push(
    `Born: ${h.date}, ${h.time} local time (${offTxt}, offset source ${r.offsetSource}) at ${h.placeLabel}.`,
  );
  if (h.alternatives.length > 0) {
    out.push(
      `The place name also matched: ${h.alternatives.join('; ')}. If one of those was meant, call again with that place.`,
    );
  }
  for (const w of r.warnings) out.push(`Note: ${w.message}`);
  out.push('');

  const lf = f.lagnaFrame;
  out.push(
    `Lagna (ascendant): ${seg(lf, (v) => `${sign(v.lagna.sign)} ${dms(v.lagna.degInSign)}, ${nakshatra(v.lagna.nakshatra)} pada ${String(v.lagna.pada)}`)}`,
  );
  out.push(`Moon sign (rashi): ${seg(f.planets.Moon, (v) => sign(v.sign))}`);
  out.push(
    `Birth nakshatra: ${seg(f.planets.Moon, (v) => `${nakshatra(v.nakshatra)} pada ${String(v.pada)}`)}`,
  );
  out.push(`Sun sign (sidereal): ${seg(f.planets.Sun, (v) => sign(v.sign))}`);
  out.push('');

  out.push('| Graha | Sign | Degree | House | Nakshatra (pada) | Navamsa | Dignity | Notes |');
  out.push('|---|---|---|---|---|---|---|---|');
  const d9 = f.vargas.D9;
  for (const g of GRAHAS) {
    const p = f.planets[g];
    const notes = seg(
      p,
      (v) =>
        [v.retro ? 'retrograde' : '', v.combust ? 'combust' : ''].filter(Boolean).join(', ') || '-',
    );
    out.push(
      `| ${g} | ${seg(p, (v) => sign(v.sign))} | ${seg(p, (v) => dms(v.degInSign))} | ${seg(lf, (v) => String(v.planetHouses[g]))} | ${seg(p, (v) => `${nakshatra(v.nakshatra)} (${String(v.pada)})`)} | ${seg(d9, (v) => sign(v.signs[g]))} | ${seg(p, (v) => v.dignity.state)} | ${notes} |`,
    );
  }
  out.push('');

  if (lf !== undefined) {
    out.push('Houses (whole sign, from the lagna):');
    for (const hs of first(lf).houses) {
      out.push(
        `- House ${String(hs.num)}: ${sign(hs.sign)}, lord ${hs.lord}${hs.occupants.length > 0 ? `, occupied by ${hs.occupants.join(', ')}` : ''}`,
      );
    }
    if (lf.length > 1)
      out.push(
        '(House placements shown for the earliest possible birth time; the lagna line above says how it can change.)',
      );
    out.push('');
  } else {
    out.push(
      'No birth time was given, so the lagna, houses and anything counted from them are not computed. Moon-based factors still are.',
    );
    out.push('');
  }

  out.push(
    `Panchang at birth: ${seg(f.panchang, (v) => `${v.vara}, ${v.tithi.paksha} paksha ${v.tithiName}, nakshatra ${nakshatra(v.nakshatra.index)}, yoga ${v.yogaName}, karana ${v.karana.name}`)}`,
  );
  out.push(
    `Avakhada: ${seg(f.avakhada, (v) => `varna ${v.varna}, vashya ${v.vashya}, yoni ${v.yoni}, gana ${v.gana}, nadi ${v.nadi}`)}`,
  );
  out.push('');

  out.push(
    `Vimshottari dasha running on ${h.asOf}: ${seg(f.dasha.currentAsOf, (v) => `${v[0].lord} mahadasha / ${v[1].lord} antardasha / ${v[2].lord} pratyantardasha`)}`,
  );
  const cur = first(f.dasha.currentAsOf);
  out.push(`- Mahadasha ${period(cur[0])}`);
  out.push(`- Antardasha ${period(cur[1])}`);
  out.push(`- Pratyantardasha ${period(cur[2])}`);
  out.push(
    `Balance at birth: ${seg(f.dasha.balance, (v) => `${v.lord} ${v.yearsMin.toFixed(2)} years`)}`,
  );
  out.push('Mahadasha sequence:');
  for (const p of first(f.dasha.periods).filter((x) => x.level === 'MD'))
    out.push(`- ${period(p)}`);
  out.push('Antardashas of the running mahadasha:');
  for (const p of first(f.dasha.periods).filter(
    (x) => x.level === 'AD' && x.parentLords[0] === cur[0].lord,
  )) {
    if (p.start.earliest >= cur[0].start.earliest && p.end.latest <= cur[0].end.latest)
      out.push(`- ${period(p)}`);
  }
  out.push('');

  const sens = f.uncertainty.timeSensitive.filter((t) => t.margin.minutes < 15);
  if (sens.length > 0) {
    out.push('Close to a boundary (a birth time a few minutes off would change these):');
    for (const t of sens)
      out.push(
        `- ${t.point}: ${t.margin.minutes.toFixed(1)} min from changing ${t.margin.boundary}`,
      );
    out.push('');
  }
  out.push(
    'For classical readings by topic call chart_reading; for current transits and Sade Sati call transits; for yogas call yogas. These texts are computed, not reviewed by an astrologer, and describe tendencies, not certainties.',
  );
  return out.join('\n');
}

/** Compact structured view of the chart, for apps that draw it. */
/**
 * The chart as structured data, at the stated birth instant. Each value carries an `ambiguous`
 * flag that is true when the given birth-time window crosses a boundary of that value, so a
 * client never has to read it out of the prose.
 */
export function chartData(f: FullFacts, c: ChartTrace = chartTrace(f)): Record<string, unknown> {
  return {
    lagna: c.lagna
      ? { sign: c.lagna.sign, degree: c.lagna.deg, ambiguous: c.lagna.ambiguous }
      : null,
    planets: c.grahas.map((g) => ({
      graha: g.graha,
      sign: g.sign,
      degree: g.deg,
      house: g.house ?? null,
      nakshatra: g.nakshatra,
      pada: g.pada,
      retro: g.retro === true,
      dignity: g.dignity,
      ambiguous: g.ambiguous,
    })),
    timeCertain: f.uncertainty.durationSec === 0,
    warnings: c.warnings,
  };
}

/** Transits over the window: running Saturn periods, sign changes and stations. */
export function transitsText(t: TransitReport, asOf: string): string {
  const out: string[] = [];
  out.push(`# Transits (gochar) from ${day(t.window.fromUtc)} to ${day(t.window.toUtc)}`);
  out.push(
    `Counted from natal Moon sign ${sign(t.natal.moonSign)}${t.natal.lagnaSign !== undefined ? ` and lagna ${sign(t.natal.lagnaSign)}` : ''}.`,
  );
  out.push('');
  out.push(`Where each graha is on ${asOf}:`);
  for (const [g, spans] of Object.entries(t.planets)) {
    const now = spans.find((s) => day(s.fromUtc) <= asOf && asOf < day(s.toUtc));
    if (!now) continue;
    const fromLagna =
      now.houseFromLagna !== undefined ? `, house ${String(now.houseFromLagna)} from lagna` : '';
    out.push(
      `- ${g} in ${sign(now.sign)} (house ${String(now.houseFromMoon)} from Moon${fromLagna}) until ${day(now.toUtc)}`,
    );
  }
  out.push('');
  out.push('Saturn and the Moon (Sade Sati, Dhaiya/Kantaka, Ashtama):');
  const sat = t.saturn as {
    inWindow: readonly { kind: string; fromUtc: string; toUtc: string }[];
    lifetime: readonly { kind: string; fromUtc: string; toUtc: string }[];
  };
  if (sat.inWindow.length === 0) out.push('- None in this window.');
  for (const s of sat.inWindow) out.push(`- ${s.kind} ${day(s.fromUtc)} to ${day(s.toUtc)}`);
  out.push('Over the lifetime:');
  for (const s of sat.lifetime) out.push(`- ${s.kind} ${day(s.fromUtc)} to ${day(s.toUtc)}`);
  out.push('');
  out.push('Sign changes in the window:');
  for (const i of t.ingresses) {
    out.push(
      `- ${day(i.atUtc)}: ${i.graha} enters ${sign(i.to)}${i.retrograde ? ' (retrograde)' : ''}, house ${String(i.houseFromMoon)} from Moon${i.houseFromLagna !== undefined ? `, ${String(i.houseFromLagna)} from lagna` : ''}`,
    );
  }
  out.push('Stations:');
  for (const s of t.stations)
    out.push(`- ${day(s.atUtc)}: ${s.graha} turns ${s.kind} in ${sign(s.sign)}`);
  return out.join('\n');
}

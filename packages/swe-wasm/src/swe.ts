import createSweModule, { type SweModule, type SweModuleOptions } from '../artifact/swe.mjs';
import {
  ERR,
  SE_GREG_CAL,
  SE_JUL_CAL,
  SE_SIDM_LAHIRI,
  SEFLG_MOSEPH,
  SEFLG_SIDEREAL,
  SEFLG_SPEED,
  type BodyId,
} from './constants.js';

// ------------------------------------------------------------------------------- results

export type SweDiagnosticCode = 'INVALID_INPUT' | 'MOSHIER_NOT_USED' | 'SE_ERROR' | 'SE_WARNING';

/** Shape-compatible with the engine's Diagnostic (docs/spec/contracts.ts). */
export interface SweDiagnostic {
  readonly code: SweDiagnosticCode;
  readonly severity: 'error' | 'warning';
  readonly message: string;
  readonly data?: Readonly<Record<string, string | number | boolean>>;
}

export type SweResult<T> =
  | { readonly ok: true; readonly value: T; readonly diagnostics: readonly SweDiagnostic[] }
  | { readonly ok: false; readonly diagnostics: readonly SweDiagnostic[] };

// ------------------------------------------------------------------------------- values

export type Calendar = 'gregorian' | 'julian';

export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  /** Decimal hours. */
  readonly hour: number;
}

export interface BodyPosition {
  /** Ecliptic longitude, degrees [0, 360). */
  readonly lon: number;
  readonly lat: number;
  /** Distance, AU. */
  readonly dist: number;
  /** Degrees per day. */
  readonly lonSpeed: number;
  readonly latSpeed: number;
  readonly distSpeed: number;
  /** The flags Swiss Ephemeris reports it used (always includes SEFLG_MOSEPH). */
  readonly iflag: number;
}

export type HouseSystem = 'W' | 'S';

export interface Houses {
  /** cusps[0] is house 1 ... cusps[11] is house 12, degrees. */
  readonly cusps: readonly number[];
  readonly ascendant: number;
  readonly mc: number;
  readonly armc: number;
  readonly vertex: number;
}

export interface Ayanamsa {
  readonly ayanamsa: number;
  readonly iflag: number;
}

export interface GeoPosition {
  /** East positive, degrees. */
  readonly lon: number;
  /** North positive, degrees. */
  readonly lat: number;
  /** Metres above sea level. */
  readonly alt: number;
}

export interface RiseTransOptions {
  /** SE_CALC_* or'ed with SE_BIT_* modifiers. */
  readonly rsmi: number;
  /** Atmospheric pressure, hPa (0 lets SE estimate from altitude). */
  readonly atpress?: number;
  /** Temperature, deg C. */
  readonly attemp?: number;
}

/** 'circumpolar': the body does not rise/set on that day (SE return -2). */
export type RiseTransEvent =
  { readonly kind: 'event'; readonly jdUt: number } | { readonly kind: 'circumpolar' };

export interface SiderealOption {
  /** true: sidereal in `sidMode` (set inside the call; SE keeps it as global state). false: tropical. */
  readonly sidereal: boolean;
  /** swe_set_sid_mode value; default SE_SIDM_LAHIRI. Ignored when `sidereal` is false. */
  readonly sidMode?: number;
}

export interface Swe {
  /** swe_version(): e.g. "2.10.03". */
  version(): string;
  julday(year: number, month: number, day: number, hour: number, cal?: Calendar): number;
  revjul(jd: number, cal?: Calendar): CalendarDate;
  /** swe_deltat(): delta T in days, with SE's default tidal acceleration. */
  deltat(jdUt: number): number;
  /** swe_calc_ut with SEFLG_SPEED | SEFLG_MOSEPH (| SEFLG_SIDEREAL). Moshier is asserted. */
  calcUt(jdUt: number, body: BodyId, opts: SiderealOption): SweResult<BodyPosition>;
  /**
   * swe_houses_ex. iflag is SEFLG_SIDEREAL or 0, exactly as the Python engine calls it.
   * (Houses use no planetary ephemeris, so there is no ephemeris flag to assert.)
   */
  housesEx(
    jdUt: number,
    geo: { lat: number; lon: number },
    hsys: HouseSystem,
    opts: SiderealOption,
  ): SweResult<Houses>;
  /** swe_get_ayanamsa_ex_ut in `sidMode` (default SE_SIDM_LAHIRI), SEFLG_MOSEPH. Moshier is asserted. */
  ayanamsaExUt(jdUt: number, sidMode?: number): SweResult<Ayanamsa>;
  /** swe_rise_trans with epheflag SEFLG_MOSEPH (| SEFLG_SIDEREAL is irrelevant here). */
  riseTrans(
    jdUt: number,
    body: BodyId,
    geo: GeoPosition,
    opts: RiseTransOptions,
  ): SweResult<RiseTransEvent>;
  /** swe_solcross_ut: next UT at which the Sun reaches longitude x2cross. */
  solcrossUt(x2cross: number, jdUt: number, opts: SiderealOption): SweResult<number>;
  /** swe_mooncross_ut: next UT at which the Moon reaches longitude x2cross. */
  mooncrossUt(x2cross: number, jdUt: number, opts: SiderealOption): SweResult<number>;
  planetName(body: BodyId): string;
  /** swe_close(): releases SE state. The object stays usable (SE re-initialises lazily). */
  close(): void;
}

// ------------------------------------------------------------------------------- helpers

const SERR_BYTES = 256;

const fail = <T>(
  code: SweDiagnosticCode,
  message: string,
  data?: SweDiagnostic['data'],
): SweResult<T> => ({
  ok: false,
  diagnostics: [
    data === undefined
      ? { code, severity: 'error', message }
      : { code, severity: 'error', message, data },
  ],
});

const succeed = <T>(value: T, warning: string): SweResult<T> => ({
  ok: true,
  value,
  diagnostics:
    warning === '' ? [] : [{ code: 'SE_WARNING', severity: 'warning', message: warning }],
});

const allFinite = (...xs: readonly number[]): boolean => xs.every((x) => Number.isFinite(x));

const calFlag = (cal: Calendar): number => (cal === 'gregorian' ? SE_GREG_CAL : SE_JUL_CAL);

/** Wraps an instantiated module. Exported for tests; use loadSwe(). */
export function wrapModule(m: SweModule): Swe {
  // One scratch block, carved into fixed regions. WASM is single-threaded, and no call re-enters.
  const block = m._malloc(1024);
  if (block === 0) throw new Error('swe-wasm: malloc failed at start-up');
  const pXX = block; // 6 doubles
  const pCusps = block + 64; // 13 doubles (index 0 unused)
  const pAscmc = block + 176; // 10 doubles
  const pTret = block + 256; // 10 doubles
  const pGeo = block + 336; // 3 doubles
  const pD = block + 360; // 1 double (ayanamsa, revjul hour)
  const pI = block + 368; // 3 int32 (revjul y/m/d)
  const pSerr = block + 512; // 256 bytes (also used for names / version)

  const f64 = (ptr: number, i = 0): number => m.HEAPF64[(ptr >> 3) + i] ?? Number.NaN;
  const i32 = (ptr: number, i = 0): number => m.HEAP32[(ptr >> 2) + i] ?? 0;
  const setF64 = (ptr: number, i: number, v: number): void => {
    m.HEAPF64[(ptr >> 3) + i] = v;
  };
  const clearSerr = (): void => {
    m.HEAP32[pSerr >> 2] = 0;
  };
  const serr = (): string => m.UTF8ToString(pSerr, SERR_BYTES).trim();
  const siderealFlag = (o: SiderealOption): number => {
    if (!o.sidereal) return 0;
    m._swe_set_sid_mode(o.sidMode ?? SE_SIDM_LAHIRI, 0, 0);
    return SEFLG_SIDEREAL;
  };

  const assertMoshier = <T>(iflag: number, value: T, op: string): SweResult<T> => {
    if (iflag < 0) return fail('SE_ERROR', serr() || `${op} failed`, { op, iflag });
    if ((iflag & SEFLG_MOSEPH) === 0) {
      return fail('MOSHIER_NOT_USED', `${op}: returned flags ${String(iflag)} lack SEFLG_MOSEPH`, {
        op,
        iflag,
      });
    }
    return succeed(value, serr());
  };

  const cross = (
    fn: 'mooncross' | 'solcross',
    x2cross: number,
    jdUt: number,
    opts: SiderealOption,
  ): SweResult<number> => {
    if (!allFinite(x2cross, jdUt)) return fail('INVALID_INPUT', `${fn}: non-finite input`);
    clearSerr();
    const flag = SEFLG_MOSEPH | siderealFlag(opts);
    const jd =
      fn === 'solcross'
        ? m._swe_solcross_ut(x2cross, jdUt, flag, pSerr)
        : m._swe_mooncross_ut(x2cross, jdUt, flag, pSerr);
    if (!(jd >= jdUt)) return fail('SE_ERROR', serr() || `${fn}_ut failed`, { op: `${fn}_ut` });
    return succeed(jd, serr());
  };

  return {
    version() {
      m._swe_version(pSerr);
      return m.UTF8ToString(pSerr, SERR_BYTES);
    },
    julday(year, month, day, hour, cal = 'gregorian') {
      return m._swe_julday(year, month, day, hour, calFlag(cal));
    },
    revjul(jd, cal = 'gregorian') {
      m._swe_revjul(jd, calFlag(cal), pI, pI + 4, pI + 8, pD);
      return { year: i32(pI), month: i32(pI, 1), day: i32(pI, 2), hour: f64(pD) };
    },
    deltat(jdUt) {
      return m._swe_deltat(jdUt);
    },
    calcUt(jdUt, body, opts) {
      if (!allFinite(jdUt)) return fail('INVALID_INPUT', 'calcUt: non-finite jdUt');
      clearSerr();
      const iflag = SEFLG_SPEED | SEFLG_MOSEPH | siderealFlag(opts);
      const ret = m._swe_calc_ut(jdUt, body, iflag, pXX, pSerr);
      const pos: BodyPosition = {
        lon: f64(pXX, 0),
        lat: f64(pXX, 1),
        dist: f64(pXX, 2),
        lonSpeed: f64(pXX, 3),
        latSpeed: f64(pXX, 4),
        distSpeed: f64(pXX, 5),
        iflag: ret,
      };
      return assertMoshier(ret, pos, 'swe_calc_ut');
    },
    housesEx(jdUt, geo, hsys, opts) {
      if (!allFinite(jdUt, geo.lat, geo.lon))
        return fail('INVALID_INPUT', 'housesEx: non-finite input');
      clearSerr();
      const ret = m._swe_houses_ex(
        jdUt,
        siderealFlag(opts),
        geo.lat,
        geo.lon,
        hsys.charCodeAt(0),
        pCusps,
        pAscmc,
      );
      if (ret === ERR)
        return fail('SE_ERROR', `swe_houses_ex failed for system ${hsys}`, { op: 'swe_houses_ex' });
      const cusps = Array.from({ length: 12 }, (_, i) => f64(pCusps, i + 1));
      return succeed(
        {
          cusps,
          ascendant: f64(pAscmc, 0),
          mc: f64(pAscmc, 1),
          armc: f64(pAscmc, 2),
          vertex: f64(pAscmc, 3),
        },
        '',
      );
    },
    ayanamsaExUt(jdUt, sidMode = SE_SIDM_LAHIRI) {
      if (!allFinite(jdUt)) return fail('INVALID_INPUT', 'ayanamsaExUt: non-finite jdUt');
      clearSerr();
      m._swe_set_sid_mode(sidMode, 0, 0);
      const ret = m._swe_get_ayanamsa_ex_ut(jdUt, SEFLG_MOSEPH, pD, pSerr);
      return assertMoshier(ret, { ayanamsa: f64(pD), iflag: ret }, 'swe_get_ayanamsa_ex_ut');
    },
    riseTrans(jdUt, body, geo, opts) {
      const atpress = opts.atpress ?? 0;
      const attemp = opts.attemp ?? 0;
      if (!allFinite(jdUt, geo.lon, geo.lat, geo.alt, atpress, attemp, opts.rsmi)) {
        return fail('INVALID_INPUT', 'riseTrans: non-finite input');
      }
      clearSerr();
      setF64(pGeo, 0, geo.lon);
      setF64(pGeo, 1, geo.lat);
      setF64(pGeo, 2, geo.alt);
      const ret = m._swe_rise_trans(
        jdUt,
        body,
        0,
        SEFLG_MOSEPH,
        opts.rsmi,
        pGeo,
        atpress,
        attemp,
        pTret,
        pSerr,
      );
      if (ret === -2) return succeed<RiseTransEvent>({ kind: 'circumpolar' }, serr());
      if (ret < 0)
        return fail('SE_ERROR', serr() || 'swe_rise_trans failed', { op: 'swe_rise_trans' });
      return succeed<RiseTransEvent>({ kind: 'event', jdUt: f64(pTret) }, serr());
    },
    solcrossUt(x2cross, jdUt, opts) {
      return cross('solcross', x2cross, jdUt, opts);
    },
    mooncrossUt(x2cross, jdUt, opts) {
      return cross('mooncross', x2cross, jdUt, opts);
    },
    planetName(body) {
      m._swe_get_planet_name(body, pSerr);
      return m.UTF8ToString(pSerr, SERR_BYTES);
    },
    close() {
      m._swe_close();
    },
  };
}

export type LoadSweOptions = SweModuleOptions;

/** Instantiates the WASM module. In Node the .wasm is read next to the glue; in browsers pass locateFile or wasmBinary. */
export async function loadSwe(options: LoadSweOptions = {}): Promise<Swe> {
  return wrapModule(await createSweModule(options));
}

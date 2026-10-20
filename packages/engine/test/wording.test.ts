/**
 * User-facing wording: no death or widowhood framing in exported strings or finding texts
 * (plan section 2: no death timing; the classical yogas are stated neutrally). Scans every
 * string reachable from the engine's exports, and the texts of mangal and Ashtakoota findings
 * over many inputs.
 */
import { describe, expect, it } from 'vitest';
import * as engine from '../src/index.js';
import {
  NORTH_INDIAN_V1 as P,
  ashtakoota,
  avakhada,
  grahaDrishti,
  mangalDosha,
  mangalMatch,
} from '../src/index.js';
import type { Graha, SignIndex } from '../src/index.js';

const FORBIDDEN = /vaidhavya|widow|destroy|kill|death|maraka/i;

function strings(v: unknown, out: string[], seen = new Set<unknown>()): string[] {
  if (typeof v === 'string') out.push(v);
  else if (v !== null && typeof v === 'object' && !seen.has(v)) {
    seen.add(v);
    for (const x of Object.values(v)) strings(x, out, seen);
  }
  return out;
}

const offending = (xs: readonly string[]): string[] => xs.filter((s) => FORBIDDEN.test(s));

describe('neutral wording', () => {
  it('the scan catches the words it is meant to catch', () => {
    expect(
      offending(strings({ a: ['the vaidhavya yoga is cancelled'], b: 'Maraka' }, [])),
    ).toHaveLength(2);
  });

  it('no exported string constant uses death or widowhood framing', () => {
    const all = strings(engine, []);
    expect(all.length).toBeGreaterThan(200);
    expect(offending(all)).toEqual([]);
  });

  it('no mangal or Ashtakoota finding text uses death or widowhood framing', () => {
    const texts: string[] = [];
    const signs = (mars: SignIndex): Record<Graha, SignIndex> => ({
      Sun: 3,
      Moon: 3,
      Mars: mars,
      Mercury: 3,
      Jupiter: 3,
      Venus: 3,
      Saturn: 9,
      Rahu: 1,
      Ketu: 7,
    });
    const doshas = ([0, 1, 3, 6, 7, 11] as SignIndex[]).map((m) =>
      mangalDosha(
        {
          signs: signs(m),
          lagnaSign: 0,
          aspects: grahaDrishti(signs(m), P),
          sunLon: 95,
          moonLon: 110,
        },
        P,
      ),
    );
    for (const g of doshas) for (const b of doshas) strings([g, b, mangalMatch(g, b)], texts);
    for (let gl = 1; gl < 360; gl += 7)
      for (let bl = 2; bl < 360; bl += 11)
        strings(ashtakoota(avakhada(gl), avakhada(bl), P), texts);
    expect(texts.some((t) => t.includes('BPHS 80.49'))).toBe(true);
    expect(texts.some((t) => t.includes('dosha'))).toBe(true);
    expect(offending(texts)).toEqual([]);
  });
});

// R1b B2/S9: the reader-facing match strings (koota details, dosha definitions, exception
// conditions and reasons) carry no code notation or source-file locators; the locators stay
// in the data fields (source.locator, source.etext).
const DEVELOPER = /match\.py|\.md\b|raw_etexts|@|->|\b\d\/\d\/\d\b|\bMC \d|\(M\d\)|Vadha|\bL\d/;

describe('reader text of the Ashtakoota result (R1b)', () => {
  it('the scan catches the notation it is meant to catch', () => {
    for (const s of [
      'same nadi (MC 6.34; match.py)',
      'bride->groom 7 (Vadha); 3/5/7 inauspicious',
      'sanskrit/raw_etexts@1ee0342b jyotiSham/muhurta_chintamani.md L786-787',
      'not computed before Shadbala (M5)',
    ])
      expect(DEVELOPER.test(s), s).toBe(true);
  });

  it('details are plain sentences; dosha rules cite the work by name', () => {
    const texts = new Set<string>(Object.values(engine.DOSHA_RULES));
    const details = new Set<string>();
    for (let gl = 1; gl < 360; gl += 7)
      for (let bl = 2; bl < 360; bl += 11) {
        const r = ashtakoota(avakhada(gl), avakhada(bl), P);
        for (const k of r.kootas) {
          details.add(k.detail);
          for (const e of k.exceptions) {
            texts.add(e.condition);
            if (e.reading) texts.add(e.reading.note);
          }
          for (const u of k.unevaluated) texts.add(u.reason);
        }
      }
    expect(details.size).toBeGreaterThan(100);
    for (const d of details) {
      expect(d, d).toMatch(/^[A-Z].*\.$/);
      expect(DEVELOPER.test(d), d).toBe(false);
    }
    for (const s of texts) expect(DEVELOPER.test(s), s).toBe(false);
    for (const rule of Object.values(engine.DOSHA_RULES))
      if (/\d\.\d/.test(rule)) expect(rule).toMatch(/Muhurta Chintamani \d+\.\d+/);
  });
});

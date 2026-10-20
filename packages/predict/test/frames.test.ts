/** Frame de-duplication and merging: decision-tables.md sections 3.1-3.4. */
import { describe, expect, it } from 'vitest';
import type { FamilyState, VargottamaRuleRef } from '../src/index.js';
import {
  D1_MERGE,
  FAMILY_STATES,
  applyVargottama,
  combineVarga,
  factsView,
  mergeD1,
  moonMergesIntoLagna,
  snapshotAt,
} from '../src/index.js';
import { SIGN, chart, m } from './helpers.js';
import { tableAfter, unbold } from './spec-text.js';

describe('section 3.2 merge table', () => {
  it('matches the spec table cell by cell (parsed from decision-tables.md)', () => {
    const rows = tableAfter('### 3.2 Merging lagna and Moon');
    expect(rows).toHaveLength(5);
    const cols: FamilyState[] = ['favourable', 'challenging', 'mixed', 'n/a', 'insufficient'];
    for (const [head, ...cells] of rows) {
      const lagna = unbold(head ?? '') as FamilyState;
      cells.forEach((cell, i) => {
        const moon = cols[i] as FamilyState;
        expect(mergeD1(lagna, moon), `${lagna} x ${moon}`).toBe(cell);
      });
    }
  });

  it('an insufficient lagna dominates; an insufficient Moon is ignored', () => {
    for (const s of FAMILY_STATES) {
      expect(D1_MERGE.insufficient[s]).toBe('insufficient');
      if (s !== 'insufficient') expect(D1_MERGE[s].insufficient).toBe(s === 'n/a' ? 'n/a' : s);
    }
  });
});

describe('section 3.4 varga combination (N)', () => {
  it('PIN: any insufficient D9 family makes N insufficient (symmetric reading)', () => {
    expect(combineVarga(['favourable', 'insufficient', 'favourable'])).toBe('insufficient');
    expect(combineVarga(['insufficient', 'n/a', 'n/a'])).toBe('insufficient');
  });
  it('otherwise folds the symmetric part of the 3.2 table', () => {
    expect(combineVarga([])).toBe('n/a');
    expect(combineVarga(['n/a', 'n/a', 'n/a'])).toBe('n/a');
    expect(combineVarga(['favourable', 'n/a', 'n/a'])).toBe('favourable');
    expect(combineVarga(['favourable', 'challenging', 'n/a'])).toBe('mixed');
    expect(combineVarga(['challenging', 'challenging', 'n/a'])).toBe('challenging');
    expect(combineVarga(['mixed', 'n/a', 'n/a'])).toBe('mixed');
  });
  it('is independent of family order', () => {
    const st = FAMILY_STATES;
    for (const a of st)
      for (const b of st)
        for (const c of st) {
          const r = combineVarga([a, b, c]);
          for (const p of [
            [a, c, b],
            [b, a, c],
            [b, c, a],
            [c, a, b],
            [c, b, a],
          ] as FamilyState[][])
            expect(combineVarga(p)).toBe(r);
        }
  });
});

describe('section 3.1 Moon in the lagna sign', () => {
  const view = (lagna: number | undefined, moon: number) => {
    const f = chart({
      ...(lagna === undefined ? {} : { lagna: lagna as 0 }),
      planets: { Moon: { sign: moon as 0 } },
    });
    return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
  };
  it('merges only when the signs are equal and the lagna is known', () => {
    expect(moonMergesIntoLagna(view(SIGN.Cancer, SIGN.Cancer))).toBe(true);
    expect(moonMergesIntoLagna(view(SIGN.Cancer, SIGN.Leo))).toBe(false);
    expect(moonMergesIntoLagna(view(undefined, SIGN.Cancer))).toBe(false);
  });
});

describe('section 3.3 vargottama', () => {
  const ref = (family: string): VargottamaRuleRef => ({
    ruleId: `marriage.${family}.vargottama`,
    ruleVersion: 1,
    provenance: {
      ruleId: `marriage.${family}.vargottama`,
      ruleVersion: 1,
      locator: 'TEST',
      reviewStatus: 'draft',
    },
  });
  const rules = { bhavesh: ref('bhavesh'), karaka: ref('karaka') };
  const viewOf = (venusDignity: 'own' | 'debilitated' | 'enemy', d9Venus: number) => {
    const f = chart({
      lagna: SIGN.Libra,
      planets: { Venus: { sign: SIGN.Taurus, dignity: venusDignity } },
      d9: { signs: { Venus: d9Venus as 0 } },
    });
    return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
  };
  const d9Own = m('k-d9-own', 'dignity', 'supports', ['Venus'], {
    frame: 'D9',
    family: 'karaka',
    varga: 'D9',
  });
  const d9House = m('k-d9-house', 'placement', 'supports', ['Venus'], {
    frame: 'D9',
    family: 'karaka',
    varga: 'D9',
  });

  it('drops the D9 dignity match, keeps other D9 findings, adds one D1 dignity match per role', () => {
    const r = applyVargottama(
      viewOf('own', SIGN.Taurus),
      [{ family: 'karaka', graha: 'Venus' }],
      [d9Own, d9House],
      rules,
    );
    expect(r.droppedD9.map((x) => x.ruleId)).toEqual(['k-d9-own']);
    expect(r.keptD9.map((x) => x.ruleId)).toEqual(['k-d9-house']);
    expect(r.added).toHaveLength(1);
    expect(r.added[0]).toMatchObject({
      ruleId: 'marriage.karaka.vargottama',
      family: 'karaka',
      frame: 'lagna',
      precedence: 'dignity',
      direction: 'supports',
      baseFacts: [
        { graha: 'Venus', varga: 'D1' },
        { graha: 'Venus', varga: 'D9' },
      ],
    });
    expect(r.listed).toEqual({ karaka: ['Venus'] });
  });

  it('both roles: one match per family (section 2.2 later keeps only the bhavesh one)', () => {
    const r = applyVargottama(
      viewOf('own', SIGN.Taurus),
      [
        { family: 'bhavesh', graha: 'Venus' },
        { family: 'karaka', graha: 'Venus' },
      ],
      [],
      rules,
    );
    expect(r.added.map((x) => x.family)).toEqual(['bhavesh', 'karaka']);
  });

  it.each(['debilitated', 'enemy'] as const)(
    'OQ-DT-6 policy: %s in D1 -> no match, still listed',
    (dig) => {
      const r = applyVargottama(
        viewOf(dig, SIGN.Taurus),
        [{ family: 'karaka', graha: 'Venus' }],
        [d9Own],
        rules,
      );
      expect(r.added).toEqual([]);
      expect(r.listed).toEqual({ karaka: ['Venus'] });
      expect(r.droppedD9).toHaveLength(1);
    },
  );

  it('not vargottama -> nothing dropped or added', () => {
    const r = applyVargottama(
      viewOf('own', SIGN.Gemini),
      [{ family: 'karaka', graha: 'Venus' }],
      [d9Own],
      rules,
    );
    expect(r.droppedD9).toEqual([]);
    expect(r.added).toEqual([]);
    expect(r.listed).toEqual({});
  });

  it('no configured vargottama rule -> listed only', () => {
    const r = applyVargottama(
      viewOf('own', SIGN.Taurus),
      [{ family: 'karaka', graha: 'Venus' }],
      [d9Own],
      {},
    );
    expect(r.added).toEqual([]);
    expect(r.listed).toEqual({ karaka: ['Venus'] });
  });
});

describe('FactsView', () => {
  it('counts whole-sign houses per frame and resolves lords', () => {
    const f = chart({
      lagna: SIGN.Libra,
      planets: {
        Moon: { sign: SIGN.Leo },
        Mars: { sign: SIGN.Capricorn },
        Venus: { sign: SIGN.Taurus },
      },
      d9: { lagna: SIGN.Aries, signs: { Venus: SIGN.Taurus } },
    });
    const v = factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
    expect(v.houseLord('lagna', 7)).toBe('Mars');
    expect(v.houseOf('lagna', 'Mars')).toBe(4);
    expect(v.houseOf('lagna', 'Venus')).toBe(8);
    expect(v.houseLord('moon', 7)).toBe('Saturn');
    expect(v.houseSign('moon', 7)).toBe(SIGN.Aquarius);
    expect(v.houseOf('D9', 'Venus')).toBe(2);
    expect(v.houseLord('D9', 7)).toBe('Venus');
    expect(v.occupants('lagna', 4)).toEqual(['Mars']);
    expect(v.vargottama()).toEqual(['Venus']);
  });
  it('time unknown: lagna and varga-lagna frames are absent, the Moon frame is not', () => {
    const f = chart({ planets: { Moon: { sign: SIGN.Leo } } });
    const v = factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
    expect(v.timeKnown).toBe(false);
    expect(v.houseLord('lagna', 7)).toBeUndefined();
    expect(v.houseLord('D9', 7)).toBeUndefined();
    expect(v.occupants('lagna', 1)).toBeUndefined();
    expect(v.houseOf('D9', 'Venus')).toBeUndefined();
    expect(v.houseLord('moon', 7)).toBe('Saturn');
  });
});

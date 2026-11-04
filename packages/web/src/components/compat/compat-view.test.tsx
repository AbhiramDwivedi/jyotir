// @vitest-environment jsdom
/**
 * R1b B2 and S9: the compatibility result reads as plain text. No developer locators (file
 * names, e-text references, '@' versions, line numbers), no code notation ('->', '3/5/7', tara
 * names such as Vadha, 'Raw dosha'), verses cited by work and number, a neutral line after the
 * total, and no death or widowhood words.
 */
import type { FullFacts } from '@jyotir/predict/src/api';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { compatModel } from '../../lib/compat-model';
import type { ShareV1 } from '../../lib/share-link';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { CompatView } from './compat-view';

afterEach(cleanup);

const delhi = (localDate: string, localTime: string): ShareV1 => ({
  gender: 'unspecified',
  localDate,
  localTime,
  timeAccuracy: 'exact',
  lat: 28.6519,
  lon: 77.2314,
  tz: 'Asia/Kolkata',
  offsetOverride: 19_800,
  asOf: '2026-10-20',
});

export const DEVELOPER_TEXT = /\.py\b|raw_etexts|@|\.md\b| L\d|->|\b\d\/\d\/\d\b|Vadha|\bMC \d/;
const DEATH = /\b(death|die|dies|died|widow\w*|kill\w*|maraka)\b/i;

let nehru: FullFacts;
let groom: FullFacts;
let bride: FullFacts;
let lowBride: FullFacts;
beforeAll(async () => {
  [nehru, groom, bride, lowBride] = await Promise.all([
    computeFixture(NEHRU_SHARE),
    computeFixture(delhi('1990-05-01', '10:00')),
    computeFixture(delhi('1991-07-10', '06:00')),
    computeFixture(delhi('1991-07-20', '06:00')),
  ]);
}, 60_000);

describe('compatibility result text (R1b)', () => {
  it('the scan catches the artefacts the review found', () => {
    for (const s of [
      '(MC 6.34; match.py)',
      'Source: Muhurta Chintamani (sanskrit/raw_etexts@1ee0342b jyotiSham/muhurta_chintamani.md L786-787)',
      'bride->groom 7 (Vadha); 3/5/7 inauspicious',
    ])
      expect(DEVELOPER_TEXT.test(s), s).toBe(true);
  });

  for (const [label, pair, low] of [
    ['with an exception (19 of 36)', () => compatModel(groom, bride), false],
    ['identical Moons (28 of 36)', () => compatModel(nehru, nehru), false],
    ['a low total (13.5 of 36)', () => compatModel(nehru, lowBride), true],
  ] as const) {
    it(label, () => {
      const model = pair();
      render(<CompatView model={model} names={['A', 'B']} />);
      const text = screen.getByTestId('compat-result').textContent;
      expect(text.match(new RegExp(`.{0,40}(${DEVELOPER_TEXT.source}).{0,40}`, 'g'))).toBeNull();
      expect(text).not.toMatch(DEATH);
      expect(text).not.toMatch(/Raw dosha|DoshaRaw|Why:/);
      expect(text).toContain('Tara counts the nakshatras from one Moon to the other');
      for (const cite of text.match(/\(Muhurta Chintamani [^)]*\)/g) ?? [])
        expect(cite).toMatch(/^\(Muhurta Chintamani \d+\.\d+\)$/);
      // R2: the badge and its sentence no longer say "Dosha" twice
      expect(text).not.toMatch(/Dosha\s*Dosha/);
      for (const raw of screen.queryAllByTestId('raw-dosha'))
        expect(raw.textContent).toMatch(/^Dosha Before any exception: /);
      // R2: the plain summary first, the table and citations behind a closed chevron
      const impact = screen.getByTestId('compat-impact');
      expect(impact.closest('details')).toBeNull();
      expect(impact.textContent).not.toMatch(/Muhurta Chintamani|BPHS|\d+\.\d+ \(/);
      const detail = screen.getByTestId('compat-detail');
      if (!(detail instanceof HTMLDetailsElement)) throw new Error('not a details');
      expect(detail.open).toBe(false);
      for (const tid of ['koota-list', 'exceptions', 'mangal-classical', 'mangal-popular'])
        expect(detail.contains(screen.getAllByTestId(tid)[0] ?? null), tid).toBe(true);
      const note = screen.getByTestId('compat-verdict-note').textContent;
      const total = Math.min(...model.totals);
      expect(total < 18).toBe(low);
      // the tiers of the threshold line: below 18 low, 18 to 24 acceptable, 25 or more good
      expect(note).toBe(
        total < 18
          ? 'A low score is a reason to look at both full charts, not a verdict on the couple.'
          : total < 25
            ? 'An acceptable score is one favourable sign among many, not a verdict on the couple.'
            : 'A good score is one favourable sign among many, not a verdict on the couple.',
      );
      expect(screen.getByTestId('compat-impact').textContent).toContain(
        'Tradition commonly treats 18 to 24 of the 36 points as acceptable, and 25 or more as good.',
      );
      expect(screen.getByTestId('mangal-classical').textContent).toContain(
        'Source: Parashara, BPHS 80.47.',
      );
    });
  }

  it('the plain summary says which dosha an exception sets aside, and mangal by both counts', () => {
    render(<CompatView model={compatModel(groom, bride)} names={['A', 'B']} />);
    const dosha = screen.getByTestId('compat-dosha-plain').textContent;
    const r = compatModel(groom, bride).pairs[0]?.result;
    const aside = r?.kootas.filter((k) => k.doshaCancelled).map((k) => k.koota) ?? [];
    expect(aside.length).toBeGreaterThan(0);
    for (const k of aside) expect(dosha).toContain(k);
    expect(dosha).toMatch(/set(s)? (it|them) aside|set aside by/);
    expect(screen.getByTestId('compat-mangal-plain').textContent).toMatch(
      /^By the classical rule, .*Counted the popular way, from three points, /,
    );
  });

  it('an exception is cited as "Muhurta Chintamani 6.33", without its e-text', () => {
    render(<CompatView model={compatModel(groom, bride)} names={['A', 'B']} />);
    const ex = screen.getByTestId('exception');
    expect(ex.textContent).toContain(
      'Graha Maitri: an exception applies (Muhurta Chintamani 6.33)',
    );
    expect(ex.textContent).not.toMatch(/Source:/);
    const nadi = document.querySelector('[data-koota="Nadi"]')?.textContent ?? '';
    expect(nadi).toContain('(Muhurta Chintamani 6.34)');
  });
});

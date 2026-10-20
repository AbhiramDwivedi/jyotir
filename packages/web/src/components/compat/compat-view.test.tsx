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
      if (/Dosha/.test(text)) expect(text).toMatch(/Dosha Dosha before any exception: /);
      const note = screen.getByTestId('compat-verdict-note').textContent;
      const isLow = Math.min(...model.totals) < 18;
      expect(isLow).toBe(low);
      expect(note).toBe(
        isLow
          ? 'A low score is a reason to look at both full charts, not a verdict on the couple.'
          : 'A high score is one favourable sign among many, not a verdict on the couple.',
      );
      expect(screen.getByTestId('mangal-classical').textContent).toContain(
        'Source: Parashara, BPHS 80.47.',
      );
    });
  }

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

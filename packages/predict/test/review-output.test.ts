/**
 * The nine review reports are pinned: each rendered from the committed facts
 * must equal the committed test/review/__out__/<id>.txt (CRLF normalised). A
 * regression pin, not correctness evidence.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REVIEW_CHARTS } from './review/charts.js';
import { renderReviewOutput } from './review/render.js';

const lf = (s: string): string => s.replace(/\r\n/g, '\n');

describe('review outputs match the committed __out__ files', () => {
  it.each(REVIEW_CHARTS.map((c) => c.id))('%s', (id) => {
    const committed = lf(
      readFileSync(new URL(`./review/__out__/${id}.txt`, import.meta.url), 'utf8'),
    );
    const rendered = lf(renderReviewOutput(id));
    expect(
      rendered === committed,
      `The review output for ${id} changed. If that is deliberate, run ` +
        '`pnpm --filter @jyotir/predict review` and commit test/review/__out__.',
    ).toBe(true);
  });
});

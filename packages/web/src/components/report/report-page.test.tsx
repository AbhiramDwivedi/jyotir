// @vitest-environment jsdom
import type { FullFacts } from '@jyotir/predict/src/api';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Computed } from '../../lib/engine-client';
import { decodeShare, encodeShare } from '../../lib/share-link';
import { computeFixture, NEHRU_SHARE } from '../../test/nehru-facts';
import { ReportPage } from './report-page';

type Pending = { asOf: string; resolve: (c: Computed) => void };
const calls: Pending[] = [];

vi.mock('../../lib/engine-client', async (orig) => ({
  ...(await orig<typeof import('../../lib/engine-client')>()),
  engineClient: () => ({
    facts: () => Promise.reject(new Error('unused')),
    compute: (input: { asOf: string }) =>
      new Promise<Computed>((resolve) => {
        calls.push({ asOf: input.asOf, resolve });
      }),
  }),
}));

afterEach(cleanup);

let facts: FullFacts;
beforeAll(async () => {
  facts = await computeFixture();
}, 60_000);

const done = (c: Pending): void => {
  c.resolve({ result: { ok: true, value: facts, diagnostics: [] } });
};

describe('ReportPage as-of changes', () => {
  it('when two date changes finish out of order, the latest one wins, in the page and the link', async () => {
    window.location.hash = await encodeShare(NEHRU_SHARE);
    await new Promise((r) => setTimeout(r, 20)); // let jsdom fire its hashchange before we listen
    render(<ReportPage />);
    await waitFor(() => {
      expect(calls).toHaveLength(1);
    });
    await act(async () => {
      done(calls[0] as Pending);
      await Promise.resolve();
    });
    const input = await screen.findByTestId<HTMLInputElement>('asof-input');

    fireEvent.change(input, { target: { value: '1995-01-01' } });
    await waitFor(() => {
      expect(calls).toHaveLength(2);
    });
    // the second change builds on the first, not on the report still on screen
    fireEvent.change(screen.getByTestId('asof-input'), { target: { value: '1996-01-01' } });
    await waitFor(() => {
      expect(calls).toHaveLength(3);
    });
    expect(calls.slice(1).map((c) => c.asOf)).toEqual(['1995-01-01', '1996-01-01']);

    await act(async () => {
      done(calls[2] as Pending); // the newer request finishes first
      await Promise.resolve();
    });
    await act(async () => {
      done(calls[1] as Pending); // the older one finishes last and must be ignored
      await Promise.resolve();
    });
    expect(screen.getByTestId<HTMLInputElement>('asof-input').value).toBe('1996-01-01');
    await waitFor(async () => {
      const d = await decodeShare(window.location.hash);
      expect(d.ok && d.value.asOf).toBe('1996-01-01');
    });
  });
});

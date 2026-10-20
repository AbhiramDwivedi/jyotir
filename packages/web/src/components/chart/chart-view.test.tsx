// @vitest-environment jsdom
import type { FullFacts, SignIndex } from '@jyotir/predict/src/api';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { chartModel, segmentAt } from '../../lib/report-model';
import { computeFixture } from '../../test/nehru-facts';
import { ChartView } from './chart-view';
import { NORTH_HOUSES, SOUTH_GRID } from './geometry';

let facts: FullFacts;
let moon: SignIndex;
beforeAll(async () => {
  facts = await computeFixture();
  moon = segmentAt(facts.planets.Moon, facts.resolved.utc).value.sign;
}, 30_000);
afterEach(cleanup);

const CANCER = 3;

describe('ChartView (Nehru fixture)', () => {
  it('north D1: house 1 is Cancer with the lagna marker and the Moon; signs run anticlockwise', () => {
    const { container } = render(
      <ChartView
        model={chartModel(facts, 'D1', facts.resolved.utc)}
        style="north"
        moonSign={moon}
      />,
    );
    const houses = [...container.querySelectorAll('g[data-house]')];
    expect(houses).toHaveLength(12);
    for (const g of houses) {
      const h = Number(g.getAttribute('data-house'));
      // north.py: house h shows sign (lagna + h - 1) mod 12, labelled 1..12 (Aries = 1)
      expect(Number(g.getAttribute('data-sign'))).toBe((CANCER + h - 1) % 12);
      expect(g.querySelector('text')?.textContent).toBe(String(((CANCER + h - 1) % 12) + 1));
    }
    const h1 = container.querySelector('g[data-house="1"]');
    expect(h1?.textContent).toContain('Asc');
    expect(h1?.textContent).toContain('Mo');
  });

  it('every graha appears exactly once, in the house of its sign', () => {
    const { container } = render(
      <ChartView
        model={chartModel(facts, 'D1', facts.resolved.utc)}
        style="north"
        moonSign={moon}
      />,
    );
    for (const [g, abbr] of [
      ['Sun', 'Su'],
      ['Moon', 'Mo'],
      ['Mars', 'Ma'],
      ['Mercury', 'Me'],
      ['Jupiter', 'Ju'],
      ['Venus', 'Ve'],
      ['Saturn', 'Sa'],
      ['Rahu', 'Ra'],
      ['Ketu', 'Ke'],
    ] as const) {
      const sign = segmentAt(facts.planets[g], facts.resolved.utc).value.sign;
      const holders = [...container.querySelectorAll('g[data-house]')].filter((el) =>
        [...el.querySelectorAll('text')].some((t) =>
          t.textContent.split(' ').some((w) => w.startsWith(abbr)),
        ),
      );
      expect(holders.map((el) => Number(el.getAttribute('data-sign')))).toEqual([sign]);
    }
  });

  it('south D1: fixed signs with Pisces top-left; the Cancer cell carries the lagna', () => {
    const { container } = render(
      <ChartView
        model={chartModel(facts, 'D1', facts.resolved.utc)}
        style="south"
        moonSign={moon}
      />,
    );
    const cells = [...container.querySelectorAll('g[data-sign]')];
    expect(cells.map((c) => Number(c.getAttribute('data-sign')))).toEqual(
      SOUTH_GRID.flat().filter((s) => s !== null),
    );
    const cancer = container.querySelector(`g[data-sign="${String(CANCER)}"]`);
    expect(cancer?.textContent).toMatch(/^Can.*Asc.*Mo/);
  });

  it('is accessible: role=img with a summary and a hidden placements table', () => {
    render(
      <ChartView
        model={chartModel(facts, 'D1', facts.resolved.utc)}
        style="north"
        moonSign={moon}
      />,
    );
    const img = screen.getByRole('img');
    expect(img.getAttribute('aria-label')).toMatch(
      /^D1 Rasi chart, North Indian style\. Lagna Cancer\. Cancer: .*Moon/,
    );
    const table = screen.getByRole('table');
    const first = within(table).getAllByRole('row')[1];
    expect(first?.textContent).toMatch(/^1 \(Lagna\)Cancer.*Moon/);
  });

  it('D9 and D10 use their own lagna signs', () => {
    for (const v of ['D9', 'D10'] as const) {
      const m = chartModel(facts, v, facts.resolved.utc);
      const vc = segmentAt(facts.vargas[v] ?? [], facts.resolved.utc).value;
      expect(m.lagnaSign).toBe(vc.lagnaSign);
    }
  });

  it('north geometry is the north.py table (12 houses, house 1 top centre)', () => {
    expect(Object.keys(NORTH_HOUSES)).toHaveLength(12);
    expect(NORTH_HOUSES[1]?.text).toEqual([0.5, 0.76]);
    expect(NORTH_HOUSES[4]?.number).toEqual([0.435, 0.5]);
  });
});

import type { FamilyReport, FindingLine, GlossaryEntry } from '@jyotir/predict/src/api';
import { glossary, loadGlossary, loadProvenance } from '@jyotir/predict/src/api';
import { describe, expect, it } from 'vitest';
import {
  familyLines,
  glossaryAnchor,
  segmentsOf,
  sourceLabel,
  verdictTone,
} from './readings-model';

const entry = (id: string, match: string[]): GlossaryEntry => ({
  id,
  term: id,
  sanskrit: '',
  text: '',
  match,
  status: 'draft',
  sourceRefs: [],
});

describe('readings model', () => {
  it('source lines name the author and the verse, never the e-text', () => {
    expect(sourceLabel('BPHS 18.1 (etext:sanskrit/raw_etexts@1ee0342b)')).toBe(
      'Parashara, BPHS 18.1',
    );
    expect(sourceLabel('BJ 20.11 (etext:wujastyk/GRETIL-mirror@0baf718 brhajj_u.htm)')).toBe(
      'Varahamihira, Brihat Jataka 20.11',
    );
    expect(sourceLabel('MC 6.33 (etext:x)')).toBe('Daivajna Rama, Muhurta Chintamani 6.33');
    expect(sourceLabel('Saravali 30.1 (etext:x)')).toBe('Saravali 30.1');
  });

  it('verdict tones: four calm groups', () => {
    expect(verdictTone('favourable')).toBe('favourable');
    expect(verdictTone('leans-favourable')).toBe('favourable');
    expect(verdictTone('leans-challenging')).toBe('challenging');
    expect(verdictTone('mixed')).toBe('mixed');
    expect(verdictTone('insufficient')).toBe('unknown');
    expect(verdictTone('no-indication')).toBe('unknown');
  });

  it("splits a text at predict's marked terms only, never re-running the patterns", () => {
    const g = [entry('glossary.house', ['\\bhouses?\\b']), entry('glossary.lord', ['\\blord\\b'])];
    const text = 'The lord of your seventh house.';
    expect(
      segmentsOf(
        {
          id: 'x',
          text,
          status: 'draft',
          terms: [
            { id: 'glossary.lord', start: 4, end: 8 },
            { id: 'glossary.house', start: 25, end: 30 },
          ],
        },
        g,
      ),
    ).toEqual([
      'The ',
      { entry: g[1], text: 'lord' },
      ' of your seventh ',
      { entry: g[0], text: 'house' },
      '.',
    ]);
    // no terms: plain text, though the patterns would match
    expect(segmentsOf({ id: 'x', text, status: 'draft' }, g)).toEqual([text]);
    // an id the page's glossary does not have is left as text
    expect(
      segmentsOf(
        { id: 'x', text, status: 'draft', terms: [{ id: 'glossary.y', start: 4, end: 8 }] },
        g,
      ),
    ).toEqual([text]);
    expect(glossaryAnchor('glossary.own-sign')).toBe('glossary-own-sign');
  });

  it('the lazy loaders return the same records the catalogue has', async () => {
    expect((await loadGlossary()).map((x) => x.id)).toEqual(glossary('en').map((x) => x.id));
    const r = await loadProvenance('marriage.bhavesh.7th-lord-debilitated-or-enemy@1');
    expect(r?.sources[0]?.locator.chapter).toBe(18);
    expect(await loadProvenance('../package')).toBeUndefined();
    expect(await loadProvenance('no.such.rule@1')).toBeUndefined();
  });
});

describe('family lines', () => {
  const line = (role: FindingLine['role'], label?: string): FindingLine =>
    ({
      ruleKey: `r.${role}@1`,
      role,
      text: { id: 'x', text: role, status: 'draft' },
      ...(label ? { roleLabel: { id: 'l', text: label, status: 'draft' } } : {}),
      certainty: 'stable',
      locator: 'BPHS 1.1 (etext:x)',
    }) as unknown as FindingLine;
  it('deciding lines first; lower rung, outweighed and labelled counted-under go to More detail', () => {
    const f = {
      lines: [
        line('lower-rung', 'Counted for less'),
        line('alternative'),
        line('counted-under'),
        line('outweighed', 'Outweighed by x'),
        line('counted'),
        line('counted-under', 'Counted once, as vargottama'),
      ],
    } as unknown as FamilyReport;
    const { deciding, more } = familyLines(f);
    expect(deciding.map((l) => l.role)).toEqual(['counted', 'counted-under', 'alternative']);
    expect(more.map((l) => l.role)).toEqual(['lower-rung', 'outweighed', 'counted-under']);
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Why } from './why';

afterEach(cleanup);

/** Verse content the reader never sees (plan section 2; R1a B1). */
const OUT_OF_POLICY =
  /\b(kill\w*|death|die|dead|widow\w*|longevity|long-lived|sickly|several wives|maraka)\b|no bodily happiness/i;

async function open(ruleKey: string, locator: string): Promise<HTMLElement> {
  render(<Why ruleKey={ruleKey} locator={locator} />);
  const why = screen.getByTestId('why');
  await userEvent.setup().click(why.querySelector('summary') as HTMLElement);
  await within(why).findAllByTestId('why-verse', {}, { timeout: 5000 });
  return why;
}

describe('Why? shows only the clause a rule uses', () => {
  it.each([
    ['marriage.popular.mangal-dosha-moon-venus@1', 'BPHS 80.47 (x)'],
    ['marriage.bhavesh.7th-lord-debilitated-or-enemy@1', 'BPHS 18.5 (x)'],
    ['marriage.bhavesh.7th-lord-in-dusthana@1', 'BPHS 18.2 (x)'],
    ['marriage.bhava.dasha-of-7th-lord-or-occupant@1', 'BPHS 48.1 (x)'],
    ['marriage.karaka.dasha-of-venus@1', 'BPHS 60.1 (x)'],
    ['personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1', 'BPHS 12.5 (x)'],
    ['personality.bhava.malefic-aspects-1st-without-benefic@1', 'BPHS 12.3 (x)'],
  ])('%s: no out-of-policy clause, one translation per verse', async (key, locator) => {
    const why = await open(key, locator);
    expect(why.textContent).not.toMatch(OUT_OF_POLICY);
    const verses = within(why).getAllByTestId('why-verse');
    expect(within(why).getAllByTestId('why-translation')).toHaveLength(verses.length);
    // no second disclosure carrying the full translation
    expect(why.querySelectorAll('details')).toHaveLength(0);
  });

  it('says once per verse that the rest of the verse is not used', async () => {
    const why = await open('marriage.bhavesh.7th-lord-debilitated-or-enemy@1', 'BPHS 18.5 (x)');
    const first = within(why).getAllByTestId('why-translation')[0];
    expect(first?.textContent).toMatch(
      /^Our translation: When the lord of the 7th is in debilitation, .* \(The rest of the verse is not used here\.\)$/,
    );
    // BPHS 12.11a is quoted whole: no omission line
    const last = within(why).getAllByTestId('why-translation').at(-1);
    expect(last?.textContent).not.toMatch(/not used here/);
  });

  it("the shown clause of BPHS 80.47 is the definition, not the verse's result", async () => {
    const why = await open('marriage.popular.mangal-dosha-moon-venus@1', 'BPHS 80.47 (x)');
    const tr = within(why).getByTestId('why-translation').textContent;
    expect(tr).toMatch(/With Mars in the lagna, the 12th, the 4th, the 7th or the 8th/);
    expect(within(why).getByTestId('why-omitted').textContent).toBe(
      '(The rest of the verse is not used here.)',
    );
    expect(within(why).getByTestId('why-note').textContent).not.toMatch(/husband|wife/i);
  });
});

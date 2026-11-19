import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { generateNehru, tabTo, watchConsole } from './helpers';

const VERDICTS = /^(Favourable|Mixed|Challenging|Not enough data)$/;

/** R2: opens a domain card's "Why we say this" chevron, where the findings and Why? panels are. */
async function openWhyWeSay(page: Page, card: string): Promise<void> {
  const d = page.getByTestId(card).getByTestId('why-we-say');
  await d.locator('summary').first().click();
  await expect(d.getByTestId('family').first()).toBeVisible();
}

async function seriousViolations(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

test.describe('readings (Nehru, 1889-11-14 23:30 LMT, Allahabad)', () => {
  test('Marriage and Personality cards with verdicts, before the chart details', async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await generateNehru(page);
    await expect(page.getByTestId('readings-disclaimer')).toContainText(
      'traditional interpretations, not scientifically validated predictions',
    );
    for (const [id, title] of [
      ['domain-marriage', 'Marriage'],
      ['domain-personality', 'Personality and temperament'],
    ] as const) {
      const card = page.getByTestId(id);
      await expect(card.getByRole('heading', { level: 3 })).toHaveText(title);
      await expect(card.getByTestId('verdict')).toHaveText(VERDICTS);
      await expect(card.getByTestId('draft-badge')).toHaveText('Draft reading');
      await expect(card.getByTestId('domain-headline')).toBeVisible();
      await expect(card.getByTestId('domain-impact')).toBeVisible();
      // R2: the technical summary waits behind the chevron
      await expect(card.getByTestId('domain-summary')).toBeHidden();
    }
    // predictions first, charts as the appendix
    // periods: the marriage card's (every domain with period lines has its own)
    const top = async (id: string) =>
      (
        await (
          id === 'periods'
            ? page.getByTestId('domain-marriage').getByTestId(id)
            : page.getByTestId(id)
        ).boundingBox()
      )?.y ?? Number.POSITIVE_INFINITY;
    expect(await top('domain-marriage')).toBeLessThan(await top('periods'));
    expect(await top('periods')).toBeLessThan(await top('popular'));
    expect(await top('popular')).toBeLessThan(await top('chart-details'));
    expect(await top('chart-details')).toBeLessThan(await top('glossary'));
    await expect(page.getByTestId('popular').getByRole('heading')).toHaveText(
      'Mangal dosha (a marriage-matching check): popular tradition',
    );
    // the draft badge's tooltip
    const badge = page.getByTestId('domain-marriage').getByTestId('draft-badge');
    await badge.click();
    const tip = page.locator(`[id="${(await badge.getAttribute('aria-controls')) ?? ''}"]`);
    await expect(tip).toBeVisible();
    await expect(tip).toHaveText('Not yet reviewed by a qualified reader.');
    // no e-text locators in the reader-facing text
    expect(await page.getByTestId('readings').innerText()).not.toMatch(/etext:|raw_etexts/);
    expect(errors).toEqual([]);
  });

  test('Why? opens the Sanskrit verse in Devanagari with our translation', async ({ page }) => {
    const errors = watchConsole(page);
    await generateNehru(page);
    await openWhyWeSay(page, 'domain-marriage');
    const why = page
      .getByTestId('domain-marriage')
      .getByTestId('why-we-say')
      .getByTestId('why')
      .first();
    await expect(why.getByTestId('why-source')).toHaveText(/^Parashara, BPHS \d+\.\d+/);
    await why.locator('summary').click();
    const verse = why.getByTestId('why-verse').first();
    await expect(verse).toBeVisible();
    await expect(verse).toHaveText(/[ऀ-ॿ]/);
    await expect(verse).toHaveAttribute('lang', 'sa');
    await expect(why.getByTestId('why-translation').first()).toContainText('Our translation:');
    // Noto Sans Devanagari is fetched (self-hosted, CSP font-src 'self') and used
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.unicodeRange.toLowerCase());
    });
    expect(fonts.some((r) => r.includes('u+900'))).toBe(true);
    const family = await verse.evaluate((el) => getComputedStyle(el).fontFamily);
    const deva = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--font-devanagari'),
    );
    const first = (f: string) => (f.split(',')[0] ?? '').trim().replace(/['"]/g, '');
    expect(first(family)).toBe(first(deva));
    expect(first(family)).not.toBe('');
    expect(await seriousViolations(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('a period line has a Why? that opens to the verse in Devanagari', async ({ page }) => {
    const errors = watchConsole(page);
    await generateNehru(page);
    const periods = page.getByTestId('domain-marriage').getByTestId('periods');
    await periods.locator('summary').first().click();
    const why = periods.getByTestId('period').first().getByTestId('why');
    await expect(why.getByTestId('why-source')).toHaveText(/^Parashara, BPHS \d+\.\d+/);
    await why.locator('summary').click();
    const verse = why.getByTestId('why-verse').first();
    await expect(verse).toBeVisible();
    await expect(verse).toHaveText(/[ऀ-ॿ]/);
    await expect(verse).toHaveAttribute('lang', 'sa');
    await expect(why.getByTestId('why-note')).toContainText('Our note:');
    expect(errors).toEqual([]);
  });

  test('a glossary term opens its note by keyboard and closes with Escape', async ({ page }) => {
    const errors = watchConsole(page);
    await generateNehru(page);
    await openWhyWeSay(page, 'domain-marriage');
    const term = page
      .getByTestId('domain-marriage')
      .getByTestId('why-we-say')
      .locator('button.glossary-term')
      .first();
    await tabTo(page, term, 200);
    await expect(term).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(term).toHaveAttribute('aria-expanded', 'true');
    const note = page.locator(`[id="${(await term.getAttribute('aria-controls')) ?? ''}"]`);
    await expect(note).toBeVisible();
    await expect(note).toHaveText(/[ऀ-ॿ]/);
    expect(await seriousViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(note).toBeHidden();
    await expect(term).toBeFocused();
    // the note's link goes to the glossary at the end of the page
    await page.keyboard.press('Enter');
    await note.getByRole('link', { name: 'See the glossary' }).click();
    await expect(page.getByTestId('glossary')).toBeInViewport();
    // the report's fragment (the share data) is untouched
    await expect(page).toHaveURL(/\/report\/#v1:[A-Za-z0-9_-]+$/);
    await expect(page.getByTestId('domain-marriage')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('print media: readings expanded, Why? as its source line, glossary at the end', async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await generateNehru(page);
    // open one Why? on screen: on paper it still shows only its source line
    await openWhyWeSay(page, 'domain-marriage');
    const why = page
      .getByTestId('domain-marriage')
      .getByTestId('why-we-say')
      .getByTestId('why')
      .first();
    await why.locator('summary').click();
    await expect(why.getByTestId('why-verse').first()).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    const lower = page.locator('[data-testid="more-detail"] [data-testid="finding"]').first();
    await expect(lower).toBeVisible();
    await expect(lower.getByTestId('role-label')).toContainText(
      'Already outweighed by the finding above',
    );
    await expect(why.getByTestId('why-source')).toBeVisible();
    await expect(why.getByText('Source:')).toBeVisible();
    await expect(why.getByTestId('why-verse').first()).toBeHidden();
    await expect(page.getByTestId('glossary')).toBeVisible();
    await expect(page.getByTestId('draft-badge').first()).toBeHidden();
    await expect(
      page.getByTestId('domain-marriage').getByText('Draft reading: not yet reviewed'),
    ).toBeVisible();
    // glossary terms print as plain words
    const term = page.locator('button.glossary-term').first();
    await expect(term).toBeVisible();
    expect(await term.evaluate((el) => getComputedStyle(el).textDecorationLine)).toBe('none');
    // and the beforeprint hook opens More detail for real printing, leaving Why? closed
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    expect(
      await page
        .locator('details.more-detail')
        .evaluateAll((ds) => ds.every((d) => (d as HTMLDetailsElement).open)),
    ).toBe(true);
    await page
      .getByTestId('domain-personality')
      .getByTestId('why')
      .first()
      .evaluate((d) => {
        if ((d as HTMLDetailsElement).open) throw new Error('Why? opened for print');
      });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.emulateMedia({ media: 'screen' });
    await expect(lower).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('uncertain time: the card links the uncertainty panel without losing the chart', async ({
    page,
  }) => {
    const errors = watchConsole(page);
    await page.goto('generate/');
    await page.getByLabel('Name (optional)').fill('Jawaharlal Nehru');
    await page.getByLabel('Male', { exact: true }).check();
    await page.getByLabel('Date of birth').fill('1889-11-14');
    await page.getByLabel('How accurate is the birth time?').selectOption('window');
    await page.getByLabel('Plus or minus (minutes)').fill('30');
    await page.getByLabel('Time of birth (local clock)').fill('23:30');
    await page.getByLabel('Town or city').fill('Allah');
    await page.getByRole('option', { name: /Prayagraj, Uttar Pradesh, India/ }).click();
    await page.getByLabel('Time zone', { exact: true }).selectOption('lmt');
    await page.getByRole('button', { name: 'Generate birth chart' }).click();
    const card = page.getByTestId('domain-marriage');
    await expect(card.getByTestId('time-note')).toBeVisible();
    await card.getByRole('link', { name: 'See how your birth time affects this' }).click();
    await expect(page.getByTestId('uncertainty')).toBeInViewport();
    await expect(page.getByTestId('uncertainty')).toBeFocused();
    await expect(page).toHaveURL(/\/report\/#v1:[A-Za-z0-9_-]+$/);
    expect(errors).toEqual([]);
  });

  test('/about lists the glossary with the Sanskrit terms', async ({ page }) => {
    await page.goto('about/');
    const list = page.getByTestId('glossary-list');
    await expect(list.getByRole('term').first()).toContainText('Lagna');
    await expect(list).toContainText('लग्न');
    await expect(page.getByText(/Narlikar/)).toBeVisible();
  });
});

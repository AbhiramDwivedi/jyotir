import { expect, test, type Page } from '@playwright/test';
import { CITATION, JARGON } from '../src/test/jargon';
import { compareNehruWith, generateNehru, tabTo, watchConsole } from './helpers';

/**
 * R2: the report reads impact first. Before anything is opened the reader sees plain words only
 * (no technical term of the jargon list, no citation); opening "Why we say this" shows the
 * findings with their citations; print media shows everything, the impact layer first.
 */
const readingsText = (page: Page) => page.getByTestId('readings').innerText();

test('R2: the visible report has no technical words until a chevron is opened', async ({
  page,
}) => {
  const errors = watchConsole(page);
  await generateNehru(page);
  // the "Now:" line and the When lines may name the mahadasha and antardasha (STYLE.md section 6)
  const now = [
    ...(await page.getByTestId('when-now').allInnerTexts()),
    ...(await page.getByTestId('when-line').allInnerTexts()),
  ];
  for (const n of now)
    expect(JARGON.exec(n.replace(/\b(mahadasha|antardasha)\b/g, 'period'))?.[0]).toBeUndefined();
  const before = now.reduce((s, n) => s.split(n).join(''), await readingsText(page));
  expect(before).toContain('What this means for you');
  expect(before).toContain('Some real support, some strain');
  expect(before).toContain('Why we say this');
  expect(JARGON.exec(before)?.[0]).toBeUndefined();
  expect(CITATION.exec(before)?.[0]).toBeUndefined();
  // the marriage card: headline, impact and When before the chevrons
  const m = page.getByTestId('domain-marriage');
  await expect(m.getByTestId('when-line').first()).toBeVisible();
  await expect(m.getByTestId('family').first()).toBeHidden();
  // opening "Why we say this" shows the findings with their citations
  await m.getByTestId('why-we-say').locator('summary').first().click();
  await expect(m.getByTestId('family').first()).toBeVisible();
  const opened = await m.getByTestId('why-we-say').innerText();
  expect(opened).toMatch(/\(BPHS 18\.5\)/);
  expect(opened).toMatch(/lord of the seventh house/);
  await expect(m.getByTestId('why').first().getByTestId('why-source')).toHaveText(
    /^Parashara, BPHS \d+\.\d+/,
  );
  // the period list opens the same way
  const periods = m.getByTestId('periods');
  await expect(periods.getByTestId('period').first()).toBeHidden();
  await periods.locator('summary').first().click();
  await expect(periods.getByTestId('period').first()).toBeVisible();
  await expect(periods.getByTestId('period').first()).toContainText(/ntardasha|ahadasha/);
  // the popular block: a plain sentence, its working behind a chevron
  const pop = page.getByTestId('popular');
  await expect(pop.getByTestId('popular-impact')).toHaveText(
    /^By the classical rule you do not have mangal dosha\./,
  );
  await expect(pop.getByTestId('popular-text')).toBeHidden();
  expect(errors).toEqual([]);
});

test('R2: a chevron opens from the keyboard', async ({ page }) => {
  await generateNehru(page);
  const d = page.getByTestId('domain-personality').getByTestId('why-we-say');
  const summary = d.locator('summary').first();
  await tabTo(page, summary, 200);
  await expect(d).not.toHaveAttribute('open', '');
  await page.keyboard.press('Enter');
  await expect(d).toHaveAttribute('open', '');
  await expect(d.getByTestId('family').first()).toBeVisible();
});

test('R2: print media shows the technical text, after the impact layer', async ({ page }) => {
  await generateNehru(page);
  await page.emulateMedia({ media: 'print' });
  const m = page.getByTestId('domain-marriage');
  await expect(m.getByTestId('domain-impact')).toBeVisible();
  await expect(m.getByTestId('domain-summary')).toBeVisible();
  await expect(m.getByTestId('finding').first()).toBeVisible();
  await expect(m.getByTestId('period').first()).toBeVisible();
  await expect(page.getByTestId('popular-text')).toBeVisible();
  const text = await readingsText(page);
  expect(text).toMatch(/\(BPHS 18\.5\)/);
  expect(text.indexOf('What this means for you')).toBeLessThan(text.indexOf('(BPHS 18.5)'));
  // the beforeprint hook opens every chevron for real printing, and afterprint closes them again
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  expect(
    await page
      .locator('details.chevron')
      .evaluateAll((ds) => ds.every((d) => (d as HTMLDetailsElement).open)),
  ).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  expect(
    await page
      .locator('details.chevron')
      .evaluateAll((ds) => ds.every((d) => !(d as HTMLDetailsElement).open)),
  ).toBe(true);
});

test('R2: compatibility says what the score and doshas mean first', async ({ page }) => {
  const errors = watchConsole(page);
  await compareNehruWith(page, {
    date: '1899-08-01',
    time: '10:00',
    place: 'Delhi',
    option: /^Delhi, Delhi, India/,
  });
  const impact = page.getByTestId('compat-impact');
  await expect(impact).toBeVisible();
  await expect(impact.getByTestId('compat-dosha-plain')).toBeVisible();
  await expect(impact.getByTestId('compat-mangal-plain')).toContainText(/^By the classical rule/);
  const text = await impact.innerText();
  expect(text).not.toMatch(/Muhurta Chintamani|BPHS|\d+\.\d+/);
  await expect(page.getByTestId('koota-list')).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('koota-list')).toBeVisible();
  await expect(page.getByTestId('mangal-classical')).toContainText('BPHS 80.47');
  await page.emulateMedia({ media: 'screen' });
  await page.getByTestId('compat-detail').locator('summary').first().click();
  await expect(page.getByTestId('koota-list')).toBeVisible();
  const all = await page.getByTestId('compat-result').innerText();
  expect(all).not.toMatch(/Dosha\s*Dosha/);
  expect(errors).toEqual([]);
});

import { expect, test, type Page } from '@playwright/test';
import { generateNehru, watchConsole } from './helpers';

/**
 * R1b: fixes from the pre-release editorial review of the built site.
 * B3 lagna degree at the stated time; B2 no developer artefacts on any page; S7/S12/S13 report
 * wording; N1 print; N2/N4 landing and about copy; N3 phone width; N5/N7 as-of date.
 */

/** Developer artefacts that must never reach a reader (file names, e-text locators, line refs). */
const DEVELOPER = /\.py\b|raw_etexts|@|\.md\b| L\d/;
const DEATH = /\b(death|die|dies|died|widow\w*|kill\w*|maraka)\b/i;

async function generate(
  page: Page,
  o: { date: string; time?: string; plusMinus?: number; name?: string },
): Promise<void> {
  await page.goto('generate/');
  await page.getByLabel('Name (optional)').fill(o.name ?? 'Delhi test');
  await page.getByLabel('Date of birth').fill(o.date);
  if (o.time === undefined)
    await page.getByLabel('How accurate is the birth time?').selectOption('unknown');
  else {
    if (o.plusMinus !== undefined) {
      await page.getByLabel('How accurate is the birth time?').selectOption('window');
      await page.getByLabel('Plus or minus (minutes)').fill(String(o.plusMinus));
    }
    await page.getByLabel('Time of birth (local clock)').fill(o.time);
  }
  await page.getByLabel('Town or city').fill('Delhi');
  await page.getByRole('option', { name: /^Delhi, Delhi, India/ }).click();
  await page.getByRole('button', { name: 'Generate birth chart' }).click();
  await expect(page).toHaveURL(/\/horoscope\/report\/#v1:[A-Za-z0-9_-]+$/);
  await expect(page.getByTestId('chart-details')).toBeVisible();
}

/** Every artefact match with some context, for a readable failure. */
async function artefacts(page: Page): Promise<string[]> {
  const text = await page.locator('body').innerText();
  const re = new RegExp(`.{0,40}(?:${DEVELOPER.source}|${DEATH.source}).{0,40}`, 'gi');
  return text.match(re) ?? [];
}

async function scan(page: Page, where: string): Promise<void> {
  expect(await artefacts(page), `${where} (screen)`).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  expect(await artefacts(page), `${where} (print)`).toEqual([]);
  await page.emulateMedia({ media: 'screen' });
}

/** Rewrites the as-of date inside the page's #v1: link (deflate-raw + base64url JSON). */
async function withAsOf(page: Page, asOf: string): Promise<string> {
  return page.evaluate(async (date) => {
    const body = location.hash.slice('#v1:'.length);
    const b64 = body.replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const inflated = new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')),
    );
    const share = JSON.parse(await inflated.text()) as Record<string, unknown>;
    share.asOf = date;
    const deflated = new Response(
      new Blob([JSON.stringify(share)]).stream().pipeThrough(new CompressionStream('deflate-raw')),
    );
    const out = new Uint8Array(await deflated.arrayBuffer());
    let bin = '';
    for (const b of out) bin += String.fromCharCode(b);
    const enc = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${location.pathname}#v1:${enc}`;
  }, asOf);
}

test('B3: a ±30 min chart prints the lagna at the stated time (Delhi 2024-03-15 14:00 IST)', async ({
  page,
}) => {
  const errors = watchConsole(page);
  await generate(page, { date: '2024-03-15', time: '14:00', plusMinus: 30 });
  // Swiss Ephemeris at 08:30Z: Cancer 3°43′ (the segment representative, 14:04:25, was 4°40′)
  const lagna = page.getByTestId('planet-table').locator('tr[data-graha="Lagna"]');
  await expect(lagna).toContainText('Cancer');
  await expect(lagna).toContainText('3°43′');
  await expect(page.getByTestId('planets-note')).toHaveText(
    'At the stated birth time, 14:00 local time.',
  );
  // S12: one boundary notice at most, without decimals; the technical line in Chart details
  const near = page.locator('[data-code="BOUNDARY_NEAR"]');
  expect(await near.count()).toBeLessThanOrEqual(1);
  if ((await near.count()) === 1) await expect(near).not.toContainText(/\d\.\d/);
  await expect(page.locator('header').filter({ hasText: 'Delhi test' })).not.toContainText(
    'Lahiri',
  );
  await expect(page.getByTestId('chart-details').getByTestId('method-line')).toContainText(
    'UTC 2024-03-15T08:30:00Z',
  );
  expect(errors).toEqual([]);
});

test('B2: no page shows developer artefacts or death words (screen and print)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = watchConsole(page);
  for (const path of ['', 'generate/', 'people/', 'about/', 'compatibility/']) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await scan(page, `/${path}`);
  }
  await generateNehru(page);
  await scan(page, 'report, exact');
  await generate(page, { date: '2024-03-15', time: '14:00', plusMinus: 30 });
  await scan(page, 'report, ±30 min');
  await generate(page, { date: '2024-03-15' });
  await scan(page, 'report, unknown time');
  // compatibility with doshas and an exception (Graha Maitri, Muhurta Chintamani 6.33)
  await generate(page, { date: '1990-05-01', time: '10:00', name: 'Groom test' });
  await page.getByRole('button', { name: 'Save this person' }).click();
  await page.goto('compatibility/');
  await page
    .getByTestId('partner-groom')
    .getByLabel('Choose a saved person')
    .selectOption({ index: 1 });
  const b = page.getByTestId('partner-bride');
  await b.getByRole('button', { name: 'Enter details' }).click();
  await b.getByLabel('Name (optional)').fill('Bride test');
  await b.getByLabel('Female', { exact: true }).check();
  await b.getByLabel('Date of birth').fill('1991-07-10');
  await b.getByLabel('Time of birth (local clock)').fill('06:00');
  await b.getByLabel('Town or city').fill('Delhi');
  await b.getByRole('option', { name: /^Delhi, Delhi, India/ }).click();
  await b.getByRole('button', { name: 'Use these details for the Bride' }).click();
  await expect(page.getByTestId('compat-result')).toBeVisible();
  await expect(page.getByTestId('exception').first()).toContainText('Muhurta Chintamani 6.33');
  await scan(page, 'compatibility result');
  // S9: plain wording and the neutral line after the total
  const result = page.getByTestId('compat-result');
  await expect(result).not.toContainText(/Raw dosha|DoshaRaw|Vadha|3\/5\/7|->/);
  await expect(page.getByTestId('compat-verdict-note')).toHaveText(
    'An acceptable score is one favourable sign among many, not a verdict on the couple.',
  );
  expect(errors).toEqual([]);
});

test('S7, N1, N3: unknown time on a phone and on paper', async ({ page }) => {
  const errors = watchConsole(page);
  for (const width of [320, 360, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await generate(page, { date: '2024-03-15' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal scroll at ${String(width)} px`).toBe(0);
  }
  await expect(page.getByTestId('planets-note')).toContainText(
    'shown for 12:00 local time, the middle of the day',
  );
  await expect(page.getByTestId('md-dates').first()).toHaveText(/^from birth \(/);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-code="TIME_UNKNOWN"]')).toBeVisible();
  await expect(page.getByText('Open one to see its sub-periods (antardashas).')).toBeHidden();
  // S13: the engine line is the footer, not the print header
  await expect(page.getByTestId('print-header')).not.toContainText('Engine');
  await expect(page.getByTestId('provenance')).toBeVisible();
  await expect(page.getByTestId('provenance')).toContainText('fingerprint');
  // ADR 0014: a semver engine version, then the content version once readings are built
  await expect(page.getByTestId('provenance')).toHaveText(
    /^Engine \d+\.\d+\.\d+ · Content \d+\.\d+\.\d+-r\d+ · Swiss /,
  );
  expect(errors).toEqual([]);
});

test('N2, N4: landing and about copy', async ({ page }) => {
  await page.goto('');
  const main = page.locator('main');
  await expect(main).toContainText(
    'Your birth details never leave this device unless you share a link.',
  );
  await expect(main).toContainText('readings');
  await expect(main).toContainText('draft');
  await expect(main).not.toContainText('Modern Precision');
  await page.goto('about/');
  await expect(page.locator('main')).toContainText(
    'set aside when a benefic joins or aspects Mars',
  );
});

test('N5, N7: an old birth defaults to the end of the dasha cycle; a later link falls back', async ({
  page,
}) => {
  const errors = watchConsole(page);
  await generateNehru(page);
  // 1889 + 120 years: the cycle ends in 2009; the form sets the as-of there and says so
  const cycle = page.locator('[data-code="ASOF_CYCLE_END"]');
  await expect(cycle).toContainText('ends in 2009');
  await expect(page.getByText('Dasha as of 12 Nov 2009', { exact: true })).toBeVisible();
  // a link dated after the cycle (and after the computed periods) shows the report anyway
  await page.goto(await withAsOf(page, '2030-01-01'));
  await page.reload();
  await expect(page.getByTestId('chart-details')).toBeVisible();
  await expect(page.locator('[data-code="ASOF_CLAMPED"]')).toContainText(
    'This link asks for the periods as of 1 Jan 2030',
  );
  await expect(page.getByText('Dasha as of 12 Nov 2009', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

import { expect, test, type Page } from '@playwright/test';

/** Fails the test on any console error or CSP violation (no silent breakage of the static site). */
function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

async function fillNehru(page: Page, accuracy: 'exact' | 'window'): Promise<void> {
  await page.goto('generate/');
  await page.getByLabel('Name (optional)').fill('Jawaharlal Nehru');
  await page.getByLabel('Date of birth').fill('1889-11-14');
  if (accuracy === 'window') {
    await page.getByLabel('How accurate is the birth time?').selectOption('window');
    await page.getByLabel('Plus or minus (minutes)').fill('30');
  }
  await page.getByLabel('Time of birth (local clock)').fill('23:30');
  await page.getByLabel('Town or city').fill('Allah');
  await page.getByRole('option', { name: /Prayagraj, Uttar Pradesh, India/ }).click();
  // Old Indian records are in local mean time; tzdata's 1889 Asia/Kolkata offset (+05:21:10) is
  // a different clock, and with it 23:30 falls 1 minute after Leo rises.
  await page.getByLabel('Time zone', { exact: true }).selectOption('lmt');
  await page.getByRole('button', { name: 'Generate birth chart' }).click();
  await expect(page).toHaveURL(/\/horoscope\/report\/#v1:[A-Za-z0-9_-]+$/);
}

test('Nehru 1889-11-14 23:30 LMT, Allahabad: Cancer lagna, Moon in Cancer', async ({ page }) => {
  const errors = watchConsole(page);
  await fillNehru(page, 'exact');
  const report = page.getByTestId('report');
  await expect(report.getByRole('heading', { level: 1 })).toHaveText('Jawaharlal Nehru');
  await expect(report.getByText('Lagna Cancer', { exact: true })).toBeVisible();
  await expect(report.getByText('Moon Cancer', { exact: true })).toBeVisible();
  const table = page.getByTestId('planet-table');
  await expect(table.locator('tr[data-graha="Lagna"] td').first()).toHaveText('Cancer');
  await expect(table.locator('tr[data-graha="Moon"] td').first()).toHaveText('Cancer');
  // North chart: house 1 shows sign 4 (Cancer) and holds the Moon.
  const house1 = page.getByTestId('chart-D1').locator('g[data-house="1"]');
  await expect(house1).toHaveAttribute('data-sign', '3');
  await expect(house1).toContainText('Mo');
  await expect(page.getByTestId('domain-marriage').getByTestId('verdict')).toBeVisible();
  await expect(page.getByTestId('domain-personality').getByTestId('verdict')).toBeVisible();
  // South style toggle
  await page.getByRole('button', { name: 'South Indian' }).click();
  await expect(page.getByTestId('chart-D1').locator('svg[data-chart-style="south"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a ±30 min window lists the lagna change', async ({ page }) => {
  const errors = watchConsole(page);
  await fillNehru(page, 'window');
  await expect(page.getByTestId('boundary-events')).toContainText(
    'Lagna changes from Cancer to Leo at 23:35',
  );
  expect(errors).toEqual([]);
});

test('a DST fold asks earlier or later, never defaults', async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto('generate/');
  await page.getByLabel('Date of birth').fill('2021-11-07');
  await page.getByLabel('Time of birth (local clock)').fill('01:30');
  await page.getByRole('button', { name: 'Enter coordinates instead' }).click();
  await page.getByLabel('Latitude (north positive)').fill('40.7128');
  await page.getByLabel('Longitude (east positive)').fill('-74.006');
  await page.getByLabel('Time-zone name').fill('America/New_York');
  await page.getByRole('button', { name: 'Generate birth chart' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('This time happened twice');
  await dialog.getByRole('button', { name: /The later instant/ }).click();
  await expect(page.getByTestId('report')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a damaged link explains itself', async ({ page }) => {
  await page.goto('report/#v1:not-a-real-link');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('damaged');
});

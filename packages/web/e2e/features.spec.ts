import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expectVisibleFocus, generateNehru, tabTo, watchConsole } from './helpers';

async function axe(page: Page): Promise<void> {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  const bad = r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(bad).toEqual([]);
}

test.describe('place search', () => {
  test('keyboard: arrows and Enter pick a place; Devanagari works', async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto('generate/');
    const box = page.getByLabel('Town or city');
    await box.fill('Bomb');
    await expect(page.getByRole('option', { name: /Mumbai, Maharashtra, India/ })).toBeVisible();
    await expect(page.getByRole('listbox').getByRole('option').first()).toContainText(
      'Asia/Kolkata',
    );
    await box.press('ArrowDown');
    await box.press('Enter');
    await expect(box).toHaveValue('Mumbai, Maharashtra, India');
    await expect(page.getByRole('listbox')).toBeHidden();
    await box.fill('दिल्ली');
    await expect(page.getByRole('option', { name: /Delhi, Delhi, India/ })).toBeVisible();
    await box.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('not found: coordinates show the nearest known town and its zone', async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto('generate/');
    await page.getByLabel('Town or city').fill('Xqzv');
    await page.getByRole('button', { name: 'Not found? Enter coordinates' }).click();
    await page.getByLabel('Latitude (north positive)').fill('25.45');
    await page.getByLabel('Longitude (east positive)').fill('81.85');
    const near = page.getByTestId('nearest-place');
    await expect(near).toContainText('Prayagraj, Uttar Pradesh, India');
    await expect(near).toContainText('Asia/Kolkata');
    await near.getByRole('button', { name: 'Use Asia/Kolkata' }).click();
    await expect(page.getByLabel('Time-zone name')).toHaveValue('Asia/Kolkata');
    expect(errors).toEqual([]);
  });
});

test.describe('saved people', () => {
  test('save from the report, rename, export, delete, import', async ({ page }) => {
    const errors = watchConsole(page);
    await generateNehru(page);
    await page.getByRole('button', { name: 'Save this person' }).click();
    await expect(page.getByRole('button', { name: 'Saved on this device' })).toBeDisabled();
    await page.getByRole('link', { name: 'See saved people' }).click();
    await expect(page).toHaveURL(/\/people\/$/);
    await expect(page.getByTestId('people-privacy')).toContainText('only in this browser');
    const list = page.getByTestId('people-list');
    await expect(list).toContainText('Jawaharlal Nehru');
    await expect(list).toContainText('14 Nov 1889, 23:30 · Prayagraj, Uttar Pradesh, India');

    await page.getByRole('button', { name: 'Rename Jawaharlal Nehru' }).click();
    await page.getByLabel('New name').fill('Panditji');
    await page.getByRole('button', { name: 'Save name' }).click();
    await expect(list).toContainText('Panditji');

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export all as JSON' }).click();
    const file = await (await download).path();
    const exported = JSON.parse(readFileSync(file, 'utf8')) as {
      format: string;
      people: { share: { name: string } }[];
    };
    expect(exported.format).toBe('jyotir.people');
    expect(exported.people.map((p) => p.share.name)).toEqual(['Panditji']);

    await page.getByRole('button', { name: 'Delete Panditji' }).click();
    await page.getByRole('button', { name: 'Yes, delete Panditji' }).click();
    await expect(page.getByText('No one is saved yet.', { exact: false })).toBeVisible();

    await page.getByLabel('Import a JSON file').setInputFiles(file);
    await expect(page.getByTestId('import-result')).toHaveText('1 person imported.');
    await expect(list).toContainText('Panditji');
    await page.getByRole('link', { name: 'Open the chart of Panditji' }).click();
    await expect(page.getByTestId('report').getByRole('heading', { level: 1 })).toHaveText(
      'Panditji',
    );
    expect(errors).toEqual([]);
  });

  test('opening a shared link never saves anyone', async ({ page, browser }) => {
    await generateNehru(page);
    const link = page.url();
    const fresh = await browser.newContext();
    const p2 = await fresh.newPage();
    await p2.goto(link);
    await expect(p2.getByTestId('report')).toBeVisible();
    expect(await p2.evaluate(() => localStorage.getItem('jyotir.people.v1'))).toBeNull();
    await p2.goto(link.replace(/report\/#.*$/, 'people/'));
    await expect(p2.getByText('No one is saved yet.', { exact: false })).toBeVisible();
    await fresh.close();
  });
});

async function compareNehruWith(
  page: Page,
  bride: { date: string; time?: string; place: string; option: RegExp },
): Promise<void> {
  await generateNehru(page);
  await page.getByRole('button', { name: 'Save this person' }).click();
  await page.goto('compatibility/');
  const groom = page.getByTestId('partner-groom');
  await groom.getByLabel('Choose a saved person').selectOption({ index: 1 });
  await expect(page.getByTestId('chosen-groom')).toHaveText('Jawaharlal Nehru');
  const b = page.getByTestId('partner-bride');
  await b.getByRole('button', { name: 'Enter details' }).click();
  await b.getByLabel('Name (optional)').fill('Test Bride');
  await b.getByLabel('Female', { exact: true }).check();
  await b.getByLabel('Date of birth').fill(bride.date);
  if (bride.time === undefined)
    await b.getByLabel('How accurate is the birth time?').selectOption('unknown');
  else await b.getByLabel('Time of birth (local clock)').fill(bride.time);
  await b.getByLabel('Town or city').fill(bride.place);
  await b.getByRole('option', { name: bride.option }).click();
  await b.getByRole('button', { name: 'Use these details for the Bride' }).click();
  await expect(page.getByTestId('compat-result')).toBeVisible();
}

test.describe('compatibility', () => {
  test('8 kootas, total of 36, exceptions, mangal blocks, pair link', async ({ page }) => {
    const errors = watchConsole(page);
    await compareNehruWith(page, {
      date: '1899-08-01',
      time: '10:00',
      place: 'Delhi',
      option: /^Delhi, Delhi, India/,
    });
    const total = page.getByTestId('compat-total');
    await expect(total).toHaveText(/^\d+(\.5)? of 36 points$/);
    const rows = page.getByTestId('koota-list').locator('li[data-koota]');
    await expect(rows).toHaveCount(8);
    await expect(rows.first()).toContainText('Varna');
    await expect(rows.first()).toContainText(/of 1/);
    await expect(rows.first()).toContainText("The groom's varna is");
    await expect(page.getByTestId('exceptions')).toBeVisible();
    await expect(page.getByTestId('mangal-classical')).toContainText('BPHS 80.47');
    await expect(page.getByTestId('mangal-popular')).toContainText(
      'Popular tradition, not in classical texts',
    );
    const text = (await page.getByTestId('compat-result').innerText()).toLowerCase();
    expect(text).not.toContain('%');
    expect(text).not.toMatch(/\b(death|die|widow|widowhood)\b/);
    // the pair link reproduces the result
    await expect(page).toHaveURL(/\/compatibility\/#v1pair:[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    const shown = await total.innerText();
    const share = await page.getByLabel('Compatibility share link').inputValue();
    expect(share).toBe(page.url());
    await page.goto('about/');
    await page.goto(share);
    await expect(page.getByTestId('compat-total')).toHaveText(shown);
    // each person's own report (with predict's marriage reading), no combined reading
    const readings = page.getByTestId('person-readings');
    await readings.getByRole('link', { name: 'Test Bride: report and marriage reading' }).click();
    await expect(page).toHaveURL(/\/horoscope\/report\/#v1:[A-Za-z0-9_-]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test Bride');
    await expect(page.getByTestId('domain-marriage').getByTestId('verdict')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('an unknown birth time shows every possible total', async ({ page }) => {
    const errors = watchConsole(page);
    await compareNehruWith(page, {
      date: '1917-11-19',
      place: 'Allahabad',
      option: /Prayagraj, Uttar Pradesh, India/,
    });
    // 19 Nov 1917: the Moon changes nakshatra during the day (Moon segments > 1).
    await expect(page.getByTestId('pair-table').locator('tbody tr')).not.toHaveCount(1);
    await expect(page.getByTestId('compat-total')).toContainText('depending on the birth time');
    await expect(page.getByTestId('compat-total')).toHaveText(
      /^\d+(\.5)?( or \d+(\.5)?)+ of 36 points, depending on the birth time$/,
    );
    await expect(page.getByTestId('mangal-classical')).toContainText('birth time unknown');
    expect(errors).toEqual([]);
  });
});

test.describe('print', () => {
  test('report: print media hides controls and shows the compact header and footer', async ({
    page,
  }) => {
    await generateNehru(page);
    await page.emulateMedia({ media: 'print' });
    for (const hidden of [
      page.getByRole('navigation', { name: 'Main' }),
      page.getByTestId('print-button'),
      page.getByTestId('save-person'),
      page.getByTestId('site-footer'),
      page.getByLabel('Share link'),
      page.getByRole('group', { name: 'Chart style' }),
    ])
      await expect(hidden).toBeHidden();
    await expect(page.getByTestId('print-header')).toBeVisible();
    await expect(page.getByTestId('print-header')).toContainText('Jawaharlal Nehru');
    await expect(page.getByTestId('print-header')).not.toContainText('fingerprint');
    await expect(page.getByTestId('provenance')).toContainText('fingerprint');
    await expect(page.getByTestId('print-footer')).toBeVisible();
    await expect(page.getByTestId('print-footer')).toContainText('GeoNames');
    await expect(page.getByTestId('chart-D1')).toBeVisible();
    await expect(page.getByTestId('planet-table')).toBeVisible();
    const avoid = await page
      .getByTestId('chart-D1')
      .locator('figure')
      .evaluate((el) => getComputedStyle(el).breakInside);
    expect(avoid).toBe('avoid');
    await page.emulateMedia({ media: 'screen' });
    await expect(page.getByTestId('print-header')).toBeHidden();
  });

  test('the button waits for fonts, then opens the print dialog', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { printed: number }).printed = 0;
      window.print = () => {
        (window as unknown as { printed: number }).printed++;
      };
    });
    await generateNehru(page);
    await page.getByRole('button', { name: 'Print / Save as PDF' }).click();
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed))
      .toBe(1);
  });
});

test('offline: after one visit the report renders with the network off', async ({
  page,
  context,
}) => {
  await generateNehru(page);
  const link = page.url();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // a controlled reload caches what the engine worker fetches (zone index, wasm)
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await expect(page.getByTestId('report')).toBeVisible();
  await context.setOffline(true);
  await page.goto(link);
  await page.reload();
  await expect(page.getByTestId('report')).toBeVisible();
  await expect(
    page.getByTestId('planet-table').locator('tr[data-graha="Lagna"] td').first(),
  ).toHaveText('Cancer');
  await page.goto('compatibility/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Compatibility');
  await context.setOffline(false);
});

test('keyboard only: form -> report -> save -> compatibility', async ({ page }) => {
  const errors = watchConsole(page);
  await page.goto('generate/');
  const k = page.keyboard;
  const name = page.getByLabel('Name (optional)');
  await tabTo(page, name);
  await expectVisibleFocus(name);
  await k.type('Jawaharlal Nehru');
  // radio group: Tab lands on the checked radio ("Prefer not to say"), arrows move the choice
  await tabTo(page, page.getByLabel('Prefer not to say'));
  await k.press('ArrowLeft');
  await k.press('ArrowLeft');
  await expect(page.getByLabel('Male', { exact: true })).toBeChecked();
  await tabTo(page, page.getByLabel('Date of birth'));
  await k.type('11141889');
  const time = page.getByLabel('Time of birth (local clock)');
  await tabTo(page, time);
  await k.type('1130P');
  await tabTo(page, page.getByLabel('Town or city'));
  await k.type('Allahabad');
  await expect(page.getByRole('option', { name: /Prayagraj/ })).toBeVisible();
  await k.press('ArrowDown');
  await k.press('Enter');
  const tz = page.getByLabel('Time zone', { exact: true });
  await tabTo(page, tz);
  await tz.selectOption('lmt'); // native select: keyboard selection is browser chrome
  const submit = page.getByRole('button', { name: 'Generate birth chart' });
  await tabTo(page, submit);
  await expectVisibleFocus(submit);
  await k.press('Enter');
  await expect(page.getByTestId('report')).toBeVisible();
  await expect(
    page.getByTestId('planet-table').locator('tr[data-graha="Lagna"] td').first(),
  ).toHaveText('Cancer');
  const save = page.getByRole('button', { name: 'Save this person' });
  await tabTo(page, save);
  await expectVisibleFocus(save);
  await k.press('Enter');
  await expect(page.getByRole('button', { name: 'Saved on this device' })).toBeVisible();
  const nav = page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Compatibility' });
  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await tabTo(page, nav);
  await k.press('Enter');
  await expect(page).toHaveURL(/\/compatibility\/$/);
  const pick = page.getByTestId('partner-groom').getByLabel('Choose a saved person');
  await tabTo(page, pick);
  await pick.selectOption({ index: 1 });
  await expect(page.getByTestId('chosen-groom')).toHaveText('Jawaharlal Nehru');
  expect(errors).toEqual([]);
});

test.describe('accessibility (axe)', () => {
  test('/, /generate, /people: no serious or critical violations', async ({ page }) => {
    for (const path of ['', 'generate/', 'people/', 'about/']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await axe(page);
    }
  });

  test('/report and /compatibility with results', async ({ page }) => {
    await generateNehru(page);
    await axe(page);
    await compareNehruWith(page, {
      date: '1899-08-01',
      time: '10:00',
      place: 'Delhi',
      option: /^Delhi, Delhi, India/,
    });
    await axe(page);
  });

  test('/compatibility before choosing anyone', async ({ page }) => {
    await page.goto('compatibility/');
    await expect(page.getByTestId('partner-groom')).toBeVisible();
    await axe(page);
  });
});

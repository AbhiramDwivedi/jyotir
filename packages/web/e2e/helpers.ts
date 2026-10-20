import { expect, type Locator, type Page } from '@playwright/test';

/** Collects console errors and page errors (CSP violations included). */
export function watchConsole(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** Nehru, 1889-11-14 23:30 local mean time, Allahabad (published: Cancer lagna, Moon Cancer). */
export async function generateNehru(page: Page): Promise<void> {
  await page.goto('generate/');
  await page.getByLabel('Name (optional)').fill('Jawaharlal Nehru');
  await page.getByLabel('Male', { exact: true }).check();
  await page.getByLabel('Date of birth').fill('1889-11-14');
  await page.getByLabel('Time of birth (local clock)').fill('23:30');
  await page.getByLabel('Town or city').fill('Allah');
  await page.getByRole('option', { name: /Prayagraj, Uttar Pradesh, India/ }).click();
  await page.getByLabel('Time zone', { exact: true }).selectOption('lmt');
  await page.getByRole('button', { name: 'Generate birth chart' }).click();
  await expect(page).toHaveURL(/\/horoscope\/report\/#v1:[A-Za-z0-9_-]+$/);
  await expect(page.getByTestId('report')).toBeVisible();
}

/** Presses Tab until `target` has focus (fails if it is not reachable by keyboard). */
export async function tabTo(page: Page, target: Locator, max = 80): Promise<void> {
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('target not reachable with Tab');
}

/** The focused element draws a visible outline (focus-visible styles). */
export async function expectVisibleFocus(target: Locator): Promise<void> {
  const outline = await target.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThanOrEqual(2);
}

/** Nehru (saved) as the groom and a typed bride on the compatibility page, up to the result. */
export async function compareNehruWith(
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

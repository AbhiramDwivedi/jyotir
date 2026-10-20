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

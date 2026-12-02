// Quick-start guide: a one-page pop-up opened from each tool's header.
// Add a tool here when it gets its guide.
import { test, expect } from './fixtures.js';

const SECTIONS = ['Before you start', 'Steps', 'Check the result', 'If something looks wrong'];
const tools = [
  { id: 'gradebridge', name: 'GradeBridge', button: '#helpBtn', dialog: '#helpModal', mentions: /Grades → Enter Grades → Import/ },
  { id: 'exambridge', name: 'ExamBridge', button: '#quickStartBtn', dialog: '#quickStart', mentions: /Faculty Review/ },
  { id: 'itembridge', name: 'ItemBridge', button: '#quickStartBtn', dialog: '#quickStart', mentions: /Item\/Question Analysis/ },
  { id: 'questionbridge', name: 'QuestionBridge', button: '#quickStartBtn', dialog: '#quickStart', mentions: /Parse pasted questions/ },
  { id: 'groupbridge', name: 'GroupBridge', button: '#quickStartBtn', dialog: '#quickStart', mentions: /Course Tools → Groups, click Import/ },
  { id: 'syllabusbridge', name: 'SyllabusBridge', button: '#quickStartBtn', dialog: '#quickStart', mentions: /Export edited Word syllabus/ },
  { id: 'calendarbridge', name: 'CalendarBridge', button: '#quickStartBtn', dialog: '#quickStart', mentions: /Compare revised syllabus/ },
];

// While printing, nothing outside the guide may be visible.
const visibleOutside = (page, dialog) => page.evaluate(sel => {
  const guide = document.querySelector(sel);
  return [...document.body.querySelectorAll('*')].filter(el => !guide.contains(el) && !el.contains(guide)
    && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map(el => el.tagName + (el.id ? '#' + el.id : '')).slice(0, 5);
}, dialog);

for (const tool of tools) {
  test(`${tool.name}: Quick start opens from the header with the standard sections`, async ({ page, openTool }) => {
    await openTool(tool.id);
    const button = page.locator(tool.button);
    await expect(button).toHaveAccessibleName('Quick start');
    await button.click();
    const guide = page.locator(tool.dialog);
    await expect(guide).toBeVisible();
    await expect(guide.locator('.ft-dialog-title')).toHaveText(`${tool.name} quick start`);
    await expect(guide.locator('h3')).toHaveText(SECTIONS);
    await expect(guide).toContainText(tool.mentions);
    // The real support address is filled in, so it also appears on paper.
    const email = await page.locator('.ft-support a').textContent();
    await expect(guide.locator('[data-ft-support-email] a')).toHaveText(email);
    await page.keyboard.press('Escape');
    await expect(guide).toBeHidden();
    await expect(button).toBeFocused();
  });

  test(`${tool.name}: Print prints only the quick start`, async ({ page, openTool }) => {
    await openTool(tool.id);
    // Record the print request instead of opening the browser's print window.
    await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed += 1; }; });
    await page.locator(tool.button).click();
    const guide = page.locator(tool.dialog);
    await guide.getByRole('button', { name: 'Print guide' }).click();
    expect(await page.evaluate(() => window.__printed)).toBe(1);

    await page.emulateMedia({ media: 'print' });
    await expect(guide).toBeVisible();
    await expect(guide.locator('h3').first()).toBeVisible();
    await expect(guide.getByRole('button', { name: 'Print guide' })).toBeHidden();
    await expect(page.locator('.ft-topbar').first()).toBeHidden();
    expect(await visibleOutside(page, tool.dialog)).toEqual([]);

    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.emulateMedia({ media: 'screen' });
    await expect(page.locator('html')).not.toHaveClass(/ft-print-dialog/);
    await expect(page.locator('.ft-topbar').first()).toBeVisible();
  });

  test(`${tool.name}: the browser's own Print prints just the open quick start`, async ({ page, openTool }) => {
    await openTool(tool.id);
    await page.locator(tool.button).click();
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.ft-topbar').first()).toBeHidden();
    await expect(page.locator(tool.dialog)).toBeVisible();
    expect(await visibleOutside(page, tool.dialog)).toEqual([]);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await page.emulateMedia({ media: 'screen' });
    await expect(page.locator('.ft-topbar').first()).toBeVisible();
  });

  test(`${tool.name}: the quick start fits a phone screen`, async ({ page, openTool }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openTool(tool.id);
    await page.locator(tool.button).click();
    await expect(page.locator(tool.dialog)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

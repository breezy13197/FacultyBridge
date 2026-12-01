// "Where do I get this file?" help below the ExamBridge and ItemBridge upload zones.
// No files are loaded; the checks only cover the help panel and the upload controls.
import { test, expect } from './fixtures.js';

const tools = [
  { id: 'exambridge', name: 'ExamBridge', choose: '#chooseBtn', notice: '#uploadError', mentions: /Export Type to Faculty Review/, wrongFile: /not a score or results report/ },
  { id: 'itembridge', name: 'ItemBridge', choose: '#chooseFile', notice: '#uploadNotice', mentions: /Answer Choice Text, and Categories/, wrongFile: /score report or grade export will not work/ },
];

for (const tool of tools) {
  test(`${tool.name}: "Where do I get this file?" starts closed and opens with the keyboard`, async ({ page, openTool }) => {
    await openTool(tool.id);
    const help = page.locator('#fileHelp');
    const summary = help.locator('summary');
    const steps = help.locator('.ft-file-help-body');

    await expect(summary).toHaveText('Where do I get this file?');
    await expect(help).not.toHaveAttribute('open', '');
    await expect(steps).toBeHidden();

    // Opening the help must not open the file picker.
    let pickerOpened = false;
    page.on('filechooser', () => { pickerOpened = true; });
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(help).toHaveAttribute('open', '');
    await expect(steps).toBeVisible();
    await expect(steps.locator('ol > li')).toHaveCount(4);
    await expect(steps).toContainText(tool.mentions);
    await expect(steps).toContainText(tool.wrongFile);
    expect(pickerOpened).toBe(false);

    await page.keyboard.press('Enter');
    await expect(steps).toBeHidden();
    await page.keyboard.press('Space');
    await expect(steps).toBeVisible();
  });

  test(`${tool.name}: the help's focus ring uses the strong identity color`, async ({ page, openTool }) => {
    await openTool(tool.id);
    await page.locator('#fileHelp summary').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const [ring, strong] = await page.locator('#fileHelp summary').evaluate(el => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--ft-brand-700)';
      el.append(probe);
      const strong = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(el).outlineColor, strong];
    });
    expect(ring).toBe(strong);
  });

  test(`${tool.name}: upload problems show above the help, next to the drop zone`, async ({ page, openTool }) => {
    await openTool(tool.id);
    const noticeFirst = await page.evaluate(sel => {
      const notice = document.querySelector(sel), help = document.querySelector('#fileHelp');
      return Boolean(notice.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING);
    }, tool.notice);
    expect(noticeFirst).toBe(true);
  });

  test(`${tool.name}: the file picker still opens after using the help`, async ({ page, openTool }) => {
    await openTool(tool.id);
    await page.locator('#fileHelp summary').click();
    const chooser = page.waitForEvent('filechooser');
    await page.locator(tool.choose).click();
    await chooser;
  });

  test(`${tool.name}: the opened help fits a phone screen`, async ({ page, openTool }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openTool(tool.id);
    await page.locator('#fileHelp summary').click();
    await expect(page.locator('#fileHelp .ft-file-help-body')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

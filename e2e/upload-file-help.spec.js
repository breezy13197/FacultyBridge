// "Where do I get this file?" help below the ExamBridge and ItemBridge upload zones.
// No files are loaded; the checks only cover the help panel and the upload controls.
import { test, expect } from './fixtures.js';

const tools = [
  { id: 'exambridge', name: 'ExamBridge', choose: '#chooseBtn', mentions: /Export or print the exam to Word/, wrongFile: /not a score or results report/ },
  { id: 'itembridge', name: 'ItemBridge', choose: '#chooseFile', mentions: /Item Analysis/, wrongFile: /score report or grade export will not work/ },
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

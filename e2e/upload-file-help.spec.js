// "Where do I get this file?" help below each tool's upload zone.
// No files are loaded; the checks only cover the help panel and the upload controls.
import { test, expect } from './fixtures.js';

const WHERE = 'Where do I get this file?';
const tools = [
  { id: 'exambridge', name: 'ExamBridge', help: '#fileHelp', summary: WHERE, choose: '#chooseBtn', notice: '#uploadError', mentions: /Export Type to Faculty Review/, wrongFile: /not a score or results report/ },
  { id: 'itembridge', name: 'ItemBridge', help: '#fileHelp', summary: WHERE, choose: '#chooseFile', notice: '#uploadNotice', mentions: /Answer Choice Text, and Categories/, wrongFile: /score report or grade export will not work/ },
  { id: 'gradebridge', name: 'GradeBridge (ExamSoft file)', help: '#examFileHelp', summary: 'Where do I get the ExamSoft file?', choose: '#examDrop button', notice: '#examStatus', mentions: /Reporting\/Scoring tab/, wrongFile: /not Item\/Question Analysis/ },
  { id: 'gradebridge', name: 'GradeBridge (Brightspace file)', help: '#brightFileHelp', summary: 'Where do I get the Brightspace file?', choose: '#brightDrop button', notice: '#brightStatus', mentions: /Key Field, choose Org Defined ID/, wrongFile: /not Export to Excel/ },
  { id: 'groupbridge', name: 'GroupBridge', help: '#fileHelp', summary: WHERE, choose: '#chooseBtn', notice: '#uploadStatus', mentions: /Key Field, choose Both/, wrongFile: /Org Defined ID alone has no usernames/ },
  { id: 'questionbridge', name: 'QuestionBridge', help: '#fileHelp', summary: 'Which question file can I use?', choose: '#chooseFile', notice: '#parseStatus', screen: 'upload', steps: 3, mentions: /Word template/, wrongFile: /PDF, a scanned page, or a score or results report will not work/ },
  { id: 'calendarbridge', name: 'CalendarBridge', help: '#fileHelp', summary: WHERE, choose: '#chooseFile', notice: '#uploadError', mentions: /Microsoft Word \(\.docx\)/, wrongFile: /PDF will not work/ },
  { id: 'syllabusbridge', name: 'SyllabusBridge', help: '#fileHelp', summary: WHERE, choose: '#choose', notice: '#uploadError', mentions: /Microsoft Word \(\.docx\)/, wrongFile: /PDF will not work/ },
];

async function openUpload(page, openTool, tool) {
  await openTool(tool.id);
  if (tool.screen) await page.locator(`[data-screen="${tool.screen}"]`).click();
}

for (const tool of tools) {
  test(`${tool.name}: "Where do I get this file?" starts closed and opens with the keyboard`, async ({ page, openTool }) => {
    await openUpload(page, openTool, tool);
    const help = page.locator(tool.help);
    const summary = help.locator('summary');
    const steps = help.locator('.ft-file-help-body');

    await expect(summary).toHaveText(tool.summary);
    await expect(help).not.toHaveAttribute('open', '');
    await expect(steps).toBeHidden();

    // Opening the help must not open the file picker.
    let pickerOpened = false;
    page.on('filechooser', () => { pickerOpened = true; });
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(help).toHaveAttribute('open', '');
    await expect(steps).toBeVisible();
    await expect(steps.locator('ol > li')).toHaveCount(tool.steps ?? 4);
    await expect(steps).toContainText(tool.mentions);
    await expect(steps).toContainText(tool.wrongFile);
    // A tool's own details{} styling must not change the shared panel's spacing.
    await expect(help).toHaveCSS('padding-left', '0px');
    expect(pickerOpened).toBe(false);

    await page.keyboard.press('Enter');
    await expect(steps).toBeHidden();
    await page.keyboard.press('Space');
    await expect(steps).toBeVisible();
  });

  test(`${tool.name}: the help's focus ring uses the strong identity color`, async ({ page, openTool }) => {
    await openUpload(page, openTool, tool);
    await page.locator(tool.help).locator('summary').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const [ring, strong] = await page.locator(tool.help).locator('summary').evaluate(el => {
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
    await openUpload(page, openTool, tool);
    const noticeFirst = await page.evaluate(([sel, helpSel]) => {
      const notice = document.querySelector(sel), help = document.querySelector(helpSel);
      return Boolean(notice.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING);
    }, [tool.notice, tool.help]);
    expect(noticeFirst).toBe(true);
  });

  test(`${tool.name}: the file picker still opens after using the help`, async ({ page, openTool }) => {
    await openUpload(page, openTool, tool);
    await page.locator(tool.help).locator('summary').click();
    const chooser = page.waitForEvent('filechooser');
    await page.locator(tool.choose).click();
    await chooser;
  });

  test(`${tool.name}: the opened help fits a phone screen`, async ({ page, openTool }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openUpload(page, openTool, tool);
    await page.locator(tool.help).locator('summary').click();
    await expect(page.locator(tool.help).locator('.ft-file-help-body')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

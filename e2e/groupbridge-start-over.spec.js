import { test, expect } from './fixtures.js';
import { groupRosterCsv } from './workflows.js';

// Start Over, a new roster file, and Regenerate replace groups faculty may have edited.
// Each must ask first, and Cancel or Escape must keep everything. Synthetic data only.
const csvFile = (name, text) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
const otherRosterCsv = 'Last Name,First Name,Username,Org Defined ID,Exam 1 Points Grade\r\n' +
  'Evans,Eve,eevans,00005,60\r\nFord,Finn,fford,00006,75\r\nGray,Gia,ggray,00007,85\r\n';
const dialog = (page, name) => page.getByRole('dialog', { name });
const members = page => page.locator('.member').allTextContents();
// Generating runs in the background ("Working…"); wait until the buttons are back before using the new cards.
const generated = async page => { await expect(page.locator('#regenerateBtn')).toHaveText(/Regenerate/); await expect(page.locator('#regenerateBtn')).toBeEnabled(); };

// Upload, add a rule, generate two groups, and type group codes.
async function editedGroups(page, openTool, { rule = true } = {}) {
  await openTool('groupbridge');
  await page.locator('#fileInput').setInputFiles(csvFile('roster.csv', groupRosterCsv));
  await page.locator('#toConfig').click();
  await page.locator('#groupCount').fill('2');
  await page.locator('#balanceCol').selectOption('Exam 1 Points Grade');
  if (rule) await page.locator('#addConstraint').click();
  await page.locator('#generateBtn').click();
  await expect(page.locator('.member')).toHaveCount(4);
  await page.locator('#toExport').click();
  await page.locator('#gCode0').fill('G1');
  await page.locator('#gCode1').fill('G2');
  await expect(page.locator('#downloadBright')).toBeEnabled();
  return { before: await members(page), rules: await page.evaluate(() => constraints.length) };
}
async function expectKept(page, { before, rules }) {
  expect(await page.evaluate(() => groups.length)).toBe(2);
  expect(await page.evaluate(() => groups.map(g => g.code))).toEqual(['G1', 'G2']);
  expect(await page.evaluate(() => constraints.length)).toBe(rules);
  expect(await page.evaluate(() => students.map(s => s.username || s.user || s.id).length)).toBe(4);
  await page.locator('.step[data-step="4"]').click();
  await expect(page.locator('#gCode0')).toHaveValue('G1');
  await page.locator('.step[data-step="3"]').click();
  expect(await members(page)).toEqual(before);
}

test.describe('GroupBridge asks before clearing groups', () => {
  test('Start Over asks; Escape and Cancel keep everything; confirming clears it', async ({ page, openTool }) => {
    const kept = await editedGroups(page, openTool);
    expect(kept.rules).toBe(1);
    await page.locator('.step[data-step="1"]').click();

    await page.locator('#resetBtn').click();
    const box = dialog(page, 'Start over?');
    await expect(box).toBeVisible();
    await expect(box).toContainText('This clears the roster, 2 groups with their names and codes, and 1 pair constraint (students kept together or apart). To keep these groups, cancel, go to 4 Export, add any missing group codes, and choose Download Brightspace Import CSV.');
    await page.keyboard.press('Escape');
    await expect(box).toBeHidden();
    await expectKept(page, kept);

    await page.locator('.step[data-step="1"]').click();
    await page.locator('#resetBtn').click();
    await box.getByRole('button', { name: 'Cancel' }).click();
    await expectKept(page, kept);

    await page.locator('.step[data-step="1"]').click();
    await page.locator('#resetBtn').click();
    await box.getByRole('button', { name: 'Clear and start over' }).click();
    await expect(box).toBeHidden();
    expect(await page.evaluate(() => [groups.length, constraints.length, students.length])).toEqual([0, 0, 0]);
    await expect(page.locator('#downloadBright')).toBeDisabled();
    await expect(page.locator('#toConfig')).toBeDisabled();
  });

  test('a new roster file asks first; Cancel keeps the current groups', async ({ page, openTool }) => {
    const kept = await editedGroups(page, openTool);
    await page.locator('.step[data-step="1"]').click();

    await page.locator('#fileInput').setInputFiles(csvFile('other.csv', otherRosterCsv));
    const box = dialog(page, 'Open a new roster?');
    await expect(box).toBeVisible();
    await expect(box).toContainText('Opening another roster clears the current roster, 2 groups with their names and codes, and 1 pair constraint');
    await box.getByRole('button', { name: 'Cancel' }).click();
    await expectKept(page, kept);

    await page.locator('.step[data-step="1"]').click();
    await page.locator('#fileInput').setInputFiles(csvFile('other.csv', otherRosterCsv));
    await box.getByRole('button', { name: 'Clear and open new roster' }).click();
    await expect(page.locator('#mStudents')).toHaveText('3');
    expect(await page.evaluate(() => [groups.length, constraints.length])).toEqual([0, 0]);
  });

  // Regenerate keeps group names and codes but replaces who is in each group, including moves made by hand.
  test('Regenerate asks only after students were moved by hand', async ({ page, openTool }) => {
    await editedGroups(page, openTool, { rule: false });
    await page.locator('.step[data-step="3"]').click();
    const box = dialog(page, 'Make new groups?');

    // Typed codes survive regenerating, so no question.
    await page.locator('#regenerateBtn').click();
    await generated(page);
    await expect(page.locator('.member')).toHaveCount(4);
    await expect(box).toHaveCount(0);
    expect(await page.evaluate(() => groups.map(g => g.code))).toEqual(['G1', 'G2']);

    // Swap two students by hand.
    const first = page.locator('.moveStudent').first();
    await first.selectOption({ index: 1 });
    await page.locator('#swapChoice').selectOption({ index: 1 });
    await page.locator('#confirmSwap').click();
    const swapped = await page.evaluate(() => groups.map(g => g.ids.slice().sort()));

    await page.locator('#regenerateBtn').click();
    await expect(box).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(box).toBeHidden();
    expect(await page.evaluate(() => groups.map(g => g.ids.slice().sort()))).toEqual(swapped);

    await page.locator('#regenerateBtn').click();
    await box.getByRole('button', { name: 'Make new groups' }).click();
    await expect(box).toBeHidden();
    await generated(page);
    await expect(page.locator('.member')).toHaveCount(4);
    expect(await page.evaluate(() => groups.map(g => g.code))).toEqual(['G1', 'G2']);
  });

  test('nothing to lose, nothing asked', async ({ page, openTool }) => {
    await openTool('groupbridge');
    await page.locator('#resetBtn').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.locator('#fileInput').setInputFiles(csvFile('roster.csv', groupRosterCsv));
    await page.locator('#fileInput').setInputFiles(csvFile('other.csv', otherRosterCsv));
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('#mStudents')).toHaveText('3');
  });

  test('wording matches what is actually there', async ({ page, openTool }) => {
    // Groups without codes and no pair constraints: one item, joined with "and", no mention of codes.
    await editedGroups(page, openTool, { rule: false });
    await page.locator('#gCode0').fill('');
    await page.locator('#gCode1').fill('');
    await page.locator('.step[data-step="1"]').click();
    await page.locator('#resetBtn').click();
    const box = dialog(page, 'Start over?');
    await expect(box).toContainText('This clears the roster and 2 groups.');
    await box.getByRole('button', { name: 'Cancel' }).click();

    // Pair constraints only (no groups yet): no advice about downloading groups.
    await page.locator('#resetBtn').click();
    await box.getByRole('button', { name: 'Clear and start over' }).click();
    await page.locator('#fileInput').setInputFiles(csvFile('other.csv', otherRosterCsv));
    await page.locator('#toConfig').click();
    await page.locator('#addConstraint').click();
    expect(await page.evaluate(() => [groups.length, constraints.length])).toEqual([0, 1]);
    await page.locator('.step[data-step="1"]').click();
    await page.locator('#resetBtn').click();
    await expect(box).toContainText('This clears the roster and 1 pair constraint (students kept together or apart).');
    await expect(box).not.toContainText('Export');
  });
});

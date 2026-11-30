// ItemBridge: faculty can see and sort by each question's ExamSoft ItemID.
// Synthetic item analysis only; see tests/README.md.
import { test, expect, syntheticItemCsv } from './fixtures.js';

const csvFile = (name, text) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });

async function loadExam(page, openTool, text = syntheticItemCsv) {
  await openTool('itembridge');
  await page.locator('#fileInput').setInputFiles(csvFile('synthetic.csv', text));
  await expect(page.locator('#workspace')).toBeVisible();
}

const idCells = page => page.locator('#itemsTable .ib-table-row .ib-itemid-cell');

test('ItemBridge: the items table shows each ItemID in its own column', async ({ page, openTool }) => {
  await loadExam(page, openTool);
  await expect(page.locator('#itemsTable thead [data-sort="itemId"]')).toHaveText(/ItemID/);
  await expect(idCells(page)).toHaveText(['SYN-1', 'SYN-2', 'SYN-3']);
});

test('ItemBridge: sorting by ItemID orders the rows by ItemID', async ({ page, openTool }) => {
  await loadExam(page, openTool);
  const header = page.locator('#itemsTable thead [data-sort="itemId"]');
  await header.click();
  await expect(idCells(page)).toHaveText(['SYN-1', 'SYN-2', 'SYN-3']);
  await expect(page.locator('#itemsTable')).toContainText('Sorted by ItemID ascending');
  await page.locator('#itemsTable thead [data-sort="itemId"]').click();
  await expect(idCells(page)).toHaveText(['SYN-3', 'SYN-2', 'SYN-1']);
  await expect(page.locator('#itemsTable')).toContainText('Sorted by ItemID descending');
});

test('ItemBridge: an opened question shows its ItemID in the details', async ({ page, openTool }) => {
  await loadExam(page, openTool);
  await page.locator('#itemsTable [data-expand="2"]').click();
  const stat = page.locator('#itemsTable .ib-detail-row .ib-stat', { hasText: 'ItemID' });
  await expect(stat.locator('strong')).toHaveText('SYN-2');
});

test('ItemBridge: a question with no ItemID shows a dash instead of a blank', async ({ page, openTool }) => {
  const noId = syntheticItemCsv.replace(',SYN-2,', ',,');
  expect(noId).not.toContain('SYN-2');
  await loadExam(page, openTool, noId);
  const missing = idCells(page).nth(1);
  // Sighted faculty see a dash; screen-reader users hear "No ItemID".
  await expect(missing.locator('[aria-hidden="true"]')).toHaveText('—');
  await expect(missing.locator('.sr-only')).toHaveText('No ItemID');
  await page.locator('#itemsTable [data-expand="2"]').click();
  const stat = page.locator('#itemsTable .ib-detail-row .ib-stat', { hasText: 'ItemID' });
  await expect(stat.locator('.sr-only')).toHaveText('No ItemID');
});

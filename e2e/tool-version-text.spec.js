import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';

// Version text inside files the tools create comes from suite.json through the
// build, so a release changes the number in one place and nothing old is left.
const suite = JSON.parse(readFileSync(new URL('../suite.json', import.meta.url), 'utf8'));
const version = id => suite.tools.find(t => t.id === id).version;

test('CalendarBridge calendar files and saved projects name the current version', async ({ page, openTool }) => {
  await openTool('calendarbridge');
  const ics = await page.evaluate(() => buildIcs([], 'Synthetic course'));
  expect(ics).toContain(`PRODID:-//Faculty Tools//CalendarBridge v${version('calendarbridge')}//EN`);
  expect(await page.evaluate(() => state.projectVersion)).toBe(version('calendarbridge'));
});

test('GroupBridge printed report names the current version', async ({ page, openTool }) => {
  await openTool('groupbridge');
  expect(await page.evaluate(() => pdfReportHtml(false))).toContain(`GroupBridge v${version('groupbridge')}`);
});

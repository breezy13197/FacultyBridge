import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from './fixtures.js';
import { JSZip } from './local-export-counts.js';

// Every faculty member with events must get their own calendar file in the ZIP, holding only
// their own classes, even when short names would turn into the same filename.
// Synthetic data only: invented names, @university.edu emails.
const faculty = [
  ['f1', 'Dana Smith', 'Smith'], ['f2', 'Evan Smith', 'Smith'],          // identical short names
  ['f3', 'Kim Lee-Park', 'Lee-Park'], ['f4', 'Kai Lee Park', 'Lee Park'], // punctuation only
  ['f5', 'Lan Ngô', 'Ngô'], ['f6', 'Minh Ngư', 'Ngư'],                   // accents only
  ['f7', 'Rory McKay', 'McKay'], ['f8', 'Sam Mckay', 'Mckay'],           // letter case only (Windows)
  ['f9', 'Ada Faculty', 'Faculty'],                                       // unique: name unchanged
];
const topicFor = id => `Topic ${id.toUpperCase()}`;
const course = {
  schema: 'facultybridge.course', schemaVersion: '1.0',
  course: { code: 'PHA9999', title: 'Synthetic Course', year: 2026, location: 'Room 101' },
  faculty: faculty.map(([id, name, shortName]) => ({ id, name, shortName, email: `${id}@university.edu`, role: 'faculty' })),
  schedule: faculty.map(([id], i) => ({
    id: `event-${i + 1}`, type: 'class', date: `2026-09-${String(14 + i).padStart(2, '0')}`,
    startTime: '09:00', endTime: '10:00', title: topicFor(id), facultyIds: [id],
  })),
};

async function openExport(page, openTool) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-')), 'course.json');
  fs.writeFileSync(file, JSON.stringify(course));
  await openTool('calendarbridge');
  await page.locator('#courseJsonInput').setInputFiles(file);
  await expect(page.locator('#screen-review')).toBeVisible();
  await page.locator('#toFaculty').click();
  await page.locator('#toExport').click();
  await expect(page.locator('#screen-export')).toBeVisible();
}
const summaries = ics => (ics.match(/^SUMMARY:.*$/gm) || []).map(s => s.replace(/^SUMMARY:PHA9999 – Synthetic Course: /, ''));

test.describe('CalendarBridge ZIP gives every faculty member their own calendar', () => {
  test('no file is lost when short names turn into the same filename', async ({ page, openTool }) => {
    await openExport(page, openTool);
    const pending = page.waitForEvent('download');
    await page.locator('#downloadZip').click();
    const zip = await JSZip.loadAsync(fs.readFileSync(await (await pending).path()));
    const names = Object.keys(zip.files);
    const calendars = names.filter(n => n.endsWith('.ics'));

    // One file per faculty member plus the shared calendar, with names unique even ignoring case.
    expect(calendars).toHaveLength(faculty.length + 1);
    expect(new Set(names.map(n => n.toLowerCase())).size).toBe(names.length);
    // A name that does not clash keeps today's filename.
    expect(names).toContain('Faculty-PHA9999.ics');

    // Each faculty file holds exactly that person's class; the shared calendar holds all of them.
    const readme = await zip.file('README.txt').async('string');
    const byTopic = new Map();
    for (const n of calendars) byTopic.set(summaries(await zip.file(n).async('string')).join('|'), n);
    for (const [id, name] of faculty) {
      const file = byTopic.get(topicFor(id));
      expect(file, `${name} has a calendar file with only their class`).toBeTruthy();
      // The README says who each file is for.
      expect(readme).toContain(`${file} — ${name} <${id}@university.edu>`);
    }
    expect([...byTopic.keys()].some(k => k.split('|').length === faculty.length)).toBe(true);
  });

  test('single downloads use the same filenames as the ZIP', async ({ page, openTool }) => {
    await openExport(page, openTool);
    const pending = page.waitForEvent('download');
    await page.locator('#downloadZip').click();
    const zip = await JSZip.loadAsync(fs.readFileSync(await (await pending).path()));
    const buttons = page.locator('#directExportList .direct-ics');
    await expect(buttons).toHaveCount(faculty.length);
    for (let i = 0; i < faculty.length; i++) {
      const dl = page.waitForEvent('download');
      await buttons.nth(i).click();
      const download = await dl;
      const text = fs.readFileSync(await download.path(), 'utf8');
      expect(summaries(text)).toEqual([topicFor(faculty[i][0])]);
      expect(Object.keys(zip.files)).toContain(download.suggestedFilename());
      expect(summaries(await zip.file(download.suggestedFilename()).async('string'))).toEqual([topicFor(faculty[i][0])]);
    }
  });
});

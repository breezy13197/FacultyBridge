// CalendarBridge layout with long content, reported from faculty testing: a topic with no spaces
// ran past the right edge of its faculty card and pushed the page sideways. Synthetic syllabus only.
import { test, expect, syntheticDocx, DOCX_MIME } from './fixtures.js';

const topic = `Microbiology${'TEST'.repeat(30)}`;
const email = 'ada.faculty.with.a.very.long.synthetic.mailbox.name@example.edu';
const sharedEmail = 'synthetic.course.registrar.shared.calendar.mailbox.for.testing@example.edu';
const syllabus = {
  paragraphs: ['PHA9999 - Synthetic Course', 'COURSE COORDINATOR: Ada Faculty, PharmD', `Email: ${email}`, 'Fall 2026', 'Course Schedule'],
  table: [['Date', 'Time', 'Topic', 'Faculty'], ['9/21/2026', '9:00 AM - 10:00 AM', topic, 'Ada Faculty'],
    ['9/23/2026', '9:00 AM - 10:00 AM', 'Enzymes', 'Ada Faculty'], ['9/28/2026', '9:00 AM - 10:00 AM', 'Hemoglobin', 'Ada Faculty']],
};

// How far the page, or any of the given boxes, reaches past the right edge of the box that holds it
// (its own card when there are several, otherwise the one container).
const spill = (page, pairs) => page.evaluate(pairs => {
  const out = { page: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  for (const [label, inner, outer] of pairs) {
    out[label] = Math.max(0, ...[...document.querySelectorAll(inner)].map(el => {
      const host = el.parentElement.closest(outer) || document.querySelector(outer);
      return el.getBoundingClientRect().right - host.getBoundingClientRect().right;
    }));
  }
  return out;
}, pairs);
const none = { page: 0 };

for (const width of [1280, 640]) {
  test(`CalendarBridge: long topics and emails wrap inside their cards (${width}px window)`, async ({ page, openTool }) => {
    await page.setViewportSize({ width, height: 900 });
    await openTool('calendarbridge');
    await page.locator('#fileInput').setInputFiles({ name: 'syllabus.docx', mimeType: DOCX_MIME, buffer: await syntheticDocx(syllabus) });
    await expect(page.locator('#screen-review')).toBeVisible();

    // Step 3: faculty cards stay inside the grid, and each topic and email inside its card.
    await page.locator('#toFaculty').click();
    await expect(page.locator('#facultyCards .cb-calendar-item').first()).toContainText('Microbiology');
    expect(await spill(page, [['cards', '#facultyCards .cb-faculty-card', '#facultyCards'],
      ['card text', '#facultyCards .cb-faculty-card *', '#facultyCards .cb-faculty-card']]))
      .toEqual({ ...none, cards: 0, 'card text': 0 });
    // The initials circle keeps its size beside a long name or email.
    for (const size of await page.locator('#facultyCards .cb-avatar').evaluateAll(els => els.map(el => el.getBoundingClientRect().width)))
      expect(size).toBeGreaterThanOrEqual(37.5);

    // The full calendar preview wraps the topic too, without a sideways scroll bar in the dialog.
    await page.locator('#facultyCards .previewBtn').first().click();
    const dialog = page.locator('#modalContent');
    await expect(dialog).toContainText('Microbiology');
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    expect(await spill(page, [['preview text', '#modalContent *', '#modalContent']])).toEqual({ ...none, 'preview text': 0 });
    await page.keyboard.press('Escape');
    // A long shared calendar email is shown on the export screen next to the event-title example.
    await page.locator('#sharedEmail').fill(sharedEmail);

    // Step 4: export cards and the event-title example stay inside their cards.
    await page.locator('#toExport').click();
    await expect(page.locator('#titleExample')).toContainText('Microbiology');
    expect(await spill(page, [['export cards', '#directExportList .cb-export-person', '#directExportList'],
      ['export text', '#directExportList .cb-export-person *', '#directExportList .cb-export-person'],
      ['title example', '#titleExample', '#screen-export .ft-card-soft'],
      ['shared calendar', '#sharedExportDesc', '#screen-export .ft-card-soft']]))
      .toEqual({ ...none, 'export cards': 0, 'export text': 0, 'title example': 0, 'shared calendar': 0 });
    await expect(page.locator('#sharedExportDesc')).toContainText(sharedEmail);
  });
}

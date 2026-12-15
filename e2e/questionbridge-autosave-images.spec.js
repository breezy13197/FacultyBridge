import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { test, expect } from './fixtures.js';

// Autosave leaves out images too large for this browser's storage. Faculty must be told, warned
// before leaving while those images exist only on the page, and a project saved after a reload
// must still open. Synthetic data only: invented questions and random-pixel PNG images.

// A real PNG of random pixels (random data does not compress, so size is predictable).
function noisePng(width, height) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4); return out;
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 2;
  const rows = Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), crypto.randomBytes(width * 3)])));
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
  return 'data:image/png;base64,' + png.toString('base64');
}
const LIMIT = 250000; // autosave keeps images up to this many characters
const small = noisePng(20, 20);
const large = noisePng(300, 300);

const question = (n, images) => ({
  id: `synthetic-image-q${n}`, type: 'mc', stem: `Which synthetic structure is shown in figure ${n}?`, points: 1, confidence: 'high',
  answers: [{ text: 'Structure one', correct: true }, { text: 'Structure two', correct: false }], images,
});
const projectFile = questions => ({
  name: 'synthetic-images.questionbridge', mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify({ schema: 'questionbridge', sourceName: 'Synthetic image project', questions })),
});
const unsaved = page => page.evaluate(() => FTUnsavedWork.hasUnsavedWork());
const banner = page => page.locator('#autosaveBanner');
async function saveProject(page, button = page.locator('#saveProject')) {
  const pending = page.waitForEvent('download');
  await button.click();
  return JSON.parse(fs.readFileSync(await (await pending).path(), 'utf8'));
}

test.describe('QuestionBridge autosave with large images', () => {
  test('sizes straddle the autosave limit', () => {
    expect(small.length).toBeLessThan(LIMIT);
    expect(large.length).toBeGreaterThan(LIMIT);
  });

  test('faculty are told when autosave leaves out a large image, and warned before leaving', async ({ page, openTool }) => {
    await openTool('questionbridge');
    await page.locator('#projectInput').setInputFiles(projectFile([question(1, [{ name: 'small.png', dataUrl: small }]), question(2, [{ name: 'large.png', dataUrl: large }])]));
    await expect(page.locator('#stem')).toHaveValue(/figure 1/);

    // The project was just opened from a file, so nothing is at risk yet, but faculty learn what autosave left out.
    await expect(banner(page)).toBeVisible();
    await expect(banner(page)).toContainText('1 large image is kept only in your saved project file');
    expect(await unsaved(page)).toBe(false);

    // After an edit, the large image exists only on this page until the project is saved.
    await page.locator('#stem').fill('Which synthetic structure is shown in the edited figure 1?');
    await page.locator('#addQuestion').click();
    expect(await unsaved(page)).toBe(true);
    await expect(banner(page)).toContainText('Autosave left out 1 large image');
    // The status region is announced by screen readers.
    await expect(page.locator('[role="status"]').filter({ has: banner(page) })).toHaveCount(1);

    // The Save project button in the notice keeps the full image and clears the warning before leaving.
    const saved = await saveProject(page, banner(page).getByRole('button', { name: 'Save project' }));
    expect(saved.questions[1].images[0].dataUrl).toBe(large);
    expect(await unsaved(page)).toBe(false);
    await expect(banner(page)).toContainText('kept only in your saved project file');
  });

  test('after a reload, faculty learn which image is missing and a saved project still opens', async ({ page, openTool }) => {
    await openTool('questionbridge');
    await page.locator('#projectInput').setInputFiles(projectFile([question(1, [{ name: 'small.png', dataUrl: small }]), question(2, [{ name: 'large.png', dataUrl: large }])]));
    await expect(page.locator('#stem')).toHaveValue(/figure 1/);

    await page.reload();
    const restored = page.locator('#restoredBanner');
    await expect(restored).toBeVisible();
    await expect(restored).toContainText('Restored 2 questions');
    await expect(restored).toContainText('1 image was not restored');
    await expect(restored).toContainText('Question 2');
    await expect(restored).toHaveClass(/ft-notice-warning/);
    // The small image survives the reload; the missing one is not left behind as an empty image.
    const images = await page.evaluate(() => state.questions.map(q => q.images.map(im => im.dataUrl.length)));
    expect(images).toEqual([[small.length], []]);

    // A project saved now must open again instead of being rejected as unreadable.
    const saved = await saveProject(page);
    await page.locator('#projectInput').setInputFiles({ name: 'resaved.questionbridge', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) });
    await expect(page.getByText('Project opened')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Project could not be opened' })).toHaveCount(0);
  });

  test('small images need no warning', async ({ page, openTool }) => {
    await openTool('questionbridge');
    await page.locator('#projectInput').setInputFiles(projectFile([question(1, [{ name: 'small.png', dataUrl: small }])]));
    await expect(page.locator('#stem')).toHaveValue(/figure 1/);
    await page.locator('#stem').fill('Edited stem for figure 1');
    await page.locator('#addQuestion').click();
    await expect(banner(page)).toBeHidden();
    expect(await unsaved(page)).toBe(false);
    await page.reload();
    await expect(page.locator('#restoredBanner')).not.toContainText('image');
    expect(await page.evaluate(() => state.questions[0].images[0].dataUrl.length)).toBe(small.length);
  });

  // A Brightspace CSV can name an image file without including it. That reference has no image data
  // on purpose and must survive a reload; it is not an image autosave left out.
  test('image references from a Brightspace CSV are kept after a reload', async ({ page, openTool }) => {
    await openTool('questionbridge');
    const csv = ['NewQuestion,MC', 'QuestionText,Which synthetic structure is shown in the referenced figure?', 'Points,1',
      'Image,images/synthetic-figure.png', 'Option,100,Structure one', 'Option,0,Structure two'].join('\n');
    await page.locator('#fileInput').setInputFiles({ name: 'synthetic-brightspace.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await expect(page.locator('#stem')).toHaveValue(/referenced figure/);
    await expect(banner(page)).toBeHidden();

    await page.reload();
    const restored = page.locator('#restoredBanner');
    await expect(restored).toContainText('Restored 1 question');
    await expect(restored).not.toContainText('not restored');
    await expect(restored).toHaveClass(/ft-notice-info/);
    expect(await page.evaluate(() => state.questions[0].images.map(im => im.externalPath))).toEqual(['images/synthetic-figure.png']);
  });

  // Autosaves written before this change left out large images without labeling them.
  test('an image left out by an earlier version is still reported after upgrading', async ({ page, openTool }) => {
    await openTool('questionbridge');
    await page.evaluate(q => localStorage.setItem('questionbridge-autosave', JSON.stringify({ schema: 'questionbridge', questions: [q] })),
      question(1, [{ name: 'large.png', dataUrl: '' }]));
    await page.reload();
    await expect(page.locator('#restoredBanner')).toContainText('1 image was not restored');
    expect(await page.evaluate(() => state.questions[0].images)).toEqual([]);
  });
});

import { test, expect } from './fixtures.js';

// Deleting saved courses must stay deleted after a reload, including courses
// that were carried over from the older 'gradebridge_profiles' storage key.
// Synthetic data only: invented names and IDs.
const LEGACY = 'gradebridge_profiles';
const CURRENT = 'gradebridge_profiles_v6';
const roster = ids => [['Able', 'Anna'], ['Baker', 'Ben']]
  .map(([last, first], i) => ({ OrgDefinedId: ids[i], 'First Name': first, 'Last Name': last }));
const legacyStore = {
  'Legacy Course A': { updated: '2026-08-01T00:00:00.000Z', roster: roster(['900100001', '900100002']), map: {}, gradeItems: ['Exam 1'] },
  'Legacy Course B': { updated: '2026-08-01T00:00:00.000Z', roster: roster(['900100003', '900100004']), map: {}, gradeItems: ['Exam 1'] },
};
const currentStore = {
  'Legacy Course A': { savedAt: '2026-09-01T00:00:00.000Z', roster: roster(['900100001', '900100002']), map: {}, gradeItems: ['Exam 1'] },
  'Current Course C': { savedAt: '2026-09-01T00:00:00.000Z', roster: roster(['900100005', '900100006']), map: {}, gradeItems: ['Exam 1'] },
};

// Open the tool, store the synthetic courses, then reload so GradeBridge starts
// the way it would for a returning user. Later reloads see only what it left behind.
async function openWithSaved(page, openTool, stores) {
  await openTool('gradebridge');
  await page.evaluate(s => {
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, stores);
  await page.reload();
}
const savedNames = page => page.locator('#savedSelect option:not([value=""])').allTextContents();
const storage = (page, key) => page.evaluate(k => localStorage.getItem(k), key);
const dialog = (page, name) => page.getByRole('dialog', { name });

async function deleteAll(page, { confirm = true } = {}) {
  await page.locator('#savedBtn').click();
  await page.locator('#deleteAllBtn').click();
  const box = dialog(page, 'Delete all saved data?');
  await expect(box).toBeVisible();
  if (confirm) await box.getByRole('button', { name: 'Delete all saved data' }).click();
  else await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
}

test.describe('GradeBridge deleted courses stay deleted', () => {
  test('Delete All removes courses carried over from the older storage', async ({ page, openTool }) => {
    await openWithSaved(page, openTool, { [LEGACY]: legacyStore, 'ft-theme': 'dark' });
    expect((await savedNames(page)).length).toBe(2);

    await deleteAll(page);
    await page.reload();
    expect(await savedNames(page)).toEqual([]);
    expect(await storage(page, LEGACY)).toBeNull();
    expect(await storage(page, CURRENT)).toBeNull();
    expect(await storage(page, 'ft-theme')).toBe('dark');
  });

  test('Delete All with both storage copies present', async ({ page, openTool }) => {
    await openWithSaved(page, openTool, { [LEGACY]: legacyStore, [CURRENT]: currentStore });
    await deleteAll(page);
    await page.reload();
    expect(await savedNames(page)).toEqual([]);
    await page.reload();
    expect(await savedNames(page)).toEqual([]);
  });

  test('cancelling Delete All keeps every saved course', async ({ page, openTool }) => {
    await openWithSaved(page, openTool, { [LEGACY]: legacyStore });
    await deleteAll(page, { confirm: false });
    await page.reload();
    expect((await savedNames(page)).sort()).toEqual(['Legacy Course A', 'Legacy Course B']);
  });

  test('deleting one course removes it from both copies and keeps the others', async ({ page, openTool }) => {
    await openWithSaved(page, openTool, { [LEGACY]: legacyStore, [CURRENT]: currentStore });
    await page.locator('#savedBtn').click();
    await page.locator('#savedList .course-row', { hasText: 'Legacy Course A' }).getByRole('button', { name: 'Delete' }).click();
    const box = dialog(page, 'Delete saved course?');
    await box.getByRole('button', { name: 'Delete saved course' }).click();
    await expect(box).toBeHidden();

    await page.reload();
    expect(await savedNames(page)).toEqual(['Current Course C']);
    expect(Object.keys(JSON.parse(await storage(page, LEGACY) || '{}'))).not.toContain('Legacy Course A');

    // Even if the newer copy disappears, the deleted course is not carried over again.
    await page.evaluate(k => localStorage.removeItem(k), CURRENT);
    await page.reload();
    expect(await savedNames(page)).not.toContain('Legacy Course A');
  });

  test('an older copy left behind by an earlier version is cleared on startup', async ({ page, openTool }) => {
    await openWithSaved(page, openTool, { [LEGACY]: legacyStore, [CURRENT]: currentStore, 'ft-theme': 'dark' });
    expect(await storage(page, LEGACY)).toBeNull();
    expect((await savedNames(page)).sort()).toEqual(['Current Course C', 'Legacy Course A']);
    expect(await storage(page, 'ft-theme')).toBe('dark');
  });

  test('older copy is kept if the current copy cannot be read', async ({ page, openTool }) => {
    await openWithSaved(page, openTool, { [LEGACY]: legacyStore, [CURRENT]: '{not valid' });
    expect(Object.keys(JSON.parse(await storage(page, LEGACY))).sort()).toEqual(['Legacy Course A', 'Legacy Course B']);
  });

  test('older copy is kept if carrying it over cannot be saved', async ({ page, openTool }) => {
    // Store the older copy before GradeBridge first opens, and make saving the new copy fail.
    await page.addInitScript(([legacyKey, legacy, currentKey]) => {
      const set = Storage.prototype.setItem;
      if (localStorage.getItem(legacyKey) == null) set.call(localStorage, legacyKey, JSON.stringify(legacy));
      Storage.prototype.setItem = function (k, v) {
        if (k === currentKey) throw new DOMException('Quota exceeded', 'QuotaExceededError');
        return set.call(this, k, v);
      };
    }, [LEGACY, legacyStore, CURRENT]);
    await openTool('gradebridge');
    expect(Object.keys(JSON.parse(await storage(page, LEGACY))).sort()).toEqual(['Legacy Course A', 'Legacy Course B']);
  });
});

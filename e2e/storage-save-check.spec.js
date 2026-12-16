import { test, expect, downloadFrom, syntheticExamRtf } from './fixtures.js';
import { gradeExamCsv, gradeBrightCsv } from './workflows.js';

// A browser save can fail even when storage looked available: storage can be full,
// or a managed browser can let a tool read but not write. The shared
// FTStorage.save() reports what really happened ("saved", "temporary" or "failed"),
// and tools must never tell faculty something was saved when it was not.
// Synthetic data only.

const csvFile = (name, text) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
const warnsBeforeLeaving = page => page.evaluate(() => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
});

// Make every save to keys starting with `prefix` fail as if storage were full.
const failSavesTo = (page, prefix) => page.addInitScript(p => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (String(k).startsWith(p)) throw new DOMException('Quota exceeded', 'QuotaExceededError');
    return set.call(this, k, v);
  };
}, prefix);
// Block browser storage entirely (strict privacy settings, some managed browsers).
const blockStorage = page => page.addInitScript(() => {
  for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, {
    configurable: true, get() { throw new DOMException('The operation is insecure.', 'SecurityError'); },
  });
});

test.describe('shared save check', () => {
  test('reports saved, failed, and temporary saves', async ({ page, openTool }) => {
    await failSavesTo(page, 'full-');
    await openTool('gradebridge');
    expect(await page.evaluate(() => FTStorage.save('ft-check-ok', 'value'))).toBe('saved');
    expect(await page.evaluate(() => localStorage.getItem('ft-check-ok'))).toBe('value');
    expect(await page.evaluate(() => FTStorage.save('full-key', 'value'))).toBe('failed');
    // A save the browser accepts but does not keep also counts as failed.
    expect(await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function () {};
      try { return FTStorage.save('dropped-key', 'value'); } finally { Storage.prototype.setItem = set; }
    })).toBe('failed');
  });

  test('reports temporary when the browser blocks storage', async ({ page, openTool }) => {
    await blockStorage(page);
    await openTool('gradebridge');
    expect(await page.evaluate(() => FTStorage.save('ft-check-ok', 'value'))).toBe('temporary');
  });
});

test.describe('ExamBridge when saving notes fails', () => {
  test('warns instead of claiming the notes are saved', async ({ page, openTool }) => {
    page.on('dialog', d => d.type() === 'beforeunload' ? d.accept() : d.dismiss());
    await failSavesTo(page, 'exambridge:');
    await openTool('exambridge');
    await page.locator('#fileInput').setInputFiles({ name: 'synthetic.doc', mimeType: 'application/msword', buffer: Buffer.from(syntheticExamRtf) });
    await expect(page.locator('#resultsView')).toBeVisible();
    expect(await warnsBeforeLeaving(page)).toBe(false); // nothing entered yet

    await page.locator('#reportNotes').fill('Revise question 2 before the retake.');
    await page.locator('#reportNotes').blur();
    expect(await warnsBeforeLeaving(page)).toBe(true);
    const notice = page.locator('#unsavedWorkNotice');
    await expect(notice).toBeVisible();
    await expect(notice).toContainText('could not be saved');
    // No earlier copy is left to come back after a reload as if it were current.
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('exambridge:')))).toEqual([]);

    await page.locator('#changeFileBtn').click();
    const another = page.getByRole('dialog', { name: 'Choose another exam?' });
    await expect(another).toBeVisible();
    await expect(another).not.toContainText(/are saved/i);
    await expect(another).toContainText('will be lost if you continue');
    await page.keyboard.press('Escape');
    await expect(page.locator('#reportNotes')).toHaveValue(/Revise question 2/);
  });
});

test.describe('GradeBridge "Remember" when saving the course fails', () => {
  async function prepareWithRemember(page, openTool) {
    await openTool('gradebridge');
    await page.locator('#examFile').setInputFiles(csvFile('exam.csv', gradeExamCsv));
    await page.locator('#brightFile').setInputFiles(csvFile('grades.csv', gradeBrightCsv));
    await page.locator('#gradeItemSelect').selectOption({ label: 'Exam 1' });
    await page.locator('#continueBtn').click();
    await expect(page.locator('#reviewCard')).toBeVisible();
    await page.locator('#saveProfile').check();
    await page.locator('#profileName').fill('Synthetic Course – Fall 2026');
    await page.locator('#prepareBtn').click();
  }

  test('a full browser storage does not stop the grade audit', async ({ page, openTool }) => {
    await failSavesTo(page, 'gradebridge_profiles');
    await prepareWithRemember(page, openTool);
    await expect(page.locator('#auditCard')).toBeVisible();
    await expect(page.locator('#auditWarnings')).toContainText('was not remembered');
    await page.locator('#maxConfirm').check();
    const { name } = await downloadFrom(page, () => page.locator('#downloadBtn').click());
    expect(name).toBe('Brightspace_Exam_1.csv');
  });

  test('replacing a saved course that cannot be saved says the earlier copy is unchanged', async ({ page, openTool }) => {
    const earlier = { 'Synthetic Course – Fall 2026': { savedAt: new Date().toISOString(), roster: [{ OrgDefinedId: '00001', 'First Name': 'Anna', 'Last Name': 'Able' }], map: {}, gradeItems: ['Exam 1'] } };
    await page.addInitScript(s => {
      if (localStorage.getItem('gradebridge_profiles_v6') == null) localStorage.setItem('gradebridge_profiles_v6', JSON.stringify(s));
    }, earlier);
    await failSavesTo(page, 'gradebridge_profiles');
    await prepareWithRemember(page, openTool);
    await page.getByRole('dialog', { name: 'Replace saved course?' }).getByRole('button', { name: 'Replace saved course' }).click();
    await expect(page.locator('#auditCard')).toBeVisible();
    await expect(page.locator('#auditWarnings')).toContainText('was not updated');
    await expect(page.locator('#auditWarnings')).toContainText('The earlier saved copy is unchanged.');
  });

  test('blocked storage says the course is remembered only until the tab closes', async ({ page, openTool }) => {
    await blockStorage(page);
    await prepareWithRemember(page, openTool);
    await expect(page.locator('#auditCard')).toBeVisible();
    await expect(page.locator('#auditWarnings')).toContainText('only until this tab is closed');
  });

  test('a working save is remembered without a warning', async ({ page, openTool }) => {
    await prepareWithRemember(page, openTool);
    await expect(page.locator('#auditCard')).toBeVisible();
    await expect(page.locator('#auditWarnings')).not.toContainText('remembered');
    const saved = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gradebridge_profiles_v6'))));
    expect(saved).toEqual(['Synthetic Course – Fall 2026']);
  });
});

test.describe('QuestionBridge autosave when saving fails', () => {
  test('shows that autosave is unavailable', async ({ page, openTool }) => {
    await failSavesTo(page, 'questionbridge-autosave');
    await openTool('questionbridge');
    await page.evaluate(() => saveAutosave());
    await expect(page.locator('#autosaveBanner')).toContainText('Autosave is unavailable');
  });
});

test.describe('GradeBridge delete when saving the change fails', () => {
  test('says the course was not deleted and keeps it', async ({ page, openTool }) => {
    const store = { 'Synthetic Course – Fall 2026': { savedAt: new Date().toISOString(), roster: [{ OrgDefinedId: '00001', 'First Name': 'Anna', 'Last Name': 'Able' }], map: {}, gradeItems: ['Exam 1'] } };
    await page.addInitScript(s => {
      const set = Storage.prototype.setItem;
      if (localStorage.getItem('gradebridge_profiles_v6') == null) set.call(localStorage, 'gradebridge_profiles_v6', JSON.stringify(s));
      Storage.prototype.setItem = function (k, v) {
        if (k === 'gradebridge_profiles_v6') throw new DOMException('Quota exceeded', 'QuotaExceededError');
        return set.call(this, k, v);
      };
    }, store);
    await openTool('gradebridge');
    await page.locator('#savedBtn').click();
    await page.locator('#savedList .course-row', { hasText: 'Synthetic Course' }).getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('dialog', { name: 'Delete saved course?' }).getByRole('button', { name: 'Delete saved course' }).click();
    await expect(page.getByRole('dialog', { name: 'Course not deleted' })).toBeVisible();
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gradebridge_profiles_v6'))))).toEqual(['Synthetic Course – Fall 2026']);
  });
});

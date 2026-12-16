# FacultyBridge release record — 1.7.0

Started from [the template](../release-record-template.md) on 2026-12-16. Only facts
confirmed at that time are filled in; everything else is open. Do not add student
records, exams, private reports, or confidential filenames/paths here: record only
*where* private evidence is kept.

| Field | Value |
|---|---|
| Owner / reviewer / date | _Open_ |
| Exact commit SHA / PRs | _Open: the main commit after PR #92 merges._ Changes since suite 1.6.0 include PRs #87 (GradeBridge deletion), #88 (CalendarBridge ZIP), #89 (QuestionBridge autosave images), #90 (GroupBridge confirmations), #91 (shared save check), #92 (versions) |
| Suite / UI / affected tool versions | Suite 1.7.0, UI 1.4.0. FacultyBridge 1.3.1, CalendarBridge 7.6.0, ExamBridge 1.9.0, GradeBridge 6.1.0, GroupBridge 1.3.0, ItemBridge 1.10, QuestionBridge 4.2, SyllabusBridge 2.6.0 (all tools changed) |
| Tag and draft/published release URL | _Open._ Tag `facultybridge-v1.7.0` not created. This is the first release made with the tag workflow; no earlier `facultybridge-v*` tag or GitHub Release exists |
| Changed behavior | See "Release notes for faculty" below |
| `verify` / `test` run and reviewed results | _Open for the release commit._ On PR #92's branch (commit d96274a): Chromium site + standalone 652 passed, 2 skipped (private-fixture tests); `npm run check` 45/45; smoke 24/24; lint clean. Firefox/WebKit results come from CI |
| Private regression evidence reference (safe description only) | _Open_ (`npm run test:e2e:local` and section 4 of the release checklist) |
| Browser / OS / managed-machine checks | _Open_ (managed Windows/Edge, offline standalone copies) |
| Receiving-system import checks | _Open_ (Brightspace grades and groups, ExamSoft, Outlook/Google Calendar import of a ZIP calendar file) |
| Distribution URL and formats | _Open_ (website ZIP and standalone ZIP from the draft release) |
| Known issues / impact / workaround / owner | QuestionBridge: if an autosave fails after an earlier one succeeded, the next visit can restore the older autosave. Workaround: use Save project. Pre-existing; follow-up not yet scheduled |
| Accepted exceptions / rationale / approver | _None recorded_ |
| Previous known-good release and replacement plan | _Open._ No earlier tagged release; record which copies colleagues use now (suite 1.6.0 builds) and how they will replace them |

- [ ] Full automated validation passed on the exact release commit.
- [ ] Private regression and applicable release checklist gates are complete,
      or exceptions are explicitly recorded and accepted.
- [ ] Draft ZIP contents match the build manifest and were exercised from the
      extracted/distributed copies, including offline standalone use.
- [ ] Notes and artifacts contain no private material.
- [ ] Reviewer approves publication of these artifacts.
- [ ] Draft explicitly published; canonical distribution and replacement
      instructions updated.
- [ ] Post-publication smoke check passed from the shared location.

Follow [RELEASING.md](../RELEASING.md) and [RELEASE-CHECKLIST.md](../RELEASE-CHECKLIST.md).

## Release notes for faculty (draft)

**FacultyBridge 1.7.0**

**Every tool:** a printable Quick start guide and "Where do I get this file?" help next to each upload.

- **CalendarBridge 7.6.0:** The ZIP now gives every faculty member their own calendar file with only their own classes. Before, two people with the same last name could share or lose a file. Also reads skills-lab syllabi and keeps every date in rows shared by several topics.
- **ExamBridge 1.9.0:** Flags missing or wrong course tags and questions with more than one Bloom's level. Reads answer keys from exams re-saved in Word. If your notes can't be saved in the browser, it now says so instead of saying "saved".
- **GradeBridge 6.1.0:** If you change the grade item, roster or matches after approving, you're asked to approve again. Deleted saved courses stay deleted. A full browser no longer stops the grade audit.
- **GroupBridge 1.3.0:** Asks before Start Over, opening another roster, or making new groups after you've moved students by hand.
- **ItemBridge 1.10:** Shows each question's ItemID.
- **QuestionBridge 4.2:** Reads more ExamSoft, Word and Poll Everywhere formats. Opens a saved project only if the whole file checks out. Warns when autosave can't keep a large image.
- **SyllabusBridge 2.6.0:** Keeps every date in shared-topic rows, and keeps the open syllabus if a replacement upload fails.

**If you use a downloaded copy:** before switching, save any work in progress to a file (for example, Save project in QuestionBridge or CalendarBridge, or the PDF report in ExamBridge), because a new copy may not see what the old copy kept in the browser. Then download the new files and delete the old ones.

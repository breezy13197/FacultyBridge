# FacultyBridge

One repository for the FacultyBridge landing page and seven faculty tools. All eight applications use the same source layout and shared UI foundation. A single build produces a complete static website and self-contained HTML downloads from those same sources.

## Work locally

Node.js 22 or later is required. Building and the structural tests use Node built-ins and need no installed packages or network. Browser tests use the pinned Playwright development dependency.

```sh
npm run check
npm run preview
```

`npm run lint` (after `npm ci`) checks the JavaScript for common mistakes.

Open http://127.0.0.1:4173. For browser verification:

```sh
npm ci
npx playwright install chromium
npm run test:browser
```

For cross-browser Playwright tests, run `npx playwright install` followed by
`npm run validate` (build checks, browser smoke, then the six-project E2E suite).
Use `npm run validate:quick` for build checks and browser smoke while developing.
Uploaded course-file regression tests run locally with
`npm run test:e2e:local`; see [the testing guide](tests/README.md) for baseline
capture, privacy, coverage, and review requirements.

## Structure

| Location | Purpose |
|---|---|
| apps/facultybridge/ | Landing page |
| apps/<tool>/index.html | Tool markup |
| apps/<tool>/<tool>.css | Workflow-specific layout and styles |
| apps/<tool>/<tool>.js | Tool processing and interaction logic |
| packages/ui/ | One token, identity-theme, component, utility, and small shared-runtime library |
| vendor/ | One locally bundled JSZip dependency with its original license notice |
| suite.json | Suite/UI/tool versions, routes, imported source versions and SHA-256 provenance |
| scripts/ | Dependency-free build and preview server |
| tests/ | Build checks, imported processing-code parity, offline browser smoke checks |
| e2e/ | Playwright workflow tests and the synthetic (made-up) files they upload |
| docs/ | Development, release, and review guides |
| docs/baselines/ | Original tool documentation and regression expectations |
| dist/site/ | Generated website, ready for static hosting |
| dist/standalone/ | Generated individual HTML files and matching offline landing page |

Generated files are ignored by Git. Edit the source files and rebuild; do not maintain a second standalone source. Existing historical repository paths remain in Git as baselines. New work belongs under apps/.

The website retains the landing page's case-sensitive routes: /CalendarBridge/, /ExamBridge/, /GradeBridge/, /GroupBridge/, /ItemBridge/, /QuestionBridge/, and /SyllabusBridge/. All use relative paths so the site can be hosted under a repository subdirectory. Each tool links back to FacultyBridge. Standalone downloads include their own CSS and JS; keep the eight generated HTML files together to use the offline landing page.

## Shared design foundation

Typography, background/surface/text/status colors, spacing, radii, shadows, focus styles, and common components come from packages/ui. Each tool has its specified identity color in themes.css; success/warning/error colors remain separate. Compatibility aliases let existing selectors and processing code remain intact during the migration. Application-specific tables, editors, diagrams, and workflow layouts stay local. Existing per-tool class names remain alongside shared ft-* classes so their event handlers continue to work.

Dark/light preferences now use ft-theme across all tools. The shared runtime can import an earlier tool-specific theme preference. Saved questions, grade profiles, and other data keys retain their original names and formats. Browser storage belongs to its origin: moving a file to a hosted site cannot automatically transfer saved projects; export them from the original file first.

## Versions and releases

Suite 1.3.0 imports the provided baseline tool versions. This is a build/UI migration, not a replacement claim for a tool's feature release. Tool labels retain their supplied versions, with a visible Build 1.3.0 identifier; filenames include both. The landing-page version and seven tool labels/routes come from suite.json.

Suite 1.3.1 (shared UI 1.0.1) is a shared fix release; no tool's processing changed and tool versions are unchanged. Every tool now keeps working when the browser blocks saved settings (for example strict privacy settings, managed computers, or a file opened inside an email or Teams preview). Previously CalendarBridge and ExamBridge could not open a file in that situation. In that case, settings such as dark mode last only until the tab is closed. It also connects form labels to their fields, announces upload status and errors to screen readers, adds a main-content landmark to GradeBridge, and raises the contrast of the hub's tool-category labels and SyllabusBridge's gold buttons.

Suite 1.4.0 (shared UI 1.1.0) gives every tool one shared pop-up and one shared "you have unsaved work" warning. No tool's processing changed and tool versions are unchanged; each tool's protected-code hash was updated after review because its pop-up code changed. Pop-ups now look the same in every tool, are announced to screen readers, close with Escape, and return focus to the button that opened them. The browser's plain built-in boxes are no longer used (QuestionBridge's point and topic boxes become labeled fields that explain an invalid value). Closing or refreshing the page now warns in CalendarBridge after schedule changes until the project is saved, in GradeBridge after matching decisions until the CSV is downloaded, in ItemBridge while exams are loaded, and in QuestionBridge only if autosave fails. GroupBridge and SyllabusBridge keep their existing warnings.

Suite 1.5.0 (shared UI 1.2.0) adds a support note to the bottom of every tool page. It shows who to email (set once as `support.email` in `suite.json`), the exact tool version and build to mention, and a reminder not to send student names, IDs, grades, or exam questions. The email link fills in a subject line with the tool and build. No tool's processing changed and tool versions are unchanged.

Suite 1.6.0 (shared UI 1.3.0) gives every summary count one shared look: a big number, a short label, and an optional detail line (`.ft-metric`, documented in `packages/ui/DESIGN-SYSTEM.md` and shown in the component gallery). CalendarBridge, ExamBridge, ItemBridge, QuestionBridge, and SyllabusBridge now use it, so their counts have the same size, spacing, and colors in light and dark mode (each tool keeps its own identity color, and status colors still mean ready, needs review, or error). QuestionBridge's "With issues" card now shows its breakdown on its own line instead of running into the label, and its red "blocked" question boxes are now readable in dark mode (they kept a light pink background that hid their headings). No tool's export formats changed and tool versions are unchanged. ExamBridge and ItemBridge only gained shared class names, which the protected-code hash check is designed to ignore, so their hashes are unchanged. One narrow, reviewed exception: QuestionBridge's recorded hash in `tests/import-baseline.json` was updated with the owner's approval for a display-only change in `questionbridge.js`. It now sets the "With issues" card's status class on the card (red when a question is blocked, amber for warnings only, plain when there are none), because the shared card's number color would otherwise hide the color added in #52. The same release also carries two earlier, separately approved QuestionBridge hash updates from main: #48 ("Open question" and opening a saved project no longer overwrite another question) and #52 (the "With issues" color itself).

Suite 1.7.0 (shared UI 1.4.0) adds `FTStorage.save`, a shared check that tells each tool whether a browser save really worked, and releases the review fixes listed in docs/RELEASE-CHECKLIST.md.

Per-tool versions are tracked independently in suite.json. Use one branch/pull request per change: start each coherent change from updated main, define acceptance criteria in an issue, use the PR template, and follow [the development guide](docs/DEVELOPMENT.md).

Releases use the tag `facultybridge-v<the suiteVersion>`, e.g. `facultybridge-v1.3.0`, on a commit already merged into main. The tag workflow runs the same full validation as PRs and prepares a **draft** GitHub Release with website ZIP, standalone ZIP, and checksums from the validated build. Review the downloaded artifacts, complete private/manual regression and the release record, then explicitly publish the draft. See [the release guide](docs/RELEASING.md); no website is automatically deployed.

One **Suite checks** workflow runs on PRs into main/master and pushes to those branches, with required jobs `verify` and `test`. It is also reused by tagged releases. Feature-branch pushes with an open PR run once through the PR event. Build artifacts and synthetic E2E reports are retained for 14 days. Automated checks do not replace actual course-file regressions or receiving-system/managed-machine checks from [the release checklist](docs/RELEASE-CHECKLIST.md).

See docs/MIGRATION.md and docs/QA-MIGRATION.md for the scope and checks of the original 1.3.0 migration.

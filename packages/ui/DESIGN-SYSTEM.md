# Faculty Tools UI Framework — Design System

## Purpose

This framework captures the shared aesthetic and interaction language established in GradeBridge and QuestionBridge so future Faculty Tools feel like one product family.

## Visual identity

The core aesthetic is calm, academic, modern, and approachable rather than “enterprise IT.” Use an off-white canvas, white cards, a distinct identity color for each tool, and semantic green/amber/red status colors. Rounded cards, thin borders, subtle shadows, and generous whitespace are preferred.

### Brand palette

Tool identities are centralized in `themes.css`: ItemBridge teal, CalendarBridge orange, ExamBridge purple, QuestionBridge green, GradeBridge blue, SyllabusBridge gold/amber, and GroupBridge coral. The baseline green identity is used for the suite and gallery. Shared components consume `--ft-brand-*`; status tokens remain independent.

- `--ft-brand-900`, `--ft-brand-700`, `--ft-brand-500`: tool primary, link/focus, and accent colors
- `--ft-brand-200`: soft identity background
- `--ft-on-primary`: contrasting text on primary/accent controls

Use design tokens rather than hard-coded colors in application CSS.

- `--ft-bg`: page background
- `--ft-surface`: cards, dialogs, sticky navigation
- `--ft-text`: primary text
- `--ft-text-muted`: supporting text and labels
- `--ft-green-900`: strongest brand / primary button
- `--ft-green-700`: links, accents, ready states
- `--ft-lime-500`: highlight / call-to-action accent
- `--ft-lime-200`: selected rows, active steps, soft emphasis
- `--ft-warning`: needs review
- `--ft-danger`: error or destructive state

Dark mode is defined entirely through token overrides using `[data-ft-theme="dark"]`.

## Typography

Use Inter when available, falling back to native system sans-serif fonts. Headings should be confident, compact, and slightly tighter than body text. Hero headings may use negative letter spacing. Labels are small, uppercase, and letter-spaced.

Avoid decorative typefaces or overly dense UI typography.

## Spacing

Use the shared spacing scale. Most component gaps should be 8–24 px. Major panels generally use 20–32 px internal padding. Avoid arbitrary one-off values unless required by a specific component.

## Shape and depth

- Small controls: 8–12 px radius
- Cards/panels: 18–22 px radius
- Hero panels: up to 28 px radius
- Pills/chips: fully rounded
- Shadows should remain soft and low contrast

## Application shell

Faculty Tools should generally include:

1. A maximum-width centered application canvas.
2. A sticky rounded top navigation bar.
3. A shared Faculty Tools family identifier plus application name.
4. Step navigation for workflows with three or more stages.
5. A right-side utility area for theme, save, help, or project actions.

The application name is prominent; “Faculty Tools” acts as a suite identifier rather than competing brand text.

## Buttons

Use three primary button treatments:

- **Primary**: strong tool-identity background. The strongest action on a screen.
- **Accent**: tool-identity accent background. Useful for positive secondary actions, save/export, or highlighted entry points.
- **Secondary**: surface background with border.

Only one action within a local decision area should visually dominate.

Destructive actions should use text/border danger styling and require confirmation when data loss is meaningful.

## Cards

Cards are the core organizational primitive. Use them for upload areas, platform choices, question editors, metrics (see "Metric cards" below), validation panels, dashboards, and settings. Cards should not be nested more than necessary.

Interactive cards can lift subtly on hover; informational cards should remain static.

## Metric cards

Use `.ft-metric` for a summary count: one big number, a short label, and an optional detail line. Every tool uses the same card, so summary counts look and read the same across the suite.

```html
<div class="ft-metric ft-metric-warning">
  <div class="ft-metric-value">3</div>
  <div class="ft-metric-label">Need review</div>
  <div class="ft-metric-detail">2 warnings · 1 guessed answer</div>
</div>
```

- **Value** (`.ft-metric-value`): the number itself. Keep it short, such as `42`, `12.5%`, or `3 of 8`.
- **Label** (`.ft-metric-label`): what is being counted, in plain words ("Need review", not "flaggedCount").
- **Detail** (`.ft-metric-detail`, optional): one line of breakdown or context. It hides itself when it holds nothing at all (not even a space), so a tool can fill it in only when there is something to say.
- **Color**: leave the number in the normal text color unless it carries a status. Add `.ft-metric-ready`, `.ft-metric-warning`, or `.ft-metric-error` for status, and make sure the label also says what that status is. Use `.ft-metric-brand` for a headline count in the tool's identity color. Never use a status color for decoration.
- **Order**: put the value first for plain counts. When a card names a rule and carries a status badge (as ExamBridge's summary does), the label may come first, in the normal text color and a heavier weight, so it reads as a heading.
- **Layout**: place cards in a grid (for example `.ft-grid-3` or the tool's own grid). Each tool chooses how many columns fit its screen; the cards stack on small screens.
- **Interactive cards**: a card may be a `<button>` when clicking it filters a list (as in ItemBridge). It must then show a visible focus ring and a "selected" state that does not rely on color alone.

## Forms

Inputs use the page background inside white cards. Labels sit above controls, in muted uppercase text. Focus states must be visible. Do not rely on placeholder text as the only label.

For high-stakes decisions (e.g., correct answer, student mapping, exclusions), make current state visible even when the control is not focused.

## Status language

Use three primary workflow states across Faculty Tools:

- **Ready** — check mark + green
- **Needs Review** — exclamation + amber
- **Error / Blocked** — x or clear error icon + red

Always pair color with text/iconography.

Examples:

- `✓ Ready`
- `! Needs review`
- `× Cannot export`

## Workflow navigation

Multi-step tools should prefer an explicit stepper such as:

`1 Upload → 2 Review → 3 Validate → 4 Export`

Completed stages may display a check mark only when their actual work is complete. Users should usually be able to return to prior steps without losing state.

## Upload pattern

Use a large, friendly drop zone with a dashed green-toned border, concise instructions, supported file types, and a clear “Choose file” action. Drag-over should visibly change the border.

Whenever practical, pair upload with a paste/manual-entry alternative.

When faculty may not know which file or export to use (an ExamSoft or Brightspace export, or which Word file), add a closed "Where do I get this file?" panel (or "Which … file can I use?" when the question is which file rather than where) below the drop zone and its error message: `<details class="ft-file-help">` with a `<summary>` and a `.ft-file-help-body` holding 3–5 numbered steps and one line naming the similar file that will not work. Keep it outside the drop zone, because clicking the zone opens the file picker. When one screen takes two files, put a panel under each upload box and name the file in the summary ("Where do I get the Brightspace file?").

## Validation pattern

Validation should happen before final output and, where possible, continuously during editing. A validation summary should include totals plus direct links/actions for issues.

Good:

> Question 6 is not compatible with Kahoot. Exclude it from Kahoot or convert the question type.

Avoid:

> Validation failed.

## Tables

Tables should use subtle dividers, quiet headers, and horizontal scrolling when necessary. Avoid dense grid lines. Highlight selected or unresolved rows using soft lime/amber treatments.

## Empty states

Empty states should explain what is missing and provide a direct next action. Keep illustrations/icons simple and lightweight.

## Dialogs and toasts

Dialogs use the same card radius and border system as the main UI. Toasts are for short confirmations, not critical warnings. Critical issues belong inline or in a dialog requiring acknowledgement.

Every pop-up uses the shared `FTDialog` from `dialog.js` and the `.ft-dialog` styles. Never use the browser's built-in `alert()`, `confirm()`, or `prompt()` boxes: they cannot be styled, ignore the tool's theme, and read differently in every browser.

- **Confirm** (`FTDialog.confirm`): a title phrased as a question ("Delete question?"), one sentence explaining the consequence, and buttons that name the action ("Delete question", not "OK"). Use `danger: true` for destructive actions; focus then starts on Cancel.
- **Notice** (`FTDialog.alert`): only for something that must be acknowledged before continuing. Prefer inline messages otherwise.
- **Typed input** (`FTDialog.prompt`): a visible field label, the current value prefilled, and a plain-language error shown in place when the value is not usable.
- **Page pop-ups** (previews, settings, help): write `<dialog class="ft-dialog">` with `.ft-dialog-head`, an `h2.ft-dialog-title`, an × button marked `data-ft-dialog-close`, and optional `.ft-dialog-actions`; wire it with `FTDialog.manage()`. Add `.ft-dialog-wide` for previews.
- **Quick start** (one per tool): a **Quick start** button in the header opens `<dialog class="ft-dialog ft-dialog-wide ft-quickstart">` titled "*Tool* quick start". Start with one `.ft-quickstart-intro` sentence saying what the tool does, then four `h3` sections in this order: **Before you start** (the files or setup needed), **Steps** (a numbered list that matches the screen's own step and button names), **Check the result** (what to compare after importing or exporting), and **If something looks wrong** (each common problem in bold, then what to do, ending with the support email). End the last section with "Email `<span data-ft-support-email>`fallback text`</span>`": the page fills in the real support address so it also appears on paper. Close with `.ft-dialog-actions` holding a **Print guide** button marked `data-ft-dialog-print` and **Close**. Print (and the browser's own Ctrl/Cmd+P while the guide is open) shows only the guide, in black on white, and should fit on one page. Name sections with `h3`, and use the screen's exact button and checkbox labels in bold. Keep it to about one printed page; detail belongs in the screen's own help.

All pop-ups are announced to screen readers as dialogs, keep keyboard focus inside while open, close with Escape, the × button, or a click outside (all equal to Cancel), and return focus to the control that opened them.

## Opening inline details

When a table row opens a details row beneath it (an exam question, an item analysis), load `reveal-detail.js` and call `FTRevealDetail.reveal(row, detail)` once the details are on the page. It scrolls just enough to show the row and all of its details below the sticky top bar, puts the row at the top when the details are taller than the window, leaves the page still when everything already fits, and respects reduced motion. Keep the code that decides *when* to call it in a small tool file outside the protected processing script.

## Unsaved work

Leaving or refreshing the page must never silently discard work a faculty member cannot easily recreate. Register a check with `FTUnsavedWork.watch(() => hasEdits)` or `FTUnsavedWork.track(() => snapshot)` (then call `markSaved()` after saving or exporting). The browser then asks before the page closes. Save work to the browser with `FTStorage.save(key, value)` and act on its answer; never report "saved" without it. `'saved'` means the copy will still be there after the tab closes. `'temporary'` means the browser has blocked storage, so the copy is lost when the tab closes. `'failed'` means nothing was kept (for example, storage is full). For `'temporary'` or `'failed'`, say so in plain words, name the way to keep the work (a project file, report or export), and warn before leaving. A failed save must never stop the rest of the task, such as an export. Tools that autosave only need to warn when a save is not `'saved'`. For an intentional "Start over" reload, confirm with `FTDialog.confirm` first, then call `FTUnsavedWork.allowLeave()`.

## Accessibility

- Preserve keyboard navigation.
- Use native controls when possible.
- Provide visible focus states.
- Maintain semantic heading order.
- Ensure status is not conveyed by color alone.
- Respect `prefers-reduced-motion`.
- Target WCAG AA contrast.
- Keep minimum touch targets near 40–44 px for primary controls.

## Responsive behavior

Complex multi-column workspaces should collapse into stacked sections. A stepper may scroll horizontally. Avoid squeezing sidebars into unusable widths.

## Copy style

Use American English spelling (canceled, color, organize). Use concise, plain-language instructions. Faculty Tools should explain what the software is doing without exposing technical file-format details unless the user asks.

Prefer:

> 3 students need attention

Over:

> 3 unmatched records detected in parsing layer

## Naming conventions

CSS classes provided by the framework use the `ft-` prefix. Design tokens use the `--ft-` prefix. Application-specific classes should use a tool-specific prefix (`qb-`, `gb-`, etc.) to avoid collisions.

## New-component rule

Before inventing a new visual pattern, check the component gallery and shared styles. Create a new shared component when a pattern is likely to appear in two or more Faculty Tools. Application-specific components should remain local until reuse is demonstrated.

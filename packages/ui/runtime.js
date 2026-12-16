/* Shared runtime handles suite preferences, storage availability, and build identification. */
(() => {
  'use strict';
  /*
   * Storage fallback. Strict privacy settings, managed browsers, and embedded
   * previews (email, Teams, LMS) can block browser storage, and any access then
   * throws. Tools read their theme at startup, so an unguarded read stopped some
   * tools before their upload buttons were wired. When storage is unavailable,
   * substitute a temporary in-memory store: the tool works normally and settings
   * last until the tab closes. Runs before every tool script.
   */
  const memoryStorage = () => {
    const items = new Map();
    return {
      getItem: key => (items.has(String(key)) ? items.get(String(key)) : null),
      setItem: (key, value) => { items.set(String(key), String(value)); },
      removeItem: key => { items.delete(String(key)); },
      clear: () => { items.clear(); },
      key: index => [...items.keys()][index] ?? null,
      get length() { return items.size; }
    };
  };
  const persistent = {};
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const store = window[name];
      if (!store) throw new Error('unavailable');
      store.getItem('ft-storage-check');
      persistent[name] = true;
    } catch (_) {
      persistent[name] = false;
      try { Object.defineProperty(window, name, { configurable: true, value: memoryStorage() }); } catch (__) { /* leave as-is */ }
    }
  }
  /*
   * Tools ask FTStorage.persistent before trusting that something "saved" to
   * localStorage will still be there after the tab closes. False means saves
   * only reach the temporary in-memory store above, so work must be warned
   * about and saved to a file instead.
   */
  /*
   * FTStorage.save(key, value) answers "did the save actually work?". Storage
   * that could be read at startup can still refuse a write later: it can be
   * full, or a managed browser can allow reading but not writing. The save is
   * read back to confirm it, and the result is one of:
   *   'saved'     - kept in this browser, still there after the tab closes
   *   'temporary' - storage is blocked, so it lasts only until the tab closes
   *   'failed'    - not kept at all (for example, storage is full)
   * It never throws, so a failed save cannot stop the rest of a tool. Each
   * tool decides what to tell faculty and how they can keep their work.
   */
  const save = (key, value) => {
    try {
      const text = String(value);
      localStorage.setItem(key, text);
      if (localStorage.getItem(key) !== text) return 'failed';
      return persistent.localStorage ? 'saved' : 'temporary';
    } catch (_) {
      return 'failed';
    }
  };
  window.FTStorage = Object.freeze({ persistent: persistent.localStorage, sessionPersistent: persistent.sessionStorage, save });
  const root = document.documentElement;
  try {
    let theme = localStorage.getItem('ft-theme');
    if (!theme) {
      for (const key of ['qbTheme', 'groupbridge-theme', 'gradebridge_theme', 'itembridge-theme']) {
        const legacy = localStorage.getItem(key);
        if (legacy === 'dark' || legacy === 'light') { theme = legacy; break; }
      }
      if (theme) localStorage.setItem('ft-theme', theme);
    }
    root.dataset.ftTheme = theme === 'dark' ? 'dark' : 'light';
  } catch (_) { root.dataset.ftTheme = 'light'; }
  const build = window.FacultyBridgeBuild;
  if (!build) return;
  const current = build.tools.find(t => t.id === build.toolId);
  /*
   * Support note at the bottom of every page. The address comes from
   * suite.json so it is set in one place. It is shown as visible text, not
   * only as a link, because managed computers often have no email program
   * that opens from a link. The note names the exact build so reports can be
   * matched to a version, and asks people not to send student or exam data.
   */
  if (build.support?.email && current) {
    const version = `${current.name} v${current.version} (Build ${build.suiteVersion})`;
    const subject = `FacultyBridge help: ${version}`;
    const body = 'What were you trying to do?\n\nWhat happened instead?\n\n(Please don\'t include student names, IDs, grades, or exam questions.)';
    const note = document.createElement('aside');
    note.className = 'ft-support';
    note.setAttribute('aria-label', 'Get help');
    const link = document.createElement('a');
    link.href = `mailto:${build.support.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    link.textContent = build.support.email;
    const strong = document.createElement('strong');
    strong.textContent = version;
    note.append('Need help or found a problem? Email ', link, '. Mention ', strong,
      ' and what you were doing. Please don\'t send student names, IDs, grades, or exam questions.');
    document.body.appendChild(note);
    // Guides (quick start) write <span data-ft-support-email>fallback text</span>;
    // show the real address there too, so it survives printing.
    // This script can run before the rest of the page is read, so fill in again once it is.
    const fillSupport = () => document.querySelectorAll('[data-ft-support-email]').forEach(slot => {
      const address = document.createElement('a');
      address.href = link.href;
      address.textContent = build.support.email;
      slot.replaceChildren(address);
    });
    fillSupport();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillSupport);
  }
  const label = document.createElement('span');
  label.className = 'ft-build-label';
  label.textContent = `Build ${build.suiteVersion}`;
  label.title = `Shared UI ${build.uiVersion}`;
  const header = document.querySelector('header, .ft-topbar');
  if (!header) return;
  if (current && !header.textContent.includes(`v${current.version}`)) label.textContent = `v${current.version} · ${label.textContent}`;
  /*
   * In the published site, each tool's top bar gets a button back to the
   * FacultyBridge home page, styled like the tool's other top-bar buttons and
   * placed just before the build label. Standalone single-file copies have no
   * home page to return to, so they get no link.
   */
  if (build.toolId !== 'facultybridge' && build.output === 'site') {
    const link = document.createElement('a');
    link.className = 'ft-btn ft-suite-link';
    link.href = '../index.html';
    link.textContent = '← FacultyBridge';
    link.title = 'Back to the FacultyBridge home page';
    header.appendChild(link);
  }
  header.appendChild(label);
})();

/* ===== app/start.js: shared constants for every screen =====
   The app (everything under src/app/) is one page, routed by the address's #hash (#home, #t-foil, #test,
   #print-HF-ZRJD-X …). How the files fit together:
     routing.js   route() reads the hash and calls a view function (viewHome, viewTests …), which writes
                  the screen into <main> as an HTML string.
     ACT          buttons don't get their own listeners. They name what they do with data attributes, and one
                  click handler (routing.js) runs it:
                    data-go="view" data-arg="…"   go to a view (sets the hash)
                    data-act="name"               run ACT.name(button.dataset), from the ACT table
                  Each screen's file adds its own actions with Object.assign(ACT, { … }).
     state        what lasts only while the page is open: the running round or test, pickers' choices (shell.js)
     store        what's kept between visits, saved in localStorage (NS.store, engine.js)
   build.py joins these files, in the order listed in src/files.json, inside one function, so a name defined
   in one file (say, escapeHtml here) can be used in any other. */
// the saved progress and settings (engine.js), loaded from localStorage now
const store = NS.store;
store.load();
// $ and $$: the first element / every element matching a CSS selector
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const escapeHtml = NS.esc;
// the two levels: ms (middle school) and hs (high school)
const LEVEL_NAMES = { ms: 'Middle school', hs: 'High school' };
const SITE = !!window.EIT_SITE; // the GitHub Pages copy, which also has trick and practice-test pages
// a test's four columns of 20 problems, by number
const COLUMN_RANGES = { 1: '1–20', 2: '21–40', 3: '41–60', 4: '61–80' };
// phones and tablets get an on-screen number pad instead of the system keyboard
const isTouch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
if (isTouch) document.body.classList.add('touch');

// line icons for the menus and buttons, as inline SVG
const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  tricks:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/></svg>',
  practice:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
  test: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M10 2h4"/></svg>',
  memorize:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v12"/></svg>',
  progress:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  left: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  target:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
  aa: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19l5-13 5 13M4.8 14.5h6.4"/><path d="M15 12.5a3 3 0 1 1 6 0V19M21 16.5c0 1.6-1.4 2.7-3 2.7s-3-.7-3-2.2c0-1.6 1.5-2.3 3-2.3h3"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg>',
};
// the main menu: top bar on wide screens, tab bar along the bottom on phones
const TABS = [
  ['home', 'Home'],
  ['tricks', 'Tricks'],
  ['memorize', 'Memorize'],
  ['practice', 'Practice'],
  ['test', 'Tests'],
  ['progress', 'Progress'],
];
// Button actions, by name: data-act="startTest" runs ACT.startTest(button.dataset, button).
// Every screen file adds its own below this with Object.assign(ACT, { … }).
const ACT = {};

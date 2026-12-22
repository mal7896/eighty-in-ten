/* ===== app/routing.js: which screen shows, and what buttons do =====
   go() changes the #hash; onHashChange() and route() turn the hash into a screen. One click handler runs every
   data-go and data-act button. guardLeaving() asks before a running test is thrown away. */
// Shows a view: go('t', 'foil') opens #t-foil. Re-renders if already there.
function go(view, arg) {
  const h = arg ? `${view}-${arg}` : view;
  if (location.hash.slice(1) === h) route();
  else location.hash = h;
}
// Runs fn after leaving whatever is running: a test asks first ("Leave this test?"), a practice round
// is ended and saved, and finished rounds and tests are cleared.
function guardLeaving(fn) {
  if (state.test && !state.test.done) {
    confirmBar('Leave this test? Your answers will be lost.', 'Leave test', () => {
      stopTest();
      fn();
    });
    return;
  }
  if (state.session && !state.session.done) {
    endSession(true);
  }
  if (state.session && state.session.done) state.session = null;
  if (state.test && state.test.done) state.test = null;
  fn();
}
// A yes/no question in a bar near the top of the page (the page can't use confirm() inside claude.ai).
// Calls onYes if the student picks `yes`.
function confirmBar(msg, yes, onYes) {
  const old = $('#confirmbar');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'confirmbar';
  el.className = 'confirm';
  el.style.cssText =
    'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 70px);z-index:70;max-width:calc(100% - 32px)';
  el.innerHTML = `<b>${escapeHtml(msg)}</b><button class="btn small" data-c="y">${escapeHtml(yes)}</button><button class="btn small ghost" data-c="n">Keep going</button>`;
  el.addEventListener('click', e => {
    const c = e.target.closest('[data-c]');
    if (!c) return;
    el.remove();
    if (c.dataset.c === 'y') onYes();
  });
  document.body.appendChild(el);
  $('[data-c="n"]', el).focus();
}
// The one click handler for every button: data-go changes the view, data-act runs ACT[name].
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) {
    e.preventDefault();
    guardLeaving(() => go(g.dataset.go, g.dataset.arg));
    return;
  }
  const a = e.target.closest('[data-act]');
  if (a) {
    const fn = ACT[a.dataset.act];
    if (fn) {
      e.preventDefault();
      fn(a.dataset, a);
    }
  }
});
// Every change of the address's #hash comes here: a link, Back and Forward, or go().
function onHashChange() {
  // startSession() changed the hash itself to show the round: draw the round, not the setup screen
  if (state.silent) {
    state.silent = false;
    renderSession();
    setNav('practice');
    state.view = 'practice';
    return;
  }
  // Back (or any other way off the page) during a test: stay on the test and ask first, as the × button does.
  // Otherwise the test would keep running out of sight, with the menus still hidden.
  if (state.test && !state.test.done && location.hash !== '#test') {
    const to = location.hash.slice(1) || 'home';
    try {
      history.replaceState(null, '', location.pathname + location.search + '#test');
    } catch (e) {
      /* the address shows the other page, but the test stays on screen */
    }
    confirmBar('Leave this test? Your answers will be lost.', 'Leave test', () => {
      stopTest();
      go(to);
    });
    return;
  }
  if (location.hash === '#test' && state.test && !state.test.done) {
    state.view = 'test';
    renderTest();
    setNav('test');
    window.scrollTo(0, 0);
    return;
  }
  route();
}
window.addEventListener('hashchange', onHashChange);
// Draws the screen for the current #hash: picks the view function, ends a practice round that's being left,
// and marks the menu. Without a level, every page but Display, Team and printouts asks for one first.
function route() {
  const h = location.hash.slice(1) || 'home';
  if (
    (!currentLevel() && h !== 'display' && h !== 'team' && !h.startsWith('print-') && !h.startsWith('ws-')) ||
    h === 'level'
  ) {
    if (h !== 'level' && h !== 'home') state.afterLevel = h;
    return viewLevel();
  }
  {
    const cb = $('#confirmbar');
    if (cb) cb.remove();
  } // a question about the last page doesn't follow you to the next
  const [v, ...rest] = h.split('-');
  const arg = rest.join('-');
  if (state.session && !state.session.done && v !== 'practice' && v !== 't') endSession(true);
  state.view = v;
  if (state.memo && v !== 'memorize') state.memo = null;
  const views = {
    home: viewHome,
    tricks: viewTricks,
    t: () => viewLesson(arg),
    memorize: () => viewMemorize(arg),
    practice: viewPractice,
    test: viewTests,
    progress: viewProgress,
    ws: () => viewWorksheet(arg),
    team: viewTeam,
    print: () => viewPrint(arg),
    display: viewDisplay,
  };
  (views[v] || viewHome)();
  setNav(v === 't' || v === 'ws' ? 'tricks' : v === 'print' || v === 'team' ? 'test' : v);
  {
    const aa = $('.aa');
    if (aa) aa.setAttribute('aria-current', v === 'display' ? 'page' : 'false');
  }
  if (!state.keepScroll) window.scrollTo(0, 0);
  state.keepScroll = false;
}

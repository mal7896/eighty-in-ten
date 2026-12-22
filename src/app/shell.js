/* ===== app/shell.js: the page frame and the in-memory state =====
   Draws the top bar, the tab bar and <main>, holds `state` (everything that lasts only while the page is open),
   and setNav(), which marks the current menu item and hides the menus while a round or test is running. */
document.body.insertAdjacentHTML(
  'afterbegin',
  `
    <header class="top"><a class="skip-link" href="#main">Skip to content</a><div class="top-in">
      <button class="brand" data-go="home" aria-label="Eighty in Ten, home"><b>eighty<i>in</i>ten</b></button>
      <nav class="nav" aria-label="Main">${TABS.map(([k, l]) => `<button data-go="${k}">${ICONS[k]}${l}</button>`).join('')}</nav>
      <button class="aa" data-go="display" aria-label="Display and reading settings" title="Display and reading">${ICONS.aa}</button>
      <button class="lvl" data-act="level" id="lvlbtn" title="Switch level"><span id="lvlname"></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    </div></header>
    <main id="main" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">${TABS.map(([k, l]) => `<button data-go="${k}">${ICONS[k]}<span>${l}</span></button>`).join('')}</nav>`
);
const main = $('#main');
$('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

const state = {
  view: null,
  session: null,
  test: null,
  lessonTry: null,
  pending: null,
  pickMode: 'practice',
  pickSet: null,
  custom: new Set(),
  sprintLen: 120,
  testKind: 'full',
  testCol: 1,
  exSeed: 1,
  exShown: 1,
};

// Marks menu item `v` as the current page, shows the level name in the top bar, and sets two body classes:
// in-session (a round, test or drill is running: menus hide) and nolevel (no level picked yet).
function setNav(v) {
  $$('[data-go]').forEach(b => {
    if (b.closest('.nav,.tabbar')) b.setAttribute('aria-current', b.dataset.go === v ? 'page' : 'false');
  });
  $('#lvlname').textContent = currentLevel() ? LEVEL_NAMES[currentLevel()] : 'Choose level';
  document.body.classList.toggle(
    'in-session',
    !!(state.session && !state.session.done) || !!(state.test && !state.test.done) || !!(state.memo && !state.memo.done)
  );
  document.body.classList.toggle('nolevel', !currentLevel());
}

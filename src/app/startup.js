/* ===== app/startup.js: runs last, once every other app file has loaded =====
   Wires up the Enter key, applies the display settings, reads ?level= from links on the trick pages, and draws
   the first screen. */
// Enter outside an answer box: start the round, go to the next problem or card, or run it again.
document.addEventListener('keydown', e => {
  if (
    e.key !== 'Enter' ||
    e.target.tagName === 'INPUT' ||
    e.target.tagName === 'BUTTON' ||
    e.target.tagName === 'SUMMARY'
  )
    return;
  if (state.view === 'practice' && !state.session) {
    e.preventDefault();
    ACT.startPractice();
  } else if (state.view === 'practice' && state.session && state.session.done) {
    e.preventDefault();
    ACT.again();
  } else if (state.session && state.session.state === 'shown') {
    e.preventDefault();
    nextProblem();
  } else if (state.view === 'memorize' && state.memo && state.memo.done) {
    e.preventDefault();
    ACT.memoAgain();
  } else if (state.view === 'memorize' && state.memo && state.memo.state === 'shown') {
    e.preventDefault();
    nextCard();
  } else if (state.view === 'memorize' && !state.memo && state.memoSetId) {
    e.preventDefault();
    ACT.memoDrill({ id: state.memoSetId });
  }
});
applyTheme();
// for the browser tests (test/e2e*.py): they read and set the in-memory state
NS._state = state;
// links from the trick and test pages pick the level: ?level=ms or ?level=hs
try {
  const q = new URLSearchParams(location.search).get('level');
  if (q === 'ms' || q === 'hs') {
    if (store.data.level !== q) {
      store.data.level = q;
      store.save();
    }
    history.replaceState(null, '', location.pathname + location.hash);
  }
} catch (e) {
  /* the page still works without it */
}
// draw the first screen
route();

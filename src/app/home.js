/* ===== app/home.js: the level picker and the Home screen =====
   Home shows the next trick to learn with a sample problem, today's practice, weak spots and quick starts. */
// The first screen: pick middle school or high school, each with a sample problem.
function viewLevel() {
  setNav('');
  document.body.classList.remove('in-session');
  const ms = NS.makeProblem('sameFront', 'ms', 31),
    hs = NS.makeProblem('logs', 'hs', 12);
  main.innerHTML = `<section class="welcome">
      <h1>Choose your practice level</h1>
      <p class="lede">Practice UIL and TMSCA Number Sense with lessons, timed drills and full tests.</p>
      <div class="grid2" style="margin-top:22px">
        <button class="pick" data-act="setLevel" data-lv="ms"><span class="lvtag">Grades 6–8</span><h2>Middle school</h2><span class="muted">TMSCA middle school and UIL A+ junior high.</span><span class="sample">${renderMath(ms.p.h, true)} <span class="sample-a">${renderMath(NS.keyHtml(ms.a), true)}</span></span></button>
        <button class="pick" data-act="setLevel" data-lv="hs"><span class="lvtag">Grades 9–12</span><h2>High school</h2><span class="muted">UIL and TMSCA high school, through calculus.</span><span class="sample">${renderMath(hs.p.h, true)} <span class="sample-a">${renderMath(NS.keyHtml(hs.a), true)}</span></span></button>
      </div>
      <p class="faint small" style="margin-top:16px">Switch levels at any time. Your progress is saved in this browser.</p>
      ${SITE ? '<p class="row small" style="margin-top:10px;gap:20px"><a href="tricks/">Browse every trick</a><a href="practice-tests/">Printable practice tests</a></p>' : ''}
    </section>`;
}

/* ---------- home ---------- */
// Home: the next trick, today's count and streak, tricks to review, and buttons to start a round.
function viewHome() {
  const level = currentLevel();
  const ids = NS.tricksFor(level);
  const st = ids.map(id => NS.trickStatus(id, level).key);
  // how many tricks have status k
  const cnt = k => st.filter(x => x === k).length;
  const next = NS.nextTrick(level);
  const nt = NS.TRICKS[next];
  const ex = NS.problemForTrick(next, level, 4242);
  const streak = NS.streak(level);
  const today = levelProgress().days[NS.today()] || 0;
  const weak = NS.weakTricks(level);
  const fulls = levelProgress().tests.filter(t => t.kind === 'full');
  const best = fulls.length ? Math.max(...fulls.map(t => t.score)) : null;
  const nextDone = levelProgress().tricks[next] && levelProgress().tricks[next].lesson;
  const facts = [
    today ? `${today} problem${today === 1 ? '' : 's'} today` : 'Nothing yet today',
    streak > 1 ? `${streak}-day streak` : '',
    best !== null ? `best full test ${best}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const misses = levelProgress().misses.filter(m => NS.GBY[m.g]).length;
  main.innerHTML = `
      <div class="hello"><h1>Today</h1><p class="muted">${facts}</p>${levelProgress().goal && fulls.length ? `<p class="small faint" style="margin-top:4px">Full tests lately: ${Math.round(fulls.slice(-3).reduce((a, t) => a + t.score, 0) / Math.min(3, fulls.length))} on average. <button class="btn link small" data-go="progress">Plan for ${levelProgress().goal} →</button></p>` : ''}${iosTipDue() && (today || levelProgress().tests.length || Object.keys(levelProgress().tricks).length) ? `<p class="iostip small" id="iostip">${IOS_TIP} <button class="btn link small" data-act="iosTipOff">Got it</button></p>` : ''}</div>
      <div class="card next">
        <div class="l"><p class="eyebrow">${nextDone ? 'Keep working on' : 'Up next'} (problems ${COLUMN_RANGES[NS.trickCol(next, level)]})</p><h2>${NS.rich(nt.title)}</h2><p class="muted">${NS.rich(nt.s)}</p>
          <div class="row" style="margin-top:6px"><button class="btn" data-go="t" data-arg="${next}">${nextDone ? 'Review the lesson' : 'Learn it'}</button><button class="btn ghost" data-act="drillTrick" data-id="${next}">Practice it</button></div></div>
        <div class="r"><p class="faint small">Looks like this</p><div class="ex${isLongPrompt(ex) ? ' long' : ''}">${renderMath(ex.p.h, true)}</div></div>
      </div>
      <div class="sect"><div class="sect-h" style="border-bottom:0;padding-bottom:0"><h2>Other ways to practice</h2></div>
        <div class="list">
          <button class="li" data-act="quickSprint"><span><b>Two-minute sprint</b><span class="muted">Problems 1–20 against the clock. Right answers move on by themselves.</span></span><span class="arr">→</span></button>
          <button class="li" data-act="quickArith"><span><b>Arithmetic warm-up</b><span class="muted">Two minutes of addition, subtraction, multiplication and division.</span></span><span class="arr">→</span></button>
          <button class="li" data-act="quickEst"><span><b>Estimation drill</b><span class="muted">Ten starred problems. Enter an integer within 5%.</span></span><span class="arr">→</span></button>
          <button class="li" data-act="quickWeak"><span><b>${weak.length ? 'Weak spots' : misses ? 'Problems you missed' : 'Weak spots'}</b><span class="muted">${weak.length ? `${weak.length} trick${weak.length > 1 ? 's' : ''} under 85%, starting with ${NS.rich(trickName(weak[0]))}.` : misses ? `${misses} problem${misses > 1 ? 's' : ''} waiting to be redone.` : 'Nothing yet. Tricks you miss will be listed here.'}</span></span><span class="arr">→</span></button>
          <button class="li" data-act="memoMix"><span><b>Facts drill</b><span class="muted">Twenty quick cards: squares, cubes, fractions, triples and more.</span></span><span class="arr">→</span></button>
          <button class="li" data-go="test"><span><b>Full practice test</b><span class="muted">80 problems, 10 minutes, scored like a contest.</span></span><span class="arr">→</span></button>
        </div></div>
      <div class="duo">
        <div class="sect"><div class="sect-h"><h2>Your tricks</h2><button class="btn link" data-go="tricks">All ${ids.length} →</button></div>
          <div>${statusBar(cnt, ids.length)}</div></div>
        <div class="sect"><div class="sect-h"><h2>Full tests</h2><button class="btn link" data-go="${fulls.length >= 2 ? 'progress' : 'test'}">${fulls.length >= 2 ? 'Progress' : 'Take one'} →</button></div>
          ${
            fulls.length >= 2
              ? chartSvg(
                  fulls.slice(-12).map(t => t.score),
                  400
                )
              : `<p class="muted">${fulls.length ? `One so far: ${fulls[0].score} out of 400. Your scores show up here as a chart after the second.` : 'No full tests yet. Try one full test a week, with single columns in between.'}</p>`
          }</div>
      </div>
      ${footer()}`;
}
// a bar split by how many tricks are Fast, Accurate, Learning and New
function statusBar(cnt, n) {
  const segs = [
    ['fast', 'var(--ok)', 'Fast'],
    ['solid', 'var(--ink-2)', 'Accurate'],
    ['learning', 'var(--warn)', 'Learning'],
    ['new', 'var(--line-2)', 'Not started'],
  ];
  return `<div class="bar">${segs.map(([k, c]) => (cnt(k) ? `<span style="width:${(cnt(k) / n) * 100}%;background:${c}"></span>` : '')).join('')}</div>
      <div class="legend">${segs.map(([k, c, l]) => `<span><i style="background:${c}"></i>${l}: <b class="num">${cnt(k)}</b></span>`).join('')}</div>
      <p class="faint small" style="margin-top:10px">Accurate means 85% or better on your last 12 tries at Contest level. Fast means accurate and quick enough for a real test.</p>`;
}
// credits and links at the bottom of Home
function footer() {
  return `<footer class="foot"><span>Tricks drawn from <a href="https://bryantheath.com/files/2018/04/Heath_NSTricks_revA.pdf" target="_blank" rel="noopener">Bryant Heath’s Number Sense Tricks</a> and <a href="https://www.math-magic.org" target="_blank" rel="noopener">Math Magic</a>. Problem order follows the <a href="https://www.uiltexas.org/academics/stem/number-sense" target="_blank" rel="noopener">UIL sequence chart</a>. Problems here are generated fresh; for real past tests, see <a href="https://www.uiltexas.org/academics/page/high-school-academic-study-materials" target="_blank" rel="noopener">UIL’s study materials</a>.</span>
      <span class="row" style="gap:14px">${SITE ? '<a href="tricks/">Trick library</a><a href="practice-tests/">Printable tests</a>' : ''}<button data-go="display">Display and reading</button><button data-act="level">Switch level</button></span></footer>`;
}

Object.assign(ACT, {
  // a level button on the picker: save it, then go where the student was headed
  setLevel(data) {
    store.data.level = data.lv;
    store.save();
    state.session = null;
    state.test = null;
    state.teamCode = null;
    state.lessonTry = null;
    state.pickSet = null;
    state.custom = new Set();
    const to = state.afterLevel || 'home';
    state.afterLevel = null;
    location.hash = to;
    route();
  },
  // the level name in the top bar: back to the picker
  level() {
    guardLeaving(() => {
      state.session = null;
      location.hash = 'level';
    });
  },
});

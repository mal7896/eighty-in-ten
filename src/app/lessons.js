/* ===== app/lessons.js: the Tricks list and each trick's lesson page =====
   A lesson (#t-<trick>) shows when to use the trick, the steps, why it works, a worked example revealed one step
   at a time, and "Try it": five problems that get harder, with a hint and the shortcut after each. */
// The Tricks list: every trick for the level, grouped by the test column it appears in, with status filters.
function viewTricks() {
  const level = currentLevel();
  const ids = NS.tricksFor(level);
  const next = NS.nextTrick(level);
  const f = state.trickFilter || 'all';
  const groups = [1, 2, 3, 4].map(c => [c, ids.filter(id => NS.trickCol(id, level) === c)]).filter(([, a]) => a.length);
  main.innerHTML = `<header class="pagehead" style="margin-bottom:0"><p class="eyebrow">${LEVEL_NAMES[level]}</p><h1>Tricks</h1>
      <p class="lede">Grouped by where they show up on the test. Each lesson takes a few minutes: the idea, a worked example, then five to try.</p></header>
      <div class="filters">${[
        ['all', 'All'],
        ['new', 'Not started'],
        ['learning', 'Learning'],
        ['solid', 'Accurate'],
        ['fast', 'Fast'],
      ]
        .map(
          ([k, n]) => `<button class="chip" data-act="tfilter" data-f="${k}" aria-pressed="${f === k}">${n}</button>`
        )
        .join('')}</div>
      ${groups
        .map(([c, arr]) => {
          const shown = arr.filter(id => f === 'all' || NS.trickStatus(id, level).key === f);
          if (!shown.length) return '';
          return `<div class="colhead"><h2>Problems <span class="rng">${COLUMN_RANGES[c]}</span></h2><span class="faint small">${shown.length} trick${shown.length > 1 ? 's' : ''}</span></div>
        <div class="tlist">${shown
          .map(id => {
            const t = NS.TRICKS[id];
            const status = NS.trickStatus(id, level);
            return `<button class="titem${id === next ? ' isnext' : ''}" data-go="t" data-arg="${id}"><h3>${NS.rich(t.title)}</h3><span class="stc">${id === next && status.key === 'new' ? '<span class="pill upnext">Up next</span>' : statusPill(status, true)}</span><p>${NS.rich(t.s)}</p></button>`;
          })
          .join('')}</div>`;
        })
        .join('')}
      ${footer()}`;
}

/* ---------- lesson ---------- */
// The lesson page for trick `id`.
function viewLesson(id) {
  const level = currentLevel();
  const t = NS.TRICKS[id];
  if (!t || !NS.gensFor(id, level).length) return go('tricks');
  if (state.lessonId !== id) {
    state.lessonId = id;
    state.exSeed = 101;
    state.exShown = 0;
    state.lessonTry = null;
  }
  const status = NS.trickStatus(id, level);
  const c = NS.trickCol(id, level);
  const ids = NS.tricksFor(level);
  const nextId = ids[ids.indexOf(id) + 1];
  main.innerHTML = `<button class="back" data-go="tricks">${ICONS.left} All tricks</button>
      <div class="lesson" style="margin-top:12px">
        <article class="stack">
          <div><div class="row" style="gap:14px"><p class="eyebrow">Problems ${COLUMN_RANGES[c]}</p>${statusPill(status, true)}</div><h1 style="margin-top:6px">${NS.rich(t.title)}</h1><p class="spot"><b>Use it when:</b> ${NS.rich(t.s)}</p><button class="btn ghost small jump" data-act="jumpTry">Try five now ↓</button></div>
          <section class="lsec"><h3>How</h3><ol class="how">${t.how.map(s => `<li><span>${NS.rich(s)}</span></li>`).join('')}</ol></section>
          <div class="card example" id="example"></div>
          <div class="grid2" style="gap:24px"><div class="note why"><b>Why it works</b>${NS.rich(t.why)}</div><div class="note watch"><b>Watch out</b>${NS.rich(t.watch)}</div></div>
          <p class="small"><button class="btn link" data-go="ws" data-arg="${id}-${level}">Print a worksheet</button> <span class="faint">20 problems on this trick for paper practice, with an answer key</span></p>
          ${nextId ? `<p class="faint small">Next in the list: <button class="btn link" data-go="t" data-arg="${nextId}">${NS.rich(trickName(nextId))} →</button></p>` : ''}
        </article>
        <aside class="sticky"><div class="card" id="tryit"></div></aside>
      </div>`;
  renderExample(id);
  renderTry(id);
}
// The worked example: a fresh problem whose steps are revealed one at a time (state.exShown of them).
function renderExample(id) {
  const level = currentLevel();
  const p = NS.problemForTrick(id, level, 9000 + state.exSeed);
  const box = $('#example');
  if (!box) return;
  const n = state.exShown;
  const all = n >= p.steps.length;
  box.innerHTML = `<div class="row" style="justify-content:space-between"><h3>Worked example</h3><button class="btn link" data-act="exNew">Another example</button></div>
      <div class="exq ${isLongPrompt(p) ? 'long' : ''}">${renderMath(p.p.h, true)} <span class="faint">${p.pre ? escapeHtml(p.pre) : ''}${n && all ? `<b style="color:var(--ink)">${renderMath(NS.keyHtml(p.a), true)}</b>` : '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>'}${p.suffix ? ' ' + escapeHtml(p.suffix) : ''}</span></div>
      ${n === 0 ? '<p class="muted small" style="margin-bottom:12px">Work it in your head first, then step through the shortcut.</p>' : ''}
      <ol class="steps">${p.steps
        .slice(0, n)
        .map(s => `<li>${renderMath(s, true)}</li>`)
        .join('')}</ol>
      <div class="row" style="margin-top:12px">${all ? '' : `<button class="btn small ghost" data-act="exStep">${n === 0 ? 'Show the first step' : 'Next step'}</button>${n > 0 ? '<button class="btn link" data-act="exAll">Show all</button>' : ''}`}</div>`;
}
// "Try it": five problems for this trick, warm-up first, each followed by its shortcut. state.lessonTry
// holds the round: i (which problem), p (the problem), wrong / hint (what happened on this one).
function renderTry(id) {
  const box = $('#tryit');
  if (!box) return;
  const level = currentLevel();
  let tryIt = state.lessonTry;
  if (!tryIt || tryIt.id !== id)
    tryIt = state.lessonTry = { id, i: 0, right: 0, seed: newSeed(), p: null, wrong: false, hint: false, done: false };
  if (tryIt.done) {
    const t = store.trick(id);
    t.lesson = true;
    store.save();
    const ids = NS.tricksFor(level);
    const nextId = ids[ids.indexOf(id) + 1];
    box.innerHTML = `<p class="eyebrow">Try it</p><h3 style="margin:4px 0 10px">${tryIt.right} of 5 right</h3>
        <p class="muted small">${tryIt.right === 5 ? 'All five right. A round of 20 will help you get faster.' : tryIt.right >= 3 ? 'In a practice round, each miss shows the shortcut for that problem.' : 'Read the steps once more, then try a round. Every miss shows the shortcut for that problem.'}</p>
        <div class="stack" style="margin-top:14px;gap:8px"><button class="btn" data-act="drillTrick" data-id="${id}">Practice 20 of these</button>${nextId ? `<button class="btn ghost" data-go="t" data-arg="${nextId}">Next trick: ${NS.rich(trickName(nextId))}</button>` : ''}<button class="btn link" data-act="tryAgain">Try 5 more</button></div>`;
    return;
  }
  if (!tryIt.p) {
    tryIt.p = NS.problemForTrick(
      id,
      level,
      tryIt.seed + tryIt.i * 7919,
      tryIt.lastG,
      tryIt.i < 2 ? 'warmup' : 'contest'
    );
    tryIt.lastG = tryIt.p.gid;
    tryIt.start = performance.now();
    tryIt.wrong = false;
    tryIt.hint = false;
  }
  const p = tryIt.p;
  box.innerHTML = `<div class="row" style="justify-content:space-between"><p class="eyebrow">Try it: ${tryIt.i + 1} of 5, ${tryIt.i < 2 ? 'warm-up' : 'contest level'}</p><span class="tally"><span class="g">✓ ${tryIt.right}</span></span></div>
      <div class="prob ${isLongPrompt(p) ? 'long' : ''}" style="text-align:center;font-size:1.5rem;margin:18px 0 14px">${renderMath(p.p.h, true)}</div>
      <div style="text-align:center;font-size:1.4rem">${blankHtml(p, 'id="tryin"')}</div>
      <div class="preview" id="trypv" style="text-align:center"></div>
      <div class="feedback" id="tryfb" aria-live="polite" style="text-align:center"></div>
      <div id="tryhow"></div>
      ${keypadHtml(p)}
      <div class="under"><button class="btn small" data-act="trySubmit">Check <span class="kbd">Enter</span></button><button class="btn small ghost" data-act="tryHint">Show steps</button></div>`;
  const inp = $('#tryin');
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      ACT.trySubmit();
    }
  });
  inp.addEventListener('input', () => {
    $('#trypv').innerHTML = fractionPreview(inp.value);
  });
  if (!isTouch || state.view === 't')
    setTimeout(() => {
      if (!isTouch) inp.focus({ preventScroll: true });
    }, 30);
}

Object.assign(ACT, {
  // status filter on the Tricks list (All, New, Learning …)
  tfilter(data) {
    state.trickFilter = data.f;
    state.keepScroll = true;
    viewTricks();
  },
  // on narrow screens, a button that scrolls down to "Try it"
  jumpTry() {
    const b = $('#tryit');
    if (b) {
      b.scrollIntoView({ behavior: NS.reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      const i = $('#tryin');
      if (i && !isTouch) setTimeout(() => i.focus({ preventScroll: true }), 300);
    }
  },
  // worked example: show the next step / all steps / a new example
  exStep() {
    state.exShown++;
    renderExample(state.lessonId);
  },
  exAll() {
    state.exShown = 99;
    renderExample(state.lessonId);
  },
  exNew() {
    state.exSeed++;
    state.exShown = 0;
    renderExample(state.lessonId);
  },
  // "Try it": check the typed answer; right moves on, wrong shows the shortcut
  trySubmit() {
    const tryIt = state.lessonTry;
    const inp = $('#tryin');
    if (!tryIt || !inp) return;
    if (tryIt.wrong || tryIt.hint) {
      tryIt.i++;
      tryIt.p = null;
      if (tryIt.i >= 5) tryIt.done = true;
      return renderTry(tryIt.id);
    }
    if (!inp.value.trim()) {
      inp.classList.remove('shake');
      void inp.offsetWidth;
      inp.classList.add('shake');
      return;
    }
    const res = NS.check(tryIt.p.a, inp.value);
    const ms = performance.now() - tryIt.start;
    store.record(tryIt.p, res.ok, ms);
    inp.disabled = true;
    if (res.ok) {
      tryIt.right++;
      inp.classList.add('ok');
      $('#tryfb').className = 'feedback ok';
      $('#tryfb').textContent = `Right, ${(ms / 1000).toFixed(1)}s`;
      setTimeout(() => {
        tryIt.i++;
        tryIt.p = null;
        if (tryIt.i >= 5) tryIt.done = true;
        renderTry(tryIt.id);
      }, 650);
    } else {
      tryIt.wrong = true;
      const kp = $('#tryit .keypad');
      if (kp) kp.remove();
      inp.classList.add('bad', 'shake');
      $('#tryfb').className = 'feedback bad';
      $('#tryfb').textContent = 'Not quite.';
      showShortcut(tryIt.p, $('#tryhow'), inp.value, res.note);
      const b = $('[data-act="trySubmit"]');
      b.innerHTML = 'Next <span class="kbd">Enter</span>';
      $('[data-act="tryHint"]').remove();
      b.focus();
    }
  },
  // "Try it": show the first step as a hint
  tryHint() {
    const tryIt = state.lessonTry;
    if (!tryIt || tryIt.wrong || tryIt.hint) return;
    tryIt.hint = true;
    store.record(tryIt.p, false, performance.now() - tryIt.start);
    const inp = $('#tryin');
    inp.disabled = true;
    showShortcut(tryIt.p, $('#tryhow'));
    $('#tryfb').textContent = '';
    const kp = $('#tryit .keypad');
    if (kp) kp.remove();
    const b = $('[data-act="trySubmit"]');
    b.innerHTML = 'Next <span class="kbd">Enter</span>';
    $('[data-act="tryHint"]').remove();
    b.focus();
  },
  // "Try it": start the five problems over
  tryAgain() {
    state.lessonTry = null;
    renderTry(state.lessonId);
  },
  // a practice round of just this trick
  drillTrick(data) {
    guardLeaving(() => startSession({ mode: 'practice', tricks: [data.id], label: trickName(data.id) }));
  },
});

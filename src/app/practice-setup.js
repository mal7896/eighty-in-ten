/* ===== app/practice-setup.js: the Practice screen, where a round is chosen =====
   Modes: practice (a set number of problems, with the shortcut after each), sprint (as many as you can in a
   time limit) and arith (an arithmetic warm-up). The student picks which tricks (a set), the difficulty, how
   long, and how answers are checked (ROUND_BEHAVIORS). The round itself runs in practice-round.js. */
// The sets of tricks to pick from: up next, weak spots, one test column, everything learned, a custom pick.
// Each is { k: key, t: title, d: description, tricks: [ids] }.
function practiceSets(level) {
  const ids = NS.tricksFor(level);
  const learned = ids.filter(id => {
    const t = levelProgress().tricks[id];
    return t && (t.lesson || t.n);
  });
  const next = NS.nextTrick(level);
  const weak = NS.weakTricks(level);
  const sets = [];
  sets.push({ k: 'next', name: `Up next: ${trickName(next)}`, d: 'The trick you’re on right now.', tricks: [next] });
  if (weak.length)
    sets.push({
      k: 'weak',
      name: 'Weak spots',
      d: `${weak.slice(0, 3).map(trickName).join(', ')}${weak.length > 3 ? '…' : ''}`,
      tricks: weak,
    });
  if (levelProgress().misses.length)
    sets.push({
      k: 'misses',
      name: `Redo my misses (${levelProgress().misses.length})`,
      d: 'The exact problems you got wrong, then more like them.',
      tricks: [
        ...new Set(
          levelProgress()
            .misses.map(m => NS.GBY[m.g] && NS.GBY[m.g].trick)
            .filter(Boolean)
        ),
      ],
      misses: true,
    });
  if (learned.length >= 2)
    sets.push({
      k: 'learned',
      name: 'Everything I’ve started',
      d: `${learned.length} tricks, mixed.`,
      tricks: learned,
    });
  [1, 2, 3, 4].forEach(c => {
    let arr = ids.filter(id => NS.trickCol(id, level) === c);
    if (arr.length < 4) arr = ids.filter(id => NS.trickCol(id, level) >= c - 1 && NS.trickCol(id, level) <= c);
    if (arr.length)
      sets.push({
        k: 'c' + c,
        name: `Problems ${COLUMN_RANGES[c]}`,
        d: `${arr.length} tricks from this part of the test.`,
        tricks: arr,
      });
  });
  sets.push({
    k: 'est',
    name: 'Starred estimation',
    d: 'Only the * problems. Enter an integer within 5%.',
    tricks: ['estimate'],
  });
  sets.push({
    k: 'custom',
    name: 'Choose tricks…',
    d: state.custom.size ? `${state.custom.size} selected.` : 'Pick exactly what to drill.',
    tricks: [...state.custom],
  });
  return sets;
}
// How answers are checked in a practice round: [name, description]
const ROUND_BEHAVIORS = {
  normal: ['Normal', 'Press Enter to check each answer.'],
  noenter: ['No Enter', 'Right answers move on by themselves. Press Enter only to give up on one.'],
  hardcore: ['Hardcore', 'One miss ends the run. Your longest streak is saved.'],
  test: ['Test', 'No right or wrong until the end, like a real test. Press Enter to move on.'],
};
// sample problems shown beside trick names in the custom picker, made once each
const sampleCache = new Map();
// a sample problem for trick `id`, as HTML
function sampleHtml(id, level) {
  const k = level + ':' + id;
  if (!sampleCache.has(k)) {
    const p = NS.problemForTrick(id, level, 4243);
    sampleCache.set(k, `${renderMath(p.p.h)}${p.suffix ? ' ' + escapeHtml(p.suffix) : ''}`);
  }
  return sampleCache.get(k);
}
// the arithmetic warm-up's settings: which operations, and the number ranges for each
function arithSettings() {
  return NS.arithClean(store.data.settings.arith) || JSON.parse(JSON.stringify(NS.ARITH_DEF));
}
// the best score so far with these warm-up settings and length
function arithBest(a, dur) {
  const b = levelProgress().best;
  return (b && b.ar && b.ar[NS.arithKey(a, dur)]) || 0;
}
// the arithmetic warm-up's settings panel: operations, ranges, best score
function arithSetup() {
  const a = arithSettings();
  const best = arithBest(a, state.sprintLen);
  // is operation c (+ − × ÷) switched on
  const on = c => a.ops.includes(c);
  // a number box for one end of a range (lowest or highest)
  const rngIn = (key, i, lbl) =>
    `<input class="field rin" type="number" inputmode="numeric" min="${key === 'mul' ? 1 : 0}" max="9999" value="${a[key][i]}" data-ar="${key}" data-i="${i}" aria-label="${lbl}">`;
  return `<div class="cfg-row"><span class="cfg-l">Length</span><div class="cfg-v"><div class="seg" role="group" aria-label="Length">${[
    [60, '1 min'],
    [120, '2 min'],
    [300, '5 min'],
  ]
    .map(
      ([sec, nm]) => `<button data-act="plen" data-s="${sec}" aria-pressed="${state.sprintLen === sec}">${nm}</button>`
    )
    .join('')}</div>
        <p class="note-s" id="arbest">${best ? `Your best with these settings: <b>${best}</b>.` : 'Your best score for these settings shows here.'}</p></div></div>
      <div class="cfg-row"><span class="cfg-l">Problems</span><div class="cfg-v arith">
        <div class="arow"><button class="chip" data-act="arop" data-op="+" aria-pressed="${on('+')}">Addition</button><span class="rng"><span class="pair">${rngIn('add', 0, 'Addition: first number from')}<span>to</span>${rngIn('add', 1, 'Addition: first number to')}</span><span class="op">+</span><span class="pair">${rngIn('add', 2, 'Addition: second number from')}<span>to</span>${rngIn('add', 3, 'Addition: second number to')}</span></span></div>
        <div class="arow"><button class="chip" data-act="arop" data-op="-" aria-pressed="${on('-')}">Subtraction</button><span class="muted small">Addition problems in reverse</span></div>
        <div class="arow"><button class="chip" data-act="arop" data-op="x" aria-pressed="${on('x')}">Multiplication</button><span class="rng"><span class="pair">${rngIn('mul', 0, 'Multiplication: first number from')}<span>to</span>${rngIn('mul', 1, 'Multiplication: first number to')}</span><span class="op">×</span><span class="pair">${rngIn('mul', 2, 'Multiplication: second number from')}<span>to</span>${rngIn('mul', 3, 'Multiplication: second number to')}</span></span></div>
        <div class="arow"><button class="chip" data-act="arop" data-op="/" aria-pressed="${on('/')}">Division</button><span class="muted small">Multiplication problems in reverse</span></div>
        <p class="note-s" id="armsg">${a.ops === NS.ARITH_DEF.ops && a.add.join() === NS.ARITH_DEF.add.join() && a.mul.join() === NS.ARITH_DEF.mul.join() ? 'The usual warm-up ranges.' : '<button class="btn link small" data-act="arreset">Back to the usual ranges</button>'}</p></div></div>`;
}
// The Practice screen. While a round is running (or just finished), shows that instead.
function viewPractice() {
  if (state.session && !state.session.done) return renderSession();
  if (state.session && state.session.done && state.session.showSummary) return renderSummary();
  const level = currentLevel();
  const sets = practiceSets(level);
  if (!state.pickDiff) state.pickDiff = store.data.settings.pdiff || 'auto';
  if (!state.pickBeh) state.pickBeh = store.data.settings.pbeh || 'normal';
  if (!state.pickLen) state.pickLen = store.data.settings.plen || 20;
  if (!state.pickSet || !sets.find(s => s.k === state.pickSet)) state.pickSet = sets[0].k;
  const cur = sets.find(s => s.k === state.pickSet);
  const mode = state.pickMode;
  const arith = mode === 'arith';
  const ids = NS.tricksFor(level);
  const behKeys = mode === 'sprint' ? ['normal', 'hardcore', 'test'] : ['normal', 'noenter', 'hardcore', 'test'];
  const beh = behKeys.includes(state.pickBeh) ? state.pickBeh : 'normal';
  const best = (levelProgress().best || {}).hc || 0;
  const modeHint =
    mode === 'sprint'
      ? 'As many as you can before time runs out. Right answers move on by themselves.'
      : arith
        ? 'Addition, subtraction, multiplication and division against the clock. Right answers move on by themselves.'
        : `${beh === 'hardcore' ? 'No set length' : `${state.pickLen} problems`}, no clock. Miss one and you see how to do that exact problem fast.`;
  const behNote =
    mode === 'sprint' && beh === 'normal'
      ? 'Right answers move on by themselves.'
      : ROUND_BEHAVIORS[beh][1] + (beh === 'hardcore' && best ? ` Your best streak: <b>${best}</b>.` : '');
  main.innerHTML = `<div class="setup"><header class="pagehead"><p class="eyebrow">${LEVEL_NAMES[level]}</p><h1>Practice</h1></header>
      <div class="cfg">
        <div class="cfg-row"><span class="cfg-l">Mode</span><div class="cfg-v"><div class="row" style="gap:8px"><div class="seg" role="group" aria-label="Mode"><button data-act="pmode" data-m="practice" aria-pressed="${mode === 'practice'}">Practice round</button><button data-act="pmode" data-m="sprint" aria-pressed="${mode === 'sprint'}">Sprint</button><button data-act="pmode" data-m="arith" aria-pressed="${arith}">Arithmetic</button></div>
          ${
            mode === 'sprint'
              ? `<div class="seg" role="group" aria-label="Sprint length">${[
                  [60, '1 min'],
                  [120, '2 min'],
                  [300, '5 min'],
                ]
                  .map(
                    ([sec, nm]) =>
                      `<button data-act="plen" data-s="${sec}" aria-pressed="${state.sprintLen === sec}">${nm}</button>`
                  )
                  .join('')}</div>`
              : ''
          }
          ${mode === 'practice' && beh !== 'hardcore' ? `<div class="seg" role="group" aria-label="Round length">${[10, 20, 40, 80].map(n => `<button data-act="prlen" data-n="${n}" aria-pressed="${state.pickLen === n}">${n}</button>`).join('')}</div>` : ''}</div>
          <p class="note-s">${modeHint}</p></div></div>
        ${
          arith
            ? arithSetup()
            : `
        <div class="cfg-row"><span class="cfg-l">Answering</span><div class="cfg-v"><div class="seg" role="group" aria-label="Answering">${behKeys.map(k => `<button data-act="pbeh" data-b="${k}" aria-pressed="${beh === k}">${ROUND_BEHAVIORS[k][0]}</button>`).join('')}</div><p class="note-s">${behNote}</p></div></div>
        <div class="cfg-row"><span class="cfg-l">Difficulty</span><div class="cfg-v">${difficultyPicker('pdiff', state.pickDiff, true)}</div></div>
        ${cur.tricks.length > 1 ? `<div class="cfg-row"><span class="cfg-l">Trick names</span><div class="cfg-v"><button class="switch" role="switch" aria-checked="${!!store.data.settings.names}" data-act="names"><span class="sw" aria-hidden="true"></span><span class="swt"><span>${store.data.settings.names ? 'Shown on each problem.' : 'Hidden, like a real test. You spot the trick; the name shows after you answer.'}</span></span></button></div></div>` : ''}`
        }
      </div>
      ${
        arith
          ? ''
          : `<h2 class="label">Problems from</h2>
      <div class="opts" role="group" aria-label="Problems from">${sets.map(st => `<button class="opt" data-act="pset" data-k="${st.k}" aria-pressed="${st.k === state.pickSet}"><b>${NS.rich(st.name)}</b><span>${NS.rich(st.d)}</span></button>`).join('')}</div>
      ${
        state.pickSet === 'custom'
          ? `<div class="picker" id="picker">${[1, 2, 3, 4]
              .map(c => {
                const arr = ids.filter(id => NS.trickCol(id, level) === c);
                return arr.length
                  ? `<h4>Problems ${COLUMN_RANGES[c]}</h4>${arr.map(id => `<label><input type="checkbox" data-trick="${id}" ${state.custom.has(id) ? 'checked' : ''}><span class="pk"><span class="pkn">${NS.rich(trickName(id))}</span><span class="pke" aria-hidden="true">${sampleHtml(id, level)}</span></span></label>`).join('')}`
                  : '';
              })
              .join('')}</div>`
          : ''
      }`
      }
      <div class="row startbar"><button class="btn" data-act="startPractice" ${arith || cur.tricks.length ? '' : 'disabled'}>Start ${arith ? 'warm-up' : mode === 'sprint' ? 'sprint' : 'round'} <span class="kbd">Enter</span></button>${arith || cur.tricks.length ? '' : '<span class="faint small">Pick at least one trick.</span>'}</div>
      </div>${footer()}`;
  const pk = $('#picker');
  if (pk)
    pk.addEventListener('change', e => {
      const id = e.target.dataset.trick;
      if (!id) return;
      if (e.target.checked) state.custom.add(id);
      else state.custom.delete(id);
      const keep = pk.scrollTop;
      state.keepScroll = true;
      viewPractice();
      const p2 = $('#picker');
      if (p2) p2.scrollTop = keep;
    });
  $$('input[data-ar]').forEach(inp =>
    inp.addEventListener('change', () => {
      const a = arithSettings();
      const v = Math.max(+inp.min, Math.min(9999, Math.round(+inp.value || 0)));
      a[inp.dataset.ar][+inp.dataset.i] = v;
      const r = a[inp.dataset.ar];
      if (r[0] > r[1]) [r[0], r[1]] = [r[1], r[0]];
      if (r[2] > r[3]) [r[2], r[3]] = [r[3], r[2]];
      store.data.settings.arith = a;
      store.save();
      $$('input[data-ar]').forEach(x => {
        x.value = a[x.dataset.ar][+x.dataset.i];
      });
      const b = arithBest(a, state.sprintLen);
      $('#arbest').innerHTML = b
        ? `Your best with these settings: <b>${b}</b>.`
        : 'Your best score for these settings shows here.';
      $('#armsg').innerHTML = '<button class="btn link small" data-act="arreset">Back to the usual ranges</button>';
    })
  );
}

Object.assign(ACT, {
  // setup choices: mode, sprint length, which set of tricks
  pmode(data) {
    state.pickMode = data.m;
    state.keepScroll = true;
    viewPractice();
  },
  plen(data) {
    state.sprintLen = +data.s;
    state.keepScroll = true;
    viewPractice();
  },
  pset(data) {
    state.pickSet = data.k;
    state.keepScroll = true;
    viewPractice();
  },
  // setup choices that are remembered: answer checking, round length, difficulty
  pbeh(data) {
    state.pickBeh = data.b;
    store.data.settings.pbeh = data.b;
    store.save();
    state.keepScroll = true;
    viewPractice();
  },
  prlen(data) {
    state.pickLen = +data.n;
    store.data.settings.plen = +data.n;
    store.save();
    state.keepScroll = true;
    viewPractice();
  },
  pdiff(data) {
    state.pickDiff = data.d;
    store.data.settings.pdiff = data.d;
    store.save();
    state.keepScroll = true;
    viewPractice();
  },
  // warm-up: switch an operation on or off (at least one stays on)
  arop(data) {
    const a = arithSettings();
    const has = a.ops.includes(data.op);
    if (has && a.ops.length === 1) {
      toast('Keep at least one kind of problem');
      return;
    }
    a.ops = has ? a.ops.replace(data.op, '') : a.ops + data.op;
    store.data.settings.arith = NS.arithClean(a);
    store.save();
    state.keepScroll = true;
    viewPractice();
  },
  // warm-up: back to the default ranges
  arreset() {
    delete store.data.settings.arith;
    store.save();
    state.keepScroll = true;
    viewPractice();
  },
  // show or hide trick names in the custom picker (hidden, the student must recognize the problem)
  names() {
    store.data.settings.names = !store.data.settings.names;
    store.save();
    state.keepScroll = true;
    viewPractice();
  },
  // Start: begin a round with the choices on the screen
  startPractice() {
    if (state.pickMode === 'arith')
      return startSession({
        mode: 'arith',
        dur: state.sprintLen,
        tricks: [],
        arith: arithSettings(),
        label: 'Arithmetic warm-up',
      });
    const sets = practiceSets(currentLevel());
    const cur = sets.find(s => s.k === state.pickSet);
    if (!cur || !cur.tricks.length) return;
    const beh = state.pickMode === 'sprint' && state.pickBeh === 'noenter' ? 'normal' : state.pickBeh || 'normal';
    startSession({
      mode: state.pickMode,
      beh,
      len: state.pickLen || 20,
      dur: state.sprintLen,
      tricks: cur.tricks,
      label:
        (state.pickMode === 'sprint' ? 'Sprint: ' : '') + cur.name.replace(/\s*\(\d+\)$/, '').replace(/^Up next: /, ''),
      queue: cur.misses ? levelProgress().misses.slice(-20) : [],
    });
  },
  // quick starts from Home: a 2-minute sprint, weak spots, warm-up, estimates
  quickSprint() {
    const level = currentLevel();
    const ids = NS.tricksFor(level).filter(id => NS.trickCol(id, level) === 1);
    startSession({ mode: 'sprint', dur: 120, tricks: ids, label: 'Sprint: problems 1–20' });
  },
  quickWeak() {
    const level = currentLevel();
    const weak = NS.weakTricks(level);
    const ms = levelProgress()
      .misses.filter(m => NS.GBY[m.g])
      .slice(-10);
    if (weak.length)
      return startSession({
        mode: 'practice',
        tricks: weak,
        label: 'Weak spots',
        queue: ms.filter(m => NS.GBY[m.g] && weak.includes(NS.GBY[m.g].trick)),
      });
    if (ms.length)
      return startSession({
        mode: 'practice',
        tricks: [...new Set(ms.map(m => NS.GBY[m.g].trick))],
        label: 'Redo my misses',
        queue: ms.slice(),
      });
    go('t', NS.nextTrick(level));
  },
  quickArith() {
    guardLeaving(() => {
      state.pickMode = 'arith';
      startSession({ mode: 'arith', dur: 120, tricks: [], arith: arithSettings(), label: 'Arithmetic warm-up' });
    });
  },
  quickEst() {
    guardLeaving(() =>
      startSession({
        mode: 'practice',
        beh: store.data.settings.pbeh || 'normal',
        len: 10,
        tricks: ['estimate'],
        label: 'Starred estimation',
      })
    );
  },
});

/* ===== app/memorize.js: the Memorize screens =====
   Fact sets (squares, cubes, fraction-decimal pairs, Roman numerals …) shown as a table to study, and a flashcard
   drill. The facts themselves are computed in src/memorize.js (NS.MEMO); this file only draws them. */
// a fact set by id, and its short title
const memoSet = id => NS.MEMO.find(s => s.id === id);
const memoTitle = id => memoSet(id).short || memoSet(id).title;
// a progress bar: how many facts in a set are known
function memoBar(c) {
  return `<div class="mbar" aria-hidden="true"><span style="width:${c.total ? (c.known / c.total) * 100 : 0}%"></span></div><span class="faint small">${c.known} of ${c.total} known${c.missed ? `, ${c.missed} to fix` : ''}</span>`;
}
// Memorize: the list of fact sets, or one set's table (#memorize-<set>), or the running drill.
function viewMemorize(arg) {
  if (state.memo && !state.memo.done) return renderMemo();
  if (state.memo && state.memo.done) return renderMemoSummary();
  const level = currentLevel();
  if (arg && memoSet(arg)) return viewMemoSet(arg);
  state.memoSetId = null;
  const tot = NS.MEMO_CORE.reduce(
    (a, s) => {
      const c = NS.memoCount(level, s.id);
      a.k += c.known;
      a.t += c.total;
      return a;
    },
    { k: 0, t: 0 }
  );
  main.innerHTML = `<header class="pagehead" style="margin-bottom:0"><p class="eyebrow">${LEVEL_NAMES[level]}</p><h1>Memorize</h1>
      <p class="lede">Some answers are faster to know by heart than to work out. Study a table, then drill it until you can answer every card right away.</p></header>
      <div class="row" style="margin-top:20px"><button class="btn" data-act="memoMix">Drill a mix</button><span class="faint small">20 cards from every set, mostly ones you don’t know yet. ${tot.k} of ${tot.t} facts known.</span></div>
      <div class="msets">${NS.MEMO_CORE.map(memoSetCard).join('')}</div>
      <h2 class="label">Harder sets</h2>
      <p class="muted small" style="margin:-4px 0 12px;max-width:62ch">For students who know the tables above. These sets aren’t part of the mixed drill.</p>
      <div class="msets">${NS.MEMO.filter(s => s.extra)
        .map(memoSetCard)
        .join('')}</div>
      ${footer()}`;
}
// a fact set's button on the Memorize list
function memoSetCard(set) {
  const level = currentLevel();
  const c = NS.memoCount(level, set.id);
  return `<button class="mset" data-go="memorize" data-arg="${set.id}"><b>${NS.rich(set.title, true)}</b><span class="muted small">${NS.rich(set.blurb[level], true)}</span><span class="mprog">${memoBar(c)}</span></button>`;
}
// One fact set as a table. "Cover answers" hides them so a student can quiz themselves by tapping.
function viewMemoSet(id) {
  const level = currentLevel();
  const set = memoSet(id);
  const b = NS.memoBuild(id, level);
  const c = NS.memoCount(level, id);
  state.memoSetId = id;
  const hasKey = !!b.groups[0].cells[0].k,
    hasAns = !!b.groups[0].cells[0].b;
  const cover = hasAns && !!state.memoCover;
  // one cell: the fact, its answer, and a color for how well it's known
  const cellHtml = cell =>
    `<button type="button" class="mcell ${cell.k ? NS.memoStatus(level, id, cell.k) : ''}" ${hasAns ? 'data-act="memoPeek"' : 'tabindex="-1"'}><span class="mt">${renderMath(cell.t, true)}</span>${cell.b ? `<span class="mb">${renderMath(cell.b, true)}${cell.b2 ? `<span class="mb2">${renderMath(cell.b2, true)}</span>` : ''}</span>` : ''}</button>`;
  main.innerHTML = `<button class="back" data-go="memorize">${ICONS.left}Memorize</button>
      <h1 style="margin-top:6px">${NS.rich(set.title, true)}</h1>
      <div class="mhead"><span class="mprog">${memoBar(c)}</span></div>
      <div class="row" style="margin-top:16px;align-items:center"><button class="btn hi" data-act="memoDrill" data-id="${id}">Drill these <span class="kbd">Enter</span></button>${hasAns ? `<button class="switch inline" role="switch" aria-checked="${cover}" data-act="memoCover"><span class="sw" aria-hidden="true"></span><span class="swt"><b>Cover the answers</b></span></button>` : ''}</div>
      <p class="note why" style="margin-top:18px;max-width:72ch">${NS.rich(set.note)}</p>
      ${cover ? '<p class="faint small" style="margin-top:14px">Say each answer to yourself, then tap the card to check.</p>' : ''}
      <div class="mtable${cover ? ' covered' : ''}" id="mtable">${b.groups.map(g => `${g.name ? `<p class="eyebrow mgh">${escapeHtml(g.name)}</p>` : ''}<div class="mgrid${hasAns ? '' : ' tight'}${['squares', 'cubes', 'squares2', 'cubes2'].includes(id) ? ' dec' : ''}${id === 'fractions' ? ' wide' : ''}${id === 'measures' ? ' wide words' : ''}">${g.cells.map(cellHtml).join('')}</div>`).join('')}</div>
      ${hasKey ? '<p class="faint small mlegend"><span><i class="dot known"></i>known</span><span><i class="dot seen"></i>getting there</span><span><i class="dot missed"></i>missed last time</span></p>' : `<p class="faint small mlegend">The drill gives you a number and asks for its smallest prime factor, so you learn the numbers that only look prime.</p>`}
      ${footer()}`;
}
// Starts a flashcard drill over the facts in sets `ids`, 8 to 20 cards. state.memo holds it:
// pool (every fact), results, retry (missed facts that come back 3 cards later), r (random generator).
function startMemo(ids, title) {
  const level = currentLevel();
  const pool = ids.flatMap(id => NS.memoBuild(id, level).items.map(item => ({ set: id, item })));
  state.memo = {
    ids,
    title,
    lv: level,
    pool,
    total: Math.min(20, Math.max(8, pool.length * 2)),
    results: [],
    retry: [],
    r: new NS.Rng(newSeed()),
    done: false,
    last: null,
    flash: null,
  };
  nextCard(true);
  if (location.hash.slice(1).split('-')[0] !== 'memorize') location.hash = 'memorize';
}
// shows the next card: a missed fact that's due again, or a random one not just seen
function nextCard(quiet) {
  const m = state.memo;
  if (!m) return;
  if (m.results.length >= m.total) return finishMemo();
  let pick;
  const due = m.retry.findIndex(x => m.results.length >= x.due);
  if (due >= 0) pick = m.retry.splice(due, 1)[0].pick;
  else {
    let pool = m.pool;
    if (m.ids.length > 1) {
      // choose a set first, so a big set doesn't crowd out the small ones
      const w = m.ids.map(id => {
        const c = NS.memoCount(m.lv, id);
        return 1 - c.known / c.total + 0.15;
      });
      let t = m.r.f() * w.reduce((a, b) => a + b, 0),
        k = 0;
      for (; k < w.length - 1; k++) {
        t -= w[k];
        if (t <= 0) break;
      }
      pool = m.pool.filter(x => x.set === m.ids[k]);
    }
    pick = NS.memoPick(pool, m.lv, m.r, m.last && m.last.item.k);
  }
  m.cur = { ...pick, card: pick.item.ask(m.r) };
  m.last = pick;
  m.state = 'ask';
  m.t0 = performance.now();
  if (!quiet || location.hash.slice(1).split('-')[0] === 'memorize') renderMemo();
}
// draws the current card with its answer box
function renderMemo() {
  const m = state.memo;
  const c = m.cur;
  setNav('memorize');
  const right = m.results.filter(x => x.ok).length,
    wrong = m.results.length - right;
  main.innerHTML = `<div class="session">
      <div class="sbar"><button class="x" data-act="memoQuit" aria-label="End drill">${ICONS.x}</button><span class="what">${NS.rich(m.title, true)}</span>
        <span class="tally"><span class="g">✓ ${right}</span><span class="r">✗ ${wrong}</span></span><span class="faint num small">${Math.min(m.results.length + 1, m.total)}/${m.total}</span></div>
      <div class="prog"><span style="width:${(m.results.length / m.total) * 100}%"></span></div>
      <div class="stage" id="stage">
        <span class="tk">${NS.rich(memoTitle(c.set), true)}</span>
        <div class="prob">${renderMath(c.card.q, true)}</div>
        <div>${blankHtml(c.card, 'id="min"')}</div>
        <div class="preview" id="mpv"></div>
        <div class="feedback" id="mfb" aria-live="polite"></div>
        <div id="mshow"></div>
        ${keypadHtml(c.card)}
        <div class="under" id="munder"><button class="btn" data-act="mSubmit">Check <span class="kbd">Enter</span></button><button class="btn ghost" data-act="mGiveUp">I don’t know it</button></div>
      </div>
      <p class="faint small" style="text-align:center;margin-top:14px">Right answers move on by themselves.</p></div>`;
  const inp = $('#min');
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (m.state === 'ask') ACT.mSubmit();
      else if (m.state === 'shown') nextCard();
    }
  });
  inp.addEventListener('input', () => {
    $('#mpv').innerHTML = fractionPreview(inp.value);
    if (m.state === 'ask' && NS.check(c.card.a, inp.value).ok) ACT.mSubmit();
  });
  if (!isTouch) inp.focus({ preventScroll: true });
  else activeInput = inp;
  if (m.flash != null) {
    const fb = $('#mfb');
    fb.className = 'feedback ok fadeout';
    fb.textContent = `✓ Right, ${(m.flash / 1000).toFixed(1)}s`;
    $('#stage').classList.add('pulse');
    $('.tally .g').classList.add('bump');
    m.flash = null;
  }
}
// after a miss: show the answer and queue the fact to come back
function memoMiss(c, note) {
  const m = state.memo;
  m.state = 'shown';
  m.retry.push({ pick: { set: c.set, item: c.item }, due: m.results.length + 3 });
  const inp = $('#min');
  inp.readOnly = true;
  if (inp.value.trim()) inp.classList.add('bad', 'shake');
  $('.tally .r').textContent = `✗ ${m.results.filter(x => !x.ok).length}`;
  const fb = $('#mfb');
  fb.className = 'feedback bad';
  fb.textContent = note || (inp.value.trim() ? 'Not quite.' : '');
  $('#mshow').innerHTML =
    `<div class="mreveal">${renderMath(c.card.show, true)}</div><p class="faint small">This one comes back in a few cards.</p>`;
  const kp = $('#stage .keypad');
  if (kp) kp.remove();
  $('#munder').innerHTML = `<button class="btn" data-act="mNext">Next <span class="kbd">Enter</span></button>`;
  if (!isTouch) inp.focus({ preventScroll: true });
  else $('[data-act="mNext"]').focus({ preventScroll: true });
}
// ends the drill and shows the summary
function finishMemo() {
  const m = state.memo;
  if (!m || m.done) return;
  m.done = true;
  if (!m.results.length) {
    state.memo = null;
    return viewMemorize(m.ids.length === 1 ? m.ids[0] : '');
  }
  renderMemoSummary();
}
// the drill summary: score, and the facts missed
function renderMemoSummary() {
  const m = state.memo;
  setNav('memorize');
  document.body.classList.remove('in-session');
  const n = m.results.length,
    right = m.results.filter(x => x.ok).length;
  const seen = new Set();
  const missed = m.results.filter(x => !x.ok && !seen.has(x.item.k) && seen.add(x.item.k));
  const slow = m.results.filter(x => x.ok && x.ms > NS.memoFast(x.set) && !seen.has(x.item.k) && seen.add(x.item.k));
  const times = m.results
    .filter(x => x.ok)
    .map(x => x.ms)
    .sort((a, b) => a - b);
  const med = times.length ? (times[Math.floor(times.length / 2)] / 1000).toFixed(1) + 's' : '—';
  const msg =
    right === n
      ? slow.length
        ? 'Every card right. A few were slow.'
        : 'Every card right.'
      : right / n >= 0.8
        ? '80% or more right. Look over the misses below.'
        : 'Read the table once more, then go again.';
  main.innerHTML = `<div class="session stack">
      <div class="card"><p class="eyebrow">${NS.rich(m.title, true)}</p><div class="res-top" style="margin-top:8px"><div class="big">${Math.round((right / n) * 100)}%</div>
        <div class="stack" style="gap:8px"><h2>${right} of ${n} right</h2><p class="muted">${msg}</p><div class="kv"><div><b>${right}</b><span>right</span></div><div><b>${n - right}</b><span>missed</span></div><div><b>${med}</b><span>typical time</span></div></div></div></div>
        <div class="row" style="margin-top:20px"><button class="btn hi" data-act="memoAgain">Go again <span class="kbd">Enter</span></button><button class="btn ghost" data-act="memoBack">${m.ids.length === 1 ? 'Back to the table' : 'Back to Memorize'}</button></div></div>
      ${missed.length ? `<div class="card"><h3>Look these over</h3><div class="mlist">${missed.map(x => `<div>${renderMath(x.card.show, true)}</div>`).join('')}</div></div>` : ''}
      ${slow.length ? `<div class="card"><h3>Right, but slow</h3><p class="muted small" style="margin-top:4px">They’ll come up more often until you answer them quickly.</p><div class="mlist">${slow.map(x => `<div>${renderMath(x.card.show, true)} <span class="faint small mono">${(x.ms / 1000).toFixed(1)}s</span></div>`).join('')}</div></div>` : ''}
    </div>`;
  $('[data-act="memoAgain"]').focus();
}

Object.assign(ACT, {
  // drill one set, or a mix of the core sets
  memoDrill(data) {
    startMemo([data.id], memoSet(data.id).title);
  },
  memoMix() {
    guardLeaving(() =>
      startMemo(
        NS.MEMO_CORE.map(s => s.id),
        'Mixed facts'
      )
    );
  },
  // table view: hide or show the answers / reveal one
  memoCover() {
    state.memoCover = !state.memoCover;
    state.keepScroll = true;
    viewMemoSet(state.memoSetId);
  },
  memoPeek(data, el) {
    const t = $('#mtable');
    if (t && t.classList.contains('covered')) el.classList.toggle('open');
  },
  // check the typed answer to the current card
  mSubmit() {
    const m = state.memo;
    if (!m || m.state !== 'ask') return;
    const inp = $('#min');
    const c = m.cur;
    if (!inp.value.trim()) {
      inp.classList.remove('shake');
      void inp.offsetWidth;
      inp.classList.add('shake');
      return;
    }
    const res = NS.check(c.card.a, inp.value);
    const ms = performance.now() - m.t0;
    m.results.push({ ...c, ok: res.ok, ms, given: inp.value });
    NS.memoRecord(m.lv, c.item.k, res.ok, ms);
    if (res.ok) {
      m.flash = ms;
      return nextCard();
    }
    memoMiss(c, res.note);
  },
  // show the answer (counts as a miss)
  mGiveUp() {
    const m = state.memo;
    if (!m || m.state !== 'ask') return;
    const c = m.cur;
    const ms = performance.now() - m.t0;
    m.results.push({ ...c, ok: false, ms, given: '' });
    NS.memoRecord(m.lv, c.item.k, false, ms);
    memoMiss(c, null);
  },
  // next card
  mNext() {
    nextCard();
  },
  // end the drill early
  memoQuit() {
    const m = state.memo;
    if (!m) return;
    if (m.results.length) finishMemo();
    else {
      state.memo = null;
      viewMemorize(m.ids.length === 1 ? m.ids[0] : '');
      setNav('memorize');
    }
  },
  // summary: the same drill again / back to the set
  memoAgain() {
    const m = state.memo;
    startMemo(m.ids, m.title);
  },
  memoBack() {
    const m = state.memo;
    state.memo = null;
    if (m.ids.length === 1) go('memorize', m.ids[0]);
    else go('memorize');
  },
});

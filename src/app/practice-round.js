/* ===== app/practice-round.js: a practice round while it runs, and its summary =====
   startSession() sets up state.session; nextProblem() picks and shows each problem; ACT.sSubmit grades an answer
   (right: next or "Right, 3.2s"; wrong: the shortcut); finishSession() saves the round and renderSummary()
   shows how it went. */
// Starts a practice round. opts: mode (practice, sprint, arith), tricks (ids), label, diff, beh (see
// ROUND_BEHAVIORS), len (problems) or dur (seconds), queue (exact problems to redo), arith (warm-up settings).
function startSession(opts) {
  const level = currentLevel();
  const arith = opts.mode === 'arith';
  const dsel = opts.diff || state.pickDiff || 'auto';
  const beh = arith ? 'normal' : opts.beh || 'normal';
  const auto = dsel === 'auto' && !arith && beh !== 'test';
  // Auto starts at Contest, or at Warm-up when every trick in the round is still new
  const startDi =
    dsel === 'auto'
      ? opts.tricks.length && opts.tricks.every(id => NS.trickStatus(id, level).key === 'new')
        ? 0
        : 1
      : NS.diffIdx(dsel);
  const total = opts.mode === 'practice' ? (beh === 'hardcore' ? null : opts.len || 20) : null;
  // The running round. Besides the options above:
  //   results  one { p, ok, ms, given, off } per answer      r      the round's random generator
  //   startAt  when it began (performance.now)               state  'ask' (waiting for an answer) or 'shown'
  //   auto     difficulty adjusts itself                     di     the difficulty now (0 Warm-up … 3 Super-hard)
  //   di0, diMax  where it started and the highest reached   hist   recent answers for Auto: 2 quick, 1 slow, 0 wrong
  //   moved    +1 / −1 when Auto just moved                  streak right answers in a row
  state.session = {
    mode: opts.mode,
    beh,
    tricks: opts.tricks,
    label: opts.label,
    lv: level,
    total,
    len: opts.len || 20,
    dur: opts.dur || 120,
    arith: opts.arith || null,
    results: [],
    r: new NS.Rng(newSeed()),
    queue: opts.queue || [],
    startAt: performance.now(),
    done: false,
    state: 'ask',
    last: null,
    auto,
    autoSel: dsel === 'auto',
    di: startDi,
    di0: startDi,
    diMax: startDi,
    hist: [],
    moved: 0,
    streak: 0,
  };
  if (location.hash.slice(1) !== 'practice') {
    state.silent = true;
    location.hash = 'practice';
  }
  setNav('practice');
  nextProblem();
}
// sprints and warm-ups run against the clock and move on by themselves
const isTimedRound = session => session.mode === 'sprint' || session.mode === 'arith';
// Picks the next problem (a missed trick coming back, a queued redo, or a fresh one) and shows it.
// Ends the round when it's over.
function nextProblem() {
  const session = state.session;
  if (!session) return;
  if (session.over || (session.total && session.results.length >= session.total)) return finishSession();
  let p;
  if (session.mode === 'arith') p = NS.arithProblem(session.arith, session.r);
  else {
    while (session.queue.length && !NS.GBY[session.queue[0].g]) session.queue.shift();
    const due = (session.retry || []).findIndex(x => session.results.length >= x.due);
    const dname = NS.DIFFS[session.di].id;
    if (!session.queue.length && due >= 0) {
      const tr = session.retry.splice(due, 1)[0].trick;
      p = NS.problemForTrick(tr, session.lv, session.r.int(1, 2 ** 31), session.last && session.last.gid, dname);
    } else if (session.queue.length) {
      const m = session.queue.shift();
      p = NS.makeProblem(m.g, session.lv, m.s, m.d || 'contest', m.at);
    } else {
      const tr = NS.pickTrick(session.tricks, session.lv, session.r, session.last && session.last.trick);
      p = NS.problemForTrick(tr, session.lv, session.r.int(1, 2 ** 31), session.last && session.last.gid, dname);
    }
  }
  session.cur = p;
  session.state = 'ask';
  session.t0 = performance.now();
  session.last = p;
  renderSession();
}
// average seconds per answer so far
const averageTime = session =>
  session.results.length
    ? (session.results.reduce((t, x) => t + x.ms, 0) / session.results.length / 1000).toFixed(1) + 's'
    : '—';
// the running count of right and wrong answers (hidden in test-style rounds)
function tallyHtml(session) {
  const right = session.results.filter(x => x.ok).length,
    wrong = session.results.length - right;
  if (session.beh === 'test')
    return session.total
      ? ''
      : `<span class="tally"><span class="num">${session.results.length} answered</span></span>`;
  if (session.beh === 'hardcore') return `<span class="tally"><span class="g">Streak ${right}</span></span>`;
  return `<span class="tally"><span class="g">✓ ${right}</span>${session.mode === 'arith' ? '' : `<span class="r">✗ ${wrong}</span>`}</span>`;
}
// Draws the round: the problem, the answer blank, the clock or progress, and the keypad on touch screens.
function renderSession() {
  const session = state.session;
  const p = session.cur;
  setNav('practice');
  const pct = session.total ? (session.results.length / session.total) * 100 : 0;
  const showName = session.mode !== 'arith' && session.tricks.length > 1;
  const autoNext = isTimedRound(session) || session.beh === 'noenter';
  const under =
    session.beh === 'test'
      ? '<button class="btn" data-act="sSubmit">Next <span class="kbd">Enter</span></button><button class="btn ghost" data-act="sGiveUp">Skip</button>'
      : isTimedRound(session)
        ? '<button class="btn ghost small" data-act="sGiveUp">Skip</button>'
        : `<button class="btn" data-act="sSubmit">Check <span class="kbd">Enter</span></button><button class="btn ghost" data-act="sGiveUp">Show the shortcut</button>`;
  const hcBest = (levelProgress().best || {}).hc || 0;
  main.innerHTML = `<div class="session">
      <div class="sbar"><button class="x" data-act="quitSession" aria-label="End session">${ICONS.x}</button><span class="what">${NS.rich(session.label)}</span>${session.mode === 'arith' ? '' : difficultyChip(p.diff || 'contest', session.auto ? '<span class="dauto"> (auto)</span>' : '')}
        ${tallyHtml(session)}${isTimedRound(session) ? `<span class="clock" id="clock">${formatClock(session.dur)}</span>` : session.total ? `<span class="faint num small">${session.results.length + 1}/${session.total}</span>` : ''}</div>
      <div class="prog"><span id="progbar" style="width:${pct}%"></span></div>
      <div class="lstats" aria-label="Live stats"><span>Average <b id="lavg">${averageTime(session)}</b></span>${isTimedRound(session) ? `<span>Pace <b id="lpace">—</b></span>` : `<span>Time <b id="ltime">${formatClock((performance.now() - session.startAt) / 1000)}</b></span>`}${session.beh === 'hardcore' && hcBest ? `<span>Best streak <b>${hcBest}</b></span>` : ''}</div>
      <div class="stage" id="stage">
        <span class="tk" id="stk">${!showName ? '' : store.data.settings.names ? NS.rich(trickName(p.trick), true) : isTimedRound(session) ? '' : 'Which trick fits?'}</span>${p.est ? '<span class="star">* integer within 5%</span>' : ''}
        <div class="prob ${isLongPrompt(p) ? 'long' : ''}">${renderMath(p.p.h, true)}</div>
        <div>${blankHtml(p, 'id="sin"')}</div>
        <div class="preview" id="spv"></div>
        <div class="feedback" id="sfb" aria-live="polite"></div>
        <div id="sshort"></div>
        ${keypadHtml(p)}
        <div class="under" id="sunder">${under}</div>
      </div>
      <p class="faint small" style="text-align:center;margin-top:14px">${session.mode === 'arith' ? 'Whole numbers only. Right answers move on by themselves.' : isTouch ? 'Use space for mixed numbers: 3 1/4.' : 'Type mixed numbers with a space: 3 1/4. Fractions with a slash: 7/8.'}${autoNext && session.mode !== 'arith' && session.beh !== 'test' ? ' Right answers move on by themselves.' : ''}</p></div>`;
  const inp = $('#sin');
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (session.state === 'ask') ACT.sSubmit();
      else if (session.state === 'shown') nextProblem();
    }
  });
  inp.addEventListener('input', () => {
    $('#spv').innerHTML = fractionPreview(inp.value);
    if (autoNext && session.beh !== 'test' && session.state === 'ask' && NS.check(p.a, inp.value).ok) ACT.sSubmit();
  });
  if (!isTouch) inp.focus({ preventScroll: true });
  else activeInput = inp;
  if (session.moved) {
    const fb = $('#sfb');
    fb.className = 'feedback lvl fadeout';
    fb.textContent =
      session.moved > 0
        ? `Four quick right answers in a row. Moving up to ${NS.DIFFS[session.di].name}.`
        : `Two misses in the last three. Moving down to ${NS.DIFFS[session.di].name}.`;
    session.moved = 0;
  } else if (session.flash != null) {
    // the last answer was right: say so on the new problem, where it stays readable, then fade
    const fb = $('#sfb');
    fb.className = 'feedback ok fadeout';
    fb.textContent = `✓ Right, ${(session.flash / 1000).toFixed(1)}s${session.flashOff != null ? `, ${NS.offText(session.flashOff)}` : ''}`;
    $('#stage').classList.add('pulse');
    const g = $('.tally .g');
    if (g) g.classList.add('bump');
    session.flash = null;
  } else if (session.saved) {
    const fb = $('#sfb');
    fb.className = 'feedback lvl fadeout';
    fb.textContent = 'Answer saved.';
    session.saved = false;
  }
  tickLive();
}
// one timer for the clock, the elapsed time and the pace
// updates the clock and live stats every 200 ms; a sprint ends when time runs out
function tickLive() {
  const session = state.session;
  clearInterval(state.sprintTimer);
  const upd = () => {
    if (!state.session || session !== state.session || session.done) return clearInterval(state.sprintTimer);
    const el = (performance.now() - session.startAt) / 1000;
    if (isTimedRound(session)) {
      const left = Math.max(0, session.dur - el);
      const c = $('#clock');
      if (c) {
        c.textContent = formatClock(Math.ceil(left));
        c.classList.toggle('low', left <= 10);
      }
      const pc = $('#lpace');
      if (pc && el > 5) {
        const r = (session.results.filter(x => x.ok).length / el) * 60;
        pc.textContent = `${r >= 10 ? Math.round(r) : r.toFixed(1)} a minute`;
      }
      if (left <= 0) {
        clearInterval(state.sprintTimer);
        finishSession();
      }
    } else {
      const t = $('#ltime');
      if (t) t.textContent = formatClock(el);
    }
  };
  upd();
  state.sprintTimer = setInterval(upd, 250);
}
// after a miss: the right answer and the shortcut's steps
function showShortcut(p, container, given, note) {
  container.innerHTML = `<div class="shortcut"><h3 class="sub">The answer</h3><div class="key">${renderMath(NS.keyHtml(p.a), true)}${p.suffix ? ` <span class="suffix">${escapeHtml(p.suffix)}</span>` : ''}</div>${note ? `<p class="small" style="color:var(--bad);margin-bottom:8px">${escapeHtml(note)}</p>` : ''}<h3 class="sub" style="margin-bottom:8px">How to get it fast</h3><ol class="steps">${p.steps.map(x => `<li>${renderMath(x, true)}</li>`).join('')}</ol></div>`;
}

// a miss in a round: show the shortcut (or just the answer in a timed round), queue a retry, end a Hardcore run
// After a miss: show the answer, end a Hardcore run, and bring the trick back three problems later.
function missShown(session, p, given, note, gaveUp) {
  session.state = 'shown';
  if (session.beh === 'hardcore') session.over = true;
  if (session.mode === 'practice' && session.beh !== 'hardcore')
    (session.retry = session.retry || []).push({ trick: p.trick, due: session.results.length + 3 });
  if (isTimedRound(session) && !gaveUp)
    $('#sshort').innerHTML =
      `<p class="muted" style="margin-top:6px">Answer: <b class="m" style="color:var(--ink)">${renderMath(NS.keyHtml(p.a), true)}</b>.${session.mode === 'arith' ? '' : ' The shortcut is in your summary.'}</p>`;
  else showShortcut(p, $('#sshort'), given, null);
  const kp = $('#stage .keypad');
  if (kp) kp.remove();
  const r = $('.tally .r');
  if (r) r.textContent = `✗ ${session.results.filter(x => !x.ok).length}`;
  $('#sunder').innerHTML = session.over
    ? `<button class="btn" data-act="sNext">See how you did <span class="kbd">Enter</span></button>`
    : `<button class="btn" data-act="sNext">Next <span class="kbd">Enter</span></button>`;
  void note;
}
// tricks keep their own record; arithmetic warm-ups only count toward the day
function logAttempt(p, ok, ms) {
  if (p.trick) return store.record(p, ok, ms);
  const progress = levelProgress();
  const day = NS.today();
  progress.days[day] = (progress.days[day] || 0) + 1;
  store.save();
}
// Auto difficulty: four quick right answers in a row move up a level; two misses in the last three move down
function autoAdjust(session, ok, ms, p) {
  if (!session.auto) return;
  const tgt = NS.TARGET[p.col] + (p.est ? 6 : 0);
  session.hist.push(ok ? (ms / 1000 <= tgt * 1.25 ? 2 : 1) : 0);
  if (session.hist.length > 6) session.hist.shift();
  const last4 = session.hist.slice(-4),
    last3 = session.hist.slice(-3);
  if (last4.length === 4 && last4.every(x => x === 2) && session.di < 3) {
    session.di++;
    session.moved = 1;
    session.hist = [];
  } else if (last3.filter(x => x === 0).length >= 2 && session.di > 0) {
    session.di--;
    session.moved = -1;
    session.hist = [];
  }
  session.diMax = Math.max(session.diMax, session.di);
}
// Ends the round: saves the arithmetic best, misses and the day's count, then shows the summary.
function finishSession() {
  const session = state.session;
  if (!session || session.done) return;
  session.done = true;
  session.showSummary = true;
  clearInterval(state.sprintTimer);
  if (!session.results.length) {
    state.session = null;
    return viewPractice();
  }
  const right = session.results.filter(x => x.ok).length;
  const B = levelProgress().best || (levelProgress().best = {});
  if (session.beh === 'hardcore') {
    session.prevBest = B.hc || 0;
    if (right > session.prevBest) B.hc = right;
  }
  if (session.mode === 'arith') {
    const k = NS.arithKey(session.arith, session.dur);
    B.ar = B.ar || {};
    session.prevBest = B.ar[k] || 0;
    if (
      right > session.prevBest &&
      session.results.length &&
      (performance.now() - session.startAt) / 1000 >= session.dur - 1
    )
      B.ar[k] = right;
  }
  store.save();
  renderSummary();
}
// Stops the round without a summary (the student left); answers so far are kept.
function endSession(silent) {
  const session = state.session;
  if (!session) return;
  clearInterval(state.sprintTimer);
  session.done = true;
  session.showSummary = !silent && session.results.length > 0;
  if (silent) state.session = null;
}
// The end-of-round summary: score and time, how close estimates were, results by trick, and each miss
// with its shortcut.
function renderSummary() {
  const session = state.session;
  setNav('practice');
  document.body.classList.remove('in-session');
  const n = session.results.length,
    right = session.results.filter(x => x.ok).length;
  const acc = n ? right / n : 0;
  const times = session.results
    .filter(x => x.ok)
    .map(x => x.ms)
    .sort((a, b) => a - b);
  const med = times.length ? times[Math.floor(times.length / 2)] / 1000 : null;
  const by = {};
  session.results.forEach(x => {
    const k = x.p.trick;
    if (!k) return;
    by[k] = by[k] || { n: 0, ok: 0 };
    by[k].n++;
    if (x.ok) by[k].ok++;
  });
  const misses = session.results.filter(x => !x.ok);
  const arith = session.mode === 'arith';
  const hc = session.beh === 'hardcore';
  const total = session.results.reduce((t, x) => t + x.ms, 0) / 1000;
  const headline = hc
    ? `A streak of ${right}`
    : isTimedRound(session)
      ? `${right} right in ${formatClock(session.dur)}`
      : `${right} of ${n} right`;
  const best =
    hc || arith
      ? right > (session.prevBest || 0) && right > 0
        ? session.prevBest
          ? `New best. Your previous best was ${session.prevBest}.`
          : 'This is your first score with these settings.'
        : session.prevBest
          ? `Your best is ${session.prevBest}.`
          : ''
      : '';
  const opn = arith
    ? session.arith.ops
        .split('')
        .map(c => ({ '+': 'addition', '-': 'subtraction', x: 'multiplication', '/': 'division' })[c])
        .join(', ')
    : '';
  const dline = arith
    ? `${opn[0].toUpperCase()}${opn.slice(1)}.`
    : session.auto
      ? session.diMax > session.di0
        ? `Auto difficulty: started at ${NS.DIFFS[session.di0].name}, reached ${NS.DIFFS[session.diMax].name}.`
        : `Auto difficulty: stayed at ${NS.DIFFS[session.di0].name}${session.di < session.di0 ? ` and stepped back to ${NS.DIFFS[session.di].name}` : ''}.`
      : `Difficulty: ${NS.DIFFS[session.di].name}.`;
  const msg = hc
    ? best || 'The shortcut for the problem that ended the run is below.'
    : arith
      ? best || (misses.length ? 'Your misses are listed below.' : 'No misses.')
      : acc === 1
        ? 'You got every problem right.'
        : acc >= 0.85
          ? '85% or better. Next round, try to answer faster.'
          : acc >= 0.6
            ? 'Read the shortcuts for the misses below, then try another round.'
            : 'Go back over the lesson, then try another round.';
  main.innerHTML = `<div class="session stack">
      <div class="card"><p class="eyebrow">${NS.rich(session.label)}</p><div class="res-top" style="margin-top:8px"><div class="big">${hc || arith ? right : Math.round(acc * 100) + '%'}</div>
        <div class="stack" style="gap:8px"><h2>${headline}</h2><p class="muted">${msg}</p><p class="small faint">${dline}</p><div class="kv"><div><b>${right}</b><span>right</span></div><div><b>${n - right}</b><span>missed</span></div><div><b>${med ? med.toFixed(1) + 's' : '—'}</b><span>typical time</span></div><div><b>${(total / n).toFixed(1)}s</b><span>average</span></div>${isTimedRound(session) ? '' : `<div><b>${formatClock(total)}</b><span>total time</span></div>`}</div></div></div>
        <div class="row" style="margin-top:20px"><button class="btn hi" data-act="again">Go again <span class="kbd">Enter</span></button>${misses.length && !arith ? '<button class="btn ghost" data-act="redoMissed">Redo the misses</button>' : ''}<button class="btn ghost" data-act="newSetup">Change settings</button></div></div>
      ${
        session.results.filter(x => x.off != null).length >= 3
          ? `<div class="card"><h3 style="margin-bottom:4px">How close your estimates were</h3>${estimateSummaryHtml(
              session.results.filter(x => x.off != null).map(x => Math.round(x.off * 1000))
            )}</div>`
          : ''
      }
      ${
        Object.keys(by).length > 1
          ? `<div class="card"><h3 style="margin-bottom:6px">By trick</h3><div class="tablewrap"><table class="t"><thead><tr><th>Trick</th><th style="text-align:right">Right</th><th></th></tr></thead><tbody>${Object.entries(
              by
            )
              .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)
              .map(
                ([k, v]) =>
                  `<tr><td>${NS.rich(trickName(k))}</td><td class="n">${v.ok}/${v.n}</td><td style="text-align:right"><button class="btn link small" data-go="t" data-arg="${k}">Lesson</button></td></tr>`
              )
              .join('')}</tbody></table></div></div>`
          : ''
      }
      ${misses.length ? `<div class="card"><h3>${arith ? 'Misses' : 'Misses, with the shortcut'}</h3><div class="stack" style="margin-top:10px;gap:0">${misses.map((x, i) => `<details style="border-top:1px solid var(--line);padding:10px 0" ${i === 0 ? 'open' : ''}><summary style="cursor:pointer"><span>${renderMath(x.p.p.h)}</span> <span class="faint small">you wrote</span> <span class="m" style="color:var(--bad)">${x.given ? escapeHtml(x.given) : '—'}</span>${x.off != null ? ` <span class="faint small">(${NS.offText(x.off)})</span>` : ''}&ensp;<span class="faint small">answer</span> <span class="m">${renderMath(NS.keyHtml(x.p.a), true)}</span></summary><ol class="steps" style="margin-top:10px">${x.p.steps.map(t => `<li>${renderMath(t, true)}</li>`).join('')}</ol></details>`).join('')}</div></div>` : ''}
    </div>`;
  $('[data-act="again"]').focus();
}

Object.assign(ACT, {
  // Check the typed answer. Right: record it and move on (or show "Right"). Wrong: show the shortcut.
  sSubmit() {
    const session = state.session;
    if (!session || session.state !== 'ask') return;
    const inp = $('#sin');
    const p = session.cur;
    if (!inp.value.trim()) {
      inp.classList.remove('shake');
      void inp.offsetWidth;
      inp.classList.add('shake');
      return;
    }
    const res = NS.check(p.a, inp.value);
    const ms = performance.now() - session.t0;
    const off = NS.estOff(p.a, inp.value); // starred problems: how far off, + high − low
    session.results.push({ p, ok: res.ok, ms, given: inp.value, off });
    if (off !== null) saveEstimateOffset(off);
    logAttempt(p, res.ok, ms);
    if (session.beh !== 'test') autoAdjust(session, res.ok, ms, p);
    if (session.beh === 'test') {
      session.saved = true;
      return nextProblem();
    }
    const fb = $('#sfb');
    inp.disabled = true;
    const stk = $('#stk');
    if (stk && p.trick && session.tricks.length > 1) stk.innerHTML = NS.rich(trickName(p.trick), true);
    if (res.ok && (isTimedRound(session) || session.beh === 'noenter')) {
      session.flash = ms;
      session.flashOff = off;
      return nextProblem();
    }
    if (res.ok) {
      inp.classList.add('ok');
      fb.className = 'feedback ok';
      const tgt = NS.TARGET[p.col] + (p.est ? 6 : 0);
      fb.textContent = `Right, ${(ms / 1000).toFixed(1)}s${off !== null ? `, ${NS.offText(off)}` : ''}${session.mode === 'practice' && ms / 1000 > tgt ? `. Test pace is about ${tgt}s.` : ''}`;
      session.state = 'flash';
      const g = $('.tally .g');
      if (g)
        g.textContent =
          session.beh === 'hardcore'
            ? `Streak ${session.results.filter(x => x.ok).length}`
            : `✓ ${session.results.filter(x => x.ok).length}`;
      setTimeout(
        () => {
          if (state.session === session && !session.done) nextProblem();
        },
        ms / 1000 > NS.TARGET[p.col] + (p.est ? 6 : 0) ? 1100 : 480
      );
    } else {
      inp.classList.add('bad', 'shake');
      fb.className = 'feedback bad';
      const [lo, hi] = p.est ? withinFivePercent(p) : [];
      fb.textContent =
        res.note ||
        (off !== null
          ? `${NS.offText(off)}. Within 5% is ${NS.fmtn(lo)} to ${NS.fmtn(hi)}.${session.beh === 'hardcore' ? ' That ends the run.' : ''}`
          : session.beh === 'hardcore'
            ? 'That ends the run.'
            : 'Not quite.');
      missShown(session, p, inp.value, res.note);
      inp.disabled = false;
      inp.readOnly = true;
      if (!isTouch) inp.focus({ preventScroll: true });
    }
  },
  // Give up on this problem: counts as a miss and shows the answer
  sGiveUp() {
    const session = state.session;
    if (!session || session.state !== 'ask') return;
    const p = session.cur;
    const ms = performance.now() - session.t0;
    session.results.push({ p, ok: false, ms, given: '' });
    logAttempt(p, false, ms);
    if (session.beh !== 'test') autoAdjust(session, false, ms, p);
    if (session.beh === 'test') {
      session.saved = true;
      return nextProblem();
    }
    {
      const stk = $('#stk');
      if (stk && p.trick && session.tricks.length > 1) stk.innerHTML = NS.rich(trickName(p.trick), true);
    }
    $('#sfb').className = session.beh === 'hardcore' ? 'feedback bad' : 'feedback';
    $('#sfb').textContent = session.beh === 'hardcore' ? 'That ends the run.' : '';
    missShown(session, p, '', null, true);
    const inp = $('#sin');
    inp.readOnly = true;
    if (!isTouch) inp.focus({ preventScroll: true });
  },
  // Next problem (after the answer is shown)
  sNext() {
    nextProblem();
  },
  // End the round early; a round with answers still gets its summary
  quitSession() {
    const session = state.session;
    if (!session) return;
    if (session.results.length) finishSession();
    else {
      endSession(true);
      viewPractice();
      setNav('practice');
    }
  },
  // Summary: the same kind of round again
  again() {
    const session = state.session;
    state.session = null;
    startSession({
      mode: session.mode,
      beh: session.beh,
      len: session.len,
      dur: session.dur,
      arith: session.arith,
      tricks: session.tricks,
      label: session.label,
      diff: session.autoSel ? 'auto' : NS.DIFFS[session.di0].id,
    });
  },
  // Summary: the exact problems missed, again
  redoMissed() {
    const session = state.session;
    const q = session.results.filter(x => !x.ok).map(x => ({ g: x.p.gid, s: x.p.seed, d: x.p.diff, at: x.p.at }));
    state.session = null;
    startSession({
      mode: 'practice',
      beh: 'normal',
      len: q.length + Math.min(10, q.length),
      tricks: session.tricks,
      label: session.label.replace(/^Sprint: /, ''),
      queue: q,
      diff: session.autoSel ? 'auto' : NS.DIFFS[session.di0].id,
    });
  },
  // Summary: back to the setup screen
  newSetup() {
    state.session = null;
    viewPractice();
  },
});

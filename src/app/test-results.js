/* ===== app/test-results.js: grading a test and the results page =====
   gradeTest() scores the answers by UIL rules (+5 right, −4 wrong or skipped, nothing for problems after the
   last one attempted), saves the test, and renderResults() shows the score with the marked sheet, the tricks
   the student knows but lost points on, a result code for the coach, and the pacing chart. */

// Scores the running test and saves it (timeUp: the clock ran out). Also records every attempted
// problem against its trick and keeps the misses for review.
function gradeTest(timeUp) {
  const test = state.test;
  if (!test || test.done) return;
  clearInterval(state.testTimer);
  test.done = true;
  {
    // if time ran out while "Grade now?" was showing, take the question away
    const cb = $('#confirmbar');
    if (cb) cb.remove();
  }
  test.timeUp = timeUp;
  test.used = test.paper ? null : Math.min(test.dur, (Date.now() - test.start) / 1000);
  const dock = $('.dock');
  if (dock) dock.remove();
  main.style.paddingBottom = '';
  test.res = NS.scoreTest(test.probs, test.answers);
  // For the results page: the tricks the student already had at Accurate or Fast going in, with their accuracy.
  // Taken before this test's answers are added, so a miss here doesn't hide that they usually get it.
  test.knew = {};
  for (const id of new Set(test.probs.map(p => p.trick))) {
    const status = NS.trickStatus(id, currentLevel());
    if (status.key === 'solid' || status.key === 'fast') test.knew[id] = status.acc;
  }
  // record per-trick results (untimed) for everything up to the last attempted
  const tdi = NS.diffIdx(test.diff);
  test.probs.forEach((p, i) => {
    const m = test.res.marks[i];
    if (m === 'ok' || m === 'bad') {
      const off = NS.estOff(p.a, test.answers[i]);
      if (off !== null) saveEstimateOffset(off);
      const t = store.trick(p.trick);
      t.att.push(tdi === 1 ? [m === 'ok' ? 1 : 0, -1] : [m === 'ok' ? 1 : 0, -1, tdi]);
      if (t.att.length > 30) t.att.shift();
      t.n++;
      if (m === 'ok') t.ok++;
      if (m === 'bad') {
        levelProgress().misses.push({
          g: p.gid,
          s: p.seed,
          t: Date.now(),
          ...(tdi === 1 ? {} : { d: test.diff }),
          at: p.at,
        });
        if (levelProgress().misses.length > 60) levelProgress().misses.shift();
      }
    }
  });
  const bts = blockTimes(test);
  levelProgress().tests.push({
    t: Date.now(),
    kind: test.cols.length === 4 ? 'full' : 'col',
    col: test.cols[0],
    code: test.code,
    score: test.res.score,
    correct: test.res.correct,
    wrong: test.res.wrong,
    skipped: test.res.skipped,
    last: test.res.last,
    m: test.res.marks.map(x => ({ ok: 'o', bad: 'x', skip: 's' })[x] || '-').join(''),
    ...(test.paper ? { paper: 1 } : {}),
    ...(bts.length
      ? {
          bt: [0, 1, 2, 3].map(b => {
            const x = bts.find(y => y[0] === b);
            return x ? [Math.round(x[1]), x[3]] : [0, 0];
          }),
        }
      : {}),
  });
  if (levelProgress().tests.length > 200) levelProgress().tests.shift(); // the newest 200, as kept by NS.cleanProgress
  const day = NS.today();
  levelProgress().days[day] = (levelProgress().days[day] || 0) + 1;
  store.save();
  window.scrollTo(0, 0);
  renderResults();
}
// The results page.
function renderResults() {
  const test = state.test;
  const r = test.res;
  setNav('test');
  document.body.classList.remove('in-session');
  const max = test.probs.length * 5;
  const full = test.cols.length === 4;
  const byCol = test.cols.map((c, k) => {
    const idx = test.probs.map((_, i) => i).filter(i => i >= k * 20 && i < k * 20 + 20);
    return {
      c,
      ok: idx.filter(i => r.marks[i] === 'ok').length,
      tried: idx.filter(i => r.marks[i] !== 'after').length,
    };
  });
  // problems lost on tricks the student already knew: slips and skips, not gaps
  const knew = test.knew || {};
  const lost = test.probs
    .map((p, i) => ({ p, i, m: r.marks[i] }))
    .filter(x => (x.m === 'bad' || x.m === 'skip') && knew[x.p.trick] != null);
  const missTricks = [
    ...new Set(
      test.probs
        .filter((p, i) => (r.marks[i] === 'bad' || r.marks[i] === 'skip') && knew[p.trick] == null)
        .map(p => p.trick)
    ),
  ].slice(0, 6);
  const prev = levelProgress().tests.filter(
    t => t.kind === (full ? 'full' : 'col') && (full || t.col === test.cols[0])
  );
  const pb = prev.length > 1 && r.score >= Math.max(...prev.slice(0, -1).map(t => t.score));
  // a nudge to the next level when this one went well (90% right through at least 3/4 of the test), or back when it didn't
  const tdi = NS.diffIdx(test.diff);
  const reach = r.last / test.probs.length;
  const acc = r.correct / Math.max(1, r.correct + r.wrong + r.skipped);
  const nextUp =
    tdi < 3 && reach >= 0.75 && acc >= 0.9
      ? `90% or more right through most of the test. Try your next one at ${NS.DIFFS[tdi + 1].name}.`
      : tdi > 1 && acc < 0.6
        ? `Under 60% right. ${NS.DIFFS[1].name} level matches a real test; try your next one there.`
        : '';
  main.innerHTML = `<div class="stack">
      <div class="card"><p class="eyebrow">${full ? 'Full test' : `Problems ${COLUMN_RANGES[test.cols[0]]}`}, ${NS.DIFFS[NS.diffIdx(test.diff)].name}, ${test.paper ? 'scored from paper' : test.timeUp ? 'time' : `finished at ${formatClock(test.used)}`}</p>
        <div class="res-top" style="margin-top:10px"><div><div class="big">${r.score}</div><p class="faint small">out of ${max}${pb ? '. <b style="color:var(--ok)">Personal best.</b>' : ''}</p></div>
          <div class="stack" style="gap:10px"><div class="kv"><div><b>${r.correct}</b><span>right (+${5 * r.correct})</span></div><div><b>${r.wrong}</b><span>wrong (−${4 * r.wrong})</span></div><div><b>${r.skipped}</b><span>skipped (−${4 * r.skipped})</span></div><div><b>${r.last}</b><span>last problem tried</span></div></div>
          ${full ? `<div class="cols4">${byCol.map(b => `<div><span class="faint small">${COLUMN_RANGES[b.c]}</span><br><b>${b.ok}</b><span class="faint small">/${b.tried || 0} tried</span></div>`).join('')}</div>` : ''}</div></div>
        ${nextUp ? `<p class="small" style="margin-top:14px"><b>${nextUp}</b></p>` : ''}
        ${r.skipped ? `<p class="small" style="margin-top:14px">Skips cost as much as wrong answers. ${r.skipped} skip${r.skipped > 1 ? 's' : ''} took ${4 * r.skipped} points. If you can’t solve one, a guess is better than a blank.</p>` : ''}
        <p class="small muted" style="margin-top:14px">Test code <b class="mono" style="color:var(--ink)">${test.code}</b>. Share it and teammates get this same test. <button class="btn link small" data-act="copyCode">Copy</button>&ensp;<button class="btn link small" data-act="printCode">Print it</button></p>
        <div class="row" style="margin-top:12px"><button class="btn hi" data-act="testAgain">New test</button><button class="btn ghost" data-act="testMenu">Test options</button>${missTricks.length ? `<button class="btn ghost" data-act="drillMissed">Drill what I missed</button>` : ''}</div></div>
      ${knownTricksCardHtml(lost, knew)}
      ${coachCardHtml(test)}
      ${paceHtml(test)}
      ${missTricks.length ? `<div class="card"><h3 style="margin-bottom:10px">Review these tricks</h3><div class="row">${missTricks.map(id => `<button class="btn small ghost" data-go="t" data-arg="${id}">${NS.rich(trickName(id))}</button>`).join('')}</div></div>` : ''}
      <div><h2 style="margin-bottom:10px">Your sheet</h2><p class="muted small" style="margin-bottom:12px">Tap any problem you missed to see the shortcut.</p>
      <div>${pages(test.probs, (p, i) => {
        const m = r.marks[i];
        const given = test.answers[i];
        return `<div class="q mark-${m}${m === 'after' ? ' after' : ''}"><span class="qn">${p.est ? '<span class="s">*</span>' : ''}(${p.n})</span><div class="qb"><span class="t ${isLongPrompt(p) ? 'long' : ''}">${renderMath(p.p.h, true)}</span></div>
          <div class="keyline">${m === 'ok' ? `<span class="m" style="color:var(--ok)">${escapeHtml(given)}</span>` : `${given && given.trim() ? `<span class="m" style="color:var(--bad);text-decoration:line-through">${escapeHtml(given)}</span>` : m === 'skip' ? '<span style="color:var(--bad)">skipped</span>' : ''}<span>key:</span><span class="m">${renderMath(NS.keyHtml(p.a), true)}</span>`}${p.est && NS.estOff(p.a, given) !== null ? `<span class="faint small">${NS.offText(NS.estOff(p.a, given))}</span>` : ''}
          ${m !== 'ok' ? `<button class="btn link small" data-act="showWhy" data-i="${i}">Shortcut</button>` : ''}</div><div class="why" id="why${i}"></div></div>`;
      })}</div></div>
    </div>`;
}

// Problems missed or skipped on tricks the student already gets right in practice. These are the cheapest points
// to win back: each one right instead of wrong or skipped is worth 9.
function knownTricksCardHtml(lost, knew) {
  if (!lost.length) return '';
  const skips = lost.filter(x => x.m === 'skip').length,
    wrong = lost.length - skips;
  const advice =
    skips && wrong
      ? 'For the skips, trust the trick and write an answer. For the misses, take one more second to check.'
      : skips
        ? 'You know these. Next time, trust the trick and write an answer before moving on.'
        : 'You know these, so these were slips. Take one more second to check on tricks like these.';
  return `<div class="card"><h3 style="margin-bottom:4px">You know these tricks</h3>
      <p class="small muted" style="margin-bottom:10px">${lost.length === 1 ? 'This one was' : `These ${lost.length} were`} ${skips && wrong ? 'skipped or missed' : skips ? 'skipped' : 'missed'}, though you usually get the trick right. Right answers here would have added ${9 * lost.length} points.</p>
      <ul class="lostlist">${lost
        .map(
          x =>
            `<li><span class="m">#${x.p.n}</span> <span class="${x.m === 'skip' ? 'faint' : ''}" style="${x.m === 'bad' ? 'color:var(--bad)' : ''}">${x.m === 'skip' ? 'skipped' : 'wrong'}</span> <button class="btn link" data-go="t" data-arg="${x.p.trick}">${NS.rich(trickName(x.p.trick))}</button> <span class="faint small">${Math.round(knew[x.p.trick] * 100)}% right lately</span></li>`
        )
        .join('')}</ul>
      <p class="small" style="margin-top:10px">${advice}</p></div>`;
}

// "For your coach": the student's result code (marks only, no answers), with an optional name that's remembered.
function coachCardHtml(test) {
  const marks = test.res.marks.map(x => ({ ok: 'o', bad: 'x', skip: 's' })[x] || '-').join('');
  const name = store.data.settings.tname || '';
  const code = NS.resultCode(test.code, marks, name);
  return `<div class="card coachcard"><h3 style="margin-bottom:4px">For your coach</h3>
      <p class="small muted" style="margin-bottom:10px">If your coach is collecting results, send this code. It shows which problems you got right, wrong or skipped, but not your answers.</p>
      <div class="row" style="gap:10px;align-items:center"><label class="small faint row" style="gap:6px">Your name <input class="field rin tname" id="tname" maxlength="40" autocomplete="name" value="${escapeHtml(name)}" placeholder="optional"></label></div>
      <div class="teamcode" style="margin-top:10px"><span class="mono rcode" id="rcode">${code}</span><button class="btn small" data-act="copyResult">Copy</button></div></div>`;
}
// the name on a result code: remembered, and the code shown updates as it's typed
document.addEventListener('input', e => {
  if (e.target.id !== 'tname' || !state.test || !state.test.res) return;
  const v = e.target.value.trim().slice(0, 40);
  if (v) store.data.settings.tname = v;
  else delete store.data.settings.tname;
  store.save();
  const test = state.test;
  const marks = test.res.marks.map(x => ({ ok: 'o', bad: 'x', skip: 's' })[x] || '-').join('');
  const c = $('#rcode');
  if (c) c.textContent = NS.resultCode(test.code, marks, v);
});
// time spent on each block of 20 in a full test: [block, seconds, last problem reached in it, answers in it]
function blockTimes(test, done) {
  const at = test.at || [];
  if (test.probs.length !== 80) return [];
  done = done || test.probs.map((_, i) => i).filter(i => at[i] != null && test.answers[i] && test.answers[i].trim());
  return [0, 1, 2, 3]
    .map(b => {
      const inB = done.filter(i => i >= b * 20 && i < b * 20 + 20);
      if (!inB.length) return null;
      const prevEnd = b ? Math.max(0, ...done.filter(i => i < b * 20).map(i => at[i])) : 0;
      const last = Math.max(...inB.map(i => at[i]));
      return [b, last - prevEnd, Math.max(...inB) + 1, inB.length];
    })
    .filter(Boolean);
}
// Pacing: where the student was at each moment, against the steady paces that reach half, three quarters and all
// of the test by the bell; how long each block of 20 took; and the problems that ate the most time.
function paceHtml(test) {
  const at = test.at || [];
  const done = test.probs
    .map((_, i) => i)
    .filter(i => at[i] != null && test.answers[i] && test.answers[i].trim())
    .sort((a, b) => at[a] - at[b]);
  if (done.length < 3) return '';
  const N = test.probs.length,
    dur = test.dur,
    end = test.timeUp ? dur : test.used;
  const W = 480,
    Hh = 200,
    px = t => 30 + (t / dur) * (W - 66),
    py = n => Hh - 24 - (n / N) * (Hh - 40);
  let reach = 0;
  const pts = [[0, 0]];
  done.forEach(i => {
    pts.push([at[i], reach]);
    reach = Math.max(reach, i + 1);
    pts.push([at[i], reach]);
  });
  pts.push([end, reach]);
  const path = pts.map(([t, n], k) => `${k ? 'L' : 'M'}${px(t).toFixed(1)} ${py(n).toFixed(1)}`).join(' ');
  const refs = [0.5, 0.75, 1].map(f => Math.round(N * f));
  // how far the student had reached after t seconds
  const reachAt = t => {
    let r = 0;
    done.forEach(i => {
      if (at[i] <= t) r = Math.max(r, i + 1);
    });
    return r;
  };
  const ticks = Array.from({ length: Math.floor(dur / 60) + 1 }, (_, m) => m * 60).filter(
    t => t <= dur && (dur <= 180 || t % 120 === 0)
  );
  const svg = `<svg class="pace" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Problem reached over time, with steady paces to problems ${refs.join(', ')}">
      ${ticks.map(t => `<line x1="${px(t)}" x2="${px(t)}" y1="${py(0)}" y2="${py(N)}" class="g"/><text x="${px(t)}" y="${Hh - 6}" text-anchor="middle">${formatClock(t)}</text>`).join('')}
      ${[0, N / 2, N].map(n => `<text x="26" y="${py(n) + 4}" text-anchor="end">${n}</text>`).join('')}
      ${refs.map(n => `<line x1="${px(0)}" y1="${py(0)}" x2="${px(dur)}" y2="${py(n)}" class="ref"/><text x="${px(dur) + 6}" y="${py(n) + 4}" class="rl">${n}</text>`).join('')}
      <path d="${path}" class="you"/></svg>`;
  const half = reachAt(dur / 2),
    lastAt = at[done[done.length - 1]],
    avg = lastAt / Math.max(1, reach);
  const goal = refs.find(n => n > reach) || null;
  const gaps = done
    .map((i, k) => [i, at[i] - (k ? at[done[k - 1]] : 0)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .filter(g => g[1] >= 8);
  const blocks = blockTimes(test, done);
  return `<div class="card"><h3 style="margin-bottom:4px">Pacing</h3>
      <p class="small muted" style="margin-bottom:10px">Your line is the problem you had reached at each moment. The gray lines are steady paces that reach problems ${refs.join(', ')} by the bell.</p>
      <div class="pacewrap">${svg}</div>
      <ul class="pacefacts small">
        <li>At ${formatClock(dur / 2)} you were on problem ${half}${half ? '' : ' (nothing answered yet)'}. You averaged ${avg.toFixed(1)} seconds a problem.</li>
        ${goal ? `<li>Reaching problem ${goal} takes ${(dur / goal).toFixed(1)} seconds a problem.</li>` : ''}
        ${blocks.length ? `<li>Time per block: ${blocks.map(([b, t, top]) => `${top === b * 20 + 20 ? COLUMN_RANGES[b + 1] : `${b * 20 + 1}–${top}`}, ${formatClock(Math.round(t))}`).join('; ')}.</li>` : ''}
        ${gaps.length ? `<li>Most time on: ${gaps.map(([i, g]) => `(${test.probs[i].n}) ${Math.round(g)}s`).join(', ')}. ${gaps.length > 1 ? 'Those' : 'That'} may be worth skipping past next time, or drilling.</li>` : ''}
      </ul></div>`;
}

Object.assign(ACT, {
  // results sheet: show the shortcut for problem data.i
  showWhy(data) {
    const test = state.test;
    const p = test.probs[+data.i];
    const box = $('#why' + data.i);
    if (box.innerHTML) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = `<ol class="steps" style="margin:8px 0 4px">${p.steps.map(x => `<li>${renderMath(x, true)}</li>`).join('')}</ol><button class="btn link small" data-go="t" data-arg="${p.trick}">Lesson: ${NS.rich(trickName(p.trick))} →</button>`;
  },
  testAgain() {
    state.test = null;
    startTest();
  },
  // a practice round of exactly the problems missed or skipped
  drillMissed() {
    const test = state.test;
    const q = test.probs
      .filter((p, i) => test.res.marks[i] === 'bad' || test.res.marks[i] === 'skip')
      .map(p => ({ g: p.gid, s: p.seed, d: p.diff, at: p.at }));
    const tr = [
      ...new Set(
        test.probs.filter((p, i) => test.res.marks[i] === 'bad' || test.res.marks[i] === 'skip').map(p => p.trick)
      ),
    ];
    state.test = null;
    startSession({ mode: 'practice', tricks: tr, label: 'Test misses', queue: q });
  },
  // copy the result code for the coach
  copyResult(data, el) {
    ACT.copyCode({ code: $('#rcode').textContent }, el);
  },
});

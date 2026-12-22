/* ===== app/progress.js: the Progress page =====
   Test scores over time, a goal score with a plan to reach it, every trick's status, estimation accuracy,
   fact sets, moving progress to another device with a code, and erasing progress. */
// a line chart of scores (0 to max), as SVG
function chartSvg(vals, max) {
  const W = 640,
    Hh = 180,
    pl = 36,
    pr = 12,
    pt = 12,
    pb = 24;
  const n = vals.length;
  // chart coordinates: x for the i-th score, y for a score
  const x = i => pl + (n === 1 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (n - 1));
  const lo = Math.min(0, ...vals);
  const y = v => pt + (1 - (v - lo) / (max - lo)) * (Hh - pt - pb);
  const ticks = [lo, Math.round((max + lo) / 2), max];
  const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = `${line}L${x(n - 1).toFixed(1)},${y(lo)}L${x(0).toFixed(1)},${y(lo)}Z`;
  return `<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Test scores over time">${ticks.map(t => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <path class="area" d="${area}"/><path class="ln" d="${line}"/>${vals.map((v, i) => `<circle class="pt${i === n - 1 ? ' last' : ''}" cx="${x(i)}" cy="${y(v)}" r="${i === n - 1 ? 5 : 3.5}"/>`).join('')}
      <text x="${x(n - 1)}" y="${Math.max(12, y(vals[n - 1]) - 10)}" text-anchor="end" style="fill:var(--ink);font-weight:700">${vals[n - 1]}</text></svg>`;
}
// Goal score: a target the student picks, the reach and accuracy that would get there, what their own best
// blocks add up to, and the tricks worth the most points. The plan needs a little computing, so it fills in
// just after the page draws.
function goalHtml(level, withPlan) {
  const goal = levelProgress().goal;
  const presets = [150, 200, 250, 300, 350];
  const pick = `<div class="row" style="gap:10px;align-items:center"><div class="seg" role="group" aria-label="Goal score">${presets.map(g => `<button data-act="setGoal" data-g="${g}" aria-pressed="${goal === g}">${g}</button>`).join('')}</div><label class="small faint row" style="gap:6px">Other <input class="field rin" id="goalin" inputmode="numeric" value="${goal && !presets.includes(goal) ? goal : ''}" aria-label="Your own goal score"></label></div>`;
  const head = `<div class="sect-h"><h2>Goal</h2>${goal ? `<button class="btn link small" data-act="clearGoal">Clear</button>` : ''}</div>`;
  if (!goal)
    return `${head}<p class="muted" style="max-width:62ch;margin-bottom:12px">Pick a score to aim for on a full test. The plan below it uses your last three full tests.</p>${pick}`;
  const fulls = levelProgress().tests.filter(t => t.kind === 'full');
  if (!fulls.length)
    return `${head}${pick}<p class="muted" style="margin-top:14px">Take a full test to see your plan for ${goal}. <button class="btn link" data-go="test">Tests →</button></p>`;
  if (!withPlan) return `${head}${pick}<p class="faint small" style="margin-top:14px">Working out your plan…</p>`;
  const P = NS.goalPlan(level, goal);
  // a fraction as a whole percent
  const pct = x => `${Math.round(x * 100)}%`;
  const R = Math.round(P.reach);
  const ahead = P.score >= goal;
  const ways = ahead
    ? `<p style="margin-top:12px">You’re averaging above ${goal}. Time to raise the goal?</p>`
    : `<ul class="goalways">
        <li>${Number.isFinite(P.needReach) && P.needReach <= 80 ? `At your accuracy (${pct(P.acc)}), reaching problem <b>${P.needReach}</b> gets you there.` : `At ${pct(P.acc)} right, even reaching problem 80 falls short. Accuracy has to come up first.`}</li>
        <li>${P.needAcc <= 1 ? `At your reach (problem ${R}), you’d need <b>${pct(Math.ceil(P.needAcc * 100) / 100)}</b> right.` : `From problem ${R}, even a perfect sheet falls short. You’ll need to get further.`}</li></ul>
      ${P.options.length ? `<table class="t goalt"><thead><tr><th>Right</th>${P.options.map(o => `<th>${pct(o.a)}</th>`).join('')}</tr></thead><tbody><tr><td class="faint">Reach</td>${P.options.map(o => `<td>${o.reach}</td>`).join('')}</tr></tbody></table>` : ''}`;
  const blocks = P.best.map((v, b) => (v ? `${COLUMN_RANGES[b + 1]} at ${v.toFixed(1)} s` : null)).filter(Boolean);
  const want = Number.isFinite(P.needReach) && P.needReach <= 80 ? P.needReach : null;
  const pace = blocks.length
    ? `<p class="small muted" style="margin-top:12px">Your fastest blocks: ${blocks.join(', ')} a problem. At those paces you’d reach problem ${P.paceReach} in ten minutes${want ? (P.paceReach >= want ? `, enough for ${goal} at your accuracy.` : `, short of the ${want} you need. Reaching ${want} in ten minutes takes about ${(600 / want).toFixed(1)} seconds a problem on average.`) : '.'}</p>`
    : '';
  const list = P.list.length
    ? `<h3 style="margin:18px 0 8px">Worth the most points</h3><ol class="goallist">${P.list.map(x => `<li><button class="btn link" data-go="t" data-arg="${x.id}">${NS.rich(trickName(x.id))}</button> <span class="faint small">about +${Math.max(1, Math.round(x.pts))} a test${x.seen < 3 ? ', not practiced much yet' : ''}</span></li>`).join('')}</ol>
      <div class="row" style="margin-top:12px"><button class="btn" data-act="goalDrill">Practice these</button></div>
      <p class="faint small" style="margin-top:10px">Points come from how often a trick shows up in the part of the test you reach, how often you miss it on tests and in practice, and the 9 points a miss costs (+5 you didn’t get, −4 taken off).</p>`
    : '';
  return `${head}${pick}<p style="margin-top:14px">Your last ${P.n === 1 ? 'full test' : `${P.n} full tests`} averaged <b>${Math.round(P.score)}</b>. You reach problem ${R} and get ${pct(P.acc)} right.</p>${ways}${pace}${list}`;
}
// after the page draws, works out the goal plan (it builds sample tests, so it waits a moment)
function fillGoal() {
  const el = $('#goal');
  if (el && levelProgress().goal && levelProgress().tests.some(t => t.kind === 'full'))
    setTimeout(() => {
      const g = $('#goal');
      if (g) g.innerHTML = goalHtml(currentLevel(), true);
    }, 30);
}
// the goal's own number: 20 to 400, set when the box loses focus or Enter is pressed
document.addEventListener('change', e => {
  if (e.target.id !== 'goalin') return;
  const g = Math.round(+e.target.value);
  if (g >= 20 && g <= 400) {
    levelProgress().goal = g;
    store.save();
    $('#goal').innerHTML = goalHtml(currentLevel(), false);
    fillGoal();
  } else if (e.target.value.trim()) {
    e.target.value = '';
    toast('A goal is a score from 20 to 400.');
  }
});
// The Progress page.
function viewProgress() {
  const level = currentLevel();
  const ids = NS.tricksFor(level);
  const tricks = levelProgress().tricks;
  const total = Object.values(tricks).reduce((s, t) => s + t.n, 0);
  const ok = Object.values(tricks).reduce((s, t) => s + t.ok, 0);
  const fulls = levelProgress().tests.filter(t => t.kind === 'full');
  const st = ids.map(id => NS.trickStatus(id, level).key);
  // how many tricks have status k
  const cnt = k => st.filter(x => x === k).length;
  const rows = ids
    .filter(id => tricks[id] && tricks[id].n)
    .map(id => ({ id, st: NS.trickStatus(id, level), t: tricks[id] }));
  main.innerHTML = `<header class="pagehead"><p class="eyebrow">${LEVEL_NAMES[level]}</p><h1>Progress</h1></header>
      <div class="stats4"><div><b>${total}</b><span>problems answered</span></div><div><b>${total ? Math.round((ok / total) * 100) + '%' : '—'}</b><span>accuracy</span></div><div><b>${NS.streak(level)}</b><span>day streak</span></div><div><b>${levelProgress().tests.length >= 200 ? '200+' : levelProgress().tests.length}</b><span>tests taken</span></div></div>
      <div class="sect" id="goal">${goalHtml(level, false)}</div>
      <div class="sect"><div class="sect-h"><h2>Full test scores</h2></div>${
        fulls.length
          ? `${chartSvg(
              fulls.slice(-20).map(t => t.score),
              400
            )}<p class="faint small">Out of 400. Your last ${Math.min(20, fulls.length)} full test${fulls.length > 1 ? 's' : ''}.</p>`
          : '<div class="empty">Take a full test to start a score history.</div>'
      }</div>
      <div class="sect"><div class="sect-h"><h2>Tricks</h2></div><div>${statusBar(cnt, ids.length)}</div>
        ${
          cnt('new') === ids.length
            ? `<div class="empty">You haven’t started any tricks yet. <button class="btn link" data-go="t" data-arg="${NS.nextTrick(level)}">Start with the first one →</button></div>`
            : [1, 2, 3, 4]
                .map(c => {
                  const arr = ids.filter(id => NS.trickCol(id, level) === c);
                  return arr.length
                    ? `<div><p class="eyebrow" style="margin:6px 0 8px">Problems ${COLUMN_RANGES[c]}</p><div class="heat">${arr
                        .map(id => {
                          const status = NS.trickStatus(id, level);
                          return `<button class="cell ${status.key}" data-go="t" data-arg="${id}" title="${escapeHtml(status.label)}">${NS.rich(trickName(id))}</button>`;
                        })
                        .join('')}</div></div>`
                    : '';
                })
                .join('')
        }</div>
      ${
        rows.length
          ? `<div class="sect"><div class="sect-h"><h2>Detail</h2><span class="faint small">Weakest first</span></div><div class="tablewrap"><table class="t"><thead><tr><th>Trick</th><th>Status</th><th style="text-align:right">Last 12</th><th style="text-align:right">Typical time</th><th style="text-align:right">Target</th></tr></thead><tbody>${rows
              .sort((a, b) => (a.st.acc ?? 0) - (b.st.acc ?? 0))
              .map(
                x =>
                  `<tr><td><button class="btn link" data-go="t" data-arg="${x.id}" style="padding:0">${NS.rich(trickName(x.id))}</button></td><td>${statusPill(x.st)}</td><td class="n">${x.st.acc !== null ? Math.round(x.st.acc * 100) + '%' : '—'}</td><td class="n">${x.st.med ? x.st.med.toFixed(1) + 's' : '—'}</td><td class="n">${x.st.target}s</td></tr>`
              )
              .join('')}</tbody></table></div></div>`
          : ''
      }
      ${
        (levelProgress().est || []).length >= 5
          ? `<div class="sect"><div class="sect-h"><h2>Estimation</h2><button class="btn link" data-act="quickEst">Estimation drill →</button></div><div>
              <p class="faint small" style="margin-bottom:4px">Your last ${Math.min(30, levelProgress().est.length)} starred answers.</p>${estimateSummaryHtml(levelProgress().est.slice(-30))}</div></div>`
          : ''
      }
      <div class="sect"><div class="sect-h"><h2>Facts</h2><button class="btn link" data-go="memorize">Memorize →</button></div><div class="mfacts">${NS.MEMO.map(s => `<button class="mf" data-go="memorize" data-arg="${s.id}"><b>${NS.rich(s.short || s.title, true)}</b><span class="mprog">${memoBar(NS.memoCount(level, s.id))}</span></button>`).join('')}</div></div>
      <div class="sect"><div class="sect-h"><h2>Use another device</h2></div><div>
        <p class="muted" style="max-width:62ch">Progress is saved in this browser only. To move it, copy your progress code, send it to yourself (an email or a note works), then paste it on the other device. One code carries both levels.${(SITE || NS._forceIOS) && isIOS() && !isStandalone() ? ` ${IOS_TIP}` : ''}</p>
        <div class="row" style="margin-top:14px"><button class="btn" data-act="exportCode">Copy my progress code</button><button class="btn ghost" data-act="importOpen">Paste a code</button></div>
        <div id="moveout"></div></div></div>
      <div class="sect"><div class="sect-h"><h2>Reset</h2></div><div id="resetbox"><button class="btn ghost" data-act="resetAsk">Erase ${LEVEL_NAMES[level].toLowerCase()} progress</button></div></div>
      ${footer()}`;
  fillGoal();
}

Object.assign(ACT, {
  // goal score: set / clear / practice the tricks the plan suggests
  setGoal(data) {
    levelProgress().goal = +data.g;
    store.save();
    $('#goal').innerHTML = goalHtml(currentLevel(), false);
    fillGoal();
  },
  clearGoal() {
    delete levelProgress().goal;
    store.save();
    $('#goal').innerHTML = goalHtml(currentLevel(), false);
  },
  goalDrill() {
    const P = NS.goalPlan(currentLevel(), levelProgress().goal);
    if (P && P.list.length)
      guardLeaving(() => startSession({ mode: 'practice', tricks: P.list.map(x => x.id), label: `Goal ${P.goal}` }));
  },
  // Use another device: make a progress code (compressed, with a check) for this level
  exportCode(data, el) {
    const out = $('#moveout');
    const label = el.textContent;
    el.setAttribute('aria-busy', 'true');
    el.textContent = 'Making your code…';
    const made = NS.exportProgress(store.data);
    // start the copy inside the click, so browsers that are strict about clipboard access still allow it
    let copied;
    try {
      copied =
        window.ClipboardItem && navigator.clipboard && navigator.clipboard.write
          ? navigator.clipboard.write([
              new ClipboardItem({ 'text/plain': made.then(c => new Blob([c], { type: 'text/plain' })) }),
            ])
          : made.then(c => navigator.clipboard.writeText(c));
    } catch (e) {
      copied = Promise.reject(e);
    }
    made.then(
      code => {
        el.removeAttribute('aria-busy');
        el.textContent = label;
        out.innerHTML = `<textarea class="codearea" id="pcode" readonly rows="4" spellcheck="false" aria-label="Your progress code">${escapeHtml(code)}</textarea><p class="small muted" id="pmsg" style="margin-top:8px"></p>`;
        const kb = Math.max(1, Math.round(code.length / 1000));
        copied.then(
          () => {
            $('#pmsg').innerHTML =
              `<b style="color:var(--ok)">Copied.</b> ${code.length > 2000 ? `It’s long (about ${kb}k characters), so an email or a note to yourself is the safest way to send it.` : 'Paste it on your other device.'}`;
          },
          () => {
            const ta = $('#pcode');
            ta.focus();
            ta.select();
            $('#pmsg').textContent =
              'Your browser didn’t let the page copy it. The code is selected above: copy it yourself (Ctrl+C, or ⌘C on a Mac).';
          }
        );
      },
      () => {
        el.removeAttribute('aria-busy');
        el.textContent = label;
        out.innerHTML =
          '<p class="small fieldmsg" style="margin-top:10px">This browser couldn’t make a code. Try a current version of Chrome, Safari, Edge or Firefox.</p>';
      }
    );
  },
  // Use another device: paste a code, see what it holds, then replace this device's progress or cancel
  importOpen() {
    $('#moveout').innerHTML =
      `<label class="small" for="pin" style="display:block;margin-top:16px"><b>Paste the code from your other device</b></label><textarea class="codearea" id="pin" rows="4" spellcheck="false" autocomplete="off" placeholder="It starts with EIT1"></textarea><div class="row" style="margin-top:10px"><button class="btn" data-act="importRead">Load it</button></div><div id="pconf" aria-live="polite"></div>`;
    $('#pin').focus();
  },
  async importRead() {
    const box = $('#pconf');
    const res = await NS.readProgress($('#pin').value);
    if (res.error) {
      box.innerHTML = `<p class="small" style="color:var(--bad);margin-top:10px">${res.error === 'old' ? 'This browser is too old to read the code. Try a current version of Chrome, Safari, Edge or Firefox.' : 'That code didn’t work. Codes start with EIT1. Check that you copied all of it, start to end.'}</p>`;
      return;
    }
    state.pendingImport = res.data;
    const sum = (data, l) => {
      const x = NS.progressSummary(data, l);
      return x.answered || x.tests || x.facts
        ? `${x.answered.toLocaleString()} problem${x.answered === 1 ? '' : 's'}, ${x.tests} test${x.tests === 1 ? '' : 's'}${x.facts ? `, ${x.facts} fact${x.facts === 1 ? '' : 's'} drilled` : ''}`
        : 'nothing yet';
    };
    box.innerHTML = `<div class="confirm" style="margin-top:12px;flex-direction:column;align-items:flex-start"><div><b>This code has</b><br>High school: ${sum(res.data, 'hs')}<br>Middle school: ${sum(res.data, 'ms')}</div>
        <p class="small muted">Loading it replaces what this device has now (high school: ${sum(store.data, 'hs')}; middle school: ${sum(store.data, 'ms')}).</p>
        <div class="row"><button class="btn small" data-act="importYes">Replace with this</button><button class="btn small ghost" data-act="importNo">Cancel</button></div></div>`;
  },
  importYes() {
    const d = state.pendingImport;
    if (!d) return;
    if (!d.level) d.level = currentLevel();
    store.data = d;
    store.save();
    state.pendingImport = null;
    state.session = null;
    state.test = null;
    state.memo = null;
    applyTheme();
    toast('Progress loaded');
    go('home');
  },
  importNo() {
    state.pendingImport = null;
    $('#moveout').innerHTML = '';
  },
  // erase this level's progress, after asking
  resetAsk() {
    $('#resetbox').innerHTML =
      `<div class="confirm"><b>Erase all ${LEVEL_NAMES[currentLevel()].toLowerCase()} progress on this device? This can’t be undone.</b><button class="btn small" data-act="resetYes">Erase it</button><button class="btn small ghost" data-act="resetNo">Cancel</button></div>`;
  },
  resetYes() {
    store.reset(currentLevel());
    toast('Progress erased');
    viewProgress();
  },
  resetNo() {
    $('#resetbox').innerHTML = '<button class="btn ghost" data-act="resetAsk">Erase progress</button>';
  },
});

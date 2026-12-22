/* ===== app/team.js: tests for a whole team, and the coach's results page =====
   A coach makes one test code for everyone (teamBox). Students take it and send back the result code from
   their results page. The coach pastes those codes into #team, which groups them by test, rebuilds each test
   from its code, and shows each student's score and the problems missed most. Nothing is sent anywhere. */
// the "For a team" box on the test menu: one code for everyone, with how to share it
function teamBox() {
  const level = currentLevel();
  const what = testPhrase(
    level,
    state.testKind === 'full' ? [1, 2, 3, 4] : [state.testCol],
    state.testDiff || 'contest',
    false
  );
  const tc = state.teamCode;
  if (!tc)
    return `<b>Giving your team a test?</b> <span class="muted">Make a code for ${what} without starting it. Share the code, and everyone enters it in the box ${matchMedia('(max-width: 720px)').matches ? 'above' : 'beside this one'}.</span>
      <div class="row" style="margin-top:10px;gap:16px"><button class="btn" data-act="teamCode">Make a team code</button><button class="btn link small" data-go="team">Collect your team’s results</button></div>`;
  return `<b>Your team code</b> <span class="muted">for ${tc.what}.</span>
      <div class="teamcode"><span class="mono" id="teamcode">${tc.code}</span><button class="btn small" data-act="copyCode" data-code="${tc.code}">Copy</button></div>
      <p class="small muted">Students open Tests, enter the code under <i>Got a test code?</i>, and start when you say go. Each code always gives the same problems. Afterward, each student’s results page has a result code to send you; paste them into <button class="btn link small" data-go="team">Team results</button>.</p>
      <div class="row" style="margin-top:10px"><button class="btn ghost small" data-act="teamStart">Take it myself</button><button class="btn ghost small" data-act="printCode" data-code="${tc.code}">Print it</button><button class="btn link small" data-act="teamCode">Make a different code</button></div>`;
}
// Team results: a coach pastes the result codes students send, and sees each test's scores side by side
// and the problems the most students missed. Nothing leaves this page; the codes are read right here.
// Team results: a box to paste result codes into
function viewTeam() {
  main.innerHTML = `<button class="back" data-go="test">${ICONS.left} Tests</button>
      <header class="pagehead" style="margin-top:10px"><h1>Team results</h1>
      <p class="lede">Paste the result codes your students send you, one per line or all together. Each student finds theirs on the results page after a test, under <i>For your coach</i>.</p></header>
      <textarea class="codearea" id="teamin" rows="6" spellcheck="false" autocapitalize="off" placeholder="EITR1.HF-ZRJD-X.…" aria-label="Result codes">${escapeHtml(state.teamIn || '')}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn" data-act="teamRead">Show results</button>${state.teamIn ? '<button class="btn ghost" data-act="teamClearIn">Clear</button>' : ''}</div>
      <div id="teamout">${state.teamIn ? teamTables(state.teamIn) : ''}</div>`;
}
// Reads every result code in `text` and returns the tables: one per test, a row per student, an average
// row, and "Missed the most": problems missed by at least 40% of those who reached them.
function teamTables(text) {
  const all = text.split(/[\s,;]+/).filter(Boolean);
  const tokens = [...new Set(all)]; // the same code pasted twice counts once
  const repeats = all.length - tokens.length;
  const groups = new Map(),
    bad = [];
  for (const t of tokens) {
    const r = NS.readResultCode(t);
    if (!r) {
      bad.push(t);
      continue;
    }
    if (!groups.has(r.code)) groups.set(r.code, []);
    groups.get(r.code).push(r);
  }
  const out = [...groups].map(([code, rs]) => {
    const sp = rs[0].spec,
      full = sp.cols.length === 4;
    rs.sort((a, b) => b.score - a.score);
    const avg = k => (rs.reduce((t, r) => t + r[k], 0) / rs.length).toFixed(1).replace(/\.0$/, '');
    const probs = NS.buildTest(sp.lv, sp.seed, sp.cols, sp.diff);
    // a problem counts as missed by a student who reached it (got to it or past it) and didn't get it right
    const missed = probs
      .map((p, i) => {
        const reached = rs.filter(r => r.marks[i] !== '-');
        const miss = reached.filter(r => r.marks[i] !== 'o').length;
        return { p, i, miss, reached: reached.length };
      })
      .filter(x => x.reached && x.miss / x.reached >= 0.4 && x.miss >= Math.min(2, rs.length))
      .sort((a, b) => b.miss / b.reached - a.miss / a.reached || a.i - b.i)
      .slice(0, 8);
    return `<div class="sect"><div class="sect-h"><h2>${LEVEL_NAMES[sp.lv]}, ${full ? 'full test' : `problems ${COLUMN_RANGES[sp.cols[0]]}`}, ${NS.DIFFS[NS.diffIdx(sp.diff)].name}</h2><span class="mono small faint">${code}</span></div>
        <div class="tablewrap"><table class="t"><thead><tr><th>Student</th><th style="text-align:right">Score</th><th style="text-align:right">Reached</th><th style="text-align:right">Right</th><th style="text-align:right">Wrong</th><th style="text-align:right">Skipped</th></tr></thead><tbody>
        ${rs.map((r, k) => `<tr><td>${r.name ? escapeHtml(r.name) : `<span class="faint">Student ${k + 1}</span>`}</td><td class="n"><b>${r.score}</b></td><td class="n">${r.last}</td><td class="n">${r.correct}</td><td class="n">${r.wrong}</td><td class="n">${r.skipped}</td></tr>`).join('')}
        ${rs.length > 1 ? `<tr class="avg"><td class="faint">Average of ${rs.length}</td><td class="n"><b>${avg('score')}</b></td><td class="n">${avg('last')}</td><td class="n">${avg('correct')}</td><td class="n">${avg('wrong')}</td><td class="n">${avg('skipped')}</td></tr>` : ''}
        </tbody></table></div>
        ${missed.length ? `<h3 style="margin-top:8px">Missed the most</h3><ol class="teammiss">${missed.map(x => `<li value="${x.p.n}"><span class="t">${renderMath(x.p.p.h, true)}</span> <span class="faint small">${x.miss} of ${x.reached} missed, <button class="btn link small" data-go="t" data-arg="${x.p.trick}">${NS.rich(trickName(x.p.trick), true)}</button></span></li>`).join('')}</ol>` : ''}
      </div>`;
  });
  const none = !groups.size
    ? `<p class="muted" style="margin-top:14px">No result codes found. They start with EITR1.</p>`
    : '';
  return (
    none +
    out.join('') +
    (bad.length
      ? `<p class="small faint" style="margin-top:14px">${bad.length === 1 ? 'One code' : `${bad.length} codes`} couldn’t be read: ${bad.map(b => `<span class="mono">${escapeHtml(b.length > 24 ? b.slice(0, 24) + '…' : b)}</span>`).join(', ')}. A code may have been cut off when it was copied.</p>`
      : '') +
    (repeats
      ? `<p class="small faint" style="margin-top:8px">${repeats === 1 ? 'One code was' : `${repeats} codes were`} pasted more than once and counted once.</p>`
      : '')
  );
}

Object.assign(ACT, {
  // make the team code for the menu's choices / start that test yourself
  teamCode() {
    const level = currentLevel();
    const cols = state.testKind === 'full' ? [1, 2, 3, 4] : [state.testCol];
    const diff = state.testDiff || 'contest';
    let code;
    do {
      code = NS.testCode(level, cols, NS.testSeed(), diff);
    } while (state.teamCode && code === state.teamCode.code);
    state.teamCode = { code, lv: level, what: testPhrase(level, cols, diff) };
    $('#teambox').innerHTML = teamBox();
    $('#teambox [data-act="copyCode"]').focus({ preventScroll: true });
  },
  teamStart() {
    const tc = state.teamCode;
    const spec = tc && NS.readTestCode(tc.code);
    if (spec && spec.lv === currentLevel()) startTest(spec);
  },
  // Team results: read the pasted codes / clear them
  teamRead() {
    state.teamIn = $('#teamin').value.trim();
    $('#teamout').innerHTML = state.teamIn ? teamTables(state.teamIn) : '';
  },
  teamClearIn() {
    state.teamIn = '';
    viewTeam();
  },
});

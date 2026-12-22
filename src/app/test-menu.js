/* ===== app/test-menu.js: the Practice tests screen =====
   Choose a full 80-problem test (10 minutes) or one column of 20 (2½ minutes), and a difficulty; start one from
   a test code (online, or "Score a paper copy" for a printed one); see recent scores. */
// The test menu, or the running test / its results when there is one.
function viewTests() {
  if (state.test && !state.test.done) return renderTest();
  if (state.test && state.test.done) return renderResults();
  const level = currentLevel();
  const hist = levelProgress().tests.slice().reverse().slice(0, 8);
  if (!state.testDiff) state.testDiff = store.data.settings.tdiff || 'contest';
  // the difficulty named in a test code, if it isn't the usual Contest
  const codeDiff = c => {
    const sp = c && NS.readTestCode(c);
    return sp && sp.diff !== 'contest' ? `, ${NS.DIFFS[NS.diffIdx(sp.diff)].name}` : '';
  };
  main.innerHTML = `<div class="setup"><header class="pagehead"><p class="eyebrow">${LEVEL_NAMES[level]}</p><h1>Practice tests</h1>
      <p class="lede">Same layout, timing and scoring as a contest test. Your graded sheet shows the shortcut for anything you miss.</p></header>
      <div class="cfg">
        <div class="cfg-row"><span class="cfg-l">Test</span><div class="cfg-v"><div class="row" style="gap:8px"><div class="seg" role="group" aria-label="Test length"><button data-act="tkind" data-k="full" aria-pressed="${state.testKind === 'full'}">Full test</button><button data-act="tkind" data-k="col" aria-pressed="${state.testKind === 'col'}">One column</button></div>
          ${state.testKind === 'col' ? `<div class="seg" role="group" aria-label="Column">${[1, 2, 3, 4].map(c => `<button data-act="tcol" data-c="${c}" aria-pressed="${state.testCol === c}">${COLUMN_RANGES[c]}</button>`).join('')}</div>` : ''}</div>
          <p class="note-s">${state.testKind === 'full' ? '80 problems in 10 minutes.' : `Problems ${COLUMN_RANGES[state.testCol]}: 20 problems in 2 minutes 30 seconds.`}</p></div></div>
        <div class="cfg-row"><span class="cfg-l">Difficulty</span><div class="cfg-v">${difficultyPicker('tdiff', state.testDiff, false)}</div></div>
      </div>
      <div class="row startbar"><button class="btn" data-act="startTest">Start the clock</button><button class="btn ghost" data-act="printTest">Print a paper copy</button><span class="faint small">Enter moves to the next blank. If a problem is taking too long, guess and move on: a skip costs the same as a miss. There’s no erasing: as on paper, what you write stays.</span></div>
      <div class="codes">
        <div class="codebox"><label for="tcode"><b>Got a test code?</b> <span class="muted">Everyone who enters the same code gets the same test, so a team can take one together and compare.</span></label>
          <div class="row" style="margin-top:10px"><input id="tcode" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. ${level === 'ms' ? 'MF' : 'HF'}-7K2M" maxlength="10" aria-describedby="tcodemsg"><button class="btn ghost" data-act="codeStart">Start this test</button><button class="btn ghost" data-act="codeStart" data-paper="1" title="Took this test on paper? Type your answers in to score it.">Score a paper copy</button></div>
          <p class="small" id="tcodemsg" aria-live="polite" style="margin-top:8px"></p></div>
        <div class="codebox" id="teambox">${teamBox()}</div>
      </div>
      <details class="rules"><summary>Scoring and a few reminders</summary>
        <div class="grid2" style="margin-top:14px">
          <ul class="stack small" style="padding-left:18px;margin:0;gap:6px"><li>Work in order. A skipped problem before your last answer counts as wrong.</li><li>No scratch paper, no calculators. Write only the final answer.</li><li>At a real contest, an erased or written-over answer can be marked wrong. Write it once.</li><li>Fractions in lowest terms. Mixed numbers or improper fractions are both fine unless the problem names one.</li><li>A repeating value like 2/3 must be a fraction, not .67.</li><li>Starred (*) problems accept integers within 5% of the exact answer.</li></ul>
          <ul class="stack small" style="padding-left:18px;margin:0;gap:6px"><li>Earn 5 points for a correct answer. Lose 4 for a wrong answer or a blank before your last answer.</li><li>Blanks after your last answer score zero.</li><li>On a star problem, don’t compute exactly. Round and write it down.</li><li>Losing time on a hard problem costs you easy ones later. Give it a few seconds, guess if you must, and move on.</li></ul>
        </div></details>
      <div class="sect"><div class="sect-h"><h2>Recent tests</h2></div>${hist.length ? `<div class="tablewrap"><table class="t"><thead><tr><th>When</th><th>Test</th><th style="text-align:right">Score</th><th style="text-align:right">Right</th><th style="text-align:right">Last tried</th><th>Code</th></tr></thead><tbody>${hist.map(t => `<tr><td>${new Date(t.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td><td>${t.kind === 'full' ? 'Full' : `Problems ${COLUMN_RANGES[t.col]}`}${codeDiff(t.code)}${t.paper ? ' <span class="faint">(paper)</span>' : ''}</td><td class="n"><b>${t.score}</b></td><td class="n">${t.correct}</td><td class="n">${t.last}</td><td>${t.code ? `<button class="btn link small mono" data-act="retake" data-code="${t.code}" title="Take this test again">${t.code}</button>` : '<span class="faint">—</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No tests yet. Try one full test a week, with single columns in between.</div>'}</div>
    </div>${footer()}`;
  const tc = $('#tcode');
  if (tc) {
    tc.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        ACT.codeStart();
      }
    });
    tc.addEventListener('input', () => {
      tc.removeAttribute('aria-invalid');
      $('#tcodemsg').textContent = '';
    });
  }
}
// a fresh code for whatever test is selected above, without starting it
// "a high school full test at Contest level", "a middle school test of problems 41–60 at Hard level"
function testPhrase(level, cols, diff, withLevel = true) {
  const kind = cols.length === 4 ? 'full test' : `test of problems ${COLUMN_RANGES[cols[0]]}`;
  return `a ${withLevel ? LEVEL_NAMES[level].toLowerCase() + ' ' : ''}${kind} at ${NS.DIFFS[NS.diffIdx(diff)].name} level`;
}

Object.assign(ACT, {
  // menu choices: full test or one column, which column, difficulty
  tkind(data) {
    state.testKind = data.k;
    state.teamCode = null;
    state.keepScroll = true;
    viewTests();
  },
  tcol(data) {
    state.testCol = +data.c;
    state.teamCode = null;
    state.keepScroll = true;
    viewTests();
  },
  tdiff(data) {
    state.testDiff = data.d;
    store.data.settings.tdiff = data.d;
    store.save();
    state.teamCode = null;
    state.keepScroll = true;
    viewTests();
  },
  // Start: a new test with the menu's choices
  startTest() {
    startTest();
  },
  // d.paper: score a test taken on paper (from the "Score a paper copy" button)
  codeStart(data) {
    const inp = $('#tcode');
    const msg = $('#tcodemsg');
    const v = inp.value.trim();
    const spec = NS.readTestCode(v);
    const say = t => {
      msg.textContent = t;
      msg.className = 'small fieldmsg';
      inp.setAttribute('aria-invalid', 'true');
      inp.focus();
    };
    if (!v) return say('Type the code first. It looks like HF-7K2M.');
    if (!spec)
      return say(
        'That code doesn’t look right. Codes are two characters, a dash, then four more, like HF-7K2M. Harder or easier tests add one more letter at the end, like HF-7K2M-H.'
      );
    if (spec.lv !== currentLevel())
      return say(
        `That’s a ${LEVEL_NAMES[spec.lv].toLowerCase()} test. Switch levels with the button at the top right, then enter it again.`
      );
    startTest(spec, !!(data && data.paper));
  },
  // history: take the same test again from its code
  retake(data) {
    const spec = NS.readTestCode(data.code);
    if (spec && spec.lv === currentLevel()) startTest(spec);
  },
  // copy a code to the clipboard; where the page may not, select it so the student can copy it
  copyCode(data, el) {
    const code = data.code || (state.test && state.test.code);
    if (!code) return;
    const done = () => {
      el.textContent = 'Copied';
      setTimeout(() => {
        el.textContent = 'Copy';
      }, 1600);
    };
    try {
      navigator.clipboard.writeText(code).then(done, () => {
        el.textContent = 'Select the code to copy it';
      });
    } catch (e) {
      el.textContent = 'Select the code to copy it';
    }
  },
  // results: back to the menu
  testMenu() {
    state.test = null;
    viewTests();
  },
});

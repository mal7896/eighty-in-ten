/* ===== app/test-taking.js: a test in progress =====
   The test looks like the paper sheet: problems in order, an answer line after each, the clock in the corner.
   Answers can't be erased (no Backspace, Delete, cut or overwriting), as on a real test, except when scoring a
   paper copy. Enter or ↓ moves to the next problem, ↑ to the previous one. */

// paper: the student took this test on a printed sheet and is typing their answers in to be scored.
// There's no clock, they may correct typing slips, and nothing is timed.
// Starts a test. spec (from a test code) gives level, columns, seed and difficulty; without one, the menu's
// choices and a new seed are used.
function startTest(spec, paper) {
  const level = currentLevel();
  const cols = spec ? spec.cols : state.testKind === 'full' ? [1, 2, 3, 4] : [state.testCol];
  const seed = spec ? spec.seed : NS.testSeed();
  const diff = spec ? spec.diff : state.testDiff || store.data.settings.tdiff || 'contest';
  if (spec) {
    state.testKind = cols.length === 4 ? 'full' : 'col';
    if (cols.length === 1) state.testCol = cols[0];
  }
  const probs = NS.buildTest(level, seed, cols, diff);
  // The running test: probs (the problems), answers (typed so far, one per problem), dur (seconds allowed),
  // start (Date.now() at the start), cur (the problem in focus), code (the test code that rebuilds it),
  // at (when each answer was last typed, for the pacing chart), paper (scoring a printed copy: no clock)
  state.test = {
    lv: level,
    cols,
    diff,
    kind: state.testKind,
    col: state.testCol,
    probs,
    code: NS.testCode(level, cols, seed, diff),
    answers: probs.map(() => ''),
    dur: cols.length === 4 ? 600 : 150,
    start: Date.now(),
    done: false,
    cur: 0,
    paper: !!paper,
  };
  if (location.hash.slice(1) !== 'test') {
    location.hash = 'test';
  } else renderTest();
}
// throws the running test away
function stopTest() {
  clearInterval(state.testTimer);
  state.test = null;
  $('.dock') && $('.dock').remove();
  document.body.classList.remove('in-session');
}
// Draws the test sheet, the clock and the Grade button, and wires up the answer boxes.
function renderTest() {
  const test = state.test;
  setNav('test');
  main.innerHTML = `<div class="sheet-top"><button class="x" data-act="leaveTest" aria-label="Leave this test" title="Leave this test">${ICONS.x}</button>${test.paper ? '<span class="paperlbl">Scoring a paper test</span>' : `<span class="clock" id="tclock">${formatClock(test.dur)}</span>`}<span class="muted small" id="tdone">0 answered</span><span style="flex:1"></span>${test.diff !== 'contest' ? difficultyChip(test.diff) : ''}<span class="faint small mono tcode" title="Test code">${test.code}</span><button class="btn small ghost" data-act="finishTest">Finish and grade</button></div>
      <div id="sheet">${pages(test.probs, (p, i) => `<div class="q" data-i="${i}" id="q${i}"><span class="qn">${p.est ? '<span class="s">*</span>' : ''}(${p.n})</span><div class="qb"><span class="t ${isLongPrompt(p) ? 'long' : ''}">${renderMath(p.p.h, true)}</span>${blankHtml(p, `data-i="${i}" id="a${i}"`)}</div></div>`)}</div>
      <p class="faint small" style="margin-top:12px">${test.paper ? 'Type each answer exactly as it is on your paper, and leave a blank empty. You can fix typing slips here; the grading is the same as online.' : isTouch ? 'No erasing: as on paper, what you write stays.' : 'Enter or ↓ moves to the next blank; ↑ goes back; ← and → move within an answer. No erasing: as on paper, what you write stays.'}</p>`;
  if (isTouch) {
    const el = document.createElement('div');
    el.className = 'dock';
    el.innerHTML = keypadHtml(test.probs[0], true, test.paper);
    document.body.appendChild(el);
    main.style.paddingBottom = '330px';
  }
  const sheet = $('#sheet');
  test.answers.forEach((v, i) => {
    if (v) $('#a' + i).value = v;
  });
  // No erasing, as on the paper test: nothing already written can be removed or written over. Arrow keys still
  // move the cursor. beforeinput also catches phone keyboards, cut, undo and typing over a selection.
  const noErase = e => {
    if (!test.paper) e.preventDefault(); // quietly: the note under the sheet already says so; typing in a paper test may be fixed
  };
  sheet.addEventListener('beforeinput', e => {
    if (isNaN(+e.target.dataset.i)) return;
    const t = e.inputType || '';
    if (
      t.startsWith('delete') ||
      t.startsWith('history') ||
      t === 'insertReplacementText' ||
      e.target.selectionStart !== e.target.selectionEnd
    )
      noErase(e);
  });
  sheet.addEventListener('keydown', e => {
    const i = +e.target.dataset.i;
    if (isNaN(i)) return;
    if (e.key === 'Backspace' || e.key === 'Delete') {
      noErase(e);
      return;
    }
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusProblem(i + 1);
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusProblem(i - 1);
    }
  });
  sheet.addEventListener('input', e => {
    const i = +e.target.dataset.i;
    if (isNaN(i)) return;
    test.answers[i] = e.target.value;
    if (!test.at) test.at = [];
    if (e.target.value.trim() && !test.paper) test.at[i] = (Date.now() - test.start) / 1000;
    $('#tdone').textContent = `${test.answers.filter(a => a.trim()).length} answered`;
  });
  sheet.addEventListener('focusin', e => {
    const i = +e.target.dataset.i;
    if (isNaN(i)) return;
    test.cur = i;
    {
      const n = e.target.value.length;
      try {
        e.target.setSelectionRange(n, n);
      } catch (err) {
        /* not a text box */
      }
    }
    /* cursor at the end, nothing selected to write over */ $$('.q.cur').forEach(x => x.classList.remove('cur'));
    $('#q' + i).classList.add('cur');
    if (isTouch) {
      const dock = $('.dock');
      if (dock) dock.innerHTML = keypadHtml(test.probs[i], true, test.paper);
    }
  });
  sheet.addEventListener('click', e => {
    const q = e.target.closest('.q');
    if (q && !e.target.classList.contains('ans')) focusProblem(+q.dataset.i);
  });
  focusProblem(test.cur || 0, !test.cur);
  $('#tdone').textContent = `${test.answers.filter(a => a.trim()).length} answered`;
  clearInterval(state.testTimer);
  if (test.paper) return; // no clock when scoring a paper test
  // the clock: once a second; at 0 the test is graded
  const upd = () => {
    if (!state.test || state.test !== test || test.done) return clearInterval(state.testTimer);
    const left = Math.max(0, test.dur - (Date.now() - test.start) / 1000);
    const c = $('#tclock');
    if (c) {
      c.textContent = formatClock(Math.ceil(left));
      c.classList.toggle('low', left <= 30);
    }
    if (left <= 0) {
      clearInterval(state.testTimer);
      gradeTest(true);
    }
  };
  upd();
  state.testTimer = setInterval(upd, 250);
}
// the problems in groups of 20, one per column, each under its "Problems 1–20" heading
function pages(probs, cell) {
  const out = [];
  for (let k = 0; k < probs.length; k += 20) {
    const first = probs[k].n;
    out.push(
      `<p class="eyebrow pagehead">Problems ${first}–${first + Math.min(20, probs.length - k) - 1}</p><div class="sheet">${probs
        .slice(k, k + 20)
        .map((p, j) => cell(p, k + j))
        .join('')}</div>`
    );
  }
  return out.join('');
}
// moves to problem i: focuses its answer box and scrolls it into view
function focusProblem(i, noScroll) {
  const test = state.test;
  if (!test || i < 0 || i >= test.probs.length) return;
  const inp = $('#a' + i);
  if (!inp) return;
  inp.focus({ preventScroll: true });
  activeInput = inp;
  if (!noScroll) {
    const r = inp.closest('.q').getBoundingClientRect();
    const topSafe = 140,
      botSafe = isTouch ? 340 : 40;
    if (r.top < topSafe || r.bottom > innerHeight - botSafe)
      window.scrollBy({
        top: r.top - Math.max(topSafe, (innerHeight - botSafe) / 2 - 40),
        behavior: NS.reduceMotion() ? 'auto' : 'smooth',
      });
  }
}

Object.assign(ACT, {
  // "Grade": asks first when answers are blank, then grades
  finishTest() {
    const test = state.test;
    if (!test) return;
    const blank = test.answers.filter(a => !a.trim()).length;
    confirmBar(
      test.paper
        ? 'Grade these answers? Check that each one matches your paper first.'
        : `Grade now? ${formatClock(Math.max(0, test.dur - (Date.now() - test.start) / 1000))} is left on the clock.`,
      'Grade it',
      () => gradeTest(false)
    );
    void blank;
  },
  // the × in the corner: leave (asks first)
  leaveTest() {
    guardLeaving(() => go('test'));
  },
});

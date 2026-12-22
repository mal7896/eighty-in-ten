/* ===== app/print.js: printable tests, answer keys and worksheets in the real UIL layout =====
   #print-<test code> shows a test and its key; #ws-<trick>-<level>-<sheet> a 20-problem worksheet. Both are drawn
   as letter-size pages measured from real UIL sheets, then fitPaper() lays the problems into columns and shrinks
   the type a step at a time until every page fits. The browser's Print (or Save as PDF) prints them. */

// UIL layout on letter paper, measured from real UIL tests (2019–2026): 11pt Times New Roman Bold, problem numbers
// right-aligned at 0.63in (left column) and 4.68in (right column), answer lines ending at 4.07in and 8.17in,
// problems 1–33, 34 or 35 on the front and the rest on the back, and an answer key whose four columns mirror the
// test's columns. Positions below are in points from the page's top-left corner, as on the real sheet.
const PAGE_MARGINS = { top: 36, left: 18, right: 22, bottom: 30 };
// One problem as printed: its number, the prompt, and the answer line (at the end, or mid-prompt where the
// problem has a blank inside it).
function sheetProblemHtml(p) {
  const LB = '\u0001\\underline{\\phantom{0000}}\u0002';
  let h = p.p.h;
  let tail = true;
  if (h.includes(LB)) {
    const t = h.trimEnd();
    if (t.endsWith(LB)) h = t.slice(0, -LB.length);
    else {
      tail = false;
      h = h.split(LB).join('\u0001\\underline{\\phantom{00000000}}\u0002');
    }
  }
  const blank = tail
    ? `<span class="ub">${p.pre ? `<span>${escapeHtml(p.pre)}</span>` : ''}<i></i>${p.suffix ? `<span class="sx">${escapeHtml(p.suffix)}</span>` : ''}${p.form ? `<span class="sx">${escapeHtml(p.form)}</span>` : ''}</span>`
    : '';
  const plain = escapeHtml(`${p.est ? '*' : ''}(${p.n}) ${NS.plainProblem(p)}`);
  return `<div class="uq" data-txt="${plain}"><span class="un">${p.est ? '*' : ''}(${p.n})</span><div class="ut"><span class="up">${renderMath(h)}</span>${blank}</div></div>`;
}
// an absolutely placed line of the header: x and y are the real sheet's text positions in points
const placedLine = (x, y, cls, html, extra = '') =>
  `<div class="ua2 ${cls}" style="left:${(x - PAGE_MARGINS.left).toFixed(1)}pt;top:${(y - PAGE_MARGINS.top).toFixed(1)}pt;${extra}">${html}</div>`;
// the header of a UIL sheet: title, score boxes, contestant's number, directions. line2 names the test.
function sheetHeaderHtml(line2, n, full) {
  // k underscores: a blank to write on
  const us = k => '_'.repeat(k);
  return `<div class="uhd">
      ${placedLine(70.5, 39.8, 't14 ctr', 'Number Sense Practice Test', 'width:516pt')}
      ${placedLine(70.5, 56.2, 't14 ctr', line2, 'width:516pt')}
      ${placedLine(481, 76.3, 'a10', 'Final')}${placedLine(510.4, 76.3, 'a10', us(6))}${placedLine(553.4, 76.3, 'a10', us(6))}
      ${placedLine(479.5, 94.2, 'a10', '2nd')}${placedLine(511.3, 94.2, 'a10', us(6))}${placedLine(555.1, 94.2, 'a10', us(6))}
      ${placedLine(478.4, 112.2, 'a10', '1st')}${placedLine(509.5, 112.2, 'a10', us(6))}${placedLine(553.2, 112.2, 'a10', us(6))}
      ${placedLine(510.7, 126.6, 'a8b', 'Score')}${placedLine(557.3, 126.6, 'a8b', 'Initials')}
      ${placedLine(45, 94.3, 't10b', `Contestant’s Number ${us(11)}`)}
      ${placedLine(45, 125.5, 't10b', 'Read directions carefully<br>before beginning test')}
      ${placedLine(258.5, 125.5, 't10b ctr', 'DO NOT UNFOLD THIS SHEET<br>UNTIL TOLD TO BEGIN', 'width:146.7pt')}
      ${
        full
          ? placedLine(
              45,
              160.5,
              'udir',
              [
                '<b>Directions:</b>  Do not turn this page until the person conducting this test gives the signal to begin. This is a ten-minute test. There are',
                '80 problems. Solve accurately and quickly as many as you can in the order in which they appear. ALL PROBLEMS ARE TO BE',
                'SOLVED MENTALLY. Make no calculations with paper and pencil. Write only the answer in the space provided at the end of',
                'each problem. Problems marked with a ( * ) require approximate integral answers; any answer to a starred problem that is within',
                'five percent of the exact answer will be scored correct; all other problems require exact answers.',
              ]
                .map((t, k, a) => `<span class="${k < a.length - 1 ? 'jl' : 'jlast'}">${t}</span>`)
                .join(''),
              'width:530.5pt'
            )
          : placedLine(
              45,
              160.5,
              'udir',
              `<b>Directions:</b> Do not turn this page until the person conducting this test gives the signal to begin. This is a two-and-a-half-minute test. There are ${n} problems. Solve accurately and quickly as many as you can in the order in which they appear. ALL PROBLEMS ARE TO BE SOLVED MENTALLY. Make no calculations with paper and pencil. Write only the answer in the space provided at the end of each problem. Problems marked with a ( * ) require approximate integral answers; any answer to a starred problem that is within five percent of the exact answer will be scored correct; all other problems require exact answers.`,
              'width:530.5pt'
            )
      }
      ${placedLine(45, 229.6, 'a9b', 'The person conducting this contest should explain these directions to the contestants.')}
      ${placedLine(70.5, 250.6, 'a9b ctr', 'STOP -- WAIT FOR SIGNAL!', 'width:516pt')}
    </div>`;
}
// the answer key's header, as on the real key
function answerKeyHeaderHtml(line2) {
  return `<section class="upage ukey"><div class="ukh">
      ${placedLine(36, 39, 't11b', 'DO NOT DISTRIBUTE TO STUDENTS BEFORE OR DURING THE CONTEST')}
      ${placedLine(36, 64.1, 't12b', line2)}
      ${placedLine(36, 76.5, 't10b', '*number) x — y means an integer between x and y inclusive')}
      ${placedLine(36, 87.2, 't10b', `NOTE: If an answer is of the type like ${renderMath('\u0001\\tfrac23\u0002')} it cannot be written as a repeating decimal`)}
    </div><div class="ukcols"></div></section>`;
}
// The printable test for a test code: the test pages, then the answer key.
function viewPrint(code) {
  const spec = NS.readTestCode(code || '');
  // a printed test carries its own level, so any code prints, whatever level this browser is set to
  if (!spec) {
    main.innerHTML = `<button class="back" data-go="test">${ICONS.left} Tests</button><div class="empty" style="margin-top:16px">That test code didn’t work. Codes look like HF-7K2M.</div>`;
    return;
  }
  const probs = NS.buildTest(spec.lv, spec.seed, spec.cols, spec.diff);
  const full = spec.cols.length === 4;
  const dn = NS.DIFFS[NS.diffIdx(spec.diff)].name;
  const tc = NS.testCode(spec.lv, spec.cols, spec.seed, spec.diff);
  const lvShort = spec.lv === 'hs' ? 'HS' : 'MS';
  const what = testPhrase(spec.lv, spec.cols, spec.diff);
  const head = sheetHeaderHtml(
    `${lvShort} • ${full ? '' : `Problems ${COLUMN_RANGES[spec.cols[0]]} • `}${dn} • ${tc}`,
    probs.length,
    full
  );
  const pages = (full ? [0, 1] : [0]).map(
    i =>
      `<section class="upage up${i + 1}">${i === 0 ? head : ''}<div class="ucols"><div class="ucl"></div><div class="ucr"></div></div></section>`
  );
  const key = answerKeyHeaderHtml(`Number Sense Answer Key ${lvShort} • ${dn} • ${tc}`);
  main.innerHTML = `<div class="noprint"><button class="back" data-go="test">${ICONS.left} Tests</button>
      <header class="pagehead" style="margin-top:10px"><h1>Print a test</h1><p class="lede">${what[0].toUpperCase() + what.slice(1)}, laid out like a UIL test sheet on letter paper, with the answer key on the last page. Students can also take this test on the site with code <b class="mono">${tc}</b>. After a paper test, students can score it there too: enter the code on the Tests page and choose <i>Score a paper copy</i>.</p></header>
      <div class="row" style="margin-bottom:8px"><button class="btn" data-act="doPrint">Print</button><button class="btn ghost" data-act="printNew">A different test</button></div>
      <p class="faint small" id="printmsg">Print double-sided so it matches a real test sheet. The answer key is the last page, so you can keep it back. In the print window, open <b>More settings</b> and check that Margins is <b>Default</b>, Scale is <b>Default</b>, and <b>Headers and footers</b> is off. If the Print button does nothing, use your browser’s Print command (Ctrl+P, or ⌘P on a Mac).</p></div>
      <div class="paper" id="paper">${pages.join('')}${key}</div>`;
  state.printSpec = spec;
  state.printProbs = probs;
  state.printFull = full;
  fitPaper();
}
// A worksheet: 20 problems on one trick on a UIL sheet, exactly as a 20-problem test prints (1–10 warm-up,
// 11–20 at contest level), with the answer key on the second page. Route: ws-<trick>-<level>-<sheet>.
function viewWorksheet(arg) {
  const [id, lvArg, nArg] = String(arg || '').split('-');
  const t = NS.TRICKS[id];
  const lvls = ['ms', 'hs'].filter(x => NS.tricksFor(x).includes(id));
  if (!t || !lvls.length) {
    main.innerHTML = `<button class="back" data-go="tricks">${ICONS.left} All tricks</button><div class="empty" style="margin-top:16px">There is no trick with that name.</div>`;
    return;
  }
  const L = lvls.includes(lvArg) ? lvArg : lvls.includes(currentLevel()) ? currentLevel() : lvls[0];
  const sheet = Math.min(99, Math.max(1, parseInt(nArg, 10) || 1));
  const probs = NS.worksheetProblems(id, L, sheet);
  const title = NS.rich(t.title, true),
    lvShort = L === 'hs' ? 'HS' : 'MS';
  const head = sheetHeaderHtml(`${lvShort} • Worksheet: ${title} • Sheet ${sheet}`, probs.length, false);
  const key = answerKeyHeaderHtml(`Number Sense Answer Key ${lvShort} • Worksheet: ${title} • Sheet ${sheet}`);
  main.innerHTML = `<div class="noprint"><button class="back" data-go="t" data-arg="${id}">${ICONS.left} ${NS.rich(t.title)}</button>
      <header class="pagehead" style="margin-top:10px"><h1>Print a worksheet</h1><p class="lede">Twenty ${L === 'hs' ? 'high school' : 'middle school'} problems on ${NS.rich(t.title, true)}, laid out like a UIL test sheet on letter paper (warm-up first, contest level from problem 11), with the answer key on the second page.</p></header>
      <div class="row" style="margin-bottom:8px"><button class="btn" data-act="doPrint">Print</button>${sheet < 99 ? `<button class="btn ghost" data-go="ws" data-arg="${id}-${L}-${sheet + 1}">Another sheet</button>` : ''}${lvls.length > 1 ? `<button class="btn ghost" data-go="ws" data-arg="${id}-${L === 'hs' ? 'ms' : 'hs'}-${sheet}">${L === 'hs' ? 'Middle' : 'High'} school version</button>` : ''}</div>
      <p class="faint small">The answer key is the second page, so you can print page 1 alone. If the Print button does nothing, use your browser’s Print command (Ctrl+P, or ⌘P on a Mac).</p></div>
      <div class="paper" id="paper"><section class="upage up1">${head}<div class="ucols"><div class="ucl"></div><div class="ucr"></div></div></section>${key}</div>`;
  state.printSpec = null;
  state.printProbs = probs;
  state.printFull = false;
  fitPaper();
}
// Each word and each piece of math becomes its own box, so the answer blank can take whatever is left of the
// last line (as on the real sheet) and only drops to a new line when less than about half an inch is left.
function atomize(up) {
  const atoms = [];
  let last = null,
    glue = false;
  // pieces with no space between them stay together, as in normal text ("(" + math, math + ".")
  const push = (node, breakable) => {
    if (glue && last && !breakable) {
      last.appendChild(node);
    } else {
      const a = document.createElement('span');
      a.className = 'ua';
      a.appendChild(node);
      atoms.push(a);
      last = a;
    }
    glue = true;
  };
  [...up.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach(ch => {
        if (!ch) return;
        if (/^\s+$/.test(ch)) {
          if (last) last.appendChild(document.createTextNode(' '));
          glue = false;
        } else push(document.createTextNode(ch));
      });
      return;
    }
    if (n.classList && n.classList.contains('katex')) {
      // long math can wrap between its pieces, as KaTeX allows
      const bases = [...n.querySelectorAll(':scope > .katex-html > .base')];
      if (bases.length > 1) {
        bases.forEach((b, i) => {
          const k = document.createElement('span');
          k.className = 'katex';
          const h = document.createElement('span');
          h.className = 'katex-html';
          h.setAttribute('aria-hidden', 'true');
          h.appendChild(b);
          k.appendChild(h);
          push(k, i > 0);
        });
        return;
      }
    }
    push(n);
  });
  up.replaceWith(...atoms);
}
// Times draws some symbols KaTeX builds from pieces (≠) or places differently (′); use the plain glyphs
function printGlyphs(root) {
  $$('.katex .mrel', root).forEach(e => {
    if (e.querySelector(':scope > .mrel > .vbox .rlap') && /=$/.test(e.textContent)) {
      e.textContent = '≠';
    }
  });
  $$('.katex .mord', root).forEach(e => {
    if (/^[′″‴]$/.test(e.textContent)) e.classList.add('kp');
  });
}
// Fill the columns: the front gets 35, 34 or 33 problems (left column one more when odd, as on the real tests),
// the back is split where its two columns come out closest in height, and the key's columns follow the same split.
function fitPaper() {
  const paper = $('#paper');
  if (!paper) return;
  const probs = state.printProbs,
    full = state.printFull;
  const nodes = probs.map(p => {
    const el = document.createElement('div');
    el.innerHTML = sheetProblemHtml(p);
    return el.firstElementChild;
  });
  nodes.forEach(n => {
    atomize(n.querySelector('.up'));
    printGlyphs(n);
  });
  const keyNodes = probs.map(p => {
    const el = document.createElement('div');
    el.className = 'uk';
    el.dataset.txt = `${p.est ? '*' : ''}(${p.n}) ${p.est ? keyOrRange(p) : NS.keyText(p.a)}`;
    el.innerHTML = `<span class="un">${p.est ? '*' : ''}(${p.n})</span><span class="ukv">${keyOrRange(p).split('<span class="or"> or </span>').join(', ')}</span>`;
    printGlyphs(el);
    return el;
  });
  const pgs = $$('.upage', paper);
  const tests = pgs.filter(p => !p.classList.contains('ukey'));
  const cols = tests.map(p => [$('.ucl', p), $('.ucr', p)]);
  let cut = null;
  // puts the first `front` problems on the front page and the rest on the back
  const place = front => {
    if (!full) {
      cols[0][0].replaceChildren(...nodes.slice(0, 10));
      cols[0][1].replaceChildren(...nodes.slice(10));
      cut = [10, 20];
      return;
    }
    const l1 = Math.ceil(front / 2);
    cols[0][0].replaceChildren(...nodes.slice(0, l1));
    cols[0][1].replaceChildren(...nodes.slice(l1, front));
    // back: try every split and keep the one with the most even columns
    const back = nodes.slice(front);
    cols[1][0].replaceChildren(...back);
    const hs = back.map(n => n.getBoundingClientRect().height);
    let best = Math.ceil(back.length / 2),
      bestD = Infinity;
    for (let k = Math.floor(back.length / 2) - 4; k <= Math.ceil(back.length / 2) + 4; k++) {
      const a = hs.slice(0, k).reduce((x, y) => x + y, 0),
        b = hs.slice(k).reduce((x, y) => x + y, 0);
      const d = Math.max(a, b);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    }
    cols[1][0].replaceChildren(...back.slice(0, best));
    cols[1][1].replaceChildren(...back.slice(best));
    cut = [l1, front, front + best, probs.length];
  };
  // copying from the sheet gives each problem as one line of plain text
  if (!paper.dataset.copy) {
    paper.dataset.copy = 1;
    paper.addEventListener('copy', e => {
      const sel = getSelection();
      if (!sel.rangeCount) return;
      const r = sel.getRangeAt(0);
      const items = [...paper.querySelectorAll('.uq, .uk, .ua2')].filter(el => r.intersectsNode(el));
      if (!items.length || !e.clipboardData) return;
      e.preventDefault();
      e.clipboardData.setData(
        'text/plain',
        items.map(el => el.dataset.txt || el.innerText.replace(/\s+/g, ' ').trim()).join('\n')
      );
    });
  }
  // tries type sizes from largest to smallest until every page fits
  const fit = () => {
    paper.style.setProperty('--uk', 1);
    const set = (fs, g) =>
      pgs.forEach(pg => {
        pg.style.setProperty('--ufs', fs + 'pt');
        pg.style.setProperty('--ugap', g + 'em');
      });
    const tries = [];
    for (let fs = 11; fs >= 10 - 1e-9; fs -= 0.25)
      for (let g = 0.53; g >= 0.4 - 1e-9; g -= 0.03) tries.push([fs, +g.toFixed(2)]);
    for (let fs = 11; fs >= 9 - 1e-9; fs -= 0.25)
      for (let g = 0.37; g >= 0.2 - 1e-9; g -= 0.03) tries.push([fs, +g.toFixed(2)]);
    let done = false;
    for (const [fs, g] of tries) {
      set(fs, g);
      for (const front of full ? [35, 34, 33] : [20]) {
        place(front);
        if (tests.every(pageFits)) {
          done = true;
          break;
        }
      }
      if (done) break;
    }
    if (!done) {
      set(9, 0.2);
      place(33);
    }
    // the key mirrors the test's columns
    const bounds = full ? [0, ...cut] : [0, 10, 20];
    const kc = $('.ukcols', paper);
    kc.className = 'ukcols k' + (bounds.length - 1);
    kc.replaceChildren(
      ...bounds.slice(0, -1).map((a, i) => {
        const c = document.createElement('div');
        c.append(...keyNodes.slice(a, bounds[i + 1]));
        return c;
      })
    );
    paper.dataset.fit = `${pgs[0].style.getPropertyValue('--ufs')}/${pgs[0].style.getPropertyValue('--ugap')}/${cut.join(',')}`;
    scalePaper();
  };
  const want = ['700 11pt "Times New Roman"', '700 11pt Tinos', '400 11pt Tinos', '700 10pt Arial'];
  const ready = document.fonts
    ? Promise.all(want.map(f => document.fonts.load(f).catch(() => null))).then(() => document.fonts.ready)
    : Promise.resolve();
  ready.then(fit, fit);
}
// the problems end above the bottom margin, with a few pixels to spare for print rounding
function pageFits(pg) {
  const c = pg.querySelector('.ucols, .ukcols');
  if (!c) return true;
  const r = pg.getBoundingClientRect();
  const k = r.height / pg.offsetHeight;
  return c.getBoundingClientRect().bottom <= r.bottom - (parseFloat(getComputedStyle(pg).paddingBottom) + 8) * k;
}
NS._pageFits = pageFits;
// on screen, letter-size pages scale down to fit narrow windows
function scalePaper() {
  const paper = $('#paper');
  if (!paper) return;
  const avail = paper.clientWidth;
  const k = Math.min(1, (avail - 2) / 818);
  paper.style.setProperty('--uk', k);
}
window.addEventListener('resize', () => {
  if ($('#paper')) scalePaper();
});

Object.assign(ACT, {
  // test menu: print a new test with the chosen settings / the test with this code / another one like it
  printTest() {
    const level = currentLevel();
    const cols = state.testKind === 'full' ? [1, 2, 3, 4] : [state.testCol];
    go('print', NS.testCode(level, cols, NS.testSeed(), state.testDiff || 'contest'));
  },
  printCode(data) {
    const code = data.code || (state.test && state.test.code) || (state.teamCode && state.teamCode.code);
    if (code) guardLeaving(() => go('print', code));
  },
  printNew() {
    const sp = state.printSpec;
    if (sp) go('print', NS.testCode(sp.lv, sp.cols, NS.testSeed(), sp.diff));
  },
  // the Print button (the claude.ai page can't open the print dialog, so it says how instead)
  doPrint() {
    try {
      window.print();
    } catch (e) {
      /* blocked: the note below the button covers it */
    }
  },
});

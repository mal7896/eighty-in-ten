/* ===== generators/multiplication.js: multiplication shortcuts =====
   ×11, ×25 and friends, near 100, same front digits, squares ending in 5, consecutive squares … and
   convSteps(), the column-by-column method used for ×11, ×111 and FOIL. */
const PLACES = [
  'ones',
  'tens',
  'hundreds',
  'thousands',
  'ten-thousands',
  'hundred-thousands',
  'millions',
  'ten-millions',
];

/* column-by-column helper: generic digit convolution, used for ×11, ×111 and FOIL */
NS.convSteps = function (A, B, opts = {}) {
  // A, B: numbers. returns {steps, result}
  const a = String(A).split('').reverse().map(Number),
    b = String(B).split('').reverse().map(Number);
  const L = a.length + b.length - 1;
  let carry = 0;
  const out = [];
  const steps = [];
  for (let j = 0; j < L; j++) {
    const terms = [];
    let s = 0;
    for (let i = 0; i < a.length; i++) {
      const k = j - i;
      if (k >= 0 && k < b.length && b[k] !== 0) {
        s += a[i] * b[k];
        terms.push(opts.plus ? `${a[i]}` : `${a[i]}×${b[k]}`);
      }
    }
    const tot = s + carry;
    const d = tot % 10;
    const nc = Math.floor(tot / 10);
    let txt = `<b>${PLACES[j] || '10^' + j}:</b> ${terms.length ? terms.join(' + ') : '0'}`;
    if (carry) txt += ` + ${carry} carried`;
    if (terms.length > 1 || carry) txt += ` = ${tot}`;
    txt += ` → write ${NS.hl(d)}`;
    if (nc) txt += `, carry ${nc}`;
    steps.push(txt);
    out.push(d);
    carry = nc;
  }
  if (carry) {
    steps.push(`Bring down the last carry: ${NS.hl(carry)}`);
  }
  return { steps, result: A * B };
};

/* ---------- ×11 and ×111 ---------- */
// e.g. 11 × 310 = ______
NS.G({
  id: 'm11',
  trick: 'times11',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    let n,
      k = 11;
    if (level === 'ms') n = rng.chance(0.55) ? rng.int(23, 98) : rng.int(102, 989);
    else if (rng.chance(0.35)) {
      k = 111;
      n = rng.chance(0.5) ? rng.int(23, 98) : rng.int(102, 899);
    } else n = rng.chance(0.5) ? rng.int(102, 989) : rng.int(1203, 9876);
    const front = rng.chance(0.5);
    const p = front
      ? Prompt.cat(Prompt.n(k), ' × ', Prompt.n(n), ' =')
      : Prompt.cat(Prompt.n(n), ' × ', Prompt.n(k), ' =');
    const cs = NS.convSteps(n, k, { plus: true });
    const intro =
      k === 11
        ? 'Write the ones digit, then add each pair of neighbors, moving left.'
        : 'Same idea as ×11, but add digits three at a time.';
    return {
      p,
      a: Answer.num(n * k),
      steps: [intro, ...cs.steps, `Answer: ${NS.hl(NS.fmtn(n * k))}`],
      params: { n, k },
    };
  },
});

/* ---------- ×25, ×125, ×75, ÷25 (fractions of 100 and 1000) ---------- */
// e.g. 125 × 68 = ______
NS.G({
  id: 'm25',
  trick: 'friendly',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const kinds =
      level === 'ms' ? ['25', '25', '125', '75', '50', 'd25'] : ['25', '125', '75', 'd25', '375', '625', '875'];
    const kd = rng.pick(kinds);
    let n, m, p, a, steps;
    if (kd === 'd25') {
      n = rng.int(13, 499);
      if (n % 25 === 0) n++;
      p = Prompt.cat(Prompt.n(n), ' ÷ 25 =');
      a = Answer.num(frac(n, 25));
      steps = [
        'Dividing by 25 is the same as multiplying by 4 and dividing by 100.',
        `${n} × 4 = ${n * 4}`,
        `${n * 4} ÷ 100 = ${NS.hl(Prompt.dec(frac(n, 25)).h)}`,
      ];
      return { p, a, steps, params: { kd, n } };
    }
    const spec = {
      25: [25, 100, 4, 1],
      50: [50, 100, 2, 1],
      125: [125, 1000, 8, 1],
      75: [75, 100, 4, 3],
      375: [375, 1000, 8, 3],
      625: [625, 1000, 8, 5],
      875: [875, 1000, 8, 7],
    }[kd];
    const [mul, big, den, top] = spec;
    m = mul;
    if (den === 8) n = rng.chance(0.8) ? 8 * rng.int(3, 60) : 4 * rng.int(5, 60);
    else n = rng.chance(0.75) ? den * rng.int(4, 99) : rng.int(14, 250);
    if (n % 10 === 0) n += den;
    p = rng.chance(0.5)
      ? Prompt.cat(Prompt.n(n), ' × ', Prompt.n(m), ' =')
      : Prompt.cat(Prompt.n(m), ' × ', Prompt.n(n), ' =');
    const qv = frac(n * top, den);
    steps = [
      `${m} = ${top === 1 ? '' : top}${Prompt.frac(top === 1 ? 1 : '', den).h.replace('<span class="nu"></span>', '<span class="nu">1</span>')} of ${big}`.replace(
        /^(\d+) = ([^o]*)/,
        '$1 = $2'
      ),
      `${top === 1 ? `${n} ÷ ${den}` : `${n} × ${top} ÷ ${den}`} = ${Prompt.dec(qv).h}`,
      `${Prompt.dec(qv).h} × ${big} = ${NS.hl(NS.fmtn(n * m))}`,
    ];
    steps[0] = `${m} is ${top === 1 ? `1/${den}` : `${top}/${den}`} of ${big}, so divide by ${den}${top === 1 ? '' : `, times ${top},`} then tack on ${big === 100 ? 'two' : 'three'} zeros.`;
    return { p, a: Answer.num(n * m), steps, params: { kd, n } };
  },
});

/* ---------- numbers near 100 (and 1000) ---------- */
// e.g. 97 × 88 = ______
NS.G({
  id: 'near100',
  trick: 'near100',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const kinds = level === 'ms' ? ['under', 'under', 'over'] : ['under', 'over', 'mixed', 'k'];
    const kd = rng.pick(kinds);
    let B = 100,
      x,
      y;
    if (kd === 'under') {
      x = rng.int(86, 98);
      y = rng.int(86, 98);
    } else if (kd === 'over') {
      x = rng.int(101, 114);
      y = rng.int(101, 112);
    } else if (kd === 'mixed') {
      x = rng.int(101, 109);
      y = rng.int(89, 98);
    } else {
      B = 1000;
      x = rng.int(986, 998);
      y = rng.int(985, 999);
      if (rng.chance(0.4)) {
        x = rng.int(1002, 1013);
        y = rng.int(1002, 1015);
      }
    }
    const p = Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' =');
    const dx = x - B,
      dy = y - B,
      prod = dx * dy,
      res = x * y;
    const w = B === 100 ? 2 : 3;
    const sg = d => (d < 0 ? `${-d} under` : `${d} over`);
    let steps;
    if (kd === 'mixed') {
      steps = [
        `${x} is ${sg(dx)} ${B}, ${y} is ${sg(dy)}.`,
        `Cross: ${x} − ${-dy} = ${x + dy}, so start from ${x + dy} × ${B} = ${NS.fmtn((x + dy) * B)}.`,
        `Multiply the gaps: ${dx} × ${-dy} = ${-prod}. Subtract it: ${NS.fmtn((x + dy) * B)} − ${-prod} = ${NS.hl(NS.fmtn(res))}`,
      ];
    } else {
      const left = x + dy;
      const gp = Math.abs(prod);
      steps = [
        `${x} is ${sg(dx)} ${B}, ${y} is ${sg(dy)}.`,
        `Cross: ${x} ${dy < 0 ? '−' : '+'} ${Math.abs(dy)} = ${left}. That's the front.`,
        `Gaps multiplied: ${Math.abs(dx)} × ${Math.abs(dy)} = ${gp}. Write it with ${w} digits: ${String(gp).padStart(w, '0')}${String(gp).length > w ? ' (carry the extra into the front)' : ''}.`,
        `Answer: ${NS.hl(NS.fmtn(res))}`,
      ];
    }
    return { p, a: Answer.num(res), steps, params: { x, y } };
  },
});

/* ---------- squares ending in 5 ---------- */
// e.g. 25 × 25 = ______
NS.G({
  id: 'sq5',
  trick: 'square5',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const kd = level === 'ms' ? rng.pick(['2', '2', '2', 'dec']) : rng.pick(['2', '3', '3', 'dec']);
    let t, p, val, front, steps;
    if (kd === 'dec') {
      t = rng.int(1, level === 'ms' ? 9 : 14);
      const s = `${t}.5`;
      val = Frac.parseNum(s).pow(2);
      p = Prompt.cat(Prompt.pow(s, 2), ' =');
      front = t * (t + 1);
      steps = [
        `Ignore the decimal: ${t}5² → ${t} × ${t + 1} = ${front}, tack on 25 → ${front}25.`,
        `One decimal place squared is two places: ${NS.hl(Prompt.dec(val).h)}`,
      ];
      return { p, a: Answer.num(val), steps, params: { kd, t } };
    }
    t = kd === '2' ? rng.int(1, 9) : rng.int(10, level === 'hs' ? 19 : 12);
    const n = 10 * t + 5;
    val = n * n;
    front = t * (t + 1);
    p = rng.chance(0.8) ? Prompt.cat(Prompt.pow(n, 2), ' =') : Prompt.cat(Prompt.n(n), ' × ', Prompt.n(n), ' =');
    steps = [`Take the front, ${t}, times one more: ${t} × ${t + 1} = ${front}.`, `Tack on 25: ${NS.hl(NS.fmtn(val))}`];
    return { p, a: Answer.num(val), steps, params: { n } };
  },
});

/* ---------- same front, backs add to 10 (and the flip) ---------- */
// e.g. 27 × 23 = ______
NS.G({
  id: 'sameFront',
  trick: 'sameFront',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const flip = rng.chance(level === 'ms' ? 0.25 : 0.4);
    if (!flip) {
      const t = level === 'hs' && rng.chance(0.3) ? rng.int(10, 15) : rng.int(1, 9);
      let b = rng.int(1, 9);
      if (b === 5) b = rng.pick([1, 2, 3, 4, 6, 7, 8, 9]);
      const x = 10 * t + b,
        y = 10 * t + (10 - b);
      const p = Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' =');
      const f = t * (t + 1),
        bk = b * (10 - b);
      return {
        p,
        a: Answer.num(x * y),
        params: { x, y },
        steps: [
          `Fronts match (${t}) and the backs add to 10 (${b} + ${10 - b}).`,
          `Front × next number: ${t} × ${t + 1} = ${f}.`,
          `Backs multiplied, always two digits: ${b} × ${10 - b} = ${String(bk).padStart(2, '0')}.`,
          `Answer: ${NS.hl(NS.fmtn(x * y))}`,
        ],
      };
    }
    let a = rng.int(1, 9),
      c = 10 - a,
      b = rng.int(1, 9);
    if (a === c) {
      a = 3;
      c = 7;
    }
    const x = 10 * a + b,
      y = 10 * c + b;
    const p = Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' =');
    return {
      p,
      a: Answer.num(x * y),
      params: { x, y },
      steps: [
        `Backs match (${b}) and the fronts add to 10 (${a} + ${c}).`,
        `Fronts multiplied plus the back: ${a} × ${c} + ${b} = ${a * c + b}.`,
        `Back squared, two digits: ${b}² = ${String(b * b).padStart(2, '0')}.`,
        `Answer: ${NS.hl(NS.fmtn(x * y))}`,
      ],
    };
  },
});

/* ---------- two numbers ending in 5 ---------- */
// e.g. 55 × 15 = ______
NS.G({
  id: 'end5',
  trick: 'end5',
  col: { ms: 2, hs: 1 },
  eval: true,
  gen(rng, level) {
    let a = rng.int(1, 9),
      b = rng.int(1, 9);
    if (a === b) b = a === 9 ? 2 : a + 1 + rng.int(0, 8 - a);
    if (level === 'hs' && rng.chance(0.3)) a = rng.int(10, 13);
    const x = 10 * a + 5,
      y = 10 * b + 5;
    const even = (a + b) % 2 === 0;
    const front = a * b + Math.floor((a + b) / 2);
    return {
      p: Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' ='),
      a: Answer.num(x * y),
      params: { x, y },
      steps: [
        `Fronts: ${a} and ${b}. Their sum ${a + b} is ${even ? 'even, so the answer ends in 25' : 'odd, so the answer ends in 75'}.`,
        `Front part: ${a} × ${b} + half of ${a + b}${even ? '' : ' (round down)'} = ${a * b} + ${Math.floor((a + b) / 2)} = ${front}.`,
        `Answer: ${NS.hl(NS.fmtn(x * y))}`,
      ],
    };
  },
});

/* ---------- squares near 50 and near 100 ---------- */
// e.g. 48² = ______
NS.G({
  id: 'sq50',
  trick: 'squares50',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const near100 = rng.chance(level === 'ms' ? 0.35 : 0.45);
    if (!near100) {
      let k = rng.int(1, 9) * rng.sign();
      const n = 50 + k;
      const p = rng.chance(0.8)
        ? Prompt.cat(Prompt.pow(n, 2), ' =')
        : Prompt.cat(Prompt.n(n), ' × ', Prompt.n(n), ' =');
      return {
        p,
        a: Answer.num(n * n),
        params: { n },
        steps: [
          `${n} is ${Math.abs(k)} ${k > 0 ? 'above' : 'below'} 50.`,
          `Front: 25 ${k > 0 ? '+' : '−'} ${Math.abs(k)} = ${25 + k}.`,
          `Back: ${Math.abs(k)}² = ${String(k * k).padStart(2, '0')}.`,
          `Answer: ${NS.hl(NS.fmtn(n * n))}`,
        ],
      };
    }
    let k = rng.int(1, 9) * rng.sign();
    if (level === 'hs' && rng.chance(0.3)) k = rng.int(10, 13) * rng.sign();
    const n = 100 + k;
    const p = Prompt.cat(Prompt.pow(n, 2), ' =');
    const b2 = k * k;
    return {
      p,
      a: Answer.num(n * n),
      params: { n },
      steps: [
        `${n} is ${Math.abs(k)} ${k > 0 ? 'above' : 'below'} 100.`,
        `Front: ${n} ${k > 0 ? '+' : '−'} ${Math.abs(k)} = ${n + k}.`,
        `Back: ${Math.abs(k)}² = ${b2}, written as two digits${b2 >= 100 ? ' (carry the 1)' : `: ${String(b2).padStart(2, '0')}`}.`,
        `Answer: ${NS.hl(NS.fmtn(n * n))}`,
      ],
    };
  },
});

/* ---------- equally spaced around a middle ---------- */
// e.g. 18 × 32 = ______
NS.G({
  id: 'equi',
  trick: 'equidistant',
  col: { ms: 2, hs: 1 },
  eval: true,
  gen(rng, level) {
    if (level === 'hs' && rng.chance(0.2)) {
      // decimals
      const m = rng.int(3, 9),
        d = rng.int(1, 4);
      const x = `${m - 1}.${10 - d}`,
        y = `${m}.${d}`;
      const val = Frac.parseNum(x).mul(Frac.parseNum(y));
      return {
        p: Prompt.cat(Prompt.dec(x), ' × ', Prompt.dec(y), ' ='),
        a: Answer.num(val),
        params: { x, y },
        steps: [
          `Both are 0.${d} from ${m}.`,
          `${m}² − 0.${d}² = ${m * m} − ${Prompt.dec(frac(d * d, 100)).h} = ${NS.hl(Prompt.dec(val).h)}`,
        ],
      };
    }
    const mid = rng.pick(
      level === 'ms'
        ? [20, 30, 40, 50, 60, 70, 80, 25, 35, 45, 55, 65, 75, 85]
        : [25, 35, 45, 55, 65, 75, 85, 95, 30, 40, 60, 70, 80, 90, 105, 115]
    );
    let d = rng.int(1, 9);
    if (mid % 10 === 0 && d === 10) d = 9;
    const x = mid - d,
      y = mid + d;
    const p = rng.chance(0.5)
      ? Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' =')
      : Prompt.cat(Prompt.n(y), ' × ', Prompt.n(x), ' =');
    return {
      p,
      a: Answer.num(x * y),
      params: { x, y },
      steps: [
        `${x} and ${y} are both ${d} away from ${mid}.`,
        `So the product is ${mid}² − ${d}² = ${NS.fmtn(mid * mid)} − ${d * d}.`,
        `Answer: ${NS.hl(NS.fmtn(x * y))}`,
      ],
    };
  },
});

/* ---------- double and half ---------- */
// e.g. 28 × 14 = ______
NS.G({
  id: 'dbl',
  trick: 'doubleHalf',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const f = rng.pick([15, 15, 35, 45, 14, 16, 18, 12, 1.5]);
    let n = 2 * rng.int(11, level === 'ms' ? 49 : 249);
    if (n % 10 === 0) n += 2;
    let p, val;
    if (f === 1.5) {
      p = Prompt.cat(Prompt.dec('1.5'), ' × ', Prompt.n(n), ' =');
      val = frac(3 * n, 2);
      return {
        p,
        a: Answer.num(val),
        params: { f, n },
        steps: [`Double 1.5 to get 3; halve ${n} to get ${n / 2}.`, `3 × ${n / 2} = ${NS.hl(NS.fmtn((3 * n) / 2))}`],
      };
    }
    val = f * n;
    p = rng.chance(0.5)
      ? Prompt.cat(Prompt.n(f), ' × ', Prompt.n(n), ' =')
      : Prompt.cat(Prompt.n(n), ' × ', Prompt.n(f), ' =');
    if (f % 2 === 1)
      return {
        p,
        a: Answer.num(val),
        params: { f, n },
        steps: [`Double ${f} → ${2 * f}. Halve ${n} → ${n / 2}.`, `${2 * f} × ${n / 2} = ${NS.hl(NS.fmtn(val))}`],
      };
    return {
      p,
      a: Answer.num(val),
      params: { f, n },
      steps: [`Halve ${f} → ${f / 2}. Double ${n} → ${2 * n}.`, `${f / 2} × ${2 * n} = ${NS.hl(NS.fmtn(val))}`],
    };
  },
});

/* ---------- general cross-multiplying (LIOF) ---------- */
// e.g. 72 × 77 = ______
NS.G({
  id: 'foil',
  trick: 'foil',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    let x = rng.int(21, 98),
      y = rng.int(21, 98);
    if (level === 'hs' && rng.chance(0.45)) x = rng.int(112, 789);
    if (level === 'ms' && rng.chance(0.2)) x = rng.int(102, 489);
    if (x % 10 === 0) x++;
    if (y % 10 === 0) y += 3;
    const cs = NS.convSteps(x, y);
    return {
      p: Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' ='),
      a: Answer.num(x * y),
      params: { x, y },
      steps: [
        'Work right to left, one column at a time. Each column adds the cross products that land there.',
        ...cs.steps,
        `Answer: ${NS.hl(NS.fmtn(x * y))}`,
      ],
    };
  },
});

/* ---------- reverses: ab × ba ---------- */
// e.g. 51 × 15 = ______
NS.G({
  id: 'rev',
  trick: 'reverses',
  col: { ms: 2, hs: 1 },
  eval: true,
  gen(rng) {
    let a = rng.int(1, 9),
      b = rng.int(1, 9);
    if (a === b) b = (a % 9) + 1;
    const x = 10 * a + b,
      y = 10 * b + a;
    const ab = a * b,
      sq = a * a + b * b;
    const o = ab % 10,
      c1 = Math.floor(ab / 10);
    const t = sq + c1,
      tw = t % 10,
      c2 = Math.floor(t / 10);
    const h = ab + c2;
    return {
      p: Prompt.cat(Prompt.n(x), ' × ', Prompt.n(y), ' ='),
      a: Answer.num(x * y),
      params: { x, y },
      steps: [
        `Pattern for reverses: ones = ${a}×${b}, tens = ${a}² + ${b}², hundreds = ${a}×${b}.`,
        `<b>ones:</b> ${a}×${b} = ${ab} → write ${NS.hl(o)}${c1 ? `, carry ${c1}` : ''}`,
        `<b>tens:</b> ${a * a} + ${b * b}${c1 ? ` + ${c1} carried` : ''} = ${t} → write ${NS.hl(tw)}${c2 ? `, carry ${c2}` : ''}`,
        `<b>hundreds:</b> ${ab}${c2 ? ` + ${c2} carried` : ''} = ${h} → write ${NS.hl(h)}`,
        `Answer: ${NS.hl(NS.fmtn(x * y))}`,
      ],
    };
  },
});

/* ---------- ×101 and ×1001 ---------- */
// e.g. 871 × 101 = ______
NS.G({
  id: 'm101',
  trick: 'times101',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const kd = rng.pick(level === 'ms' ? ['101a', '101b', '1001'] : ['101b', '1001', '101c', '10101']);
    let n, k;
    if (kd === '101a') {
      n = rng.int(12, 99);
      k = 101;
    } else if (kd === '101b') {
      n = rng.int(102, 989);
      k = 101;
    } else if (kd === '101c') {
      n = rng.int(1012, 9876);
      k = 101;
    } else if (kd === '1001') {
      n = rng.int(102, 989);
      k = 1001;
    } else {
      n = rng.int(12, 99);
      k = 10101;
    }
    const v = n * k;
    const z = String(k).length - 1;
    const steps =
      k === 101 && n < 100
        ? [`A two-digit number times 101 just repeats: ${n}${n}.`, `Answer: ${NS.hl(NS.fmtn(v))}`]
        : k === 10101
          ? [`A two-digit number times 10101 repeats three times.`, `Answer: ${NS.hl(NS.fmtn(v))}`]
          : k === 1001
            ? [`A three-digit number times 1001 repeats: ${n}${n}.`, `Answer: ${NS.hl(NS.fmtn(v))}`]
            : [
                `${k} = ${k - 1} + 1, so this is ${n} × ${k - 1} plus ${n}.`,
                `${NS.fmtn(n * (k - 1))} + ${n} = ${NS.hl(NS.fmtn(v))}`,
              ];
    void z;
    return {
      p: rng.chance(0.5)
        ? Prompt.cat(Prompt.n(n), ' × ', Prompt.n(k), ' =')
        : Prompt.cat(Prompt.n(k), ' × ', Prompt.n(n), ' ='),
      a: Answer.num(v),
      params: { n, k },
      steps,
    };
  },
});

/* ---------- special numbers 1001 = 7·11·13, 111 = 3·37, 10101 = 3·7·13·37 ---------- */
// e.g. 77 × 104 = ______
NS.G({
  id: 'special',
  trick: 'special',
  col: { ms: 2, hs: 2 },
  eval: true,
  gen(rng, level) {
    const opts =
      level === 'ms'
        ? [
            ['143', 143, 7, 1001],
            ['77', 77, 13, 1001],
            ['91', 91, 11, 1001],
            ['37', 37, 3, 111],
          ]
        : [
            ['143', 143, 7, 1001],
            ['77', 77, 13, 1001],
            ['91', 91, 11, 1001],
            ['37', 37, 3, 111],
            ['3367', 3367, 3, 10101],
            ['1443', 1443, 7, 10101],
            ['429', 429, 7, 3003],
            ['259', 259, 3, 777],
          ];
    const [, n, f, prod] = rng.pick(opts);
    const k = rng.int(2, 9);
    const m = f * k;
    const v = n * m;
    const steps = [
      `Spot it: ${n} × ${f} = ${NS.fmtn(prod)}.`,
      `${m} = ${f} × ${k}, so ${n} × ${m} = ${NS.fmtn(prod)} × ${k}.`,
      `Answer: ${NS.hl(NS.fmtn(v))}`,
    ];
    return {
      p: rng.chance(0.5)
        ? Prompt.cat(Prompt.n(n), ' × ', Prompt.n(m), ' =')
        : Prompt.cat(Prompt.n(m), ' × ', Prompt.n(n), ' ='),
      a: Answer.num(v),
      params: { n, m: m },
      steps,
    };
  },
});

/* ---------- distributive: pull out the common factor ---------- */
// e.g. 24² + 24 = ______
NS.G({
  id: 'distrib',
  trick: 'distrib',
  col: { ms: 1, hs: 1 },
  eval: true,
  gen(rng, level) {
    const kd = rng.pick(level === 'ms' ? ['sum100', 'diff', 'nn1', 'sum100'] : ['sum100', 'diff', 'nn1', 'scaled']);
    if (kd === 'sum100') {
      const a = rng.int(12, 89);
      const b = rng.int(11, 89);
      const c = (rng.chance(0.7) ? 100 : 10 * rng.int(2, 9)) - b;
      if (c <= 0) return this.gen(rng, level);
      const p = rng.chance(0.5)
        ? Prompt.cat(Prompt.n(a), ' × ', Prompt.n(b), ' + ', Prompt.n(a), ' × ', Prompt.n(c), ' =')
        : Prompt.cat(Prompt.n(a), ' × ', Prompt.n(b), ' + ', Prompt.n(c), ' × ', Prompt.n(a), ' =');
      return {
        p,
        a: Answer.num(a * (b + c)),
        params: { kd, a, b, c },
        steps: [
          `Both terms have ${a}. Pull it out: ${a} × (${b} + ${c}).`,
          `${a} × ${b + c} = ${NS.hl(NS.fmtn(a * (b + c)))}`,
        ],
      };
    }
    if (kd === 'diff') {
      const a = rng.int(12, 79);
      const c = rng.int(11, 69);
      const b = c + rng.pick([10, 20, 100, 50]);
      return {
        p: Prompt.cat(Prompt.n(a), ' × ', Prompt.n(b), ' − ', Prompt.n(a), ' × ', Prompt.n(c), ' ='),
        a: Answer.num(a * (b - c)),
        params: { kd, a, b, c },
        steps: [`Pull out the ${a}: ${a} × (${b} − ${c}) = ${a} × ${b - c}.`, `Answer: ${NS.hl(NS.fmtn(a * (b - c)))}`],
      };
    }
    if (kd === 'nn1') {
      const n = rng.int(13, level === 'ms' ? 59 : 99);
      return {
        p: Prompt.cat(Prompt.pow(n, 2), ' + ', Prompt.n(n), ' ='),
        a: Answer.num(n * n + n),
        params: { kd, n },
        steps: [`${n}² + ${n} = ${n} × (${n} + 1) = ${n} × ${n + 1}.`, `Answer: ${NS.hl(NS.fmtn(n * (n + 1)))}`],
      };
    }
    // scaled: 48 × 11 + 44 × 12  →  11 × (48 + 4×12)
    const g = rng.pick([11, 12, 13, 15, 25]);
    const t = rng.pick([2, 3, 4]);
    const a = rng.int(12, 49),
      b = rng.int(11, 39);
    // a×(g) + (t·g)×b ... show as a × g + (g·t) × b
    const v = a * g + g * t * b;
    return {
      p: Prompt.cat(Prompt.n(a), ' × ', Prompt.n(g), ' + ', Prompt.n(g * t), ' × ', Prompt.n(b), ' ='),
      a: Answer.num(v),
      params: { kd, a, g, t, b },
      steps: [
        `${g * t} = ${g} × ${t}, so ${g} is in both terms.`,
        `${g} × (${a} + ${t} × ${b}) = ${g} × ${a + t * b}`,
        `Answer: ${NS.hl(NS.fmtn(v))}`,
      ],
    };
  },
});

/* ---------- a × a/b ---------- */
// e.g. 27 × 27/26 = ______ (mixed number)
NS.G({
  id: 'aab',
  trick: 'aab',
  col: { ms: 3, hs: 2 },
  eval: true,
  gen(rng, level) {
    let a, b, d;
    do {
      a = rng.int(7, level === 'ms' ? 25 : 40);
      d = rng.int(1, 4) * rng.sign();
      b = a + d;
    } while (b < 3 || d * d >= b || M_gcdA(a, b) !== 1);
    const v = frac(a * a, b);
    const whole = 2 * a - b;
    return {
      p: Prompt.cat(Prompt.n(a), ' × ', Prompt.frac(a, b), ' ='),
      a: Answer.num(v, 'mixed'),
      form: '(mixed number)',
      params: { a, b },
      steps: [
        `${b} is ${Math.abs(d)} ${d > 0 ? 'more' : 'less'} than ${a}.`,
        `Whole part: ${a} ${d > 0 ? '−' : '+'} ${Math.abs(d)} = ${whole}.`,
        `Fraction: (gap)² over ${b} = ${d * d}/${b}.`,
        `Answer: ${NS.hl(Prompt.Qf(v).h)}`,
      ],
    };
  },
});
// gcd (kept as its own function for the mixed-number generator below)
function M_gcdA(a, b) {
  return Maths.gcd(a, b);
}

/* ---------- multiplying mixed numbers ---------- */
// e.g. 7 1/3 × 7 2/3 = ______ (mixed number)
NS.G({
  id: 'mixmul',
  trick: 'mixedMult',
  col: { ms: 2, hs: 2 },
  eval: true,
  gen(rng, level) {
    if (rng.chance(0.6)) {
      // same whole, fractions add to 1
      const n = rng.int(2, level === 'ms' ? 12 : 20);
      const c = rng.pick([3, 4, 5, 7, 8, 9, 6]);
      let a = rng.int(1, c - 1);
      while (Maths.gcd(a, c) !== 1 || Maths.gcd(c - a, c) !== 1) a = rng.int(1, c - 1);
      const v = frac(n * c + a, c).mul(frac(n * c + (c - a), c));
      return {
        p: Prompt.cat(Prompt.mixed(n, a, c), ' × ', Prompt.mixed(n, c - a, c), ' ='),
        a: Answer.num(v, 'mixed'),
        form: '(mixed number)',
        params: { n, a, c },
        steps: [
          `Same whole number (${n}) and the fractions add to 1.`,
          `Whole: ${n} × ${n + 1} = ${n * (n + 1)}.`,
          `Fraction: ${a}/${c} × ${c - a}/${c} = ${Prompt.Qi(frac(a * (c - a), c * c)).h}.`,
          `Answer: ${NS.hl(Prompt.Qf(v).h)}`,
        ],
      };
    }
    // same fraction 1/k, wholes divisible by k
    const k = rng.pick([2, 3, 4, 5, 6, 8]);
    const x = k * rng.int(1, 4),
      y = k * rng.int(2, 6);
    const v = frac(x * k + 1, k).mul(frac(y * k + 1, k));
    return {
      p: Prompt.cat(Prompt.mixed(x, 1, k), ' × ', Prompt.mixed(y, 1, k), ' ='),
      a: Answer.num(v, 'mixed'),
      form: '(mixed number)',
      params: { x, y, k },
      steps: [
        `FOIL it: ${x}×${y} + (${x} + ${y}) × 1/${k} + 1/${k}×1/${k}.`,
        `${x * y} + ${(x + y) / k} + 1/${k * k}`,
        `Answer: ${NS.hl(Prompt.Qf(v).h)}`,
      ],
    };
  },
});

/* ---------- sum of squares special case: 72² + 13² = (7² + 2²)·101 ---------- */
// e.g. 32² + 84² = ______
NS.G({
  id: 'sumsq101',
  trick: 'sumsq101',
  col: { ms: 3, hs: 2 },
  eval: true,
  gen(rng) {
    let a, b;
    do {
      a = rng.int(2, 9);
      b = rng.int(2, 9);
    } while (a === 10 - a && b - 1 === a);
    const x = 10 * a + b,
      y = 10 * (b - 1) + (10 - a);
    const v = x * x + y * y;
    const sw = rng.chance(0.4);
    return {
      p: sw
        ? Prompt.cat(Prompt.pow(y, 2), ' + ', Prompt.pow(x, 2), ' =')
        : Prompt.cat(Prompt.pow(x, 2), ' + ', Prompt.pow(y, 2), ' ='),
      a: Answer.num(v),
      params: { x, y },
      steps: [
        `Check the pattern on ${x} and ${y}: ${b} is one more than ${b - 1}, and ${a} + ${10 - a} = 10.`,
        `So the answer is (${a}² + ${b}²) × 101 = ${a * a + b * b} × 101.`,
        `Answer: ${NS.hl(NS.fmtn(v))}`,
      ],
    };
  },
});

/* ---------- difference of squares ---------- */
// e.g. 41² − 39² = ______
NS.G({
  id: 'diffsq',
  trick: 'diffsq',
  col: { ms: 2, hs: 1 },
  eval: true,
  gen(rng, level) {
    let x, y;
    if (rng.chance(0.5)) {
      x = rng.int(51, 89);
      y = (rng.chance(0.6) ? 100 : 10 * rng.int(8, 15)) - x;
      if (y <= 1 || y === x) {
        x = 63;
        y = 37;
      }
    } else {
      x = rng.int(25, level === 'ms' ? 80 : 150);
      y = x - rng.int(1, 6);
    }
    if (rng.chance(0.25)) [x, y] = [y, x];
    const v = x * x - y * y;
    return {
      p: Prompt.cat(Prompt.pow(x, 2), ' − ', Prompt.pow(y, 2), ' ='),
      a: Answer.num(v),
      params: { x, y },
      steps: [
        `Use ${NS.m('a^2 - b^2 = (a-b)(a+b)')}.`,
        `(${x} − ${y}) × (${x} + ${y}) = ${x - y} × ${x + y}`,
        `Answer: ${NS.hl(NS.fmtn(v))}`,
      ],
    };
  },
});

/* ---------- consecutive squares ---------- */
// e.g. 54² + 55² = ______
NS.G({
  id: 'consq',
  trick: 'consq',
  col: { ms: 2, hs: 2 },
  eval: true,
  gen(rng, level) {
    const n = rng.pick(
      level === 'ms'
        ? [15, 25, 35, 45, 55, 65, 75, 10, 20, 30, 40, 50, 60, 70, 14, 24, 34, 44, 54, 64, 74]
        : [15, 25, 35, 45, 55, 65, 75, 85, 95, 20, 30, 40, 50, 60, 70, 80, 90, 24, 34, 44, 54, 64, 74, 84]
    );
    const down = n % 10 === 4;
    const lo = down ? n : n,
      hi = n + 1;
    const p = Prompt.cat(Prompt.pow(lo, 2), ' + ', Prompt.pow(hi, 2), ' =');
    const v = lo * lo + hi * hi;
    const anchor = lo % 5 === 0 ? lo : hi;
    const steps =
      anchor === lo
        ? [
            `${hi}² = ${lo}² + 2·${lo} + 1, so the sum is 2·${lo}² + 2·${lo} + 1.`,
            `2 × ${NS.fmtn(lo * lo)} + ${2 * lo} + 1`,
            `Answer: ${NS.hl(NS.fmtn(v))}`,
          ]
        : [
            `${lo}² = ${hi}² − 2·${hi} + 1, so the sum is 2·${hi}² − 2·${hi} + 1.`,
            `2 × ${NS.fmtn(hi * hi)} − ${2 * hi} + 1`,
            `Answer: ${NS.hl(NS.fmtn(v))}`,
          ];
    return { p, a: Answer.num(v), params: { lo, hi }, steps };
  },
});

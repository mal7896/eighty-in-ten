/* ===== generators/hs-columns-3-4.js: problem types drawn from recent UIL and TMSCA high school tests, columns 3 and 4, and estimates ===== */
(function () {
  // The building blocks from core.js, under readable names:
  //   Prompt   builds a problem's prompt: Prompt.cat(…) joins text and math, Prompt.L(latex) is math,
  //            Prompt.Qf(v) a value as a mixed number, Prompt.Qi(v) as an improper fraction
  //   Answer   answer specs: Answer.num(value, form?) for numbers, Answer.est for starred estimates, Answer.text
  //   Frac     the exact-fraction class (BigInt); frac(n, d) makes one
  //   Maths    integer helpers: gcd, lcm, isPrime, factor, divisors, C(n, k), P(n, k) …
  //   defineGenerator registers a problem type (see registry.js)
  const { H: Prompt, M: Maths, ans: Answer, q: frac, Q: Frac, G: defineGenerator } = NS;
  const highlight = NS.hl,
    formatNum = NS.fmtn,
    math = NS.m;
  // n written in base b (digits above 9 as A–F)
  const toB = (n, b) => n.toString(b).toUpperCase();
  // n choose 2
  const Cn2 = n => (n >= 2 ? (n * (n - 1)) / 2 : 0);
  // a value as LaTeX: an integer, or a fraction with the sign in front
  const fracL = v => {
    v = Frac.from(v);
    if (v.isInt()) return String(v.n);
    const neg = v.n < 0n;
    return `${neg ? '-' : ''}\\tfrac{${neg ? -v.n : v.n}}{${v.d}}`;
  };

  /* ---------- cubes of numbers just past a hundred ---------- */
  // e.g. 201³ = ______
  defineGenerator({
    id: 'cubeNear',
    trick: 'cubeBinomial',
    col: { ms: 4, hs: 4 },
    w: 0.5,
    eval: true,
    gen(rng) {
      const a = rng.int(1, 5),
        b = rng.int(1, a >= 4 ? 3 : 5) * (rng.chance(0.15) ? -1 : 1);
      const n = 100 * a + b;
      const parts = [a ** 3, 3 * a * a * b, 3 * a * b * b, b ** 3];
      const v = n ** 3;
      return {
        p: Prompt.cat(Prompt.pow(n, 3), ' ='),
        a: Answer.num(v),
        params: { n },
        steps: [
          `${math(`(a+b)^3 = a^3 + 3a^2b + 3ab^2 + b^3`)} with ${math(`a = ${a}00`)} and ${math(`b = ${b}`)}.`,
          `Each piece fills two places: ${parts.join(' | ')}.`,
          `${a ** 3}·10⁶ ${b < 0 ? '−' : '+'} ${Math.abs(parts[1])}·10⁴ + ${parts[2]}·10² ${b < 0 ? '−' : '+'} ${Math.abs(parts[3])} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- bⁿ − k written in base b ---------- */
  // e.g. 8² − 4 = ______ base 8
  defineGenerator({
    id: 'baseNear',
    trick: 'bases',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const b = rng.int(3, 9),
        n = rng.int(2, 4);
      const k = rng.int(1, Math.min(b * b - 1, 40));
      const v = b ** n - k;
      const s = toB(v, b),
        ks = toB(k, b);
      return {
        p: Prompt.cat(Prompt.pow(b, n), ' − ', Prompt.n(k), ' ='),
        suffix: `base ${b}`,
        a: Answer.text(s, 'base'),
        params: { b, n, k },
        steps: [
          `${b}^${n} in base ${b} is 1 followed by ${n} zeros: ${'1' + '0'.repeat(n)}. And ${k} in base ${b} is ${ks}.`,
          `${'1' + '0'.repeat(n)} − ${ks} in base ${b}: borrowing turns zeros into ${b - 1}s. Answer: ${highlight(s)}`,
        ],
      };
    },
  });

  /* ---------- how many 3-digit numbers have digit sum s ---------- */
  NS.digitSumCount = s => {
    const N = t =>
      t < 1 || t > 27 ? 0 : t <= 9 ? (t * (t + 1)) / 2 : t <= 18 ? Cn2(t + 1) - Cn2(t - 8) - 2 * Cn2(t - 9) : N(28 - t);
    return N(s);
  };
  // Counting numbers by digit sum. e.g. The sum of the digits of a 3-digit number is 22. How many such numbers exist? ______
  defineGenerator({
    id: 'digitSum',
    trick: 'digitSumCount',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const s = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
      const v = NS.digitSumCount(s);
      const steps =
        s <= 9
          ? [
              `Up to 9 there's no carrying to worry about: the count is ${math('\\tfrac{s(s+1)}{2}')}.`,
              `${s} × ${s + 1} ÷ 2 = ${highlight(v)}`,
            ]
          : s <= 18
            ? [
                `Start with ${math('\\tfrac{s(s+1)}{2}')} = ${Cn2(s + 1)}, then remove the ways a digit would have to be 10 or more: ${Cn2(s - 8)} for the first digit and ${Cn2(s - 9)} each for the other two.`,
                `${Cn2(s + 1)} − ${Cn2(s - 8)} − ${2 * Cn2(s - 9)} = ${highlight(v)}`,
              ]
            : [
                `Swap each of the last two digits for 9 minus itself, and the first digit for 10 minus itself. The digit sum becomes 28 − ${s} = ${28 - s}, so the count is the same as for sum ${28 - s}.`,
                `${28 - s} × ${29 - s} ÷ 2 = ${highlight(v)}`,
              ];
      return {
        p: Prompt.cat(`The sum of the digits of a 3-digit number is ${s}. How many such numbers exist?`),
        a: Answer.num(v),
        params: { s },
        steps,
      };
    },
  });

  /* ---------- reflecting a point ---------- */
  // e.g. The point (7, −3) is reflected across the line y = x + 6 to the point (h, k). Find k − h …
  defineGenerator({
    id: 'reflect',
    trick: 'reflections',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const x = rng.int(-9, 9),
        y = rng.int(-9, 9);
      const c = rng.int(1, 26) * rng.sign();
      const kinds =
        level === 'ms'
          ? ['yx', 'xaxis', 'yaxis', 'origin', 'yk']
          : ['yx', 'ynx', 'yk', 'xk', 'yxc', 'yxc', 'ynxc', 'ynxc', 'origin'];
      const kd = rng.pick(kinds);
      let h, k, line, rule;
      if (kd === 'yx') {
        [h, k] = [y, x];
        line = 'the line y = x';
        rule = 'Swap the coordinates.';
      } else if (kd === 'ynx') {
        [h, k] = [-y, -x];
        line = 'the line y = −x';
        rule = 'Swap the coordinates and change both signs.';
      } else if (kd === 'xaxis') {
        [h, k] = [x, -y];
        line = 'the x-axis';
        rule = 'Change the sign of y.';
      } else if (kd === 'yaxis') {
        [h, k] = [-x, y];
        line = 'the y-axis';
        rule = 'Change the sign of x.';
      } else if (kd === 'origin') {
        [h, k] = [-x, -y];
        line = 'the origin';
        rule = 'Change both signs.';
      } else if (kd === 'yk') {
        const kk = rng.int(-8, 8);
        [h, k] = [x, 2 * kk - y];
        line = `the line y = ${kk}`;
        rule = `x stays. y goes the same distance past ${kk}: 2(${kk}) − (${y}) = ${2 * kk - y}.`;
      } else if (kd === 'xk') {
        const kk = rng.int(-8, 8);
        [h, k] = [2 * kk - x, y];
        line = `the line x = ${kk}`;
        rule = `y stays. x goes the same distance past ${kk}: 2(${kk}) − (${x}) = ${2 * kk - x}.`;
      } else if (kd === 'yxc') {
        [h, k] = [y - c, x + c];
        line = `the line y = x ${c < 0 ? '−' : '+'} ${Math.abs(c)}`;
        rule = `Across ${math('y = x + c')}, the point ${math('(a, b)')} goes to ${math('(b - c, a + c)')}: (${y} − (${c}), ${x} + (${c})).`;
      } else {
        [h, k] = [c - y, c - x];
        line = `the line y = −x ${c < 0 ? '−' : '+'} ${Math.abs(c)}`;
        rule = `Across ${math('y = -x + c')}, the point ${math('(a, b)')} goes to ${math('(c - b, c - a)')}: (${c} − (${y}), ${c} − (${x})).`;
      }
      const ask = rng.pick(['h + k', 'h − k', 'k − h']);
      const v = ask === 'h + k' ? h + k : ask === 'h − k' ? h - k : k - h;
      return {
        p: Prompt.cat(
          `The point (${x}, ${y}) is reflected across ${line} to the point `,
          Prompt.L('(h, k)'),
          '. Find ',
          Prompt.L(ask.replace('−', '-')),
          '.'
        ),
        a: Answer.num(v),
        params: { kd, x, y, c, line, ask, h, k },
        steps: [
          rule,
          `${math('(h, k)')} = (${h}, ${k}), so ${math(ask.replace('−', '-'))} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- sums of Fibonacci-like sequences ---------- */
  const fibSeq = (a, b, n) => {
    const t = [a, b];
    while (t.length < n) t.push(t[t.length - 1] + t[t.length - 2]);
    return t;
  };
  // Fibonacci-like sums. e.g. 6 + 2 + 8 + 10 + 18 + 28 + 46 + 74 + 120 + 194 = ______
  defineGenerator({
    id: 'fibSum',
    trick: 'fibonacciSums',
    col: { ms: 4, hs: 3 },
    w: 1.4,
    series: true,
    gen(rng, level, difficulty = 1) {
      const a = rng.int(1, difficulty >= 2 ? 25 : 9),
        b = rng.int(1, difficulty >= 2 ? 25 : 9);
      const kd = rng.pick(['ten', 'ten', 'n', 'find7']);
      if (kd === 'ten') {
        const t = fibSeq(a, b, 10);
        const v = t.reduce((x, y) => x + y);
        return {
          p: Prompt.cat(t.join(' + '), ' ='),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `Each term is the sum of the two before it, and there are 10 terms. The sum of 10 such terms is 11 times the 7th term.`,
            `11 × ${t[6]} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'n') {
        const n = rng.int(7, 12);
        const t = fibSeq(a, b, n + 2);
        const v = t.slice(0, n).reduce((x, y) => x + y);
        return {
          p: Prompt.cat(`${t.slice(0, 5).join(' + ')} + … + ${t[n - 1]} =`),
          a: Answer.num(v),
          params: { kd, a, b, n },
          steps: [
            `In a Fibonacci-like sequence, the sum of the first n terms is the term two places later minus the 2nd term.`,
            `The terms continue ${t.slice(n - 2, n + 2).join(', ')}. The term after ${t[n - 1]} is ${t[n]}, then ${t[n + 1]}. ${t[n + 1]} − ${b} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const t = fibSeq(a, b, 10);
      const S = t.reduce((x, y) => x + y);
      return {
        p: Prompt.cat(
          'The sum of the first 10 terms of ',
          Prompt.L('a, b, a + b, a + 2b, 2a + 3b, \\ldots'),
          ` is ${formatNum(S)}. The 7th term is`
        ),
        a: Answer.num(t[6]),
        params: { kd, a, b },
        steps: [
          `The sum of the first ten terms is always 11 times the 7th term.`,
          `${formatNum(S)} ÷ 11 = ${highlight(t[6])}`,
        ],
      };
    },
  });

  /* ---------- simplifying radicals ---------- */
  const SQF = [2, 3, 5, 6, 7, 10, 11];
  // Simplifying square roots. e.g. (45)^0.5 = a√b in simplest form. b = ______
  defineGenerator({
    id: 'radicals',
    trick: 'radicals',
    col: { ms: 4, hs: 3 },
    w: 0.5,
    gen(rng) {
      const kd = rng.pick(['sum', 'sum', 'simpA', 'simpB', 'pow']);
      const s = rng.pick(SQF);
      if (kd === 'sum') {
        let k1 = rng.int(2, 12),
          k2 = rng.int(1, 9);
        const minus = rng.chance(0.5) && k1 !== k2;
        if (minus && k1 < k2) [k1, k2] = [k2, k1];
        /* a difference of roots must stay positive to equal √x */ const kk = minus ? k1 - k2 : k1 + k2;
        const v = kk * kk * s;
        return {
          p: Prompt.cat(
            'If ',
            Prompt.sqrt(k1 * k1 * s),
            minus ? ' − ' : ' + ',
            Prompt.sqrt(k2 * k2 * s),
            ' = ',
            Prompt.sqrt('x'),
            ', then x ='
          ),
          a: Answer.num(v),
          params: { kd, k1, k2, s, minus },
          steps: [
            `Simplify each: √${k1 * k1 * s} = ${k1}√${s} and √${k2 * k2 * s} = ${k2}√${s}.`,
            `${k1}√${s} ${minus ? '−' : '+'} ${k2}√${s} = ${kk}√${s} = √(${kk}² × ${s}), so x = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const a = rng.int(2, 9);
      const n = a * a * s;
      if (kd === 'pow')
        return {
          p: Prompt.cat(Prompt.L(`(${n})^{0.5} = a\\sqrt{b}`), ' in simplest form. ', Prompt.L('b'), ' ='),
          a: Answer.num(s),
          params: { kd, n },
          steps: [
            `The 0.5 power is a square root: √${n} = √(${a * a} × ${s}).`,
            `= ${a}√${s}, so ${math('b')} = ${highlight(s)}`,
          ],
        };
      return {
        p: Prompt.cat(
          Prompt.L(`\\sqrt{${n}} = a\\sqrt{b}`),
          ' in simplest form. ',
          Prompt.L(kd === 'simpA' ? 'a' : 'b'),
          ' ='
        ),
        a: Answer.num(kd === 'simpA' ? a : s),
        params: { kd, n },
        steps: [
          `Pull out the biggest square factor: ${n} = ${a * a} × ${s}.`,
          `√${n} = ${a}√${s}, so ${math(kd === 'simpA' ? 'a' : 'b')} = ${highlight(kd === 'simpA' ? a : s)}`,
        ],
      };
    },
  });

  /* ---------- counting numbers made from given digits ---------- */
  // e.g. How many 4-digit numbers greater than 4000 can be made from the digits 0, 8, 4, 3 with n …
  defineGenerator({
    id: 'countDigits',
    trick: 'counting',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      const k = rng.pick([4, 4, 5]);
      const zero = rng.chance(0.35);
      const digs = rng.shuffle([...(zero ? [0] : []), ...rng.distinct(zero ? k - 1 : k, 1, 9)]).slice(0, k);
      const L = rng.pick(k === 4 ? [3, 3, 4] : [3, 4]);
      const sorted = digs.slice().sort((a, b) => a - b);
      const kind = zero ? rng.pick(['none', 'gt']) : rng.pick(['none', 'gt', 'lt', 'odd']);
      const P = (n, kk) => Maths.P(n, kk);
      let v,
        how,
        cond = '';
      if (kind === 'none') {
        v = zero ? (k - 1) * P(k - 1, L - 1) : P(k, L);
        how = zero
          ? `The first digit can't be 0: ${k - 1} choices, then ${P(k - 1, L - 1)} ways to fill the rest.`
          : `${k} choices, then ${k - 1}, … for ${L} places.`;
      } else if (kind === 'gt' || kind === 'lt') {
        const nz = sorted.filter(d => d > 0);
        const d = kind === 'gt' ? rng.pick(nz.slice(0, -1)) : rng.pick(nz.slice(1));
        const first = kind === 'gt' ? sorted.filter(x => x >= d).length : sorted.filter(x => x > 0 && x < d).length;
        v = first * P(k - 1, L - 1);
        cond = kind === 'gt' ? ` greater than ${d}${'0'.repeat(L - 1)}` : ` less than ${d}${'0'.repeat(L - 1)}`;
        how =
          kind === 'gt'
            ? `The first digit has to be ${d} or more: ${first} choices. With no repeats, the rest can never all be 0, so every one of those works.`
            : `The first digit has to be less than ${d} (and not 0): ${first} choices.`;
      } else {
        const odd = sorted.filter(x => x % 2).length;
        v = odd * P(k - 1, L - 1);
        cond = '';
        how = `Fill the last digit first: ${odd} odd choices. Then fill the other ${L - 1} places from the ${k - 1} digits left.`;
      }
      return {
        p: Prompt.cat(
          `How many ${kind === 'odd' ? 'odd ' : ''}${L}-digit numbers${cond} can be made from the digits ${digs.join(', ')} with no digit repeated?`
        ),
        a: Answer.num(v),
        params: { digs, L, kind, cond },
        steps: [how, `Answer: ${highlight(v)}`],
      };
    },
  });

  /* ---------- nPr and nCr relations ---------- */
  const Pl = (n, k) => Prompt.L(`{}_{${n}}P_{${k}}`),
    Cl = (n, k) => Prompt.L(`{}_{${n}}C_{${k}}`);
  // Permutations, combinations, factorials. e.g. ₆C₂ − ₅P₂ = ______
  defineGenerator({
    id: 'permComb',
    trick: 'counting',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['pascal', 'ratioPC', 'ratioCP', 'diff', 'kTimes', 'sumK']);
      if (kd === 'pascal') {
        const n = rng.int(5, 11),
          k = rng.int(2, n - 2);
        return {
          p: Prompt.cat('If ', Cl(n, k), ' + ', Cl(n, k + 1), ' = ', Prompt.L(`{}_{n}C_{${k + 1}}`), ', then n ='),
          a: Answer.num(n + 1),
          params: { kd, n, k },
          steps: [
            `Pascal's rule: ${math(`\\binom{n}{k} + \\binom{n}{k+1} = \\binom{n+1}{k+1}`)}.`,
            `n = ${n} + 1 = ${highlight(n + 1)}`,
          ],
        };
      }
      if (kd === 'kTimes') {
        const n = rng.int(5, 9),
          k = rng.int(2, 4),
          k2 = rng.pick([k, n - k]);
        const v = frac(Maths.P(n, k), Maths.C(n, k2));
        return {
          p: Prompt.cat('If ', Pl(n, k), ' = k × ', Cl(n, k2), ', then k ='),
          a: Answer.num(v),
          params: { kd, n, k, k2 },
          steps: [
            `${math(`{}_{${n}}C_{${k2}} = {}_{${n}}C_{${k}}`)}, and P is C times ${k}!.`,
            `${Maths.P(n, k)} ÷ ${Maths.C(n, k2)} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const n = rng.int(5, 8),
        k = rng.int(2, 3);
      if (kd === 'ratioPC') {
        const v = frac(Maths.P(n, k), Maths.C(n - 1, k));
        return {
          p: Prompt.cat(Pl(n, k), ' ÷ ', Cl(n - 1, k), ' ='),
          a: Answer.num(v),
          params: { kd, n, k },
          steps: [
            `${math(`{}_{${n}}P_{${k}}`)} = ${Maths.P(n, k)}, ${math(`{}_{${n - 1}}C_{${k}}`)} = ${Maths.C(n - 1, k)}.`,
            `${Maths.P(n, k)} ÷ ${Maths.C(n - 1, k)} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'ratioCP') {
        const v = frac(Maths.C(n, k + 1), Maths.P(n, k));
        return {
          p: Prompt.cat(Cl(n, k + 1), ' ÷ ', Pl(n, k), ' ='),
          a: Answer.num(v),
          params: { kd, n, k },
          steps: [
            `${math(`{}_{${n}}C_{${k + 1}}`)} = ${Maths.C(n, k + 1)}, ${math(`{}_{${n}}P_{${k}}`)} = ${Maths.P(n, k)}.`,
            `${Maths.C(n, k + 1)} ÷ ${Maths.P(n, k)} = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      if (kd === 'diff') {
        const v = Maths.C(n + 1, 2) - Maths.P(n, 2);
        return {
          p: Prompt.cat(Cl(n + 1, 2), ' − ', Pl(n, 2), ' ='),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `${math(`{}_{${n + 1}}C_{2}`)} = ${Maths.C(n + 1, 2)} and ${math(`{}_{${n}}P_{2}`)} = ${Maths.P(n, 2)}.`,
            `${Maths.C(n + 1, 2)} − ${Maths.P(n, 2)} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const v = frac(Maths.C(n, 2) + Maths.C(n, 3), Maths.P(n, 4));
      return {
        p: Prompt.cat(Cl(n, 2), ' + ', Cl(n, 3), ' = ', Pl(n, 4), ' × k. k ='),
        a: Answer.num(v),
        params: { kd, n },
        steps: [
          `The left side is ${math(`{}_{${n + 1}}C_{3}`)} = ${Maths.C(n, 2) + Maths.C(n, 3)}, and ${math(`{}_{${n}}P_{4}`)} = ${Maths.P(n, 4)}.`,
          `k = ${Maths.C(n, 2) + Maths.C(n, 3)} ÷ ${Maths.P(n, 4)} = ${highlight(Prompt.Qi(v).h)}`,
        ],
      };
    },
  });

  /* ---------- reciprocals of triangular numbers ---------- */
  // e.g. The sum of the reciprocals of the first 20 triangular numbers is ______
  defineGenerator({
    id: 'triRecip',
    trick: 'telescope',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const n = rng.int(5, 30);
      const v = frac(2 * n, n + 1);
      return {
        p: Prompt.cat(`The sum of the reciprocals of the first ${n} triangular numbers is`),
        a: Answer.num(v),
        params: { n },
        steps: [
          `${math('\\tfrac{1}{T_k} = \\tfrac{2}{k(k+1)} = 2\\left(\\tfrac1k - \\tfrac1{k+1}\\right)')}, so the sum telescopes to ${math(`2\\left(1 - \\tfrac{1}{${n + 1}}\\right)`)}.`,
          `= ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- finite geometric sums ---------- */
  // e.g. 56 + 28 + 14 + 7 + … + .875 = ______
  defineGenerator({
    id: 'geoFinite',
    trick: 'geoSeries',
    col: { ms: 4, hs: 3 },
    series: true,
    gen(rng, level, difficulty = 1) {
      // growing sums (5 + 25 + 125 + …) are the middle school favorite; shrinking ones are more high school
      if (rng.chance(level === 'ms' ? 0.6 : 0.3)) {
        const R0 = rng.pick([2, 3, 4, 5]);
        const a0 = rng.pick([1, 2, 3, 4, 5, 6, 8, 9, 12, 16]);
        let k = rng.int(4, difficulty >= 2 ? 8 : 6);
        while (k > 4 && a0 * R0 ** (k - 1) > (difficulty >= 2 ? 40000 : 3000)) k--;
        const t = Array.from({ length: k }, (_, i) => a0 * R0 ** i);
        const v = t.reduce((s, y) => s + y, 0);
        const last = t[k - 1];
        return {
          p: Prompt.cat(
            `${t
              .slice(0, Math.min(4, k - 1))
              .map(y => formatNum(y))
              .join(' + ')} + ${k > 5 ? '… + ' : ''}${formatNum(last)} =`
          ),
          a: Answer.num(v),
          params: { a: String(a0), rat: String(R0), k },
          steps: [
            `Each term is ${R0} times the one before. For a growing geometric sum, ${math('S = \\tfrac{r\\ell - a}{r - 1}')}.`,
            `(${R0} × ${formatNum(last)} − ${a0}) ÷ ${R0 - 1} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const rat = rng.pick([frac(1, 2), frac(1, 2), frac(1, 3), frac(-1, 2)]);
      const k = rng.int(5, 8);
      const a = Frac.from(rng.pick([2, 3, 5, 7, 13, 26, 11]) * Number(rat.d) ** rng.int(1, 3));
      const t = [a];
      for (let i = 1; i < k; i++) t.push(t[i - 1].mul(rat));
      const last = t[k - 1];
      let v = Frac.from(0);
      t.forEach(x => {
        v = v.add(x);
      });
      const shw = x => (x.terminates() ? Prompt.dec(x).h : Prompt.Qf(x).h);
      return {
        p: Prompt.cat(
          `${t.slice(0, 4).map(shw).join(' + ').replace(/\+ −/g, '− ')} + … + ${shw(last)} =`.replace(/\+ −/g, '− ')
        ),
        a: Answer.num(v),
        params: { a: a.toFracStr(), rat: rat.toFracStr(), k },
        steps: [
          `For a finite geometric sum, ${math('S = \\tfrac{a - r\\ell}{1 - r}')}, with first term a, ratio r and last term ℓ.`,
          `(${shw(a)} − (${Prompt.Qi(rat).h})(${shw(last)})) ÷ (1 − ${Prompt.Qi(rat).h}) = ${highlight(v.terminates() ? Prompt.dec(v).h : Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- coordinate odds and ends ---------- */
  // e.g. (−5, 6) is the midpoint of the segment from (−4, 4) to (x, y). Find x − y. ______
  defineGenerator({
    id: 'coordMore',
    trick: 'coordinate',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['circle', 'endpoint', 'xint', 'yint2', 'perp']);
      if (kd === 'circle') {
        const [hx, hy, px, py] = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-6, 6), rng.int(-6, 6)];
        const v = (px - hx) ** 2 + (py - hy) ** 2;
        if (!v) return this.gen(rng);
        return {
          p: Prompt.cat(
            `The point (${px}, ${py}) lies on a circle with center (${hx}, ${hy}). The area of the circle is kπ. k =`
          ),
          a: Answer.num(v),
          params: { kd, hx, hy, px, py },
          steps: [
            `The area is π r², and r² is the squared distance: (${px - hx})² + (${py - hy})².`,
            `k = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'endpoint') {
        const [mx, my, ax, ay] = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-8, 8), rng.int(-8, 8)];
        const x = 2 * mx - ax,
          y = 2 * my - ay;
        const ask = rng.pick(['x + y', 'x − y']);
        const v = ask === 'x + y' ? x + y : x - y;
        return {
          p: Prompt.cat(`(${mx}, ${my}) is the midpoint of the segment from (${ax}, ${ay}) to (x, y). Find ${ask}.`),
          a: Answer.num(v),
          params: { kd, mx, my, ax, ay, ask },
          steps: [
            `Each coordinate of the far end is twice the midpoint minus the near end: x = 2(${mx}) − (${ax}) = ${x}, y = 2(${my}) − (${ay}) = ${y}.`,
            `${ask} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'xint') {
        const num = rng.int(1, 5) * rng.sign(),
          den = rng.int(2, 5);
        const b = rng.int(1, 8) * den * rng.sign();
        const v = frac(-b * den, num);
        return {
          p: Prompt.cat(`A line with slope `, Prompt.Qi(frac(num, den)), ` passes through (0, ${b}) and (x, 0). x =`),
          a: Answer.num(v),
          params: { kd, num, den, b },
          steps: [
            `Going down from y = ${b} to 0 is a rise of ${-b}, so the run is ${-b} ÷ ${Prompt.Qi(frac(num, den)).h}.`,
            `x = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'yint2') {
        const x1 = rng.int(-5, 5),
          y1 = rng.int(-9, 15),
          dx = rng.int(1, 4),
          dy = rng.int(-6, 6);
        const x2 = x1 + dx,
          y2 = y1 + dy;
        const sl = frac(dy, dx);
        const v = Frac.from(y1).sub(sl.mul(x1));
        return {
          p: Prompt.cat(`The y-intercept of the line through (${x1}, ${y1}) and (${x2}, ${y2}) is`),
          a: Answer.num(v),
          params: { kd, x1, y1, x2, y2 },
          steps: [
            `Slope = ${dy} ÷ ${dx} = ${Prompt.Qf(sl).h}. Walk back to x = 0 from (${x1}, ${y1}): y = ${y1} − (${Prompt.Qf(sl).h})(${x1}).`,
            `= ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const x1 = rng.int(-5, 5),
        y1 = rng.int(-5, 5),
        dx = rng.int(1, 5) * rng.sign(),
        dy = rng.int(1, 5) * rng.sign();
      const v = frac(-dx, dy);
      return {
        p: Prompt.cat(
          `The slope of a line perpendicular to the segment from (${x1}, ${y1}) to (${x1 + dx}, ${y1 + dy}) is`
        ),
        a: Answer.num(v),
        params: { kd, dx, dy },
        steps: [
          `The segment's slope is ${Prompt.Qf(frac(dy, dx)).h}. A perpendicular slope is the negative reciprocal.`,
          `${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- x³ ± y³ from a sum or difference and a product ---------- */
  // e.g. If xy = −3 and x + y = 3, then x³ + y³ = ______
  defineGenerator({
    id: 'symCubes',
    trick: 'symmetricSums',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const minus = rng.chance(0.5);
      const P = rng.int(-5, 6) || 2;
      const D = rng.int(2, 14);
      if (!minus && D * D < 4 * P) return this.gen(rng);
      if (minus && D * D + 4 * P < 0) return this.gen(rng);
      const v = minus ? D ** 3 + 3 * P * D : D ** 3 - 3 * P * D;
      return {
        p: Prompt.cat(`If xy = ${formatNum(P)} and x ${minus ? '−' : '+'} y = ${D}, then x³ ${minus ? '−' : '+'} y³ =`),
        a: Answer.num(v),
        params: { minus, P, D },
        steps: [
          minus ? `${math('x^3 - y^3 = (x-y)^3 + 3xy(x-y)')}.` : `${math('x^3 + y^3 = (x+y)^3 - 3xy(x+y)')}.`,
          `${D}³ ${minus ? '+' : '−'} 3(${P})(${D}) = ${D ** 3} ${minus ? '+' : '−'} ${3 * P * D < 0 ? `(${3 * P * D})` : 3 * P * D} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- cubic Vieta combinations ---------- */
  // e.g. P, Q and R are the roots of x³ + 8x² + 15x = 0. Find PQR − (PQ + QR + PR). ______
  defineGenerator({
    id: 'vieta3',
    trick: 'roots',
    col: { ms: 4, hs: 4 },
    w: 0.6,
    gen(rng) {
      const rs = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)];
      const a = rng.pick([1, 1, 2, 3]);
      const s1 = rs[0] + rs[1] + rs[2],
        s2 = rs[0] * rs[1] + rs[1] * rs[2] + rs[0] * rs[2],
        s3 = rs[0] * rs[1] * rs[2];
      const cs = [a, -a * s1, a * s2, -a * s3];
      if (cs.every((c, i) => i === 0 || c === 0)) return this.gen(rng);
      const kd = rng.pick(['prodMinusPairs', 'sumPlusPairs', 'pairProd', 'sumPlusProd', 'harmonic']);
      const S1 = frac(-cs[1], a),
        S2 = frac(cs[2], a),
        S3 = frac(-cs[3], a);
      const T = {
        prodMinusPairs: ['PQR − (PQ + QR + PR)', S3.sub(S2)],
        sumPlusPairs: ['(P + Q + R) + (PQ + QR + PR)', S1.add(S2)],
        pairProd: ['(P + Q)(Q + R)(R + P)', S1.mul(S2).sub(S3)],
        sumPlusProd: ['(P + Q + R) + PQR', S1.add(S3)],
        harmonic: ['the harmonic mean of the roots', S2.eq(0) || S3.eq(0) ? null : S3.mul(3).div(S2)],
      }[kd];
      if (T[1] === null) return this.gen(rng);
      return {
        p: Prompt.cat('P, Q and R are the roots of ', NS.poly(cs), ` = 0. Find ${T[0]}.`),
        a: Answer.num(T[1]),
        params: { kd, rs, a },
        steps: [
          `Vieta: P + Q + R = ${Prompt.Qf(S1).h}, PQ + QR + PR = ${Prompt.Qf(S2).h}, PQR = ${Prompt.Qf(S3).h}.`,
          kd === 'pairProd'
            ? `(P + Q)(Q + R)(R + P) = (sum)(pairs) − product = ${highlight(Prompt.Qf(T[1]).h)}`
            : kd === 'harmonic'
              ? `Harmonic mean = 3 ÷ (1/P + 1/Q + 1/R) = 3 · PQR ÷ (PQ + QR + PR) = ${highlight(Prompt.Qf(T[1]).h)}`
              : `Combine them: ${highlight(Prompt.Qf(T[1]).h)}`,
        ],
      };
    },
  });

  /* ---------- remainder when dividing by ax + b ---------- */
  // e.g. The remainder when 2x³ + x² − 5x + 3 is divided by 3x − 1 is ______
  defineGenerator({
    id: 'remLinear',
    trick: 'remainderThm',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const deg = rng.pick([3, 4]);
      const cs = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? rng.int(1, 4) : rng.int(-5, 5)));
      const a = rng.pick([2, 3]),
        b = rng.int(1, a + 2) * rng.sign();
      if (Maths.gcd(a, Math.abs(b)) !== 1) return this.gen(rng);
      const x0 = frac(-b, a);
      let v = Frac.from(0);
      cs.forEach(c => {
        v = v.mul(x0).add(c);
      });
      return {
        p: Prompt.cat(
          'The remainder when ',
          NS.poly(cs),
          ` is divided by ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} is`
        ),
        a: Answer.num(v),
        params: { cs, a, b },
        steps: [
          `The remainder is f at the root of the divisor: x = ${Prompt.Qi(x0).h}.`,
          `f(${Prompt.Qi(x0).h}) = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- inverse trig ---------- */
  const ARC = [
    ['Arcsin', '\\tfrac12', 1 / 2, frac(1, 6)],
    ['Arcsin', '-\\tfrac12', -1 / 2, frac(-1, 6)],
    ['Arcsin', '\\tfrac{\\sqrt3}{2}', Math.sqrt(3) / 2, frac(1, 3)],
    ['Arcsin', '-1', -1, frac(-1, 2)],
    ['Arccos', '-\\tfrac12', -1 / 2, frac(2, 3)],
    ['Arccos', '\\tfrac{\\sqrt2}{2}', Math.SQRT1_2, frac(1, 4)],
    ['Arccos', '-\\tfrac{\\sqrt3}{2}', -Math.sqrt(3) / 2, frac(5, 6)],
    ['Arccos', '0', 0, frac(1, 2)],
    ['Arctan', '-1', -1, frac(-1, 4)],
    ['Arctan', '\\sqrt3', Math.sqrt(3), frac(1, 3)],
    ['Arctan', '-\\tfrac{\\sqrt3}{3}', -Math.sqrt(3) / 3, frac(-1, 6)],
    ['Arccsc', '-2', -2, frac(-1, 6)],
    ['Arcsec', '2', 2, frac(1, 3)],
    ['Arcsec', '-2', -2, frac(2, 3)],
  ];
  const TRI = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
  ];
  // Trig values and identities. e.g. Arcsec (2) = kπ. k = ______
  defineGenerator({
    id: 'inverseTrig',
    trick: 'trig',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const kd = rng.pick(['arc', 'arc', 'comp', 'quad']);
      if (kd === 'arc') {
        const [f, l, x, v] = rng.pick(ARC);
        return {
          p: Prompt.cat(Prompt.L(`\\operatorname{${f}}\\left(${l}\\right) = k\\pi`), '. k ='),
          a: Answer.num(v),
          params: { kd, f, x },
          steps: [
            `${f} gives the angle in its principal range whose ${f.slice(3).toLowerCase()} is ${math(l)}.`,
            `That angle is ${math(`${fracL(v)}\\pi`)}, so k = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      if (kd === 'comp') {
        const [o, a, h] = rng.pick(TRI);
        const inner = rng.pick(['sin', 'cos', 'tan']);
        const outer = rng.pick(['sin', 'cos', 'tan', 'sec', 'csc', 'cot'].filter(t => t !== inner));
        const arg = inner === 'sin' ? frac(o, h) : inner === 'cos' ? frac(a, h) : frac(o, a);
        const val = {
          sin: frac(o, h),
          cos: frac(a, h),
          tan: frac(o, a),
          sec: frac(h, a),
          csc: frac(h, o),
          cot: frac(a, o),
        }[outer];
        const shown = arg.terminates() ? Prompt.dec(arg).l : fracL(arg);
        return {
          p: Prompt.cat(Prompt.L(`\\${outer}\\left(\\${inner}^{-1} ${shown}\\right)`), ' ='),
          a: Answer.num(val),
          params: { kd, inner, outer, arg: arg.num() },
          steps: [
            `Draw the ${o}-${a}-${h} right triangle: ${inner} of the angle is ${Prompt.Qi(arg).h}.`,
            `${outer} of that angle = ${highlight(Prompt.Qi(val).h)}`,
          ],
        };
      }
      const opts = [
        ['cos', '-\\tfrac12', 3, 240],
        ['sin', '-\\tfrac{\\sqrt3}{2}', 4, 300],
        ['tan', '-1', 2, 135],
        ['sin', '\\tfrac12', 2, 150],
        ['cos', '\\tfrac{\\sqrt2}{2}', 4, 315],
        ['tan', '\\sqrt3', 3, 240],
        ['cos', '-\\tfrac{\\sqrt3}{2}', 2, 150],
        ['sin', '-\\tfrac{\\sqrt2}{2}', 3, 225],
      ];
      const [f, l, qd, deg] = rng.pick(opts);
      return {
        p: Prompt.cat('If ', Prompt.L(`\\${f}\\theta = ${l}`), ` and ${(qd - 1) * 90}° < θ < ${qd * 90}°, then θ =`),
        suffix: '°',
        a: Answer.num(deg),
        params: { kd, f, deg, qd },
        steps: [
          `The reference angle for ${math(l.replace('-', ''))} is ${deg % 90 === 0 ? 90 : [30, 45, 60].find(t => [180 - t, 180 + t, 360 - t].includes(deg) || t === deg)}°.`,
          `In quadrant ${['I', 'II', 'III', 'IV'][qd - 1]}: θ = ${highlight(deg)}°`,
        ],
      };
    },
  });

  /* ---------- double integrals over rectangles ---------- */
  // e.g. ∫(1 to 2) ∫(0 to 2) xy dy dx = ______
  defineGenerator({
    id: 'dblInt',
    trick: 'integrals',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const a = rng.int(0, 2),
        b = rng.int(a + 1, 4),
        c = rng.int(0, 2),
        d = rng.int(c + 1, 4);
      const kd = rng.pick(['xy', 'xplusy', 'xminusy', 'lin']);
      const X1 = frac(b * b - a * a, 2),
        Y1 = frac(d * d - c * c, 2);
      let v, f;
      if (kd === 'xy') {
        v = X1.mul(Y1);
        f = 'xy';
      } else if (kd === 'xplusy') {
        v = X1.mul(d - c).add(Y1.mul(b - a));
        f = '(x + y)';
      } else if (kd === 'xminusy') {
        v = X1.mul(d - c).sub(Y1.mul(b - a));
        f = '(x - y)';
      } else {
        const p = rng.int(2, 6),
          k = rng.int(-4, 4) || 1;
        v = X1.mul(p)
          .add(k * (b - a))
          .mul(d - c);
        f = `(${p}x ${k < 0 ? '-' : '+'} ${Math.abs(k)})`;
      }
      return {
        p: Prompt.cat(Prompt.L(`\\int_{${a}}^{${b}}\\!\\int_{${c}}^{${d}} ${f}\\,dy\\,dx`), ' ='),
        a: Answer.num(v),
        params: { a, b, c, d, kd, f },
        steps: [
          `Over a rectangle you can do one variable at a time. ${kd === 'xy' ? `It splits into ${math(`\\int_{${a}}^{${b}} x\\,dx \\cdot \\int_{${c}}^{${d}} y\\,dy`)} = ${Prompt.Qf(X1).h} × ${Prompt.Qf(Y1).h}.` : `Integrate in y from ${c} to ${d} first, then in x from ${a} to ${b}.`}`,
          `= ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- floor and ceiling of radicals ---------- */
  // e.g. ⌊ √2 + √3 + √5 + √7 ⌋ = ______
  defineGenerator({
    id: 'ginRad',
    trick: 'greatestInt',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const safe = x => Math.abs(x - Math.round(x)) > 1e-3;
      const kd = rng.pick(['sum', 'sum', 'mult', 'four']);
      if (kd === 'four') {
        const v = Math.floor(Math.SQRT2 + Math.sqrt(3) + Math.sqrt(5) + Math.sqrt(7));
        return {
          p: Prompt.cat(Prompt.L('\\left\\lfloor \\sqrt2 + \\sqrt3 + \\sqrt5 + \\sqrt7 \\right\\rfloor'), ' ='),
          a: Answer.num(v),
          params: { kd, xs: [2, 3, 5, 7] },
          steps: [
            `√2 ≈ 1.41, √3 ≈ 1.73, √5 ≈ 2.24, √7 ≈ 2.65. The total is about 8.03.`,
            `Round down: ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'sum') {
        let a, b;
        do {
          a = rng.int(2, 60);
          b = rng.int(2, 60);
        } while (
          Number.isInteger(Math.sqrt(a)) ||
          Number.isInteger(Math.sqrt(b)) ||
          !safe(Math.sqrt(a) + Math.sqrt(b))
        );
        const x = Math.sqrt(a) + Math.sqrt(b);
        const minus = rng.chance(0.3) && a > b;
        const y = minus ? Math.sqrt(a) - Math.sqrt(b) : x;
        if (!safe(y)) return this.gen(rng);
        const fl = rng.chance(0.6);
        const v = fl ? Math.floor(y) : Math.ceil(y);
        return {
          p: Prompt.cat(
            Prompt.L(
              fl
                ? `\\left\\lfloor \\sqrt{${a}} ${minus ? '-' : '+'} \\sqrt{${b}} \\right\\rfloor`
                : `\\left\\lceil \\sqrt{${a}} ${minus ? '-' : '+'} \\sqrt{${b}} \\right\\rceil`
            ),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b, minus, fl },
          steps: [
            `√${a} ≈ ${Math.sqrt(a).toFixed(2)} and √${b} ≈ ${Math.sqrt(b).toFixed(2)}, so the value is about ${y.toFixed(2)}.`,
            `${fl ? 'Round down' : 'Round up'}: ${highlight(v)}`,
          ],
        };
      }
      let p, a, qq, b;
      do {
        p = rng.int(2, 4);
        a = rng.pick([2, 3, 5, 6, 7]);
        qq = rng.int(2, 4);
        b = rng.pick([2, 3, 5, 6, 7]);
      } while (!safe(p * Math.sqrt(a)) || !safe(qq * Math.sqrt(b)));
      const f1 = Math.floor(p * Math.sqrt(a)),
        c1 = Math.ceil(qq * Math.sqrt(b));
      const op = rng.pick(['×', '−']);
      const v = op === '×' ? f1 * c1 : f1 - c1;
      return {
        p: Prompt.cat(
          Prompt.L(
            `\\left\\lfloor ${p}\\sqrt{${a}} \\right\\rfloor ${op === '×' ? '\\times' : '-'} \\left\\lceil ${qq}\\sqrt{${b}} \\right\\rceil`
          ),
          ' ='
        ),
        a: Answer.num(v),
        params: { kd, p, a, qq, b, op },
        steps: [
          `${p}√${a} = √${p * p * a} ≈ ${(p * Math.sqrt(a)).toFixed(2)}, which rounds down to ${f1}. ${qq}√${b} = √${qq * qq * b} ≈ ${(qq * Math.sqrt(b)).toFixed(2)}, which rounds up to ${c1}.`,
          `${f1} ${op} ${c1} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- directrix and focus of a parabola ---------- */
  // e.g. The focus of x = 1/4y² − 3 is (h, k). h = ______
  defineGenerator({
    id: 'directrix',
    trick: 'conics',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['xy2', 'yx2', 'focus']);
      if (kd === 'xy2' || kd === 'focus') {
        const a = rng.pick([frac(1), frac(1, 4), frac(2), frac(1, 8), frac(-1), frac(1, 2)]);
        const c = rng.int(-4, 4);
        const p = Frac.from(1).div(a.mul(4));
        const eq = `x = ${a.eq(1) ? '' : a.eq(-1) ? '-' : fracL(a)}y^2 ${c ? (c < 0 ? `- ${-c}` : `+ ${c}`) : ''}`;
        if (kd === 'focus') {
          const v = p.add(c);
          return {
            p: Prompt.cat('The focus of ', Prompt.L(eq), ' is (h, k). h ='),
            a: Answer.num(v),
            params: { kd, a: a.toFracStr(), c },
            steps: [
              `The vertex is (${c}, 0) and the focal distance is ${math('p = \\tfrac{1}{4a}')} = ${Prompt.Qi(p).h}.`,
              `h = ${c} + (${Prompt.Qi(p).h}) = ${highlight(Prompt.Qf(v).h)}`,
            ],
          };
        }
        const v = Frac.from(c).sub(p);
        return {
          p: Prompt.cat('The directrix of ', Prompt.L(eq), ' is x ='),
          a: Answer.num(v),
          params: { kd, a: a.toFracStr(), c },
          steps: [
            `Vertex (${c}, 0). The focus and directrix are ${math('p = \\tfrac{1}{4a}')} = ${Prompt.Qi(p).h} on either side.`,
            `x = ${c} − (${Prompt.Qi(p).h}) = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const a = rng.pick([frac(1, 4), frac(1, 8), frac(1, 2), frac(1), frac(-1, 4)]);
      const h = rng.int(-4, 4),
        k = rng.int(-5, 5);
      const p = Frac.from(1).div(a.mul(4));
      const B = a.mul(-2 * h),
        Cc = a.mul(h * h).add(k);
      const v = Frac.from(k).sub(p);
      const term = (co, x) =>
        co.eq(0) ? '' : `${co.sign() < 0 ? ' - ' : ' + '}${co.abs().eq(1) && x ? '' : fracL(co.abs())}${x}`;
      const eq = `y = ${a.eq(1) ? '' : a.eq(-1) ? '-' : fracL(a)}x^2${term(B, 'x')}${term(Cc, '')}`;
      return {
        p: Prompt.cat('The directrix of ', Prompt.L(eq), ' is y ='),
        a: Answer.num(v),
        params: { kd, a: a.toFracStr(), h, k },
        steps: [
          `Vertex: ${math('x = -\\tfrac{b}{2a}')} = ${h}, and y there is ${k}. Focal distance ${math('p = \\tfrac{1}{4a}')} = ${Prompt.Qi(p).h}.`,
          `The directrix is ${math('p')} below the vertex: y = ${k} − (${Prompt.Qi(p).h}) = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- fraction to a base-b decimal ---------- */
  // e.g. Change 7/36 to a base 6 decimal. ______
  defineGenerator({
    id: 'baseFracTo',
    trick: 'bases',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const b = rng.int(3, 9);
      const d1 = rng.int(0, b - 1),
        d2 = rng.int(1, b - 1);
      if (!d1 && rng.chance(0.7)) return this.gen(rng);
      const v = frac(d1 * b + d2, b * b);
      return {
        p: Prompt.cat('Change ', Prompt.Qi(v), ` to a base ${b} decimal.`),
        a: Answer.text(`.${d1}${d2}`, 'base', [`0.${d1}${d2}`]),
        params: { b, v: v.toFracStr() },
        steps: [
          `Write it over ${b}² = ${b * b}: ${Prompt.Qi(v).h} = ${math(`\\tfrac{${d1 * b + d2}}{${b * b}}`)}.`,
          `${d1 * b + d2} = ${d1} × ${b} + ${d2}, so the digits after the point are ${d1}, ${d2}: ${highlight(`.${d1}${d2}`)}`,
        ],
      };
    },
  });

  /* ---------- more probability ---------- */
  const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'],
    RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  NS.DECK = SUITS.flatMap(s =>
    RANKS.map(rk => ({ s, rk, red: s === 'hearts' || s === 'diamonds', face: 'JQK'.includes(rk) }))
  );
  const EVENTS = [
    ['a black king or an ace', c => (!c.red && c.rk === 'K') || c.rk === 'A'],
    ['a heart or a face card', c => c.s === 'hearts' || c.face],
    ['a red card or a king', c => c.red || c.rk === 'K'],
    ['a queen or a spade', c => c.rk === 'Q' || c.s === 'spades'],
    ['a red face card', c => c.red && c.face],
    ['an ace or a club', c => c.rk === 'A' || c.s === 'clubs'],
    ['a black card or a jack', c => !c.red || c.rk === 'J'],
  ];
  // Probability and odds. e.g. Two dice are rolled. The probability that the sum is less than 5 is ______
  defineGenerator({
    id: 'prob2',
    trick: 'probability',
    col: { ms: 4, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['cond', 'cards', 'dice', 'coins']);
      if (kd === 'cond') {
        const a = rng.int(3, 10),
          b = rng.int(3, 10);
        const [ca, cb] = rng.pick([
          ['white', 'brown'],
          ['blue', 'red'],
          ['black', 'gray'],
        ]);
        const same = rng.chance(0.6);
        const v = same ? frac(b - 1, a + b - 1) : frac(a, a + b - 1);
        return {
          p: Prompt.cat(
            `A drawer has ${a} ${ca} and ${b} ${cb} socks. The first sock drawn is ${cb}. The probability the second is ${same ? cb : ca} is`
          ),
          a: Answer.num(v),
          params: { kd, a, b, same },
          steps: [
            `One ${cb} sock is gone, so ${a + b - 1} socks are left: ${a} ${ca}, ${b - 1} ${cb}.`,
            `${same ? b - 1 : a} out of ${a + b - 1} = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      if (kd === 'cards') {
        const [txt, f] = rng.pick(EVENTS);
        const n = NS.DECK.filter(f).length;
        const v = frac(n, 52);
        return {
          p: Prompt.cat(`One card is drawn from a standard deck. The probability that it is ${txt} is`),
          a: Answer.num(v),
          params: { kd, txt },
          steps: [
            `Count the cards, and don't count the overlap twice: ${n} cards.`,
            `${n}/52 = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      if (kd === 'dice') {
        const t = rng.int(4, 11);
        const rel = rng.pick(['less than', 'greater than', 'at least']);
        let c = 0;
        for (let i = 1; i <= 6; i++)
          for (let j = 1; j <= 6; j++) {
            const s = i + j;
            if (rel === 'less than' ? s < t : rel === 'greater than' ? s > t : s >= t) c++;
          }
        const v = frac(c, 36);
        return {
          p: Prompt.cat(`Two dice are rolled. The probability that the sum is ${rel} ${t} is`),
          a: Answer.num(v),
          params: { kd, t, rel },
          steps: [
            `Sums of 2 to 12 come up 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1 ways out of 36. Count the ones that fit (or the ones that don't and subtract): ${c}.`,
            `${c}/36 = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      const n = rng.int(3, 6),
        k = rng.int(1, n - 1);
      const v = frac(Maths.C(n, k), 2 ** n);
      return {
        p: Prompt.cat(`A coin is tossed ${n} times. The probability of exactly ${k} head${k > 1 ? 's' : ''} is`),
        a: Answer.num(v),
        params: { kd, n, k },
        steps: [
          `${math(`\\binom{${n}}{${k}}`)} = ${Maths.C(n, k)} arrangements out of 2^${n} = ${2 ** n}.`,
          `${highlight(Prompt.Qi(v).h)}`,
        ],
      };
    },
  });

  /* ===== starred estimates ===== */
  const PI = Frac.parseNum('3.14159265358979');
  const VARA_IN = frac(100, 3),
    ACRE_IN2 = Frac.from(43560 * 144),
    SQVARA_ACRE = VARA_IN.mul(VARA_IN).div(ACRE_IN2);
  const LABOR = SQVARA_ACRE.mul(1000000),
    LEAGUE = SQVARA_ACRE.mul(25000000),
    CUBIT = Frac.parseNum('17.72');
  NS.TEXAS = { VARA_IN, LABOR, LEAGUE, CUBIT, SQVARA_ACRE };

  // Texas land units and the Egyptian cubit. e.g. 3 yards − 2 feet + 7 inches = ______ centimeters
  defineGenerator({
    id: 'estConv',
    trick: 'oddUnits',
    est: true,
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const kd = rng.pick(['vara', 'land', 'land', 'cubit', 'cubit', 'cm']);
      if (kd === 'vara') {
        const toYd = rng.chance(0.5);
        const n = rng.int(1200, 52000);
        const v = toYd ? VARA_IN.mul(n).div(36) : Frac.from(n).mul(36).div(VARA_IN);
        return {
          p: Prompt.cat(toYd ? `${formatNum(n)} varas (Texas) =` : `${formatNum(n)} yards =`),
          suffix: toYd ? 'yards' : 'varas (Texas)',
          a: Answer.est(v),
          params: { kd, n, toYd },
          steps: [
            `A Texas vara is ${math('33\\tfrac13')} inches, so 27 varas = 25 yards. ${toYd ? `Multiply by 25/27 (a bit less than 1): ${formatNum(n)} × .926 ≈ ${formatNum(Math.round(v.num()))}.` : `Multiply by 27/25 = 1.08: ${formatNum(n)} × 1.08 ≈ ${formatNum(Math.round(v.num()))}.`}`,
            `Anything within 5% counts.`,
          ],
        };
      }
      if (kd === 'land') {
        const f = rng.pick(['league', 'minus', 'plus']);
        if (f === 'league') {
          const L = rng.pick([frac(rng.int(2, 30)), frac(rng.int(5, 39), 4), frac(rng.int(3, 19), 2)]);
          const v = LEAGUE.mul(L);
          return {
            p: Prompt.cat(L.isInt() ? Prompt.n(L.n.toString()) : Prompt.Qf(L), ' leagues of land in Texas is'),
            suffix: 'acres',
            a: Answer.est(v),
            params: { kd, f, L: L.toFracStr() },
            steps: [
              `A league of land is about 4428 acres.`,
              `${Prompt.Qf(L).h} × 4428 ≈ ${formatNum(Math.round(v.num()))}`,
            ],
          };
        }
        const Lg = rng.int(2, 30),
          Lb = rng.int(2, 30);
        const sq = f === 'plus' ? rng.int(500, 9000) : 0;
        const v =
          f === 'minus'
            ? LEAGUE.mul(Lg).sub(LABOR.mul(Lb))
            : LEAGUE.mul(Lg).add(LABOR.mul(Lb)).add(SQVARA_ACRE.mul(sq));
        return {
          p: Prompt.cat(
            f === 'minus'
              ? `${Lg} leagues of land in Texas minus ${Lb} labors of land in Texas is`
              : `${Lg} leagues of land plus ${Lb} labors of land plus ${formatNum(sq)} square varas of land in Texas is`
          ),
          suffix: 'acres',
          a: Answer.est(v),
          params: { kd, f, Lg, Lb, sq },
          steps: [
            `A league of land is about 4428 acres and a labor is about 177 acres (a league is 25 labors). A square vara is tiny, about 1/5600 of an acre.`,
            `${Lg} × 4428 ${f === 'minus' ? '−' : '+'} ${Lb} × 177${sq ? ` + ${formatNum(sq)} ÷ 5645` : ''} ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      if (kd === 'cubit') {
        const f = rng.pick(['in2c', 'c2in', 'c2ft', 'phi']);
        if (f === 'in2c') {
          const n = rng.int(2000, 90000);
          const v = Frac.from(n).div(CUBIT);
          return {
            p: Prompt.cat(`${formatNum(n)} inches =`),
            suffix: 'Egyptian cubits',
            a: Answer.est(v),
            params: { kd, f, n },
            steps: [
              `An Egyptian cubit is about 17.72 inches, a little under 18.`,
              `${formatNum(n)} ÷ 17.72 ≈ ${formatNum(Math.round(v.num()))}`,
            ],
          };
        }
        if (f === 'c2in') {
          const n = rng.int(40, 3000);
          const v = CUBIT.mul(n);
          return {
            p: Prompt.cat(`${formatNum(n)} Egyptian cubits =`),
            suffix: 'inches',
            a: Answer.est(v),
            params: { kd, f, n },
            steps: [
              `An Egyptian cubit is about 17.72 inches.`,
              `${formatNum(n)} × 17.72 ≈ ${formatNum(Math.round(v.num()))}`,
            ],
          };
        }
        if (f === 'c2ft') {
          const n = rng.int(40, 3000);
          const v = CUBIT.mul(n).div(12);
          return {
            p: Prompt.cat(`${formatNum(n)} Egyptian cubits =`),
            suffix: 'feet',
            a: Answer.est(v),
            params: { kd, f, n },
            steps: [
              `An Egyptian cubit is about 17.72 inches, just under 1.5 feet.`,
              `${formatNum(n)} × 1.477 ≈ ${formatNum(Math.round(v.num()))}`,
            ],
          };
        }
        const k = rng.pick([10, 100, 50, 20]);
        const x = ((k * (1 + Math.sqrt(5))) / 2) * 17.72;
        const v = Frac.parseNum(x.toFixed(6));
        return {
          p: Prompt.cat(Prompt.L(`${k}\\left(\\tfrac{\\sqrt5 + 1}{2}\\right)`), ' Egyptian cubits ='),
          suffix: 'inches',
          a: Answer.est(v),
          params: { kd, f, k },
          steps: [
            `${math('\\tfrac{\\sqrt5+1}{2}')} is the golden ratio, about 1.618. An Egyptian cubit is about 17.72 inches.`,
            `${k} × 1.618 × 17.72 ≈ ${formatNum(Math.round(x))}`,
          ],
        };
      }
      const f = rng.pick(['ydftin', 'mile', 'inch']);
      if (f === 'ydftin') {
        const y = rng.int(2, 9),
          ft = rng.int(1, 2),
          inch = rng.int(1, 11);
        const sg = rng.pick([
          [1, 1],
          [1, -1],
          [-1, 1],
        ]);
        const tot = y * 36 + sg[0] * ft * 12 + sg[1] * inch;
        const v = Frac.from(tot).mul(Frac.parseNum('2.54'));
        return {
          p: Prompt.cat(
            `${y} yards ${sg[0] > 0 ? '+' : '−'} ${ft} ${ft > 1 ? 'feet' : 'foot'} ${sg[1] > 0 ? '+' : '−'} ${inch} ${inch > 1 ? 'inches' : 'inch'} =`
          ),
          suffix: 'centimeters',
          a: Answer.est(v),
          params: { kd, f, tot },
          steps: [
            `In inches: ${y} × 36 ${sg[0] > 0 ? '+' : '−'} ${ft * 12} ${sg[1] > 0 ? '+' : '−'} ${inch} = ${tot}.`,
            `${tot} × 2.54 ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      if (f === 'mile') {
        const fr = rng.pick([frac(1, 2), frac(1, 4), frac(3, 4), frac(1, 8), frac(3, 8)]);
        const v = fr.mul(63360).mul(Frac.parseNum('2.54'));
        return {
          p: Prompt.cat(Prompt.Qi(fr), ' of a mile ='),
          suffix: 'centimeters',
          a: Answer.est(v),
          params: { kd, f, fr: fr.toFracStr() },
          steps: [`A mile is 63,360 inches.`, `${Prompt.Qi(fr).h} × 63,360 × 2.54 ≈ ${formatNum(Math.round(v.num()))}`],
        };
      }
      const n = rng.int(105, 990);
      const v = Frac.from(n).mul(Frac.parseNum('2.54'));
      return {
        p: Prompt.cat(`${n} inches =`),
        suffix: 'centimeters',
        a: Answer.est(v),
        params: { kd, f, n },
        steps: [`1 inch = 2.54 cm.`, `${n} × 2.54 ≈ ${formatNum(Math.round(v.num()))}`],
      };
    },
  });

  // Starred estimation problems. e.g. A right cylinder is 4' high with a 6" diameter. Its lateral surface area is ______
  defineGenerator({
    id: 'estGeo',
    trick: 'estimate',
    est: true,
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const kd = rng.pick(['cylSA', 'cylLat', 'cylVolCm', 'hemi', 'pipe', 'pyramid', 'circ', 'lot']);
      let v, p, why;
      const pr = { kd };
      if (kd === 'cylSA') {
        const h = rng.int(10, 40),
          d = rng.pick([2, 4, 6, 8, 10]);
        const rr = d / 2;
        Object.assign(pr, { h, d });
        v = PI.mul(2 * rr * (rr + h));
        p = `A right cylinder is ${h}" high with ${NS.an(d)} ${d}" diameter. Its total surface area is`;
        why = `Total area = 2πr² + 2πrh = 2πr(r + h) = 2π × ${rr} × ${rr + h}.`;
      } else if (kd === 'cylLat') {
        const hf = rng.int(1, 4),
          d = rng.int(5, 12);
        Object.assign(pr, { hf, d });
        v = PI.mul(d * hf * 12);
        p = `A right cylinder is ${hf}' high with ${NS.an(d)} ${d}" diameter. Its lateral surface area is`;
        why = `Lateral area = π × diameter × height, all in inches: π × ${d} × ${hf * 12}.`;
      } else if (kd === 'cylVolCm') {
        const h = rng.int(10, 30),
          d = rng.pick([2, 4, 6, 8]);
        Object.assign(pr, { h, d });
        v = PI.mul((d / 2) ** 2 * h).mul(Frac.parseNum('16.387064'));
        p = `A right cylinder is ${h}" high with ${NS.an(d)} ${d}" diameter. Its volume in cubic centimeters is`;
        why = `π r² h = π × ${(d / 2) ** 2} × ${h} cubic inches, and 1 in³ ≈ 16.39 cm³.`;
      } else if (kd === 'hemi') {
        const rr = Frac.parseNum(rng.pick(['5.2', '4', '6.5', '3.5', '7', '8.4']));
        const closed = rng.chance(0.6);
        Object.assign(pr, { rr: rr.num(), closed });
        v = PI.mul(rr.mul(rr)).mul(closed ? 3 : 2);
        p = `The ${closed ? 'total' : 'curved'} surface area of a hemisphere with a radius of ${Prompt.dec(rr).h} cm is`;
        why = closed
          ? `Curved part 2πr² plus the flat circle πr²: 3πr² = 3π × ${Prompt.dec(rr.mul(rr)).h}.`
          : `Half a sphere: 2πr² = 2π × ${Prompt.dec(rr.mul(rr)).h}.`;
      } else if (kd === 'pipe') {
        const d = rng.int(2, 12),
          L = rng.int(20, 99);
        Object.assign(pr, { d, L });
        v = PI.mul(frac(d * d, 4)).mul(L);
        p = `A pipe with a diameter of ${d} feet is ${L} feet long. Its volume is`;
        why = `π r² × length = π × ${Prompt.Qf(frac(d * d, 4)).h} × ${L}.`;
      } else if (kd === 'pyramid') {
        const a = rng.int(9, 30),
          b = rng.int(9, 30),
          h = rng.int(9, 30);
        Object.assign(pr, { a, b, h });
        v = frac(a * b * h, 3);
        p = `A right rectangular pyramid has ${NS.an(a)} ${a} by ${b} base and a height of ${h}. Its volume is`;
        why = `Volume = one third of base × height = ${a} × ${b} × ${h} ÷ 3.`;
      } else if (kd === 'circ') {
        const C = rng.int(100, 600);
        Object.assign(pr, { C });
        v = Frac.from(C * C).div(PI.mul(4));
        p = `The circumference of a circle is ${C} cm. Its area in square cm is`;
        why = `r = C ÷ 2π, so area = C² ÷ 4π = ${C}² ÷ 12.57.`;
      } else {
        const f1 = rng.pick([frac(3, 8), frac(1, 4), frac(1, 2), frac(5, 8)]),
          f2 = rng.pick([frac(1, 6), frac(1, 3), frac(1, 8), frac(1, 5)]);
        Object.assign(pr, { f1: f1.num(), f2: f2.num() });
        v = f1.mul(f2).mul(5280 * 5280);
        p = `A rectangular lot is ${Prompt.Qi(f1).h} of a mile by ${Prompt.Qi(f2).h} of a mile. Its area in square feet is`;
        why = `A square mile is 5280² = 27,878,400 square feet. Multiply by ${Prompt.Qi(f1).h} × ${Prompt.Qi(f2).h}.`;
      }
      return { p: Prompt.cat(p), a: Answer.est(v), params: pr, steps: [why, `≈ ${formatNum(Math.round(v.num()))}`] };
    },
  });

  // Starred estimation problems. e.g. 7381 ÷ (75% of 12) = ______
  defineGenerator({
    id: 'estRep',
    trick: 'estimate',
    est: true,
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['repSq', 'fracSq', 'pctDiv', 'fx']);
      if (kd === 'repSq') {
        const ab = rng.int(10, 98);
        if (ab % 11 === 0) return this.gen(rng);
        const n = rng.int(1100, 4999);
        const f = frac(ab, 99);
        const v = f.mul(n).pow(2);
        return {
          p: Prompt.cat(
            `(.${String(ab).padStart(2, '0')}${String(ab).padStart(2, '0')}${String(ab).padStart(2, '0')}… × ${formatNum(n)})² =`
          ),
          a: Answer.est(v),
          params: { kd, ab, n },
          steps: [
            `.${String(ab).padStart(2, '0')} repeating is ${ab}/99. So the inside is about ${formatNum(Math.round(f.mul(n).num()))}.`,
            `Square it: ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      if (kd === 'fracSq') {
        const [d, f] = rng.pick([
          ['.875', frac(7, 8)],
          ['.625', frac(5, 8)],
          ['.375', frac(3, 8)],
          ['.75', frac(3, 4)],
          ['1.25', frac(5, 4)],
        ]);
        const n = rng.int(400, 3999);
        const v = f.mul(n).pow(2);
        return {
          p: Prompt.cat(`(${formatNum(n)} × ${d})² =`),
          a: Answer.est(v),
          params: { kd, n, f: f.toFracStr() },
          steps: [
            `${d} = ${Prompt.Qi(f).h}, so the inside is ${formatNum(n)} × ${Prompt.Qi(f).h} ≈ ${formatNum(Math.round(f.mul(n).num()))}.`,
            `Square it: ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      if (kd === 'pctDiv') {
        const a = rng.int(300, 9999),
          p = rng.pick([20, 25, 40, 50, 75]),
          b = rng.int(12, 99);
        const v = Frac.from(a).div(frac(p * b, 100));
        return {
          p: Prompt.cat(`${formatNum(a)} ÷ (${p}% of ${b}) =`),
          a: Answer.est(v),
          params: { kd, a, p, b },
          steps: [
            `${p}% of ${b} = ${Prompt.Qf(frac(p * b, 100)).h}.`,
            `${formatNum(a)} ÷ ${Prompt.Qf(frac(p * b, 100)).h} ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      const [cur, rate] = rng.pick([
        ['yen', '1564.69'],
        ['pesos', '207.98'],
        ['euros', '9.23'],
        ['rupees', '831.45'],
      ]);
      const n = rng.int(100, 3000);
      const v = Frac.parseNum(rate).mul(n).div(10);
      return {
        p: Prompt.cat(`If $10.00 can buy ${rate} ${cur}, then $${formatNum(n)}.00 can buy`),
        suffix: cur,
        a: Answer.est(v),
        params: { kd, rate, n },
        steps: [
          `$${formatNum(n)} is ${Prompt.dec(frac(n, 10)).h} times $10.`,
          `${rate} × ${Prompt.dec(frac(n, 10)).h} ≈ ${formatNum(Math.round(v.num()))}`,
        ],
      };
    },
  });
})();

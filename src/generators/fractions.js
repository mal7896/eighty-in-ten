/* ===== generators/fractions.js: fractions, decimals, percents, everyday arithmetic ===== */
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
    formatNum = NS.fmtn;
  const $m = x => Number(x.num()).toFixed(2);

  /* ---------- fraction / decimal / percent table ---------- */
  const TABLE = {
    ms: [
      [1, 8],
      [3, 8],
      [5, 8],
      [7, 8],
      [1, 6],
      [5, 6],
      [1, 3],
      [2, 3],
      [1, 9],
      [2, 9],
      [4, 9],
      [5, 9],
      [7, 9],
      [8, 9],
      [1, 12],
      [5, 12],
      [7, 12],
      [11, 12],
      [1, 16],
      [3, 16],
      [5, 16],
      [1, 11],
      [2, 11],
      [3, 11],
    ],
    hs: [
      [3, 8],
      [5, 8],
      [7, 8],
      [5, 6],
      [2, 9],
      [4, 9],
      [7, 9],
      [5, 12],
      [7, 12],
      [11, 12],
      [3, 16],
      [5, 16],
      [7, 16],
      [9, 16],
      [11, 16],
      [13, 16],
      [15, 16],
      [2, 11],
      [3, 11],
      [5, 11],
      [7, 11],
      [9, 11],
      [1, 7],
      [2, 7],
      [3, 7],
      [4, 7],
      [5, 7],
      [6, 7],
      [3, 14],
      [5, 14],
      [1, 13],
    ],
  };
  // the percent each unit fraction 1/b equals, to quote in the steps
  const unit = b =>
    ({
      8: '1/8 = 12.5%',
      6: '1/6 = 16 2/3%',
      3: '1/3 = 33 1/3%',
      9: '1/9 = 11 1/9%',
      12: '1/12 = 8 1/3%',
      16: '1/16 = 6.25%',
      11: '1/11 = 9 1/11%',
      7: '1/7 = 14 2/7%',
      14: '1/14 = 7 1/7%',
      13: '1/13 = 7 9/13%',
    })[b];
  // The fraction–percent table. e.g. .875 = ______ (common fraction)
  defineGenerator({
    id: 'fdp',
    trick: 'fdpTable',
    col: { ms: 1, hs: 1 },
    gen(rng, level) {
      const kd = rng.pick(['f2p', 'f2p', 'p2f', 'f2d', 'f2d40', 'd2f']);
      if (kd === 'f2d40') {
        const den = level === 'ms' ? rng.pick([40, 20, 25, 50]) : rng.pick([40, 80, 16, 125]);
        let a;
        do {
          a = rng.int(1, den * 1.6);
        } while (Maths.gcd(a, den) !== 1);
        const v = frac(a, den);
        const how =
          den === 40
            ? `÷ 4 gives ${Prompt.dec(frac(a, 4)).h}, then one more place left`
            : den === 80
              ? `÷ 8 gives ${Prompt.dec(frac(a, 8)).h}, then one more place left`
              : den === 20
                ? `×5 over 100: ${a * 5}/100`
                : den === 25
                  ? `×4 over 100: ${a * 4}/100`
                  : den === 50
                    ? `×2 over 100: ${a * 2}/100`
                    : den === 16
                      ? `half of ${Prompt.dec(frac(a, 8)).h}`
                      : `×8 over 1000: ${a * 8}/1000`;
        return {
          p: Prompt.cat(Prompt.frac(a, den), ' ='),
          a: Answer.num(v, 'dec'),
          form: '(decimal)',
          params: { a, den },
          steps: [`${a}/${den}: ${how}.`, `Answer: ${highlight(Prompt.dec(v).h)}`],
        };
      }
      const [a, b] = rng.pick(TABLE[level]);
      const f = frac(a, b),
        pct = f.mul(100);
      if (kd === 'f2p')
        return {
          p: Prompt.cat(Prompt.frac(a, b), ' ='),
          suffix: '%',
          a: Answer.num(pct),
          params: { a, b },
          steps: [`Know the unit fraction: ${unit(b)}.`, `${a} of them: ${a} × that = ${highlight(Prompt.Qf(pct).h)}%`],
        };
      if (kd === 'p2f') {
        const ps = pct.terminates() ? Prompt.dec(pct) : Prompt.Qf(pct);
        return {
          p: Prompt.cat(ps, '% ='),
          a: Answer.num(f, 'frac'),
          form: '(common fraction)',
          params: { a, b },
          steps: [`${unit(b)}.`, `${Prompt.Qf(pct).h}% is ${a} of those, so it is ${highlight(Prompt.frac(a, b).h)}`],
        };
      }
      if (kd === 'f2d' && f.terminates())
        return {
          p: Prompt.cat(Prompt.frac(a, b), ' ='),
          a: Answer.num(f, 'dec'),
          form: '(decimal)',
          params: { a, b },
          steps: [`${unit(b)}, so ${a}/${b} = ${Prompt.dec(pct).h}% = ${highlight(Prompt.dec(f).h)}`],
        };
      // decimal → fraction
      const [c, d] = rng.pick([
        [1, 8],
        [3, 8],
        [5, 8],
        [7, 8],
        [3, 16],
        [5, 16],
        [7, 16],
        [9, 16],
        [1, 16],
        [3, 40],
        [7, 40],
        [9, 40],
        [11, 40],
        [3, 80],
        [13, 20],
        [17, 25],
      ]);
      const v = frac(c, d);
      return {
        p: Prompt.cat(Prompt.dec(v), ' ='),
        a: Answer.num(v, 'frac'),
        form: '(common fraction)',
        params: { c, d },
        steps: [
          `Recognize it from the table, or write it over a power of 10 and reduce.`,
          `${Prompt.dec(v).h} = ${highlight(Prompt.frac(c, d).h)}`,
        ],
      };
    },
  });

  /* ---------- adding / subtracting fractions & mixed numbers ---------- */
  // e.g. 1/4 + 1/2 = ______
  defineGenerator({
    id: 'fracOps',
    trick: 'fracAdd',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng, level) {
      if (rng.chance(0.5)) {
        // switch and negate
        let b, d;
        do {
          b = rng.pick([3, 4, 5, 6, 8, 9, 10, 12]);
          d = rng.pick([2, 3, 4, 6, 8, 12, 5, 10]);
        } while (Maths.lcm(b, d) > (level === 'ms' ? 24 : 40) || (b === d && rng.chance(0.5)));
        const a = rng.int(1, b - 1),
          c = rng.int(1, d - 1);
        if (Maths.gcd(a, b) !== 1 || Maths.gcd(c, d) !== 1) return this.gen(rng, level);
        const w1 = rng.int(1, 9),
          w2 = w1 + rng.int(2, 8);
        const x = frac(w1 * b + a, b),
          y = frac(w2 * d + c, d);
        const v = x.sub(y);
        return {
          p: Prompt.cat(Prompt.mixed(w1, a, b), ' − ', Prompt.mixed(w2, c, d), ' ='),
          a: Answer.num(v),
          params: { w1, a, b, w2, c, d },
          steps: [
            `The answer will be negative. Flip it: find ${w2} ${c}/${d} − ${w1} ${a}/${b}, then make it negative.`,
            `Common denominator ${Maths.lcm(b, d)}: ${Prompt.Qf(y).h} − ${Prompt.Qf(x).h} = ${Prompt.Qf(v.neg()).h}`,
            `Answer: ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      let b, d;
      do {
        b = rng.int(2, 12);
        d = rng.int(2, 12);
      } while (b === d || Maths.lcm(b, d) > (level === 'ms' ? 36 : 60));
      let a = rng.int(1, b - 1),
        c = rng.int(1, d - 1);
      while (Maths.gcd(a, b) !== 1) a = rng.int(1, b - 1);
      while (Maths.gcd(c, d) !== 1) c = rng.int(1, d - 1);
      const plus = rng.chance(0.6);
      const v = plus ? frac(a, b).add(frac(c, d)) : frac(a, b).sub(frac(c, d));
      const L = Maths.lcm(b, d);
      return {
        p: Prompt.cat(Prompt.frac(a, b), plus ? ' + ' : ' − ', Prompt.frac(c, d), ' ='),
        a: Answer.num(v),
        params: { a, b, c, d, plus },
        steps: [
          `Common denominator ${L}: ${(a * L) / b}/${L} ${plus ? '+' : '−'} ${(c * L) / d}/${L} = ${plus ? (a * L) / b + (c * L) / d : (a * L) / b - (c * L) / d}/${L}.`,
          `Reduce if you can: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- a/b + b/a ---------- */
  // e.g. 5/3 + 3/5 − 2 = ______
  defineGenerator({
    id: 'abba',
    trick: 'aOverB',
    col: { ms: 3, hs: 2 },
    eval: true,
    gen(rng, level) {
      let a, b;
      do {
        a = rng.int(2, level === 'ms' ? 12 : 19);
        b = a + rng.int(1, 4);
      } while (Maths.gcd(a, b) !== 1);
      if (rng.chance(0.5)) [a, b] = [b, a];
      const lo = Math.min(a, b),
        hi = Math.max(a, b),
        gap = hi - lo;
      const kd = level === 'ms' ? rng.pick(['sum', 'sum', 'm2']) : rng.pick(['sum', 'm2', 'm1']);
      if (kd === 'm1') {
        // lo/hi + gap/lo  = lo/hi + hi/lo − 1
        const v = frac(lo, hi).add(frac(gap, lo));
        return {
          p: Prompt.cat(Prompt.frac(lo, hi), ' + ', Prompt.frac(gap, lo), ' ='),
          a: Answer.num(v),
          params: { lo, hi },
          steps: [
            `${gap}/${lo} = ${hi}/${lo} − 1. So this is ${lo}/${hi} + ${hi}/${lo} − 1.`,
            `${lo}/${hi} + ${hi}/${lo} = 2 + ${gap * gap}/${lo * hi}.`,
            `Subtract 1: ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const s = frac(a, b).add(frac(b, a));
      const v = kd === 'sum' ? s : s.sub(2);
      return {
        p: Prompt.cat(Prompt.frac(a, b), ' + ', Prompt.frac(b, a), kd === 'm2' ? ' − 2 =' : ' ='),
        a: Answer.num(v),
        params: { a, b, kd },
        steps: [
          `${NS.m('\\frac ab + \\frac ba = 2 + \\frac{(a-b)^2}{ab}')}`,
          `Difference ${gap}, product ${a * b}: 2 + ${gap * gap}/${a * b}.`,
          ...(kd === 'm2'
            ? [`The − 2 cancels the 2, leaving ${highlight(Prompt.Qf(v).h)}`]
            : [`Answer: ${highlight(Prompt.Qf(v).h)}`]),
        ],
      };
    },
  });

  /* ---------- a/b − (na − 1)/(nb + 1) ---------- */
  // e.g. 5/6 − 34/43 = ______
  defineGenerator({
    id: 'nfrac',
    trick: 'nearFrac',
    col: { ms: 4, hs: 3 },
    eval: true,
    gen(rng, level) {
      let a, b;
      do {
        a = rng.int(1, 9);
        b = rng.int(a + 1, 13);
      } while (Maths.gcd(a, b) !== 1);
      const n = rng.int(2, level === 'ms' ? 5 : 9);
      const plus = rng.chance(0.5); // (na-1)/(nb+1) vs (na+1)/(nb-1)
      const c = plus ? n * a - 1 : n * a + 1,
        d = plus ? n * b + 1 : n * b - 1;
      if (c <= 0 || Maths.gcd(c, d) !== 1) return this.gen(rng, level);
      const v = frac(a, b).sub(frac(c, d));
      return {
        p: Prompt.cat(Prompt.frac(a, b), ' − ', Prompt.frac(c, d), ' ='),
        a: Answer.num(v),
        params: { a, b, c, d },
        steps: [
          `${d} is ${n}×${b} ${plus ? '+' : '−'} 1 and ${c} is ${n}×${a} ${plus ? '−' : '+'} 1. Cross-multiplying gives ${a}×${d} − ${b}×${c} = ${plus ? '' : '−'}(${a} + ${b}).`,
          `So the answer is ${plus ? '' : '−'}${a + b} / (${b}×${d}) = ${plus ? '' : '−'}${a + b}/${b * d}.`,
          `Reduced: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- percents ---------- */
  const PFR = [
    [12.5, 1, 8],
    [37.5, 3, 8],
    [62.5, 5, 8],
    [87.5, 7, 8],
    [25, 1, 4],
    [75, 3, 4],
    [20, 1, 5],
    [60, 3, 5],
    [40, 2, 5],
    [80, 4, 5],
  ];
  // Percent shortcuts. e.g. 36 is what percent of 40? ______ %
  defineGenerator({
    id: 'pct',
    trick: 'percent',
    col: { ms: 1, hs: 1 },
    gen(rng, level) {
      const kd = rng.pick(['swap', 'swap', 'table', 'what', 'whole', level === 'hs' ? 'chain' : 'table']);
      if (kd === 'swap') {
        const y = rng.pick([25, 50, 20, 40, 75, 200, 125]);
        let x = rng.int(6, 96);
        if (y === 125) x = 8 * rng.int(1, 12);
        const v = frac(x * y, 100);
        return {
          p: Prompt.cat(`${x}% of ${y} =`),
          a: Answer.num(v),
          params: { x, y },
          steps: [`x% of y is the same as y% of x.`, `${y}% of ${x} is easier: ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'table') {
        const [pc, a, b] = rng.pick(PFR);
        const n = b * rng.int(3, 25);
        const v = frac(a * n, b);
        return {
          p: Prompt.cat(`${pc}% of ${n} =`),
          a: Answer.num(v),
          params: { pc, n },
          steps: [`${pc}% = ${a}/${b}.`, `${n} ÷ ${b} × ${a} = ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'what') {
        const b = rng.pick([40, 80, 16, 24, 32, 48, 60, 120, 25, 200]);
        const a = rng.int(2, b + 10);
        const v = frac(a * 100, b);
        return {
          p: Prompt.cat(`${a} is what percent of ${b}?`),
          suffix: '%',
          a: Answer.num(v),
          params: { a, b },
          steps: [`Percent = part ÷ whole × 100 = ${a}/${b} × 100.`, `Answer: ${highlight(Prompt.Qf(v).h)}%`],
        };
      }
      if (kd === 'whole') {
        const [pc, a, b] = rng.pick(PFR);
        const part = a * rng.int(2, 15);
        const v = frac(part * b, a);
        return {
          p: Prompt.cat(`${part} is ${pc}% of what number?`),
          a: Answer.num(v),
          params: { pc, part },
          steps: [
            `${pc}% = ${a}/${b}, so the whole is ${part} ÷ ${a}/${b} = ${part} × ${b}/${a}.`,
            `Answer: ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      // chain: increase then decrease
      const up = rng.pick([10, 20, 25, 50]),
        dn = rng.pick([10, 20, 25, 50]);
      const n = rng.pick([40, 80, 120, 200, 160]);
      const v = frac(n)
        .mul(frac(100 + up, 100))
        .mul(frac(100 - dn, 100));
      return {
        p: Prompt.cat(`${n} increased by ${up}%, then decreased by ${dn}%, is`),
        a: Answer.num(v),
        params: { n, up, dn },
        steps: [
          `Multiply by ${Prompt.dec(frac(100 + up, 100)).h} then by ${Prompt.dec(frac(100 - dn, 100)).h}.`,
          `${n} × ${Prompt.dec(frac(100 + up, 100)).h} = ${Prompt.Qf(frac(n).mul(frac(100 + up, 100))).h}; × ${Prompt.dec(frac(100 - dn, 100)).h} = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- comparing fractions and decimals ---------- */
  // e.g. Which is smaller, 8/9 or 7/8? ______
  defineGenerator({
    id: 'compare',
    trick: 'compare',
    col: { ms: 1, hs: 1 },
    gen(rng, level) {
      const larger = rng.chance(0.6);
      if (rng.chance(0.5)) {
        // two fractions
        let a, b, c, d;
        do {
          b = rng.int(5, 15);
          d = rng.int(5, 15);
          a = rng.int(Math.ceil(b / 2), b - 1);
          c = rng.int(Math.ceil(d / 2), d - 1);
        } while (
          b === d ||
          Maths.gcd(a, b) !== 1 ||
          Maths.gcd(c, d) !== 1 ||
          a * d === b * c ||
          Math.abs(a / b - c / d) > 0.06
        );
        const x = frac(a, b),
          y = frac(c, d);
        const pickX = x.cmp(y) > 0 === larger;
        const v = pickX ? x : y;
        return {
          p: Prompt.cat(
            `Which is ${larger ? 'larger' : 'smaller'}, `,
            Prompt.frac(a, b),
            ' or ',
            Prompt.frac(c, d),
            '?'
          ),
          a: Answer.num(v),
          params: { a, b, c, d, larger },
          steps: [
            `Cross-multiply: ${a}×${d} = ${a * d} and ${c}×${b} = ${c * b}.`,
            `The bigger cross product sits with the bigger fraction: ${x.cmp(y) > 0 ? `${a}/${b}` : `${c}/${d}`} is larger.`,
            `Answer: ${highlight(Prompt.frac(Number(v.n), Number(v.d)).h)}`,
          ],
        };
      }
      let a, b;
      do {
        b = rng.pick([3, 6, 7, 9, 11, 12, 13, 14]);
        a = rng.int(1, b - 1);
      } while (Maths.gcd(a, b) !== 1);
      const f = frac(a, b);
      const k = (f.mul(100).n * 1n) / f.mul(100).d; // floor of percent
      const dv = frac(Number(k) + rng.pick([0, 1]), 100); // two-place decimal just below/above
      if (dv.eq(f)) return this.gen(rng, level);
      const pickF = f.cmp(dv) > 0 === larger;
      const v = pickF ? f : dv;
      const decf = (Number(f.n) / Number(f.d)).toFixed(4).replace(/^0/, '');
      return {
        p: Prompt.cat(`Which is ${larger ? 'larger' : 'smaller'}, `, Prompt.frac(a, b), ' or ', Prompt.dec(dv), '?'),
        a: { ...Answer.num(v), show: pickF ? Prompt.frac(a, b).h : Prompt.dec(dv).h },
        params: { a, b, dv: dv.toDecStr(), larger },
        steps: [
          `${a}/${b} = ${decf}…`,
          `Compare with ${Prompt.dec(dv).h}: ${f.cmp(dv) > 0 ? `${a}/${b} is larger` : `${Prompt.dec(dv).h} is larger`}.`,
          `Answer: ${highlight(pickF ? Prompt.frac(a, b).h : Prompt.dec(dv).h)}`,
        ],
      };
    },
  });

  /* ---------- repeating decimals → fractions ---------- */
  // e.g. .8222… = ______ (common fraction)
  defineGenerator({
    id: 'repdec',
    trick: 'repeating',
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      const kd = rng.pick(level === 'ms' ? ['a', 'ab', 'ab', 'abb'] : ['ab', 'abb', 'abb', 'abcc', 'abc']);
      let v, shown, steps;
      if (kd === 'a') {
        const a = rng.int(1, 8);
        v = frac(a, 9);
        shown = `.${a}${a}${a}`;
        steps = [`One digit repeating: put it over 9.`, `${a}/9 = ${highlight(Prompt.Qi(v).h)}`];
      } else if (kd === 'ab') {
        let ab;
        do {
          ab = rng.int(10, 98);
        } while (ab % 11 === 0);
        v = frac(ab, 99);
        const s = String(ab).padStart(2, '0');
        shown = `.${s}${s}${s}`;
        steps = [`Two digits repeating: put them over 99.`, `${ab}/99 → reduce → ${highlight(Prompt.Qi(v).h)}`];
      } else if (kd === 'abc') {
        let abc;
        do {
          abc = rng.int(101, 998);
        } while (abc % 111 === 0);
        v = frac(abc, 999);
        const s = String(abc);
        shown = `.${s}${s}`;
        steps = [`Three digits repeating: put them over 999.`, `${abc}/999 → reduce → ${highlight(Prompt.Qi(v).h)}`];
      } else if (kd === 'abb') {
        let a, b;
        do {
          a = rng.int(0, 9);
          b = rng.int(1, 9);
        } while (a === b);
        v = frac(10 * a + b - a, 90);
        shown = `.${a}${b}${b}${b}`;
        steps = [
          `One digit, then one repeating: (all digits − the part that doesn't repeat) over 90.`,
          `(${10 * a + b} − ${a})/90 = ${9 * a + b}/90 → ${highlight(Prompt.Qi(v).h)}`,
        ];
      } else {
        let a, bc;
        do {
          a = rng.int(1, 9);
          bc = rng.int(10, 98);
        } while (bc % 11 === 0);
        v = frac(100 * a + bc - a, 990);
        const s = String(bc);
        shown = `.${a}${s}${s}`;
        steps = [
          `One digit, then two repeating: take all three digits, subtract the first one, and put it over 990.`,
          `(${100 * a + bc} − ${a})/990 = ${100 * a + bc - a}/990 → ${highlight(Prompt.Qi(v).h)}`,
        ];
      }
      const rep = { a: 1, ab: 2, abc: 3, abb: 1, abcc: 2 }[kd];
      const body = shown.slice(1);
      const pre = body.slice(0, kd === 'abb' || kd === 'abcc' ? 1 : 0);
      return {
        p: Prompt.cat(Prompt.rep(shown), ' ='),
        a: Answer.num(v, 'frac'),
        form: '(common fraction)',
        params: { pre, rep: body.slice(pre.length, pre.length + rep) },
        steps,
      };
    },
  });

  /* ---------- ratio & proportion ---------- */
  // e.g. 7 is to 5 as 14 is to ______
  defineGenerator({
    id: 'ratio',
    trick: 'ratio',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const a = rng.int(2, 12),
        b = rng.int(2, 15),
        k = rng.int(2, 9);
      if (a === b) return this.gen(rng);
      if (rng.chance(0.5))
        return {
          p: Prompt.cat(`${a} is to ${b} as ${a * k} is to`),
          a: Answer.num(b * k),
          params: { a, b, k },
          steps: [`${a * k} is ${k} times ${a}, so the answer is ${k} times ${b}.`, `Answer: ${highlight(b * k)}`],
        };
      return {
        p: Prompt.cat('If ', Prompt.frac(a * k, 'x'), ' = ', Prompt.frac(a, b), ', then x ='),
        a: Answer.num(b * k),
        params: { a, b, k },
        steps: [`${a * k} is ${k} × ${a}, so x is ${k} × ${b}.`, `x = ${highlight(b * k)}`],
      };
    },
  });

  /* ---------- consumer problems ---------- */
  // e.g. A $60 jacket is 10% off. The sale price is $______
  defineGenerator({
    id: 'consumer',
    trick: 'consumer',
    col: { ms: 2, hs: 1 },
    gen(rng, level) {
      const kd = rng.pick(['unit', 'unit', 'discount', 'tip', level === 'hs' ? 'interest' : 'discount']);
      if (kd === 'unit') {
        const n = rng.pick([3, 4, 5, 6, 8, 12]),
          each = rng.pick([15, 20, 25, 30, 35, 40, 45, 60, 75]),
          m = rng.int(2, 20);
        if (m === n) return this.gen(rng, level);
        const v = frac(m * each, 100);
        return {
          p: Prompt.cat(`If ${n} pens cost $${$m(frac(n * each, 100))}, then ${m} pens cost`),
          pre: '$',
          a: Answer.num(v, 'money'),
          params: { n, each, m },
          steps: [
            `One pen costs $${$m(frac(n * each, 100))} ÷ ${n} = $${$m(frac(each, 100))}.`,
            `${m} pens: ${m} × $${$m(frac(each, 100))} = $${highlight($m(v))}`,
          ],
        };
      }
      if (kd === 'discount') {
        const price = rng.pick([20, 40, 60, 80, 120, 160, 48, 36, 72]),
          off = rng.pick([10, 20, 25, 30, 40, 15]);
        const v = frac(price * (100 - off), 100);
        return {
          p: Prompt.cat(`A $${price} jacket is ${off}% off. The sale price is`),
          pre: '$',
          a: Answer.num(v, 'money'),
          params: { price, off },
          steps: [`You pay ${100 - off}% of the price.`, `${100 - off}% of ${price} = $${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'tip') {
        const bill = rng.pick([20, 30, 40, 60, 80, 24, 36, 50]),
          tip = rng.pick([15, 20, 10, 18]);
        const v = frac(bill * (100 + tip), 100);
        return {
          p: Prompt.cat(`A $${bill} meal plus ${[8, 11, 18].includes(tip) ? 'an' : 'a'} ${tip}% tip costs`),
          pre: '$',
          a: Answer.num(v, 'money'),
          params: { bill, tip },
          steps: [
            `${tip}% of ${bill} = ${Prompt.dec(frac(bill * tip, 100)).h}.`,
            `${bill} + ${Prompt.dec(frac(bill * tip, 100)).h} = $${highlight(Prompt.dec(v).h)}`,
          ],
        };
      }
      const P = rng.pick([200, 400, 500, 800, 1000, 1200]),
        rt = rng.pick([2, 3, 4, 5, 6]),
        t = rng.int(2, 5);
      const v = frac(P * rt * t, 100);
      return {
        p: Prompt.cat(`$${P} at ${rt}% simple interest for ${t} years earns`),
        pre: '$',
        a: Answer.num(v, 'money'),
        params: { P, rt, t },
        steps: [`Interest = principal × rate × time.`, `${P} × ${rt}/100 × ${t} = $${highlight(Prompt.Qf(v).h)}`],
      };
    },
  });

  /* ---------- order of operations ---------- */
  // e.g. (10 − 9)² × 2 − 2 = ______
  defineGenerator({
    id: 'orderOps',
    trick: 'orderOps',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng, level) {
      const kd = rng.pick(['a', 'b', 'c']);
      if (kd === 'a') {
        const c = rng.int(2, 9),
          d = rng.int(2, 6),
          e = c * d * rng.int(1, 3);
        const a = rng.int(10, 50),
          b = rng.int(2, 9);
        const v = a - (e / c) * b + d * d;
        const p = Prompt.cat(`${a} − ${e} ÷ ${c} × ${b} + `, Prompt.pow(d, 2), ' =');
        return {
          p,
          a: Answer.num(v),
          params: { a, e, c, b, d },
          steps: [
            `Exponent first: ${d}² = ${d * d}.`,
            `Then ÷ and × left to right: ${e} ÷ ${c} = ${e / c}, × ${b} = ${(e / c) * b}.`,
            `${a} − ${(e / c) * b} + ${d * d} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'b') {
        const a = rng.int(3, 12),
          b = rng.int(1, 9),
          c = rng.pick([2, 3, 4, 6]);
        const sq = (a - b) * (a - b);
        const k = sq % c === 0 ? 0 : 0;
        void k;
        const e = rng.int(2, 12);
        const tot = (a - b) * (a - b) * c + e;
        const v = (a - b) * (a - b) * c - e;
        void tot;
        return {
          p: Prompt.cat(Prompt.pow(`(${a} − ${b})`, 2), ` × ${c} − ${e} =`),
          a: Answer.num(v),
          params: { a, b, c, e },
          steps: [
            `Parentheses: ${a} − ${b} = ${a - b}. Square: ${sq}.`,
            `${sq} × ${c} = ${sq * c}, minus ${e} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const a = rng.int(2, 9),
        b = rng.int(2, 9),
        c = rng.int(2, 9),
        d = rng.int(10, 30);
      const v = -a * b + d - c * (a + b);
      return {
        p: Prompt.cat(`−${a} × ${b} + ${d} − ${c}(${a} + ${b}) =`),
        a: Answer.num(v),
        params: { a, b, c, d },
        steps: [
          `−${a} × ${b} = ${-a * b}; ${c} × ${a + b} = ${c * (a + b)}.`,
          `${-a * b} + ${d} − ${c * (a + b)} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- mean, median, mode ---------- */
  // e.g. The average of 58, 22, and 46 is ______
  defineGenerator({
    id: 'mean',
    trick: 'meanMedian',
    col: { ms: 1, hs: 1 },
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['mean', 'missing', 'median']);
      if (kd === 'mean') {
        const xs = Array.from({ length: difficulty >= 2 ? rng.int(4, 5) : rng.int(3, 4) }, () => rng.int(8, 60));
        const s = xs.reduce((x, y) => x + y, 0);
        const v = frac(s, xs.length);
        return {
          p: Prompt.cat(`The average of ${xs.slice(0, -1).join(', ')}, and ${xs[xs.length - 1]} is`),
          a: Answer.num(v),
          params: { xs },
          steps: [`Sum: ${s}. Divide by ${xs.length}.`, `Answer: ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'missing') {
        const n = rng.int(4, 6),
          m = rng.int(10, 40);
        const xs = Array.from({ length: n - 1 }, () => rng.int(m - 9, m + 9));
        const last = n * m - xs.reduce((x, y) => x + y, 0);
        if (last <= 0) return this.gen(rng, level);
        return {
          p: Prompt.cat(`The average of ${xs.join(', ')}, and k is ${m}. Find k.`),
          a: Answer.num(last),
          params: { n, m, xs },
          steps: [
            `Total must be ${n} × ${m} = ${n * m}.`,
            `${n * m} − ${xs.reduce((x, y) => x + y, 0)} = ${highlight(last)}`,
          ],
        };
      }
      const xs = Array.from({ length: rng.pick([5, 6, 7]) }, () => rng.int(3, 70));
      const s = xs.slice().sort((x, y) => x - y);
      const L = s.length;
      const v = L % 2 ? frac(s[(L - 1) / 2]) : frac(s[L / 2 - 1] + s[L / 2], 2);
      return {
        p: Prompt.cat(`The median of ${xs.join(', ')} is`),
        a: Answer.num(v),
        params: { xs },
        steps: [
          `Sort: ${s.join(', ')}.`,
          L % 2
            ? `Middle value: ${highlight(s[(L - 1) / 2])}`
            : `Average the two middles: (${s[L / 2 - 1]} + ${s[L / 2]})/2 = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });
})();

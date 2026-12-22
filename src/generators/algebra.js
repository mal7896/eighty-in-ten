/* ===== generators/algebra.js: algebra ===== */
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
  // polynomial to markup; coeffs from highest degree
  function poly(cs, v = 'x') {
    const deg = cs.length - 1;
    let l = '',
      t = '';
    let first = true;
    cs.forEach((c, i) => {
      const e = deg - i;
      if (c === 0) return;
      const a = Math.abs(c);
      const neg = c < 0;
      const coef = a === 1 && e > 0 ? '' : String(a);
      const vp = e === 0 ? '' : e === 1 ? v : `${v}^{${e}}`;
      l += (first ? (neg ? '-' : '') : neg ? ' - ' : ' + ') + coef + vp;
      t += (neg ? '-' : first ? '' : '+') + (coef || (e ? '1' : '')) + (e ? `*${v}^${e}` : '');
      first = false;
    });
    if (first) {
      l = '0';
      t = '0';
    }
    return NS.H.L(l, t);
  }
  NS.poly = poly;
  // a polynomial (coefficients from the highest degree) at x, exactly (Horner's method)
  const evalPoly = (cs, x) => cs.reduce((acc, c) => acc.mul(x).add(c), frac(0));
  NS.evalPoly = evalPoly;

  /* ---------- substitution ---------- */
  // e.g. If x = 4, then −2x² + 9x − 6 = ______
  defineGenerator({
    id: 'subst',
    trick: 'substitution',
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      const a = rng.int(1, 5) * rng.sign(),
        b = rng.int(-9, 9),
        c = rng.int(-12, 12);
      const x = rng.int(-6, 8);
      const v = evalPoly([a, b, c], frac(x));
      return {
        p: Prompt.cat(`If x = ${x}, then `, poly([a, b, c]), ' ='),
        a: Answer.num(v),
        params: { a, b, c, x },
        steps: [
          `${a}(${x})² ${b < 0 ? '−' : '+'} ${Math.abs(b)}(${x}) ${c < 0 ? '−' : '+'} ${Math.abs(c)}`,
          `= ${a * x * x} ${b * x < 0 ? '−' : '+'} ${Math.abs(b * x)} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${highlight(formatNum(v.n.toString()))}`,
        ],
      };
    },
  });

  /* ---------- simple equations ---------- */
  // e.g. If 3x + 10 = x + 22, then x = ______
  defineGenerator({
    id: 'equation',
    trick: 'equations',
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      const x = rng.int(-9, 15) || 4;
      if (rng.chance(0.5)) {
        const a = rng.int(2, 9),
          c = rng.int(1, a - 1) || 1;
        const b = rng.int(-15, 15),
          d = a * x + b - c * x;
        return {
          p: Prompt.cat(
            `If ${a}x${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : ''} = ${c === 1 ? '' : c}x${d ? ` ${d < 0 ? '−' : '+'} ${Math.abs(d)}` : ''}, then x =`
          ),
          a: Answer.num(x),
          params: { a, b, c, d },
          steps: [`Move x terms left, numbers right: ${a - c}x = ${d - b}.`, `x = ${highlight(x)}`],
        };
      }
      const den = rng.pick([2, 3, 4, 5]);
      const num = rng.int(1, den - 1) || 1;
      if (Maths.gcd(num, den) !== 1) return this.gen(rng, level);
      const X = den * rng.int(-6, 9);
      const b = rng.int(-12, 12);
      const rhs = (num * X) / den + b;
      return {
        p: Prompt.cat(
          'If ',
          Prompt.frac(num, den),
          `x${b ? ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}` : ''} = ${rhs}, then x =`
        ),
        a: Answer.num(X),
        params: { num, den, b, rhs },
        steps: [`${num}/${den} x = ${rhs - b}.`, `x = ${rhs - b} × ${den}/${num} = ${highlight(X)}`],
      };
    },
  });

  /* ---------- absolute value & inverses ---------- */
  // e.g. The additive inverse of 5/6 is ______
  defineGenerator({
    id: 'absInv',
    trick: 'absInverse',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['abs', 'recip', 'addinv']);
      if (kd === 'abs') {
        const a = rng.int(-15, 15),
          b = rng.int(1, 20),
          c = rng.int(-9, 9),
          d = rng.int(1, 15);
        const v = Math.abs(a - b) - Math.abs(c - d);
        return {
          p: Prompt.cat(Prompt.abs(`${a} − ${b}`), ' − ', Prompt.abs(`${c} − ${d}`), ' ='),
          a: Answer.num(v),
          params: { a, b, c, d },
          steps: [
            `|${a - b}| = ${Math.abs(a - b)}, |${c - d}| = ${Math.abs(c - d)}.`,
            `${Math.abs(a - b)} − ${Math.abs(c - d)} = ${highlight(v)}`,
          ],
        };
      }
      let a, b;
      do {
        b = rng.int(2, 9);
        a = rng.int(1, 30);
      } while (Maths.gcd(a, b) !== 1 || a % b === 0);
      const x = frac(a, b);
      if (kd === 'recip')
        return {
          p: Prompt.cat('The multiplicative inverse of ', Prompt.Qf(x), ' is'),
          a: Answer.num(frac(b, a)),
          params: { a, b },
          steps: [`Write it as an improper fraction: ${a}/${b}.`, `Flip it: ${highlight(Prompt.Qi(frac(b, a)).h)}`],
        };
      return {
        p: Prompt.cat('The additive inverse of ', Prompt.Qf(x), ' is'),
        a: Answer.num(x.neg()),
        params: { a, b },
        steps: [`The additive inverse is the opposite.`, `${highlight(Prompt.Qf(x.neg()).h)}`],
      };
    },
  });

  /* ---------- systems of equations ---------- */
  // e.g. If x + y = 17 and x − y = 3, then x² + y² = ______
  defineGenerator({
    id: 'system',
    trick: 'systems',
    col: { ms: 3, hs: 2 },
    gen(rng) {
      const x = rng.int(1, 15),
        y = rng.int(-8, 12);
      if (x === y) return this.gen(rng);
      const kd = rng.pick(['xy', 'x', 'sumsq']);
      const v = kd === 'xy' ? x * y : kd === 'x' ? x : x * x + y * y;
      const ask = kd === 'xy' ? 'xy =' : kd === 'x' ? 'x =' : 'x² + y² =';
      return {
        p: Prompt.cat(`If x + y = ${x + y} and x − y = ${x - y}, then ${ask}`),
        a: Answer.num(v),
        params: { x, y, kd },
        steps: [
          `Add the equations: 2x = ${2 * x}, so x = ${x}. Then y = ${y}.`,
          kd === 'sumsq' ? `Or use x² + y² = ((x+y)² + (x−y)²)/2 = ${highlight(v)}` : `Answer: ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- quadratic roots: sum, product, discriminant ---------- */
  // e.g. For 2x² + 8x + 3 = 0, the sum of the squares of the roots is ______
  defineGenerator({
    id: 'roots',
    trick: 'roots',
    col: { ms: 4, hs: 2 },
    gen(rng, level) {
      if (level === 'ms' || rng.chance(0.3)) {
        // factorable, larger root
        const p1 = rng.int(-9, 9),
          p2 = rng.int(-9, 12);
        if (p1 === p2) return this.gen(rng, level);
        const b = -(p1 + p2),
          c = p1 * p2;
        return {
          p: Prompt.cat('If ', poly([1, b, c]), ' = 0, the larger root is'),
          a: Answer.num(Math.max(p1, p2)),
          params: { b, c },
          steps: [
            `Factor: two numbers that multiply to ${c} and add to ${-b}: ${p1} and ${p2}.`,
            `Roots ${p1} and ${p2}. Larger: ${highlight(Math.max(p1, p2))}`,
          ],
        };
      }
      if (rng.chance(0.2)) {
        const a = rng.int(1, 4),
          b = rng.int(-12, 12),
          c = rng.int(-9, 9),
          d = rng.int(-15, 15) || 6;
        const prod = rng.chance(0.5);
        const v = prod ? frac(-d, a) : frac(-b, a);
        return {
          p: Prompt.cat('For ', poly([a, b, c, d]), ` = 0, the ${prod ? 'product' : 'sum'} of the roots is`),
          a: Answer.num(v),
          params: { a, b, c, d, cubic: prod ? 'prod' : 'sum' },
          steps: [
            prod
              ? `For a cubic, the product of the roots is ${NS.m('-\\frac da')} = ${-d}/${a}.`
              : `For a cubic, the sum of the roots is ${NS.m('-\\frac ba')} = ${-b}/${a}.`,
            `Answer: ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const a = rng.int(2, 6),
        b = rng.int(-15, 15),
        c = rng.int(-12, 12) || 5;
      const kd = rng.pick(['sum', 'prod', 'disc', 'sumsq']);
      const s = frac(-b, a),
        p = frac(c, a);
      const v = kd === 'sum' ? s : kd === 'prod' ? p : kd === 'disc' ? frac(b * b - 4 * a * c) : s.mul(s).sub(p.mul(2));
      const ask = {
        sum: 'the sum of the roots is',
        prod: 'the product of the roots is',
        disc: 'the discriminant is',
        sumsq: 'the sum of the squares of the roots is',
      }[kd];
      const st = {
        sum: [`Sum of the roots: ${NS.m('-\\frac ba')} = ${-b}/${a}.`],
        prod: [`Product of the roots: ${NS.m('\\frac ca')} = ${c}/${a}.`],
        disc: [`${NS.m('b^2 - 4ac')} = ${b * b} − 4(${a})(${c}).`],
        sumsq: [
          `${NS.m('r^2 + s^2 = (r+s)^2 - 2rs')}, with ${NS.m('r+s =')} ${Prompt.Qf(s).h} and ${NS.m('rs =')} ${Prompt.Qf(p).h}.`,
        ],
      }[kd];
      return {
        p: Prompt.cat('For ', poly([a, b, c]), ` = 0, ${ask}`),
        a: Answer.num(v),
        params: { a, b, c, kd },
        steps: [...st, `Answer: ${highlight(Prompt.Qf(v).h)}`],
      };
    },
  });

  /* ---------- vertex of a parabola ---------- */
  // e.g. The maximum value of y = −4x² − 32x − 56 is ______
  defineGenerator({
    id: 'vertex',
    trick: 'vertex',
    col: { ms: 4, hs: 4 },
    gen(rng) {
      const a = rng.int(1, 4) * rng.sign(),
        h = rng.int(-6, 6),
        k = rng.int(-15, 15);
      const b = -2 * a * h,
        c = a * h * h + k;
      const kd = rng.pick(['h', 'k', 'ext']);
      if (kd === 'h')
        return {
          p: Prompt.cat('The x-coordinate of the vertex of y = ', poly([a, b, c]), ' is'),
          a: Answer.num(h),
          params: { a, b, c },
          steps: [`${NS.m('x = -\\frac{b}{2a}')} = ${-b}/${2 * a}.`, `= ${highlight(h)}`],
        };
      const word = a > 0 ? 'minimum' : 'maximum';
      return {
        p: Prompt.cat(`The ${word} value of y = `, poly([a, b, c]), ' is'),
        a: Answer.num(k),
        params: { a, b, c },
        steps: [
          `The vertex is at ${NS.m('x = -\\frac{b}{2a}')} = ${h}.`,
          `Plug in: y = ${a}(${h})² ${b < 0 ? '−' : '+'} ${Math.abs(b)}(${h}) ${c < 0 ? '−' : '+'} ${Math.abs(c)} = ${highlight(k)}`,
        ],
      };
    },
  });

  /* ---------- laws of exponents ---------- */
  // e.g. 81^(3/2) = ______
  defineGenerator({
    id: 'exponents',
    trick: 'exponents',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd = level === 'ms' ? rng.pick(['combine', 'solve']) : rng.pick(['frac', 'combine', 'solve', 'neg']);
      if (kd === 'combine') {
        const b = rng.pick([2, 3, 5]);
        const e1 = rng.int(4, 12),
          e2 = rng.int(3, 10),
          e3 = rng.int(e1 + e2 - 5, e1 + e2 - 1);
        const v = frac(b).pow(e1 + e2 - e3);
        return {
          p: Prompt.cat(Prompt.pow(b, e1), ' × ', Prompt.pow(b, e2), ' ÷ ', Prompt.pow(b, e3), ' ='),
          a: Answer.num(v),
          params: { b, e1, e2, e3 },
          steps: [
            `Same base: add then subtract exponents: ${e1} + ${e2} − ${e3} = ${e1 + e2 - e3}.`,
            `${b}^${e1 + e2 - e3} = ${highlight(formatNum(v.n.toString()))}`,
          ],
        };
      }
      if (kd === 'solve') {
        const [b, base, k1] = rng.pick([
          [4, 2, 2],
          [8, 2, 3],
          [9, 3, 2],
          [27, 3, 3],
          [25, 5, 2],
          [16, 2, 4],
        ]);
        let e = rng.int(2, 7);
        if (level === 'ms') e = k1 * rng.int(1, k1 === 2 ? 3 : 2);
        const tgt = base ** e;
        const v = frac(e, k1);
        return {
          p: Prompt.cat('If ', Prompt.pow(b, 'x'), ` = ${formatNum(tgt)}, then x =`),
          a: Answer.num(v),
          params: { b, e, tgt },
          steps: [
            `Write both as powers of ${base}: ${base}^(${k1}x) = ${base}^${e}.`,
            `${k1}x = ${e}, x = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'frac') {
        const [b, root] = rng.pick([
          [8, 2],
          [27, 3],
          [16, 2],
          [32, 2],
          [64, 2],
          [125, 5],
          [81, 3],
          [64, 4],
        ]);
        const n = Math.round(Math.log(b) / Math.log(root));
        const choices = [2, 3, 4, 5].filter(k => n % k === 0 || true);
        void choices;
        const den = rng.pick([2, 3, 4, 5, 6].filter(k => n % k === 0));
        const num = rng.int(1, 4);
        if (!den) return this.gen(rng, level);
        const v = frac(root).pow((n / den) * num);
        return {
          p: Prompt.cat(Prompt.pow(b, Prompt.raw(`${num}/${den}`, `${num}/${den}`)), ' ='),
          a: Answer.num(v),
          params: { b, num, den },
          steps: [
            `Root first: the ${den === 2 ? 'square' : den === 3 ? 'cube' : den + 'th'} root of ${b} is ${root ** (n / den)}.`,
            `Then power ${num}: ${highlight(formatNum(v.n.toString()))}`,
          ],
        };
      }
      const [b, root, n] = rng.pick([
        [8, 2, 3],
        [27, 3, 3],
        [16, 4, 2],
        [4, 2, 2],
        [9, 3, 2],
        [32, 2, 5],
        [125, 5, 3],
      ]);
      const num = rng.pick([1, 2]);
      const v = frac(1).div(frac(root).pow(num));
      return {
        p: Prompt.cat(Prompt.pow(b, Prompt.raw(`−${num}/${n}`, `-${num}/${n}`)), ' ='),
        a: Answer.num(v),
        params: { b, num, n },
        steps: [
          `Negative exponent means reciprocal. Root: ${root}. Power ${num}: ${root ** num}.`,
          `Reciprocal: ${highlight(Prompt.Qi(v).h)}`,
        ],
      };
    },
  });

  /* ---------- logarithms ---------- */
  // e.g. log 2 + log 500 = ______
  defineGenerator({
    id: 'logs',
    trick: 'logs',
    col: { ms: 4, hs: 3 },
    w: 0.8,
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms' ? ['eval', 'solve', 'sum', 'combo', 'combo'] : ['eval', 'frac', 'solve', 'sum', 'combo']
      );
      const L = b => Prompt.L(`\\log_{${b}}`);
      if (kd === 'combo') {
        // log_b x + log_b y − log_b z with xy/z a power of b
        const b = rng.pick([2, 3, 5, 6]);
        let x, y, z, e;
        do {
          e = rng.int(1, 3);
          z = rng.int(2, 12);
          const P = z * b ** e;
          const ds = Maths.divisors(P).filter(d => d > 1 && d < P && d <= 60 && P / d <= 99);
          if (!ds.length) {
            x = 0;
            continue;
          }
          x = rng.pick(ds);
          y = P / x;
        } while (!x || x === z || y === z || x === b || y === b);
        return {
          p: Prompt.cat(L(b), ` ${x} + `, L(b), ` ${y} − `, L(b), ` ${z} =`),
          a: Answer.num(e),
          params: { b, xs: [x, y, z] },
          steps: [
            `Adding logs multiplies, subtracting divides: ${NS.m(`\\log_{${b}} \\frac{${x} \\cdot ${y}}{${z}} = \\log_{${b}} ${(x * y) / z}`)}.`,
            `${(x * y) / z} = ${b}^${e}, so the answer is ${highlight(e)}`,
          ],
        };
      }
      if (kd === 'eval') {
        const b = rng.pick([2, 3, 4, 5, 7]);
        const e = rng.int(2, b === 2 ? 9 : 4);
        return {
          p: Prompt.cat(L(b), ` ${formatNum(b ** e)} =`),
          a: Answer.num(e),
          params: { b, e },
          steps: [
            `${b} to what power is ${formatNum(b ** e)}?`,
            `${b}^${e} = ${formatNum(b ** e)}, so the answer is ${highlight(e)}`,
          ],
        };
      }
      if (kd === 'frac') {
        const [b, x, v] = rng.pick([
          [4, 8, frac(3, 2)],
          [8, 4, frac(2, 3)],
          [9, 27, frac(3, 2)],
          [27, 9, frac(2, 3)],
          [16, 8, frac(3, 4)],
          [8, 16, frac(4, 3)],
          [32, 8, frac(3, 5)],
          [4, 32, frac(5, 2)],
        ]);
        return {
          p: Prompt.cat(L(b), ` ${x} =`),
          a: Answer.num(v),
          params: { b, x },
          steps: [
            `Write both as powers of a common base.`,
            `${b}^(${Prompt.Qi(v).h}) = ${x}, so the answer is ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      if (kd === 'solve') {
        const b = rng.pick([2, 3, 5, 6]);
        const e = rng.int(2, 4);
        return {
          p: Prompt.cat('If ', L(b), ` x = ${e}, then x =`),
          a: Answer.num(b ** e),
          params: { b, e },
          steps: [`Rewrite: x = ${b}^${e}.`, `x = ${highlight(b ** e)}`],
        };
      }
      const [x, y] = rng.pick([
        [25, 4],
        [50, 2],
        [20, 5],
        [125, 8],
        [250, 4],
        [2, 500],
        [40, 25],
      ]);
      const v = Math.round(Math.log10(x * y));
      return {
        p: Prompt.cat(`log ${x} + log ${y} =`),
        a: Answer.num(v),
        params: { x, y },
        steps: [`${NS.m('\\log a + \\log b = \\log ab')}, so this is log ${x * y}.`, `= ${highlight(v)}`],
      };
    },
  });

  /* ---------- complex numbers ---------- */
  const cx = (a, b) => {
    // format a + bi
    if (b === 0) return String(a);
    const bs = Math.abs(b) === 1 ? 'i' : `${Math.abs(b)}i`;
    if (a === 0) return (b < 0 ? '-' : '') + bs;
    return `${a}${b < 0 ? '-' : '+'}${bs}`;
  };
  NS.cx = cx;
  // a complex number a + bi as display text, with spaces and real minus signs
  const cxd = (a, b) =>
    cx(a, b)
      .replace(/(\d)([+-])/, '$1 $2 ')
      .replace(/-/g, '−');
  // Complex numbers. e.g. |−7 + 24i| = ______
  defineGenerator({
    id: 'complex',
    trick: 'complex',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['ipow', 'mult', 'mod', 'conj']);
      if (kd === 'ipow') {
        const n = rng.int(10, 99);
        const v = ['1', 'i', '-1', '-i'][n % 4];
        return {
          p: Prompt.cat(Prompt.pow(Prompt.i('i'), n), ' ='),
          a: Answer.text(v, 'complex'),
          params: { n },
          steps: [
            `Powers of i repeat every 4: i, −1, −i, 1.`,
            `${n} ÷ 4 leaves ${n % 4}, so i^${n} = i^${n % 4} = ${highlight(v.replace('-', '−'))}`,
          ],
        };
      }
      const a = rng.int(-6, 7),
        b = rng.int(-6, 6) || 2,
        c = rng.int(-5, 7) || 3,
        d = rng.int(-6, 6) || -1;
      if (kd === 'mult') {
        const re = a * c - b * d,
          im = a * d + b * c;
        const v = cx(re, im);
        return {
          p: Prompt.cat(`(${cxd(a, b)})(${cxd(c, d)}) =`),
          a: Answer.text(v, 'complex'),
          params: { a, b, c, d },
          steps: [
            `FOIL, then i² = −1.`,
            `Real part: (${a})(${c}) − (${b})(${d}) = ${re}. Imaginary part: (${a})(${d}) + (${b})(${c}) = ${im}.`,
            `Answer: ${highlight(v.replace(/-/g, '−'))}`,
          ],
        };
      }
      if (kd === 'mod') {
        const [x, y, z] = rng.pick([
          [3, 4, 5],
          [5, 12, 13],
          [8, 15, 17],
          [6, 8, 10],
          [7, 24, 25],
          [9, 12, 15],
        ]);
        const sx = rng.sign(),
          sy = rng.sign();
        return {
          p: Prompt.cat(Prompt.abs(cxd(sx * x, sy * y)), ' ='),
          a: Answer.num(z),
          params: { x, y },
          steps: [`${NS.m('|a+bi| = \\sqrt{a^2+b^2}')} = √(${x * x} + ${y * y}).`, `= ${highlight(z)}`],
        };
      }
      const v = a * a + b * b;
      return {
        p: Prompt.cat(`(${cxd(a, b)})(${cxd(a, -b)}) =`),
        a: Answer.num(v),
        params: { a, b },
        steps: [`${NS.m('(a+bi)(a-bi) = a^2 + b^2')}.`, `${a * a} + ${b * b} = ${highlight(v)}`],
      };
    },
  });

  /* ---------- binomial expansion ---------- */
  // e.g. The sum of the coefficients of (x − 2)⁵ is ______
  defineGenerator({
    id: 'binomial',
    trick: 'binomial',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['coef', 'sum', 'terms']);
      const n = rng.int(4, 7),
        a = rng.int(1, 3),
        b = rng.int(1, 4) * rng.sign();
      const bt = `(${a === 1 ? '' : a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)})`;
      if (kd === 'coef') {
        const k = rng.int(1, n - 1);
        const v = Maths.C(n, k) * a ** k * b ** (n - k);
        return {
          p: Prompt.cat(
            'The coefficient of the ',
            k === 1 ? Prompt.L('x') : Prompt.pow('x', k),
            ' term in the expansion of ',
            Prompt.pow(bt, n),
            ' is'
          ),
          a: Answer.num(v),
          params: { n, a, b, k },
          steps: [
            `The term is ${NS.m(`\\binom{${n}}{${k}}(${a}x)^{${k}}(${b})^{${n - k}}`)}.`,
            `${Maths.C(n, k)} × ${a ** k} × ${b ** (n - k)} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'sum') {
        const v = (a + b) ** n;
        return {
          p: Prompt.cat('The sum of the coefficients of ', Prompt.pow(bt, n), ' is'),
          a: Answer.num(v),
          params: { n, a, b },
          steps: [
            `Set x = 1: (${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)})^${n}.`,
            `${a + b}^${n} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      return {
        p: Prompt.cat('The number of terms in the expansion of ', Prompt.pow(bt, n + 3), ' is'),
        a: Answer.num(n + 4),
        params: { n },
        steps: [`(x + y)^n has n + 1 terms.`, `${n + 3} + 1 = ${highlight(n + 4)}`],
      };
    },
  });

  /* ---------- direct & inverse variation ---------- */
  // e.g. y varies directly as x. If y = 15 when x = 10, then when x = 2, y = ______
  defineGenerator({
    id: 'variation',
    trick: 'variation',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const inv = rng.chance(0.5);
      const x1 = rng.int(2, 12),
        y1 = rng.int(2, 15);
      const x2 = rng.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20].filter(t => t !== x1));
      const v = inv ? frac(x1 * y1, x2) : frac(y1 * x2, x1);
      return {
        p: Prompt.cat(
          `y varies ${inv ? 'inversely' : 'directly'} as x. If y = ${y1} when x = ${x1}, then when x = ${x2}, y =`
        ),
        a: Answer.num(v),
        params: { inv, x1, y1, x2 },
        steps: [
          inv ? `Inverse: xy stays the same: ${x1} × ${y1} = ${x1 * y1}.` : `Direct: y/x stays the same: ${y1}/${x1}.`,
          inv
            ? `y = ${x1 * y1} ÷ ${x2} = ${highlight(Prompt.Qf(v).h)}`
            : `y = ${y1}/${x1} × ${x2} = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- inequalities ---------- */
  // e.g. How many integers satisfy |x − 5| < 9? ______
  defineGenerator({
    id: 'ineq',
    trick: 'inequalities',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      if (rng.chance(0.5)) {
        const a = rng.int(2, 9),
          b = rng.int(1, 12) * rng.sign(),
          c = rng.int(-10, 40);
        const lim = frac(c - b, a);
        const largest = lim.isInt() ? Number(lim.n) - 1 : Math.floor(lim.num());
        return {
          p: Prompt.cat(`The largest integer x such that ${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} < ${c} is`),
          a: Answer.num(largest),
          params: { a, b, c },
          steps: [`${a}x < ${c - b}, so x < ${Prompt.Qf(lim).h}.`, `Largest integer: ${highlight(largest)}`],
        };
      }
      let h = rng.int(-5, 8);
      if (!h) h = 3;
      const k = rng.int(2, 9);
      const strict = rng.chance(0.5);
      const n = strict ? 2 * k - 1 : 2 * k + 1;
      return {
        p: Prompt.cat(`How many integers satisfy |x ${h < 0 ? '+' : '−'} ${Math.abs(h)}| ${strict ? '<' : '≤'} ${k}?`),
        a: Answer.num(n),
        params: { h, k, strict },
        steps: [`${h - k} ${strict ? '<' : '≤'} x ${strict ? '<' : '≤'} ${h + k}.`, `Count: ${highlight(n)}`],
      };
    },
  });

  /* ---------- functions: composite & inverse ---------- */
  // e.g. f(x) = 6x − 3. If f⁻¹ is the inverse of f, then f⁻¹(3) = ______
  defineGenerator({
    id: 'functions',
    trick: 'functions',
    col: { ms: 4, hs: 4 },
    w: 0.6,
    gen(rng) {
      const a = rng.int(2, 6),
        b = rng.int(-9, 9),
        c = rng.int(1, 3),
        d = rng.int(-5, 5);
      const x = rng.int(-3, 4);
      const tail = n => (n ? ` ${n < 0 ? '-' : '+'} ${Math.abs(n)}` : '');
      const f = Prompt.L(`f(x) = ${a}x${tail(b)}`);
      if (rng.chance(0.5)) {
        const g = c * x * x + d;
        const v = a * g + b;
        return {
          p: Prompt.cat(
            'If ',
            f,
            ' and ',
            Prompt.L(`g(x) = ${c === 1 ? '' : c}x^2${tail(d)}`),
            ', then ',
            Prompt.L(`f(g(${x})) =`)
          ),
          a: Answer.num(v),
          params: { a, b, c, d, x },
          steps: [
            `Inside first: g(${x}) = ${g}.`,
            `f(${g}) = ${a}(${g}) ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${highlight(v)}`,
          ],
        };
      }
      if (rng.chance(0.3)) {
        const m = rng.int(2, 6),
          k = rng.int(1, 12) * m + rng.pick([0, 0, 1, 2]);
        const v = frac(k, m);
        return {
          p: Prompt.cat('The domain of f(x) = ', Prompt.sqrt(`${k} − ${m}x`), ' is x ≤ k. k ='),
          a: Answer.num(v),
          params: { m, k, dom: 1 },
          steps: [
            `The inside of a square root can't be negative: ${k} − ${m}x ≥ 0.`,
            `x ≤ ${k}/${m}, so k = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const y = a * x + b;
      return {
        p: Prompt.cat(
          f,
          '. If ',
          Prompt.L('f^{-1}'),
          ' is the inverse of ',
          Prompt.L('f'),
          ', then ',
          Prompt.L(`f^{-1}(${y}) =`)
        ),
        a: Answer.num(x),
        params: { a, b, y },
        steps: [
          `f⁻¹(${y}) is the x with f(x) = ${y}.`,
          `${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${y}, so x = ${highlight(x)}`,
        ],
      };
    },
  });
})();

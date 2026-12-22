/* ===== generators/trig-and-calculus.js: high school columns 3–4: trig, matrices, vectors, calculus ===== */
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
  const poly = NS.poly,
    evalPoly = NS.evalPoly;

  /* ---------- trig ---------- */
  const SIN = {
    0: frac(0),
    30: frac(1, 2),
    90: frac(1),
    150: frac(1, 2),
    180: frac(0),
    210: frac(-1, 2),
    270: frac(-1),
    330: frac(-1, 2),
    360: frac(0),
  };
  const COS = {
    0: frac(1),
    60: frac(1, 2),
    90: frac(0),
    120: frac(-1, 2),
    180: frac(-1),
    240: frac(-1, 2),
    270: frac(0),
    300: frac(1, 2),
    360: frac(1),
  };
  const TAN = { 0: frac(0), 45: frac(1), 135: frac(-1), 180: frac(0), 225: frac(1), 315: frac(-1) };
  // Trig values and identities. e.g. 36° = kπ radians. k = ______
  defineGenerator({
    id: 'trig',
    trick: 'trig',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const kd = rng.pick(['val', 'val', 'pyth', 'rad', 'period', 'prod']);
      if (kd === 'val') {
        const f = rng.pick(['sin', 'cos', 'tan']);
        const tbl = { sin: SIN, cos: COS, tan: TAN }[f];
        const angs = Object.keys(tbl).map(Number);
        const a1 = rng.pick(angs),
          f2 = rng.pick(['sin', 'cos']),
          t2 = { sin: SIN, cos: COS }[f2];
        const a2 = rng.pick(Object.keys(t2).map(Number));
        const v = tbl[a1].add(t2[a2]);
        return {
          p: Prompt.cat(`${f} ${a1}° + ${f2} ${a2}° =`),
          a: Answer.num(v),
          params: { f, a1, f2, a2 },
          steps: [
            `${f} ${a1}° = ${Prompt.Qf(tbl[a1]).h}; ${f2} ${a2}° = ${Prompt.Qf(t2[a2]).h}.`,
            `Sum: ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'pyth') {
        const a = rng.int(5, 85),
          k = rng.int(2, 9);
        return {
          p: Prompt.L(`${k}\\sin^2 ${a}^\\circ + ${k}\\cos^2 ${a}^\\circ =`),
          a: Answer.num(k),
          params: { a, k },
          steps: [`sin²θ + cos²θ = 1 for any angle.`, `${k} × 1 = ${highlight(k)}`],
        };
      }
      if (kd === 'rad') {
        const d = rng.pick([15, 30, 36, 40, 45, 60, 72, 75, 105, 120, 135, 150, 210, 225, 240, 270, 300, 315, 330]);
        const v = frac(d, 180);
        return {
          p: Prompt.cat(`${d}° = kπ radians. k =`),
          a: Answer.num(v),
          params: { d },
          steps: [`Multiply by π/180: k = ${d}/180.`, `= ${highlight(Prompt.Qi(v).h)}`],
        };
      }
      if (kd === 'period') {
        const amp = rng.int(2, 9),
          b = rng.int(2, 8);
        const f = rng.pick(['sin', 'cos']);
        const v = frac(2, b);
        return {
          p: Prompt.cat(`The period of y = ${amp} ${f}(${b}x) is kπ. k =`),
          a: Answer.num(v),
          params: { b },
          steps: [`Period = 2π ÷ ${b}.`, `k = 2/${b} = ${highlight(Prompt.Qi(v).h)}`],
        };
      }
      const a = rng.pick([30, 150, 210, 330]),
        b = rng.pick([60, 120, 240, 300]);
      const v = SIN[a].mul(COS[b]);
      return {
        p: Prompt.cat(`sin ${a}° × cos ${b}° =`),
        a: Answer.num(v),
        params: { a, b },
        steps: [
          `sin ${a}° = ${Prompt.Qf(SIN[a]).h}, cos ${b}° = ${Prompt.Qf(COS[b]).h}.`,
          `Product: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- determinants & matrices ---------- */
  const mat = rows => Prompt.L(`\\begin{vmatrix} ${rows.map(r => r.join(' & ')).join(' \\\\ ')} \\end{vmatrix}`);
  // a matrix as LaTeX
  const bmat = rows => Prompt.L(`\\begin{bmatrix} ${rows.map(r => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`);
  // Determinants and matrices. e.g. |7 −6; 4 9| = ______
  defineGenerator({
    id: 'matrix',
    trick: 'matrices',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const kd = rng.pick(['d2', 'd2', 'd3', 'prod']);
      if (kd === 'd2') {
        const [a, b, c, d] = [rng.int(-9, 9), rng.int(-9, 9), rng.int(-9, 9), rng.int(-9, 9)];
        const v = a * d - b * c;
        return {
          p: Prompt.cat(
            mat([
              [a, b],
              [c, d],
            ]),
            ' ='
          ),
          a: Answer.num(v),
          params: { a, b, c, d },
          steps: [`${NS.m('ad - bc')} = (${a})(${d}) − (${b})(${c}).`, `${a * d} − ${b * c} = ${highlight(v)}`],
        };
      }
      if (kd === 'd3') {
        const m = [
          [rng.int(1, 4), rng.int(0, 3), rng.int(0, 2)],
          [0, rng.int(1, 5), rng.int(-3, 3)],
          [0, 0, rng.int(1, 4)],
        ];
        if (rng.chance(0.5)) {
          m[1][0] = 0;
          m[2][0] = 0;
          m[2][1] = 0;
        }
        const v = m[0][0] * m[1][1] * m[2][2];
        return {
          p: Prompt.cat(mat(m), ' ='),
          a: Answer.num(v),
          params: { m },
          steps: [
            `Everything below the main diagonal is 0 (triangular), so the determinant is the product of the diagonal.`,
            `${m[0][0]} × ${m[1][1]} × ${m[2][2]} = ${highlight(v)}`,
          ],
        };
      }
      const A1 = [
          [rng.int(-3, 5), rng.int(-3, 5)],
          [rng.int(-3, 5), rng.int(-3, 5)],
        ],
        B1 = [
          [rng.int(-3, 5), rng.int(-3, 5)],
          [rng.int(-3, 5), rng.int(-3, 5)],
        ];
      const i = rng.int(0, 1),
        j = rng.int(0, 1);
      const v = A1[i][0] * B1[0][j] + A1[i][1] * B1[1][j];
      return {
        p: Prompt.cat(
          Prompt.L(`M = ${bmat(A1).l}${bmat(B1).l}`),
          `. The entry in row ${i + 1}, column ${j + 1} of `,
          Prompt.L('M'),
          ' is'
        ),
        a: Answer.num(v),
        params: { A1, B1, i, j },
        steps: [
          `Row ${i + 1} of the first dotted with column ${j + 1} of the second.`,
          `(${A1[i][0]})(${B1[0][j]}) + (${A1[i][1]})(${B1[1][j]}) = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- vectors & polar ---------- */
  // e.g. Let (3, −4) be the rectangular coordinates for the polar coordinates (r, θ), r > 0. r = …
  defineGenerator({
    id: 'vectors',
    trick: 'vectors',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const kd = rng.pick(['dot', 'mag', 'polar', 'rect']);
      if (kd === 'dot') {
        const a = rng.int(-6, 9),
          b = rng.int(-6, 9),
          c = rng.int(-6, 9),
          d = rng.int(-6, 9);
        const v = a * c + b * d;
        return {
          p: Prompt.cat(`⟨${a}, ${b}⟩ · ⟨${c}, ${d}⟩ =`.replace(/-/g, '−')),
          a: Answer.num(v),
          params: { a, b, c, d },
          steps: [`Multiply matching parts and add: (${a})(${c}) + (${b})(${d}).`, `= ${highlight(v)}`],
        };
      }
      const [x, y, z] = rng.pick([
        [3, 4, 5],
        [5, 12, 13],
        [8, 15, 17],
        [6, 8, 10],
        [7, 24, 25],
        [9, 40, 41],
      ]);
      if (kd === 'mag') {
        const sx = rng.sign(),
          sy = rng.sign();
        return {
          p: Prompt.cat(`The magnitude of ⟨${sx * x}, ${sy * y}⟩ is`.replace(/-/g, '−')),
          a: Answer.num(z),
          params: { x, y },
          steps: [`√(${x}² + ${y}²). It is ${NS.an(x)} ${x}–${y}–${z} triple.`, `= ${highlight(z)}`],
        };
      }
      if (kd === 'polar') {
        const sx = rng.sign(),
          sy = rng.sign();
        return {
          p: Prompt.cat(
            `Let (${sx * x}, ${sy * y}) be the rectangular coordinates for the polar coordinates (r, θ), r > 0. r =`.replace(
              /-/g,
              '−'
            )
          ),
          a: Answer.num(z),
          params: { x, y },
          steps: [`r = √(x² + y²).`, `= ${highlight(z)}`],
        };
      }
      const rr = 2 * rng.int(1, 9);
      const th = rng.pick([60, 120, 240, 300, 30, 150, 210, 330]);
      const useX = [60, 120, 240, 300].includes(th);
      const cs = useX
        ? { 60: frac(1, 2), 120: frac(-1, 2), 240: frac(-1, 2), 300: frac(1, 2) }[th]
        : { 30: frac(1, 2), 150: frac(1, 2), 210: frac(-1, 2), 330: frac(-1, 2) }[th];
      const v = cs.mul(rr);
      return {
        p: Prompt.cat(
          `Let (x, y) be the rectangular coordinates for the polar coordinates (${rr}, ${th}°). ${useX ? 'x' : 'y'} =`
        ),
        a: Answer.num(v),
        params: { rr, th },
        steps: [
          `${useX ? 'x = r cos θ' : 'y = r sin θ'} = ${rr} × ${Prompt.Qf(cs).h}.`,
          `= ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- greatest integer ---------- */
  // e.g. ⟦6⟧ + ⟦−5.9⟧ = ______
  defineGenerator({
    id: 'gint',
    trick: 'greatestInt',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const a = rng.int(-99, 99) / 10 || 2.3,
        b = rng.int(-99, 99) / 10 || -1.4;
      const fa = Math.floor(a),
        fb = Math.floor(b);
      const v = fa + fb;
      const fmt = x => String(x).replace('-', '−');
      return {
        p: Prompt.cat(Prompt.floor(fmt(a)), ' + ', Prompt.floor(fmt(b)), ' ='),
        a: Answer.num(v),
        params: { a, b },
        steps: [
          `⟦x⟧ is the greatest integer ≤ x. For negatives that means going down: ⟦${fmt(a)}⟧ = ${fmt(fa)}, ⟦${fmt(b)}⟧ = ${fmt(fb)}.`,
          `Sum: ${highlight(fmt(v))}`,
        ],
      };
    },
  });

  /* ---------- limits ---------- */
  // e.g. lim(x → −4)(x² − 16)/(x + 4) = ______
  defineGenerator({
    id: 'limits',
    trick: 'limits',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const lim = (to, body) => Prompt.cat(Prompt.L(`\\lim_{x \\to ${to === '∞' ? '\\infty' : to}}`), body);
      if (rng.chance(0.5)) {
        const a = rng.int(1, 9),
          b = rng.int(-9, 9),
          c = rng.int(1, 9),
          d = rng.int(-9, 9),
          e = rng.int(-9, 9);
        const v = frac(a, c);
        return {
          p: Prompt.cat(lim('∞', Prompt.frac(poly([a, b, d]), poly([c, e, rng.int(1, 9)]))), ' ='),
          a: Answer.num(v),
          params: { a, c },
          steps: [
            `Same degree on top and bottom: the limit is the ratio of leading coefficients.`,
            `${a}/${c} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const k = rng.int(-6, 7) || 3,
        m = rng.int(-5, 9);
      const v = k + m; // (x - k)(x + m)/(x - k)
      const top = poly([1, m - k, -k * m]);
      const bot = poly([1, -k]);
      return {
        p: Prompt.cat(lim(k, Prompt.frac(top, bot)), ' ='),
        a: Answer.num(v),
        params: { k, m },
        steps: [
          `Factor the top: (x ${-k < 0 ? '−' : '+'} ${Math.abs(k)})(x ${m < 0 ? '−' : '+'} ${Math.abs(m)}). Cancel the (x ${-k < 0 ? '−' : '+'} ${Math.abs(k)}).`,
          `Plug in x = ${k}: ${k} ${m < 0 ? '−' : '+'} ${Math.abs(m)} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- derivatives & tangent slopes ---------- */
  const deriv = cs => {
    const n = cs.length - 1;
    return cs.slice(0, -1).map((c, i) => c * (n - i));
  };
  NS.deriv = deriv;
  // Derivatives and tangent slopes. e.g. If f(x) = x³ − x² + 6x + 6, then f′(−1) = ______
  defineGenerator({
    id: 'deriv',
    trick: 'derivatives',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const deg = rng.int(2, 4);
      const cs = Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? rng.int(1, 5) * rng.sign() : rng.int(-9, 9)));
      const x = rng.pick([-2, -1, 1, 2, 3]);
      const d1 = deriv(cs);
      const kd = rng.pick(['fp', 'tangent', 'fpp']);
      if (kd === 'fpp') {
        const d2 = deriv(d1);
        const v = evalPoly(d2, frac(x));
        return {
          p: Prompt.cat('If f(x) = ', poly(cs), `, then f″(${x}) =`),
          a: Answer.num(v),
          params: { cs, x },
          steps: [
            `f′(x) = ${poly(d1).h}; f″(x) = ${poly(d2).h}.`,
            `f″(${x}) = ${highlight(formatNum(v.n.toString()))}`,
          ],
        };
      }
      const v = evalPoly(d1, frac(x));
      if (kd === 'tangent')
        return {
          p: Prompt.cat('The slope of the line tangent to y = ', poly(cs), ` at x = ${x} is`),
          a: Answer.num(v),
          params: { cs, x },
          steps: [
            `Slope = y′(${x}). Power rule: y′ = ${poly(d1).h}.`,
            `y′(${x}) = ${highlight(formatNum(v.n.toString()))}`,
          ],
        };
      return {
        p: Prompt.cat('If f(x) = ', poly(cs), `, then f′(${x}) =`),
        a: Answer.num(v),
        params: { cs, x },
        steps: [`Power rule: f′(x) = ${poly(d1).h}.`, `f′(${x}) = ${highlight(formatNum(v.n.toString()))}`],
      };
    },
  });

  /* ---------- definite integrals ---------- */
  // e.g. ∫(1 to 2) (3x² + 2) dx = ______
  defineGenerator({
    id: 'integral',
    trick: 'integrals',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const deg = rng.int(1, 3);
      const cs = Array.from(
        { length: deg + 1 },
        (_, i) => (i === 0 ? (deg + 1) * rng.int(1, 3) : (deg + 1 - i) * rng.int(-3, 3)) * (i === 0 ? rng.sign() : 1)
      );
      const lo = rng.int(-1, 1),
        hi = lo + rng.int(1, 3);
      const anti = x =>
        cs.reduce((acc, c, i) => {
          const e = deg - i + 1;
          return acc.add(frac(c, e).mul(frac(x).pow(e)));
        }, frac(0));
      const v = anti(hi).sub(anti(lo));
      const F = cs.map((c, i) => {
        const e = deg - i + 1;
        const co = frac(c, e);
        return co.isInt() ? Number(co.n) : null;
      });
      const Fstr = F.every(x => x !== null) ? poly([...F, 0]).h : 'the antiderivative';
      return {
        p: Prompt.L(`\\int_{${lo}}^{${hi}} \\left(${poly(cs).l}\\right)\\,dx =`),
        a: Answer.num(v),
        params: { cs, lo, hi },
        steps: [
          `Antiderivative: ${Fstr}.`,
          `Evaluate at ${hi} and ${lo}, subtract: ${Prompt.Qf(anti(hi)).h} − (${Prompt.Qf(anti(lo)).h}) = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- critical values & extrema ---------- */
  // e.g. f(x) = 4x³ − 48x − 8 has a local minimum at x = ______
  defineGenerator({
    id: 'critical',
    trick: 'critical',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const a = rng.int(1, 4);
      const p = rng.int(1, 5); // f = a x^3 - 3a p^2 x + c : f' = 3a(x^2 - p^2)
      const c = rng.int(-9, 9);
      const cs = [a, 0, -3 * a * p * p, c];
      const kd = rng.pick(['min', 'max', 'val']);
      if (kd === 'val') {
        const v = evalPoly(cs, frac(p));
        return {
          p: Prompt.cat('The local minimum value of f(x) = ', poly(cs), ' is'),
          a: Answer.num(v),
          params: { cs },
          steps: [
            `f′(x) = ${3 * a}x² − ${3 * a * p * p} = 0 at x = ±${p}. The min is at x = ${p} (leading coefficient positive).`,
            `f(${p}) = ${highlight(formatNum(v.n.toString()))}`,
          ],
        };
      }
      return {
        p: Prompt.cat(`f(x) = `, poly(cs), ` has a local ${kd === 'min' ? 'minimum' : 'maximum'} at x =`),
        a: Answer.num(kd === 'min' ? p : -p),
        params: { cs, kd },
        steps: [
          `f′(x) = ${3 * a}(x² − ${p * p}) = 0 at x = ±${p}.`,
          `Cubic with positive leading coefficient: max on the left, min on the right. x = ${highlight(kd === 'min' ? p : -p)}`,
        ],
      };
    },
  });

  /* ---------- asymptotes ---------- */
  // e.g. The vertical asymptote of y = (x − 9)/(2x + 3) is x = ______
  defineGenerator({
    id: 'asymptote',
    trick: 'asymptotes',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const a = rng.int(1, 9),
        b = rng.int(-9, 9),
        c = rng.int(1, 9) * rng.sign(),
        d = rng.int(-12, 12);
      if (rng.chance(0.5)) {
        const v = frac(a, c);
        return {
          p: Prompt.cat(
            'The horizontal asymptote of y = ',
            Prompt.frac(poly([a, 0, b]), poly([c, 0, d || 1])),
            ' is y ='
          ),
          a: Answer.num(v),
          params: { a, c },
          steps: [`Equal degrees: y = ratio of leading coefficients.`, `y = ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      const k = rng.int(-9, 9) || 2;
      const m = rng.int(1, 5);
      let b2 = b;
      if (frac(-b2).eq(frac(k, m))) b2 += 1;
      const top = poly([1, b2]);
      const v = frac(k, m);
      return {
        p: Prompt.cat('The vertical asymptote of y = ', Prompt.frac(top, poly([m, -k])), ' is x ='),
        a: Answer.num(v),
        params: { k, m, b },
        steps: [`Set the bottom to 0: ${m === 1 ? '' : m}x = ${k}.`, `x = ${highlight(Prompt.Qf(v).h)}`],
      };
    },
  });
})();

/* ---------- remainder theorem ---------- */
(function () {
  const { H: Prompt, ans: Answer, q: frac, G: defineGenerator } = NS;
  const highlight = NS.hl,
    formatNum = NS.fmtn;
  // Remainder theorem. e.g. The remainder when −x³ + 6x² − 4x + 6 is divided by x − 2 is ______
  defineGenerator({
    id: 'remThm',
    trick: 'remainderThm',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const cs = [rng.int(1, 3) * rng.sign(), rng.int(-6, 6), rng.int(-9, 9), rng.int(-12, 12)];
      const a = rng.pick([-3, -2, -1, 1, 2, 3]);
      const v = NS.evalPoly(cs, frac(a));
      return {
        p: Prompt.cat('The remainder when ', NS.poly(cs), ` is divided by x ${a < 0 ? '+' : '−'} ${Math.abs(a)} is`),
        a: Answer.num(v),
        params: { cs, a },
        steps: [
          `Remainder theorem: dividing by x ${a < 0 ? '+' : '−'} ${Math.abs(a)} leaves f(${a}).`,
          `f(${a}) = ${cs
            .map((c, i) => c * a ** (3 - i))
            .map((t, i) => (i === 0 ? (t < 0 ? '−' : '') : t < 0 ? ' − ' : ' + ') + Math.abs(t))
            .join('')}`,
          `= ${highlight(formatNum(v.n.toString()))}`,
        ],
      };
    },
  });
})();

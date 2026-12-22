/* ===== generators/geometry.js: geometry ===== */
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
  const TRIPLES = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [20, 21, 29],
    [9, 40, 41],
    [12, 35, 37],
    [11, 60, 61],
  ];
  const NAMES = {
    3: 'triangle',
    4: 'quadrilateral',
    5: 'pentagon',
    6: 'hexagon',
    7: 'heptagon',
    8: 'octagon',
    9: 'nonagon',
    10: 'decagon',
    12: 'dodecagon',
    15: '15-gon',
    18: '18-gon',
    20: '20-gon',
    24: '24-gon',
    30: '30-gon',
    36: '36-gon',
  };

  /* ---------- polygons ---------- */
  // e.g. Each interior angle of a regular polygon is 120°. How many sides does it have? ______
  defineGenerator({
    id: 'polygon',
    trick: 'polygons',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd = rng.pick(['interior', 'sum', 'diag', 'sides', 'exterior']);
      const n = rng.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]);
      if (kd === 'interior') {
        const v = frac(180 * (n - 2), n);
        return {
          p: Prompt.cat(`Each interior angle of a regular ${NAMES[n]} measures`),
          suffix: '°',
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `Exterior angle = 360 ÷ ${n} = ${Prompt.Qf(frac(360, n)).h}°.`,
            `Interior = 180 − ${Prompt.Qf(frac(360, n)).h} = ${highlight(Prompt.Qf(v).h)}°`,
          ],
        };
      }
      if (kd === 'exterior') {
        const v = frac(360, n);
        return {
          p: Prompt.cat(`Each exterior angle of a regular ${NAMES[n]} measures`),
          suffix: '°',
          a: Answer.num(v),
          params: { kd, n },
          steps: [`Exterior angles always total 360°.`, `360 ÷ ${n} = ${highlight(Prompt.Qf(v).h)}°`],
        };
      }
      if (kd === 'sum') {
        const m = rng.int(5, 20);
        return {
          p: Prompt.cat(`The sum of the interior angles of ${NS.an(m)} ${m}-sided polygon is`),
          suffix: '°',
          a: Answer.num(180 * (m - 2)),
          params: { kd, m },
          steps: [`(n − 2) × 180 = ${m - 2} × 180.`, `= ${highlight(formatNum(180 * (m - 2)))}°`],
        };
      }
      if (kd === 'diag') {
        const m = rng.int(5, level === 'ms' ? 15 : 25);
        const v = (m * (m - 3)) / 2;
        return {
          p: Prompt.cat(`A convex polygon with ${m} sides has how many diagonals?`),
          a: Answer.num(v),
          params: { kd, m },
          steps: [`n(n − 3)/2 = ${m} × ${m - 3} / 2.`, `= ${highlight(v)}`],
        };
      }
      const ang = 180 - 360 / n;
      return {
        p: Prompt.cat(`Each interior angle of a regular polygon is ${ang}°. How many sides does it have?`),
        a: Answer.num(n),
        params: { kd, n },
        steps: [`Exterior angle = 180 − ${ang} = ${360 / n}°.`, `Sides = 360 ÷ ${360 / n} = ${highlight(n)}`],
      };
    },
  });

  /* ---------- right triangles ---------- */
  // e.g. A right triangle has legs 12 and 35. Its hypotenuse is ______
  defineGenerator({
    id: 'rightTri',
    trick: 'rightTri',
    col: { ms: 2, hs: 3 },
    gen(rng, level) {
      const t = rng.pick(level === 'ms' ? TRIPLES.slice(0, 4) : TRIPLES);
      const k = rng.pick([1, 1, 2, 3, 4]);
      const [a, b, c] = t.map(x => x * k);
      const kd = level === 'ms' ? rng.pick(['hyp', 'leg', 'area']) : rng.pick(['hyp', 'leg', 'alt', 'area']);
      if (kd === 'hyp')
        return {
          p: Prompt.cat(`A right triangle has legs ${a} and ${b}. Its hypotenuse is`),
          a: Answer.num(c),
          params: { kd, a, b },
          steps: [`Spot the triple: ${t.join('–')}${k > 1 ? ` scaled by ${k}` : ''}.`, `Hypotenuse ${highlight(c)}`],
        };
      if (kd === 'leg')
        return {
          p: Prompt.cat(`A right triangle has hypotenuse ${c} and one leg ${a}. The other leg is`),
          a: Answer.num(b),
          params: { kd, a, c },
          steps: [`Spot the triple: ${t.join('–')}${k > 1 ? ` × ${k}` : ''}.`, `Other leg ${highlight(b)}`],
        };
      if (kd === 'area')
        return {
          p: Prompt.cat(`A right triangle has hypotenuse ${c} and one leg ${b}. Its area is`),
          a: Answer.num(frac(a * b, 2)),
          params: { kd, b, c },
          steps: [
            `Other leg: ${a} (triple ${t.join('–')}).`,
            `Area = ${a} × ${b} / 2 = ${highlight(Prompt.Qf(frac(a * b, 2)).h)}`,
          ],
        };
      const v = frac(a * b, c);
      return {
        p: Prompt.cat(`The altitude to the hypotenuse of a right triangle with legs ${a} and ${b} is`),
        a: Answer.num(v),
        params: { kd, a, b },
        steps: [
          `Hypotenuse ${c}. Area two ways: leg × leg = hyp × altitude.`,
          `Altitude = ${a} × ${b} / ${c} = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- area and perimeter ---------- */
  // e.g. An equilateral triangle has side 8. Its area is k√3. k = ______
  defineGenerator({
    id: 'area',
    trick: 'area',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms'
          ? ['rectP', 'trap', 'rhombus', 'circle', 'circum', 'triangle', 'sqdiag', 'sqdiag']
          : ['trap', 'rhombus', 'circle', 'equi', 'sqdiag', 'circum', 'sector']
      );
      if (kd === 'rectP') {
        const w = rng.int(3, 20),
          P = 2 * (w + rng.int(w + 1, 30));
        const l = P / 2 - w;
        return {
          p: Prompt.cat(`A rectangle has perimeter ${P} and width ${w}. Its area is`),
          a: Answer.num(l * w),
          params: { kd, P, w },
          steps: [`Length = ${P}/2 − ${w} = ${l}.`, `Area = ${l} × ${w} = ${highlight(l * w)}`],
        };
      }
      if (kd === 'triangle') {
        const b = rng.int(4, 30),
          h = rng.int(3, 25);
        return {
          p: Prompt.cat(`A triangle has base ${b} and height ${h}. Its area is`),
          a: Answer.num(frac(b * h, 2)),
          params: { kd, b, h },
          steps: [`½ × ${b} × ${h}.`, `= ${highlight(Prompt.Qf(frac(b * h, 2)).h)}`],
        };
      }
      if (kd === 'trap') {
        const b1 = rng.int(4, 20),
          b2 = rng.int(5, 26),
          h = rng.int(3, 16);
        const v = frac((b1 + b2) * h, 2);
        return {
          p: Prompt.cat(`A trapezoid has bases ${b1} and ${b2} and height ${h}. Its area is`),
          a: Answer.num(v),
          params: { kd, b1, b2, h },
          steps: [`Average base × height = (${b1} + ${b2})/2 × ${h}.`, `= ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'rhombus') {
        const d1 = 2 * rng.int(2, 12);
        let d2 = 2 * rng.int(2, 15);
        if (d2 === d1) d2 += 4;
        if (rng.chance(0.5))
          return {
            p: Prompt.cat(`A rhombus has diagonals ${d1} and ${d2}. Its area is`),
            a: Answer.num((d1 * d2) / 2),
            params: { kd, d1, d2 },
            steps: [
              `Area of a rhombus: ${NS.m('\\frac{d_1 d_2}{2}')}.`,
              `${d1} × ${d2} / 2 = ${highlight((d1 * d2) / 2)}`,
            ],
          };
        const t = rng.pick(TRIPLES.slice(0, 3));
        const [a, b, c] = t;
        return {
          p: Prompt.cat(`A rhombus has diagonals ${2 * a} and ${2 * b}. Its perimeter is`),
          a: Answer.num(4 * c),
          params: { kd, a, b },
          steps: [
            `Half-diagonals ${a} and ${b} make a right triangle with the side: ${c}.`,
            `Perimeter = 4 × ${c} = ${highlight(4 * c)}`,
          ],
        };
      }
      if (kd === 'circle') {
        const d = 2 * rng.int(2, 15);
        return {
          p: Prompt.cat(`The area of a circle with diameter ${d} is kπ. k =`),
          a: Answer.num((d / 2) ** 2),
          params: { kd, d },
          steps: [`Radius ${d / 2}. Area = πr².`, `k = ${d / 2}² = ${highlight((d / 2) ** 2)}`],
        };
      }
      if (kd === 'circum') {
        const A0 = rng.int(2, 15) ** 2;
        const rr = Math.sqrt(A0);
        return {
          p: Prompt.cat(`A circle has area ${A0}π. Its circumference is kπ. k =`),
          a: Answer.num(2 * rr),
          params: { kd, A0 },
          steps: [`r² = ${A0}, so r = ${rr}.`, `C = 2πr, so k = ${highlight(2 * rr)}`],
        };
      }
      if (kd === 'equi') {
        const s = 2 * rng.int(2, 10);
        const v = frac(s * s, 4);
        return {
          p: Prompt.cat(`An equilateral triangle has side ${s}. Its area is k√3. k =`),
          a: Answer.num(v),
          params: { kd, s },
          steps: [
            `Area of an equilateral triangle: ${NS.m('\\frac{\\sqrt3}{4}s^2')}.`,
            `k = ${s}²/4 = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'sqdiag') {
        const d = rng.int(3, 20);
        const v = frac(d * d, 2);
        return {
          p: Prompt.cat(`A square has a diagonal of ${d}. Its area is`),
          a: Answer.num(v),
          params: { kd, d },
          steps: [
            `Area of a square from its diagonal: ${NS.m('\\frac{d^2}{2}')}.`,
            `${d * d}/2 = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const rr = rng.int(2, 12),
        ang = rng.pick([30, 45, 60, 72, 90, 120, 135, 150]);
      const v = frac(rr * rr * ang, 360);
      return {
        p: Prompt.cat(`A sector of a circle with radius ${rr} has a central angle of ${ang}°. Its area is kπ. k =`),
        a: Answer.num(v),
        params: { kd, rr, ang },
        steps: [`Sector = (angle/360) × πr² = ${ang}/360 × ${rr * rr}π.`, `k = ${highlight(Prompt.Qf(v).h)}`],
      };
    },
  });

  /* ---------- volume and surface area ---------- */
  // e.g. A cone has radius 3 and height 6. Its volume is kπ. k = ______
  defineGenerator({
    id: 'volume',
    trick: 'volume',
    col: { ms: 3, hs: 4 },
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms'
          ? ['box', 'boxSA', 'cubeSA', 'cyl', 'sphere', 'sphSA', 'sphSA', 'cone', 'boxDiag']
          : ['cubeSA', 'cyl', 'sphere', 'cone', 'sphSA', 'boxDiag']
      );
      if (kd === 'box') {
        const a = rng.int(2, 12),
          b = rng.int(2, 12),
          c = rng.int(2, 9);
        return {
          p: Prompt.cat(`A rectangular box is ${a} by ${b} by ${c}. Its volume is`),
          a: Answer.num(a * b * c),
          params: { kd, a, b, c },
          steps: [`${NS.m('V = lwh')}.`, `${a} × ${b} × ${c} = ${highlight(a * b * c)}`],
        };
      }
      if (kd === 'boxSA') {
        const a = rng.int(2, 10),
          b = rng.int(2, 10),
          c = rng.int(2, 9);
        const v = 2 * (a * b + b * c + a * c);
        return {
          p: Prompt.cat(`The surface area of ${NS.an(a)} ${a} by ${b} by ${c} box is`),
          a: Answer.num(v),
          params: { kd, a, b, c },
          steps: [`${NS.m('2(lw + wh + lh)')} = 2(${a * b} + ${b * c} + ${a * c}).`, `= ${highlight(v)}`],
        };
      }
      if (kd === 'cubeSA') {
        const s = rng.int(2, 12);
        return {
          p: Prompt.cat(`A cube has volume ${s ** 3}. Its total surface area is`),
          a: Answer.num(6 * s * s),
          params: { kd, s },
          steps: [`Edge = ∛${s ** 3} = ${s}.`, `6 × ${s}² = ${highlight(6 * s * s)}`],
        };
      }
      if (kd === 'cyl') {
        const rr = rng.int(2, 9),
          h = rng.int(2, 12);
        return {
          p: Prompt.cat(`A cylinder has radius ${rr} and height ${h}. Its volume is kπ. k =`),
          a: Answer.num(rr * rr * h),
          params: { kd, rr, h },
          steps: [`${NS.m('V = \\pi r^2 h')}.`, `k = ${rr * rr} × ${h} = ${highlight(rr * rr * h)}`],
        };
      }
      if (kd === 'sphere') {
        const rr = 3 * rng.int(1, 4);
        const v = frac(4 * rr ** 3, 3);
        return {
          p: Prompt.cat(`A sphere has radius ${rr}. Its volume is kπ. k =`),
          a: Answer.num(v),
          params: { kd, rr },
          steps: [`${NS.m('V = \\tfrac43 \\pi r^3')}.`, `k = 4/3 × ${rr ** 3} = ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'sphSA') {
        const rr = rng.int(2, 12);
        return {
          p: Prompt.cat(`A sphere has radius ${rr}. Its surface area is kπ. k =`),
          a: Answer.num(4 * rr * rr),
          params: { kd, rr },
          steps: [`Surface area: ${NS.m('4\\pi r^2')}.`, `k = 4 × ${rr * rr} = ${highlight(4 * rr * rr)}`],
        };
      }
      if (kd === 'cone') {
        const rr = rng.int(2, 9),
          h = 3 * rng.int(1, 5);
        return {
          p: Prompt.cat(`A cone has radius ${rr} and height ${h}. Its volume is kπ. k =`),
          a: Answer.num((rr * rr * h) / 3),
          params: { kd, rr, h },
          steps: [`${NS.m('V = \\tfrac13 \\pi r^2 h')}.`, `k = ${rr * rr} × ${h}/3 = ${highlight((rr * rr * h) / 3)}`],
        };
      }
      const [a, b, c, d] = rng.pick([
        [1, 2, 2, 3],
        [2, 3, 6, 7],
        [1, 4, 8, 9],
        [4, 4, 7, 9],
        [2, 6, 9, 11],
        [6, 6, 7, 11],
        [3, 4, 12, 13],
        [2, 10, 11, 15],
      ]);
      return {
        p: Prompt.cat(`The longest diagonal of ${NS.an(a)} ${a} by ${b} by ${c} box is`),
        a: Answer.num(d),
        params: { kd, a, b, c },
        steps: [`√(${a}² + ${b}² + ${c}²) = √${a * a + b * b + c * c}.`, `= ${highlight(d)}`],
      };
    },
  });

  /* ---------- Platonic solids & Euler ---------- */
  const SOLIDS = [
    ['tetrahedron', 4, 4, 6],
    ['cube', 6, 8, 12],
    ['octahedron', 8, 6, 12],
    ['dodecahedron', 12, 20, 30],
    ['icosahedron', 20, 12, 30],
  ];
  // Platonic solids and Euler. e.g. How many edges does a regular tetrahedron have? ______
  defineGenerator({
    id: 'platonic',
    trick: 'platonic',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      if (rng.chance(0.3)) {
        const F = rng.int(5, 20),
          V = rng.int(5, 20);
        const E = F + V - 2;
        return {
          p: Prompt.cat(`A convex polyhedron has ${F} faces and ${V} vertices. How many edges does it have?`),
          a: Answer.num(E),
          params: { F, V },
          steps: [`Euler: F + V − E = 2.`, `E = ${F} + ${V} − 2 = ${highlight(E)}`],
        };
      }
      const [name, F, V, E] = rng.pick(SOLIDS);
      const kd = rng.pick(['faces', 'vertices', 'edges']);
      const v = { faces: F, vertices: V, edges: E }[kd];
      return {
        p: Prompt.cat(`How many ${kd} does ${name === 'cube' ? 'a cube' : `a regular ${name}`} have?`),
        a: Answer.num(v),
        params: { name, kd },
        steps: [
          `${name[0].toUpperCase() + name.slice(1)}: ${F} faces, ${V} vertices, ${E} edges.`,
          `Answer: ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- coordinate geometry ---------- */
  // e.g. The slope of the line through (−5, 6) and (−3, 5) is ______
  defineGenerator({
    id: 'coord',
    trick: 'coordinate',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms'
          ? ['dist', 'slope', 'mid', 'lineSlope', 'lineSlope', 'yint']
          : ['dist', 'slope', 'lineSlope', 'ptLine', 'yint']
      );
      if (kd === 'dist') {
        const [a, b, c] = rng.pick(TRIPLES.slice(0, 4));
        const x1 = rng.int(-5, 6),
          y1 = rng.int(-5, 6);
        const sx = rng.sign(),
          sy = rng.sign();
        return {
          p: Prompt.cat(`The distance between (${x1}, ${y1}) and (${x1 + sx * a}, ${y1 + sy * b}) is`),
          a: Answer.num(c),
          params: { kd, x1, y1, a, b },
          steps: [
            `Changes: ${a} and ${b}. That's ${/^(8|1[18](?!\d))/.test(String(a)) ? 'an' : 'a'} ${a}–${b}–${c} triangle.`,
            `Distance ${highlight(c)}`,
          ],
        };
      }
      if (kd === 'mid') {
        const x1 = rng.int(-9, 12),
          x2 = rng.int(-9, 12),
          y1 = rng.int(-9, 9),
          y2 = rng.int(-9, 9);
        const v = frac(x1 + x2, 2);
        return {
          p: Prompt.cat(`The x-coordinate of the midpoint of (${x1}, ${y1}) and (${x2}, ${y2}) is`),
          a: Answer.num(v),
          params: { kd, x1, x2 },
          steps: [`Average the x's: (${x1} + ${x2})/2.`, `= ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      if (kd === 'slope') {
        const x1 = rng.int(-6, 6),
          y1 = rng.int(-6, 6);
        let x2 = rng.int(-6, 8);
        if (x2 === x1) x2 = x1 + 3;
        const y2 = rng.int(-6, 9);
        const v = frac(y2 - y1, x2 - x1);
        return {
          p: Prompt.cat(`The slope of the line through (${x1}, ${y1}) and (${x2}, ${y2}) is`),
          a: Answer.num(v),
          params: { kd, x1, y1, x2, y2 },
          steps: [
            `Rise over run: (${y2} − ${y1 < 0 ? `(${y1})` : y1})/(${x2} − ${x1 < 0 ? `(${x1})` : x1}) = ${y2 - y1}/${x2 - x1}.`,
            `= ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const a = rng.int(1, 9) * rng.sign(),
        b = rng.int(1, 9) * rng.sign(),
        c = rng.int(-20, 20);
      const lineEq = `${a === 1 ? '' : a === -1 ? '−' : a}x ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y = ${c}`;
      if (kd === 'lineSlope') {
        const v = frac(-a, b);
        return {
          p: Prompt.cat(`The slope of the line ${lineEq} is`),
          a: Answer.num(v),
          params: { kd, a, b, c },
          steps: [
            `For ${NS.m('Ax + By = C')}, the slope is ${NS.m('-\\frac AB')} = ${-a}/${b}.`,
            `= ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'yint') {
        const v = frac(c, b);
        return {
          p: Prompt.cat(`The y-intercept of the line ${lineEq} is`),
          a: Answer.num(v),
          params: { kd, a, b, c },
          steps: [`Set x = 0: ${b}y = ${c}.`, `y = ${highlight(Prompt.Qf(v).h)}`],
        };
      }
      const [A0, B0, C0] = rng.pick([
        [3, 4, 5],
        [4, 3, 5],
        [5, 12, 13],
        [12, 5, 13],
        [6, 8, 10],
        [8, 15, 17],
      ]);
      const sA = rng.sign(),
        sB = rng.sign();
      const cc = rng.int(-15, 15);
      const x0 = rng.int(-4, 6),
        y0 = rng.int(-4, 6);
      const v = frac(Math.abs(sA * A0 * x0 + sB * B0 * y0 + cc), C0);
      if (v.sign() === 0) return this.gen(rng, level);
      return {
        p: Prompt.cat(
          `The distance from (${x0}, ${y0}) to the line ${sA * A0}x ${sB < 0 ? '−' : '+'} ${B0}y${cc ? ` ${cc < 0 ? '−' : '+'} ${Math.abs(cc)}` : ''} = 0 is`
        ),
        a: Answer.num(v),
        params: { kd, A0, B0, sA, sB, cc, x0, y0 },
        steps: [
          `Distance: ${NS.m('\\frac{|Ax_0 + By_0 + C|}{\\sqrt{A^2 + B^2}}')}.`,
          `|${sA * A0 * x0} ${sB * B0 * y0 < 0 ? '−' : '+'} ${Math.abs(sB * B0 * y0)} ${cc < 0 ? '−' : '+'} ${Math.abs(cc)}| / ${C0} = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- conics ---------- */
  // e.g. The radius of the circle x² + y² − 4x + 6y + 9 = 0 is ______
  defineGenerator({
    id: 'conics',
    trick: 'conics',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['ellipseArea', 'circleR', 'ellipseStd']);
      if (kd === 'ellipseArea' || kd === 'ellipseStd') {
        const a = rng.int(2, 9),
          b = rng.int(2, 8);
        if (a === b) return this.gen(rng);
        if (kd === 'ellipseStd') {
          const A2 = b * b,
            B2 = a * a,
            Cc = a * a * b * b;
          return {
            p: Prompt.cat(
              'The area of the ellipse ',
              Prompt.L(`${A2}x^2 + ${B2}y^2 = ${Cc}`),
              ' is ',
              Prompt.L('k\\pi'),
              '. Find ',
              Prompt.L('k.')
            ),
            a: Answer.num(a * b),
            params: { a, b },
            steps: [
              `Divide by ${Cc}: x²/${a * a} + y²/${b * b} = 1, so the semi-axes are ${a} and ${b}.`,
              `Area = πab, k = ${highlight(a * b)}`,
            ],
          };
        }
        return {
          p: Prompt.cat(
            'The area of the ellipse ',
            Prompt.L(`\\frac{x^2}{${a * a}} + \\frac{y^2}{${b * b}} = 1`),
            ' is ',
            Prompt.L('k\\pi'),
            '. Find ',
            Prompt.L('k.')
          ),
          a: Answer.num(a * b),
          params: { a, b },
          steps: [`Semi-axes √${a * a} = ${a} and √${b * b} = ${b}.`, `Area = πab, k = ${highlight(a * b)}`],
        };
      }
      const [x, y, rr] = rng.pick([
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [1, 2, 0],
        [2, 3, 0],
        [4, 1, 0],
      ]);
      const h = x * rng.sign(),
        k = y * rng.sign();
      const R = rr || rng.int(2, 8);
      const c = h * h + k * k - R * R;
      return {
        p: Prompt.cat(
          'The radius of the circle ',
          Prompt.L(
            `x^2 + y^2 ${-2 * h < 0 ? '-' : '+'} ${Math.abs(2 * h)}x ${-2 * k < 0 ? '-' : '+'} ${Math.abs(2 * k)}y ${c === 0 ? '' : (c < 0 ? '- ' : '+ ') + Math.abs(c)} = 0`
          ),
          ' is'
        ),
        a: Answer.num(R),
        params: { h, k, R },
        steps: [
          `Center (${-(-h)}, ${k}): the opposites of half the x and y coefficients. r² = ${h * h} + ${k * k} ${c < 0 ? '+' : '−'} ${Math.abs(c)} = ${R * R}.`,
          `r = ${highlight(R)}`,
        ],
      };
    },
  });
})();

/* ---------- geometry facts ---------- */
(function () {
  const { H: Prompt, M: Maths, ans: Answer, q: frac, G: defineGenerator } = NS;
  const highlight = NS.hl;
  // Angle facts and similar triangles. e.g. Triangle ABC is similar to triangle DEF, with AB = 3 and DE = 6. If BC = 6, then EF = __ …
  defineGenerator({
    id: 'geofacts',
    trick: 'geoFacts',
    col: { ms: 3, hs: 2 },
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms'
          ? ['third', 'ext', 'comp', 'similar', 'isos']
          : ['third', 'ext', 'inscribed', 'similar', 'isos', 'comp']
      );
      if (kd === 'third') {
        const a = rng.int(25, 95),
          b = rng.int(20, 150 - a);
        return {
          p: Prompt.cat(`Two angles of a triangle measure ${a}° and ${b}°. The third angle measures`),
          suffix: '°',
          a: Answer.num(180 - a - b),
          params: { kd, a, b },
          steps: [`Angles in a triangle add to 180°.`, `180 − ${a} − ${b} = ${highlight(180 - a - b)}°`],
        };
      }
      if (kd === 'ext') {
        const a = rng.int(25, 80),
          b = rng.int(25, 80);
        return {
          p: Prompt.cat(
            `Two interior angles of a triangle are ${a}° and ${b}°. The exterior angle at the third vertex measures`
          ),
          suffix: '°',
          a: Answer.num(a + b),
          params: { kd, a, b },
          steps: [
            `An exterior angle equals the sum of the two remote interior angles.`,
            `${a} + ${b} = ${highlight(a + b)}°`,
          ],
        };
      }
      if (kd === 'comp') {
        const a = rng.int(12, 78);
        const sup = rng.chance(0.5);
        const v = (sup ? 180 : 90) - a;
        return {
          p: Prompt.cat(`The ${sup ? 'supplement' : 'complement'} of ${NS.an(a)} ${a}° angle measures`),
          suffix: '°',
          a: Answer.num(v),
          params: { kd, a, sup },
          steps: [
            `${sup ? 'Supplementary angles add to 180°' : 'Complementary angles add to 90°'}.`,
            `${sup ? 180 : 90} − ${a} = ${highlight(v)}°`,
          ],
        };
      }
      if (kd === 'isos') {
        const v = 2 * rng.int(10, 60) + (rng.chance(0.5) ? 1 : 0);
        const base = frac(180 - v, 2);
        return {
          p: Prompt.cat(`The vertex angle of an isosceles triangle is ${v}°. Each base angle measures`),
          suffix: '°',
          a: Answer.num(base),
          params: { kd, v },
          steps: [
            `The two base angles are equal and share 180 − ${v} = ${180 - v}°.`,
            `${180 - v} ÷ 2 = ${highlight(Prompt.Qf(base).h)}°`,
          ],
        };
      }
      if (kd === 'inscribed') {
        const arc = 2 * rng.int(15, 85);
        return {
          p: Prompt.cat(`An inscribed angle intercepts an arc of ${arc}°. The angle measures`),
          suffix: '°',
          a: Answer.num(arc / 2),
          params: { kd, arc },
          steps: [`An inscribed angle is half its intercepted arc.`, `${arc} ÷ 2 = ${highlight(arc / 2)}°`],
        };
      }
      const s1 = rng.int(3, 9);
      let s2 = rng.int(4, 15);
      if (s2 === s1) s2++;
      const t = rng.int(2, 12);
      const v = frac(t * s2, s1);
      return {
        p: Prompt.cat(
          `Triangle ABC is similar to triangle DEF, with AB = ${s1} and DE = ${s2}. If BC = ${t}, then EF =`
        ),
        a: Answer.num(v),
        params: { kd, s1, s2, t },
        steps: [`Scale factor: ${s2}/${s1}.`, `${t} × ${s2}/${s1} = ${highlight(Prompt.Qf(v).h)}`],
      };
    },
  });
})();

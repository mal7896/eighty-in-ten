/* ===== generators/middle-school.js: problem types from 88 official TMSCA middle school tests (2015–16 through 2022–23) =====
   Each generator is placed in the column where the type actually shows up on those tests. */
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
  const Qs = x => Prompt.Qf(x).h; // a value as a mixed number (markup)
  const Qp = x => (Frac.from(x).cmp(0) < 0 ? `(${Qs(x)})` : Qs(x)); // same, in parentheses when negative
  const Qi = x => Prompt.Qi(x).h; // a value as an improper fraction (slopes)
  // w/n in lowest terms for the steps, e.g. "6/8 = 3/4"
  const fr = (w, n) => {
    const v = frac(w, n);
    return Number(v.d) === n || v.isInt()
      ? v.isInt()
        ? `${w}/${n} = ${highlight(Qs(v))}`
        : highlight(Qs(v))
      : `${w}/${n} = ${highlight(Qs(v))}`;
  };
  // "1 way", "2 ways"
  const nways = n => `${n} way${n === 1 ? '' : 's'}`;
  const dec = x => Frac.from(x).toDecStr(); // a terminating value as a decimal
  const lin = (a, b) => NS.poly([a, b]).l; // LaTeX for ax + b
  // one term of a linear equation (cx), with its sign; lineL writes ax + by = c
  const term = (c, v, first) => {
    if (!c) return '';
    const s = c < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ';
    const a = Math.abs(c);
    return s + (a === 1 ? '' : a) + v;
  };
  const lineL = (a, b, c) => `${term(a, 'x', true)}${term(b, 'y', !a)} = ${c}`;
  const PN = {
    3: 'triangle',
    4: 'quadrilateral',
    5: 'pentagon',
    6: 'hexagon',
    7: 'heptagon',
    8: 'octagon',
    9: 'nonagon',
    10: 'decagon',
    11: 'undecagon',
    12: 'dodecagon',
  };
  // the name of an n-sided polygon
  const pname = n => PN[n] || `${n}-sided polygon`;
  // "a" or "an" before a word
  const art = s => (/^[aeiou]/.test(s) || NS.an(s) === 'an' ? 'an ' : 'a ') + s;
  // a set as LaTeX: {1, 2, 3}
  const setL = xs => `\\{${xs.join(', ')}\\}`;
  // n factorial
  const fact = n => {
    let f = 1;
    for (let i = 2; i <= n; i++) f *= i;
    return f;
  };
  const ways = s => 6 - Math.abs(7 - s); // ways two dice make sum s
  const ap = x => Frac.parseNum(x.toFixed(6)); // a float as an exact decimal, for estimates
  const TRI = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [20, 21, 29],
    [9, 40, 41],
    [6, 8, 10],
    [12, 16, 20],
  ];

  /* ---------- first four digits of a decimal ---------- */
  function expand(n, d) {
    const seen = new Map();
    let rem = n % d,
      s = '';
    while (rem && !seen.has(rem)) {
      seen.set(rem, s.length);
      rem *= 10;
      s += Math.floor(rem / d);
      rem %= d;
    }
    if (!rem) return { pre: s, rep: '' };
    const i = seen.get(rem);
    return { pre: s.slice(0, i), rep: s.slice(i) };
  }
  NS.decExpand = expand;
  // First digits of a decimal. e.g. The first four digits after the decimal point of 15/18 are 0.______
  defineGenerator({
    id: 'decDigits',
    trick: 'decimalDigits',
    col: { ms: 4, hs: 0 },
    w: 1.6,
    gen(rng, level, difficulty = 1) {
      const d = rng.pick(
        difficulty >= 2
          ? [27, 37, 54, 74, 111, 135, 148, 165, 185, 198, 222, 270, 297, 333, 370, 495, 555, 999]
          : [7, 11, 12, 13, 15, 18, 22, 27, 33, 36, 37, 44, 45, 55, 66, 74, 90, 99, 111, 135, 165, 198]
      );
      let a, rd;
      do {
        a = rng.int(1, d - 1);
        rd = d / Maths.gcd(a, d);
        let t = rd;
        while (t % 2 === 0) t /= 2;
        while (t % 5 === 0) t /= 5;
        if (t > 1) break;
      } while (true);
      const g = Maths.gcd(a, d),
        rn = a / g;
      const digits = String(Math.floor((a * 10000) / d)).padStart(4, '0');
      const { pre, rep } = expand(rn, rd);
      let shown = pre;
      while (shown.length < 7) shown += rep;
      const s1 = g > 1 ? `Reduce first: ${math(`\\tfrac{${a}}{${d}} = \\tfrac{${rn}}{${rd}}`)}. ` : '';
      const how =
        99 % rd === 0
          ? `Over 99 the two digits repeat: ${math(`\\tfrac{${rn}}{${rd}} = \\tfrac{${(rn * 99) / rd}}{99}`)}.`
          : 999 % rd === 0
            ? `Over 999 the three digits repeat: ${math(`\\tfrac{${rn}}{${rd}} = \\tfrac{${(rn * 999) / rd}}{999}`)}.`
            : rd % 9 === 0 || rd % 11 === 0
              ? `Split off what goes over 10, 100, …, then use the 9s or 11ths pattern.`
              : `Divide ${rn} by ${rd}.`;
      return {
        p: Prompt.cat('The first four digits after the decimal point of ', Prompt.frac(a, d), ' are'),
        pre: '0.',
        a: Answer.text(digits, 'word'),
        params: { a, d },
        steps: [
          s1 + how,
          `${math(`\\tfrac{${rn}}{${rd}}`)} = 0.${shown}…, so the first four digits are ${highlight(digits)}`,
        ],
      };
    },
  });

  /* ---------- clock hands ---------- */
  // e.g. The smaller angle between the hands of a clock at 11:10 is ______ °
  defineGenerator({
    id: 'clock',
    trick: 'clockAngles',
    col: { ms: 4, hs: 0 },
    gen(rng) {
      let h, mm;
      do {
        h = rng.int(1, 12);
        mm = rng.chance(0.65) ? 5 * rng.int(0, 11) : rng.int(1, 59);
      } while (h === 12 && mm === 0);
      const H2 = 60 * (h % 12) + mm,
        M2 = 12 * mm;
      const raw = Math.abs(H2 - M2);
      const big = raw > 360;
      const d = big ? 720 - raw : raw;
      const v = frac(d, 2);
      const tm = `${h}:${String(mm).padStart(2, '0')}`;
      return {
        p: Prompt.cat(`The smaller angle between the hands of a clock at ${tm} is`),
        suffix: '°',
        a: Answer.num(v),
        params: { h, mm },
        steps: [
          `Hour hand: 30 × ${h % 12} + ${mm} ÷ 2 = ${dec(frac(H2, 2))}° past 12. Minute hand: 6 × ${mm} = ${6 * mm}°.`,
          big
            ? `They are ${dec(frac(raw, 2))}° apart, more than 180°, so the smaller angle is 360° − ${dec(frac(raw, 2))}° = ${highlight(dec(v))}°`
            : `The difference is ${highlight(dec(v))}°`,
        ],
      };
    },
  });

  /* ---------- counting multiples ---------- */
  // e.g. How many positive integers less than 155 are divisible by 2 or 9? ______
  defineGenerator({
    id: 'countMult',
    trick: 'countMultiples',
    col: { ms: 2, hs: 0 },
    gen(rng) {
      const kd = rng.pick(['between', 'between', 'or', 'neither', 'terms']);
      if (kd === 'between') {
        const k = rng.int(3, 13),
          a = rng.int(5, 60),
          b = a + rng.int(30, 150);
        const hi = Math.floor((b - 1) / k),
          lo = Math.floor(a / k);
        const v = hi - lo;
        return {
          p: Prompt.cat(`How many integers between ${a} and ${b} are divisible by ${k}?`),
          a: Answer.num(v),
          params: { kd, k, a, b },
          steps: [
            `Multiples of ${k} below ${b}: ${b - 1} ÷ ${k} → ${hi} (drop the remainder). Multiples up to ${a}: ${a} ÷ ${k} → ${lo}.`,
            `${hi} − ${lo} = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'terms') {
        const a0 = rng.int(50, 200),
          d = rng.int(3, 12);
        const v = Math.ceil(a0 / d);
        return {
          p: Prompt.cat(`How many positive terms does the sequence ${a0}, ${a0 - d}, ${a0 - 2 * d}, … have?`),
          a: Answer.num(v),
          params: { kd, a0, d },
          steps: [
            `The terms are ${a0} − ${d}k for k = 0, 1, 2, …, and stay positive while ${d}k < ${a0}.`,
            `k can be 0 through ${v - 1}: ${highlight(v)} terms`,
          ],
        };
      }
      let a, b;
      do {
        a = rng.int(2, 9);
        b = rng.int(2, 11);
      } while (a >= b || b % a === 0);
      const L = (a * b) / Maths.gcd(a, b);
      const n = rng.int(40, 300);
      const N = kd === 'or' ? n - 1 : n;
      const fa = Math.floor(N / a),
        fb = Math.floor(N / b),
        fl = Math.floor(N / L);
      const either = fa + fb - fl;
      const v = kd === 'or' ? either : n - either;
      return {
        p:
          kd === 'or'
            ? Prompt.cat(`How many positive integers less than ${n} are divisible by ${a} or ${b}?`)
            : Prompt.cat(`How many integers from 1 to ${n} are divisible by neither ${a} nor ${b}?`),
        a: Answer.num(v),
        params: { kd, a, b, n },
        steps: [
          `Up to ${N}: multiples of ${a}: ${fa}; of ${b}: ${fb}; of both (multiples of ${L}): ${fl}.`,
          kd === 'or'
            ? `${fa} + ${fb} − ${fl} = ${highlight(v)}`
            : `Divisible by one or the other: ${fa} + ${fb} − ${fl} = ${either}. Neither: ${n} − ${either} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- absolute value equations ---------- */
  // e.g. The distance between the two solutions of |x + 6| = 14 is ______
  defineGenerator({
    id: 'absEq',
    trick: 'absSolutions',
    col: { ms: 3, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick(['sum', 'sum', 'larger', 'smaller', 'dist', 'gap', 'findC', 'findD']);
      if (kd === 'findC' || kd === 'findD') {
        const c = rng.int(-15, 15),
          d = rng.int(2, 25);
        const s1 = c - d,
          s2 = c + d;
        return {
          p: Prompt.cat(
            'The two solutions of ',
            Prompt.L('|x - c| = d'),
            ` are ${formatNum(s1)} and ${formatNum(s2)}. `,
            Prompt.L(kd === 'findC' ? 'c' : 'd'),
            ' ='
          ),
          a: Answer.num(kd === 'findC' ? c : d),
          params: { kd, s1, s2 },
          steps: [
            `The solutions sit ${math('d')} on either side of ${math('c')}, so ${math('c')} is their midpoint and ${math('d')} is half the distance between them.`,
            kd === 'findC'
              ? `${math('c')} = (${formatNum(s1)} + ${formatNum(s2)}) ÷ 2 = ${highlight(formatNum(c))}`
              : `${math('d')} = (${formatNum(s2)} − ${s1 < 0 ? `(${formatNum(s1)})` : formatNum(s1)}) ÷ 2 = ${highlight(d)}`,
          ],
        };
      }
      const a = rng.pick([1, 1, 2, 2, 3, 4, 5]);
      let b;
      do {
        b = rng.int(-15, 15);
      } while (!b);
      let c = kd === 'gap' ? Math.abs(b) + rng.int(1, 15) : rng.int(2, 30);
      const cS = kd === 'sum' && a === 1 && rng.chance(0.4) ? String(c + rng.pick([0.2, 0.5, 0.25, 0.4])) : String(c);
      const C = Frac.parseNum(cS);
      const x1 = C.sub(b).div(a),
        x2 = C.neg().sub(b).div(a);
      const eq = Prompt.L(`\\left|${lin(a, b)}\\right| = ${cS}`);
      const pre = {
        sum: 'The sum of the solutions of ',
        larger: 'The larger solution of ',
        smaller: 'The smaller solution of ',
        dist: 'The distance between the two solutions of ',
      }[kd];
      const p =
        kd === 'gap'
          ? Prompt.cat('How much greater is the positive solution of ', eq, ' than the negative solution?')
          : Prompt.cat(pre, eq, ' is');
      const both = `${math(`${lin(a, b)} = ${cS}`)} gives x = ${Qs(x1)}; ${math(`${lin(a, b)} = -${cS}`)} gives x = ${Qs(x2)}.`;
      let v, s2;
      if (kd === 'sum') {
        v = frac(-2 * b, a);
        return {
          p,
          a: Answer.num(v),
          params: { kd, a, b, c: cS },
          steps: [
            `The two solutions are mirror images around where ${math(lin(a, b))} = 0, which is x = ${Qs(frac(-b, a))}. The right side doesn't matter.`,
            `Sum = 2 × ${Qs(frac(-b, a))} = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'larger') {
        v = x1;
        s2 = `The larger one: ${highlight(Qs(v))}`;
      } else if (kd === 'smaller') {
        v = x2;
        s2 = `The smaller one: ${highlight(Qs(v))}`;
      } else {
        v = frac(2 * c, a);
        s2 = `${Qs(x1)} − (${Qs(x2)}) = ${highlight(Qs(v))}`;
      }
      return { p, a: Answer.num(v), params: { kd, a, b, c: cS }, steps: [both, s2] };
    },
  });

  /* ---------- absolute value inequalities ---------- */
  // e.g. The sum of the integral solutions of |4x − 1| < 26 is ______
  defineGenerator({
    id: 'absIneq',
    trick: 'absSolutions',
    col: { ms: 4, hs: 0 },
    w: 1.4,
    gen(rng, level, difficulty = 1) {
      const big = difficulty >= 2;
      const kd = rng.pick(['sumH', 'sumH', 'sumGen', 'count', 'chain']);
      const strict = rng.chance(0.3);
      const rel = strict ? '<' : '\\le';
      let a, b, c, lo, hi, p, setup;
      if (kd === 'chain') {
        a = rng.int(2, 7);
        b = rng.int(-9, 9);
        const L = rng.int(-20, 30),
          U = L + rng.int(15, 60);
        const xs = [];
        for (let x = -100; x <= 100; x++) {
          const y = a * x + b;
          if (strict ? L < y && y < U : L <= y && y <= U) xs.push(x);
        }
        if (xs.length < 2) return this.gen(rng);
        lo = xs[0];
        hi = xs[xs.length - 1];
        p = Prompt.cat('How many integers satisfy ', Prompt.L(`${L} ${rel} ${lin(a, b)} ${rel} ${U}`), '?');
        return {
          p,
          a: Answer.num(xs.length),
          params: { kd, a, b, L, U, strict },
          steps: [
            `Take ${formatNum(b)} from each part and divide by ${a}: x runs from ${Qs(frac(L - b, a))} to ${Qs(frac(U - b, a))}${strict ? ', ends not included' : ''}.`,
            `Integers ${formatNum(lo)} through ${formatNum(hi)}: ${highlight(xs.length)}`,
          ],
        };
      }
      if (kd === 'sumH') {
        a = 1;
        b = -rng.int(-12, big ? 45 : 15) || 7;
        c = rng.int(2, big ? 30 : 12);
      } else {
        a = rng.int(2, big ? 9 : 5);
        do {
          b = rng.int(big ? -40 : -12, big ? 40 : 12);
        } while (!b || b % a === 0);
        c = rng.int(a + 1, big ? 75 : 30);
      }
      const xs = [];
      for (let x = -100; x <= 100; x++) {
        const y = Math.abs(a * x + b);
        if (strict ? y < c : y <= c) xs.push(x);
      }
      lo = xs[0];
      hi = xs[xs.length - 1];
      const n = xs.length,
        sum = xs.reduce((s, x) => s + x, 0);
      const ineq = Prompt.L(`\\left|${lin(a, b)}\\right| ${rel} ${c}`);
      setup = `${math(`-${c} ${rel} ${lin(a, b)} ${rel} ${c}`)}, so x runs from ${Qs(frac(-c - b, a))} to ${Qs(frac(c - b, a))}${strict ? ', ends not included' : ''}: integers ${formatNum(lo)} through ${formatNum(hi)}.`;
      if (kd === 'count')
        return {
          p: Prompt.cat('How many integers are solutions of ', ineq, '?'),
          a: Answer.num(n),
          params: { kd, a, b, c, strict },
          steps: [setup, `${formatNum(hi)} − (${formatNum(lo)}) + 1 = ${highlight(n)}`],
        };
      return {
        p: Prompt.cat('The sum of the integral solutions of ', ineq, ' is'),
        a: Answer.num(sum),
        params: { kd, a, b, c, strict },
        steps: [
          setup,
          `${n} integers centered on ${Qs(frac(lo + hi, 2))}: sum = ${n} × ${Qp(frac(lo + hi, 2))} = ${highlight(formatNum(sum))}`,
        ],
      };
    },
  });

  /* ---------- geometric and harmonic means ---------- */
  // e.g. The geometric mean of 2, 4, and 8 is ______
  defineGenerator({
    id: 'means',
    trick: 'means',
    col: { ms: 3, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick(['harm2', 'harm2', 'geo2', 'geo3', 'geoRad', 'geoPow']);
      if (kd === 'harm2') {
        let a, b;
        do {
          a = rng.int(2, 24);
          b = rng.int(2, 24);
        } while (a >= b);
        const v = frac(2 * a * b, a + b);
        return {
          p: Prompt.cat(`The harmonic mean of ${a} and ${b} is`),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `Harmonic mean of two numbers: ${math('\\frac{2ab}{a + b}')}.`,
            `${math(`\\frac{2 \\cdot ${a} \\cdot ${b}}{${a + b}}`)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'geo2') {
        let k, x, y, a, b;
        do {
          k = rng.int(1, 7);
          x = rng.int(1, 6);
          y = rng.int(1, 6);
          a = k * x * x;
          b = k * y * y;
        } while (x >= y || b > 160 || a < 2);
        const v = k * x * y;
        return {
          p: Prompt.cat(`The positive geometric mean of ${a} and ${b} is`),
          a: Answer.num(v),
          params: { kd, xs: [a, b] },
          steps: [`Geometric mean: ${math(`\\sqrt{${a} \\cdot ${b}} = \\sqrt{${a * b}}`)}.`, `= ${highlight(v)}`],
        };
      }
      if (kd === 'geo3') {
        let g, a, b, c;
        for (;;) {
          g = rng.int(2, 12);
          const G3 = g ** 3;
          const ds = Maths.divisors(G3).filter(x => x <= 99 && x > 1);
          a = rng.pick(ds);
          const rest = G3 / a;
          const ds2 = Maths.divisors(rest).filter(x => x <= 99 && x > 1);
          b = rng.pick(ds2);
          c = rest / b;
          if (c > 1 && c <= 99 && a < b && b < c) break;
        }
        return {
          p: Prompt.cat(`The geometric mean of ${a}, ${b}, and ${c} is`),
          a: Answer.num(g),
          params: { kd, xs: [a, b, c] },
          steps: [
            `Geometric mean of three numbers: the cube root of their product.`,
            `${math(`\\sqrt[3]{${a} \\cdot ${b} \\cdot ${c}} = \\sqrt[3]{${a * b * c}}`)} = ${highlight(g)}`,
          ],
        };
      }
      if (kd === 'geoRad') {
        let a, b, s, t;
        for (;;) {
          a = rng.int(2, 30);
          b = rng.int(2, 30);
          if (a === b) continue;
          const n = a * b;
          s = 1;
          for (let i = 2; i * i <= n; i++) if (n % (i * i) === 0) s = i;
          t = n / (s * s);
          if (s > 1 && t > 1) break;
        }
        return {
          p: Prompt.cat(
            `The positive geometric mean of ${a} and ${b} is `,
            Prompt.L('a\\sqrt{b}'),
            ' in simplest form. ',
            Prompt.L('a + b'),
            ' ='
          ),
          a: Answer.num(s + t),
          params: { kd, a, b },
          steps: [
            `${math(`\\sqrt{${a} \\cdot ${b}} = \\sqrt{${a * b}} = \\sqrt{${s * s} \\cdot ${t}} = ${s}\\sqrt{${t}}`)}.`,
            `a + b = ${s} + ${t} = ${highlight(s + t)}`,
          ],
        };
      }
      // geoPow
      const pb = rng.pick([2, 3, 5]);
      if (rng.chance(0.5)) {
        const e = rng.int(2, 12);
        const v = 2 * e;
        return {
          p: Prompt.cat(
            'The geometric mean of ',
            Prompt.pow(pb, e),
            ', ',
            Prompt.pow(pb * pb, e),
            ' and ',
            Prompt.pow(pb ** 3, e),
            ' is ',
            Prompt.pow(pb, 'x'),
            '. ',
            Prompt.L('x'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, mode: 'stack', pb, e },
          steps: [
            `Write each as a power of ${pb}: ${math(`${pb}^{${e}}, ${pb}^{${2 * e}}, ${pb}^{${3 * e}}`)}.`,
            `Multiplying adds the exponents and the cube root divides by 3: (${e} + ${2 * e} + ${3 * e}) ÷ 3 = ${highlight(v)}`,
          ],
        };
      }
      const k = rng.pick([3, 4]);
      const es = Array.from({ length: k }, () => rng.int(3, 16));
      const sum = es.reduce((s, x) => s + x, 0);
      es[k - 1] += (k - (sum % k)) % k;
      const v = frac(
        es.reduce((s, x) => s + x, 0),
        k
      );
      const parts = [];
      es.forEach((e, i) => {
        if (i) parts.push(i === k - 1 ? ' and ' : ', ');
        parts.push(Prompt.pow(pb, e));
      });
      return {
        p: Prompt.cat('The geometric mean of ', ...parts, ' is ', Prompt.pow(pb, 'x'), '. ', Prompt.L('x'), ' ='),
        a: Answer.num(v),
        params: { kd, mode: 'list', pb, es },
        steps: [
          `The product is ${pb} to the ${es.join(' + ')} = ${es.reduce((s, x) => s + x, 0)}; the ${k === 3 ? 'cube' : 'fourth'} root divides that by ${k}.`,
          `x = the average exponent = ${highlight(Qs(v))}`,
        ],
      };
    },
  });

  /* ---------- equilateral triangles and regular hexagons ---------- */
  // e.g. The area of an equilateral triangle with side 8 is k√3. k = ______
  defineGenerator({
    id: 'equiTri',
    trick: 'equilateral',
    col: { ms: 3, hs: 0 },
    w: 1.5,
    gen(rng) {
      const kd = rng.pick(['sideA', 'sideA', 'sideA', 'heightA', 'sideH', 'heightP', 'perimA', 'hexA', 'areaS']);
      const K = Prompt.L('k\\sqrt{3}'),
        k = Prompt.L('k');
      if (kd === 'sideA') {
        const s = rng.int(3, 40);
        const v = frac(s * s, 4);
        return {
          p: Prompt.cat(`The area of an equilateral triangle with side ${s} is `, K, '. ', k, ' ='),
          a: Answer.num(v),
          params: { kd, s },
          steps: [`Area = ${math('\\frac{s^2}{4}\\sqrt3')}.`, `k = ${s * s} ÷ 4 = ${highlight(Qs(v))}`],
        };
      }
      if (kd === 'sideH') {
        const s = rng.int(3, 40);
        const v = frac(s, 2);
        return {
          p: Prompt.cat(`The height of an equilateral triangle with side ${s} is `, K, '. ', k, ' ='),
          a: Answer.num(v),
          params: { kd, s },
          steps: [`Height = ${math('\\frac{s}{2}\\sqrt3')}.`, `k = ${s} ÷ 2 = ${highlight(Qs(v))}`],
        };
      }
      if (kd === 'heightA' || kd === 'heightP') {
        const t = rng.int(2, 15);
        const hL = Prompt.L(`${t}\\sqrt{3}`);
        if (kd === 'heightA')
          return {
            p: Prompt.cat('The area of an equilateral triangle with height ', hL, ' is ', K, '. ', k, ' ='),
            a: Answer.num(t * t),
            params: { kd, t },
            steps: [
              `Height ${t}√3 means side ${2 * t} (the height is ${math('\\frac{s}{2}\\sqrt3')}). Area = ${math('\\frac{s^2}{4}\\sqrt3')}.`,
              `k = ${2 * t}² ÷ 4 = ${t}² = ${highlight(t * t)}`,
            ],
          };
        return {
          p: Prompt.cat('The perimeter of an equilateral triangle with height ', hL, ' is'),
          a: Answer.num(6 * t),
          params: { kd, t },
          steps: [`Height ${t}√3 means side ${2 * t}.`, `Perimeter = 3 × ${2 * t} = ${highlight(6 * t)}`],
        };
      }
      if (kd === 'perimA') {
        const s = rng.int(2, 20) * (rng.chance(0.5) ? 2 : 1);
        const v = frac(s * s, 4);
        return {
          p: Prompt.cat(`If the perimeter of an equilateral triangle is ${3 * s}, its area is `, K, '. ', k, ' ='),
          a: Answer.num(v),
          params: { kd, s },
          steps: [`Side = ${3 * s} ÷ 3 = ${s}.`, `k = ${s}² ÷ 4 = ${highlight(Qs(v))}`],
        };
      }
      if (kd === 'hexA') {
        const s = rng.int(2, 20);
        const v = frac(3 * s * s, 2);
        return {
          p: Prompt.cat(`The area of a regular hexagon with side ${s} is `, K, '. ', k, ' ='),
          a: Answer.num(v),
          params: { kd, s },
          steps: [
            `A regular hexagon is six equilateral triangles: ${math('6 \\cdot \\frac{s^2}{4}\\sqrt3 = \\frac{3s^2}{2}\\sqrt3')}.`,
            `k = 3 × ${s * s} ÷ 2 = ${highlight(Qs(v))}`,
          ],
        };
      }
      const s = 2 * rng.int(2, 15);
      const kk = (s * s) / 4;
      return {
        p: Prompt.cat('An equilateral triangle has area ', Prompt.L(`${kk}\\sqrt{3}`), '. Its side is'),
        a: Answer.num(s),
        params: { kd, kk },
        steps: [`${math('\\frac{s^2}{4}')} = ${kk}, so ${math('s^2')} = ${4 * kk}.`, `s = ${highlight(s)}`],
      };
    },
  });

  /* ---------- squares, circles, trapezoids and rhombuses ---------- */
  // e.g. A rectangle has a diagonal of 13 and a width of 12. Its length is ______
  defineGenerator({
    id: 'flatMore',
    trick: 'area',
    col: { ms: 3, hs: 0 },
    gen(rng) {
      const kd = rng.pick([
        'sqAreaDiag',
        'sqPerimA',
        'sqAreaP',
        'trapMedian',
        'rhombSide',
        'circCA',
        'circAD',
        'rectDiag',
        'isoTrap',
      ]);
      if (kd === 'sqAreaDiag') {
        const s = rng.chance(0.5) ? rng.int(3, 30) : 10 * rng.int(2, 90);
        return {
          p: Prompt.cat(
            `The diagonal of a square with area ${formatNum(s * s)} is `,
            Prompt.L('k\\sqrt{2}'),
            '. ',
            Prompt.L('k'),
            ' ='
          ),
          a: Answer.num(s),
          params: { kd, s },
          steps: [`Side = √${formatNum(s * s)} = ${s}.`, `Diagonal = side × √2, so k = ${highlight(s)}`],
        };
      }
      if (kd === 'sqPerimA') {
        const s = rng.int(3, 40);
        return {
          p: Prompt.cat(`If the perimeter of a square is ${4 * s}, its area is`),
          a: Answer.num(s * s),
          params: { kd, s },
          steps: [`Side = ${4 * s} ÷ 4 = ${s}.`, `Area = ${s}² = ${highlight(s * s)}`],
        };
      }
      if (kd === 'sqAreaP') {
        const s = rng.int(3, 40);
        return {
          p: Prompt.cat(`If the area of a square is ${s * s}, its perimeter is`),
          a: Answer.num(4 * s),
          params: { kd, s },
          steps: [`Side = √${s * s} = ${s}.`, `Perimeter = 4 × ${s} = ${highlight(4 * s)}`],
        };
      }
      if (kd === 'trapMedian') {
        const md = rng.int(4, 40),
          h = rng.int(2, 16);
        return {
          p: Prompt.cat(`A trapezoid has area ${md * h} and height ${h}. Its median is`),
          a: Answer.num(md),
          params: { kd, A0: md * h, h },
          steps: [
            `Area = median × height (the median is the average of the bases).`,
            `${md * h} ÷ ${h} = ${highlight(md)}`,
          ],
        };
      }
      if (kd === 'rhombSide') {
        const [a, b, c] = rng.pick(TRI.slice(0, 6));
        const t = rng.pick([1, 1, 2]);
        return {
          p: Prompt.cat(`The diagonals of a rhombus are ${2 * a * t} and ${2 * b * t}. Its side is`),
          a: Answer.num(c * t),
          params: { kd, d1: 2 * a * t, d2: 2 * b * t },
          steps: [
            `The diagonals cut each other in half at right angles: legs ${a * t} and ${b * t}.`,
            `Side = √(${a * t}² + ${b * t}²) = ${highlight(c * t)}`,
          ],
        };
      }
      if (kd === 'circCA') {
        const rr = rng.int(2, 25);
        return {
          p: Prompt.cat(`A circle has circumference ${2 * rr}π. Its area is kπ. `, Prompt.L('k'), ' ='),
          a: Answer.num(rr * rr),
          params: { kd, rr },
          steps: [`2πr = ${2 * rr}π, so r = ${rr}.`, `Area = πr², so k = ${highlight(rr * rr)}`],
        };
      }
      if (kd === 'circAD') {
        const rr = rng.int(2, 30);
        return {
          p: Prompt.cat(`If the area of a circle is ${rr * rr}π, then its diameter is`),
          a: Answer.num(2 * rr),
          params: { kd, rr },
          steps: [`r² = ${rr * rr}, so r = ${rr}.`, `Diameter = ${highlight(2 * rr)}`],
        };
      }
      if (kd === 'rectDiag') {
        const [a, b, c] = rng.pick(TRI.slice(0, 6));
        const t = rng.pick([1, 2, 3]);
        const [w, l] = rng.chance(0.5) ? [a, b] : [b, a];
        return {
          p: Prompt.cat(`A rectangle has a diagonal of ${c * t} and a width of ${w * t}. Its length is`),
          a: Answer.num(l * t),
          params: { kd, c: c * t, w: w * t },
          steps: [
            `The diagonal is the hypotenuse: ${math(`${c * t}^2 - ${w * t}^2 = ${(c * t) ** 2 - (w * t) ** 2}`)}.`,
            `Length = ${highlight(l * t)}`,
          ],
        };
      }
      const x = rng.int(40, 85);
      return {
        p: Prompt.cat(`One base angle of an isosceles trapezoid is ${x}°. The sum of its two largest angles is`),
        suffix: '°',
        a: Answer.num(2 * (180 - x)),
        params: { kd, x },
        steps: [
          `The angles are ${x}°, ${x}°, ${180 - x}° and ${180 - x}° (angles along a leg add to 180°).`,
          `2 × ${180 - x}° = ${highlight(2 * (180 - x))}°`,
        ],
      };
    },
  });

  /* ---------- spheres, tetrahedrons, pyramids, inner diagonals ---------- */
  // e.g. A square pyramid has a base edge of 6 and a height of 3. Its volume is ______
  defineGenerator({
    id: 'solids',
    trick: 'volume',
    col: { ms: 4, hs: 0 },
    gen(rng) {
      const kd = rng.pick(['sphSAtoV', 'sphSAtoR', 'cubeDiag', 'tetraSA', 'tetraV', 'hexaSA', 'pyramid', 'prismDiag2']);
      const k = Prompt.L('k');
      if (kd === 'sphSAtoV' || kd === 'sphSAtoR') {
        const rr = kd === 'sphSAtoV' ? 3 * rng.int(1, 5) : rng.int(2, 15);
        if (kd === 'sphSAtoR')
          return {
            p: Prompt.cat(`If the surface area of a sphere is ${4 * rr * rr}π, then its radius is`),
            a: Answer.num(rr),
            params: { kd, rr },
            steps: [`4πr² = ${4 * rr * rr}π, so r² = ${rr * rr}.`, `r = ${highlight(rr)}`],
          };
        const v = frac(4 * rr ** 3, 3);
        return {
          p: Prompt.cat(`A sphere has surface area ${4 * rr * rr}π. Its volume is kπ. `, k, ' ='),
          a: Answer.num(v),
          params: { kd, rr },
          steps: [
            `4πr² = ${4 * rr * rr}π, so r = ${rr}.`,
            `${math('V = \\tfrac43 \\pi r^3')}: k = 4 × ${rr ** 3} ÷ 3 = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'cubeDiag') {
        const e = rng.chance(0.5) ? rng.int(2, 30) : 10 * rng.int(3, 50);
        return {
          p: Prompt.cat(`The inner diagonal of a cube with edge ${e} is `, Prompt.L('k\\sqrt{3}'), '. ', k, ' ='),
          a: Answer.num(e),
          params: { kd, e },
          steps: [`Inner diagonal = ${math('\\sqrt{e^2 + e^2 + e^2} = e\\sqrt3')}.`, `k = ${highlight(e)}`],
        };
      }
      if (kd === 'tetraSA') {
        const s = rng.int(2, 30);
        return {
          p: Prompt.cat(
            `The surface area of a regular tetrahedron with edge ${s} is `,
            Prompt.L('k\\sqrt{3}'),
            '. ',
            k,
            ' ='
          ),
          a: Answer.num(s * s),
          params: { kd, s },
          steps: [
            `Four equilateral triangles: ${math('4 \\cdot \\frac{s^2}{4}\\sqrt3 = s^2\\sqrt3')}.`,
            `k = ${s}² = ${highlight(s * s)}`,
          ],
        };
      }
      if (kd === 'tetraV') {
        const s = rng.pick([3, 6, 6, 9, 12, 12, 15, 18]);
        const v = frac(s ** 3, 12);
        return {
          p: Prompt.cat(
            `The volume of a regular tetrahedron with edge ${s} is `,
            Prompt.L('k\\sqrt{2}'),
            '. ',
            k,
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, s },
          steps: [`${math('V = \\frac{s^3}{12}\\sqrt2')}.`, `k = ${s ** 3} ÷ 12 = ${highlight(Qs(v))}`],
        };
      }
      if (kd === 'hexaSA') {
        const s = rng.int(2, 25);
        return {
          p: Prompt.cat(`The surface area of a regular hexahedron with edge ${s} is`),
          a: Answer.num(6 * s * s),
          params: { kd, s },
          steps: [`A regular hexahedron is a cube: six ${s} × ${s} faces.`, `6 × ${s * s} = ${highlight(6 * s * s)}`],
        };
      }
      if (kd === 'pyramid') {
        const s = rng.int(3, 20),
          h = 3 * rng.int(1, 8);
        const v = (s * s * h) / 3;
        return {
          p: Prompt.cat(`A square pyramid has a base edge of ${s} and a height of ${h}. Its volume is`),
          a: Answer.num(v),
          params: { kd, s, h },
          steps: [`${math('V = \\tfrac13 \\cdot \\text{base} \\cdot h')} = ${s * s} × ${h} ÷ 3.`, `= ${highlight(v)}`],
        };
      }
      const [a, b, c] = rng.pick(TRI.slice(0, 6));
      const t = rng.pick([1, 1, 2, 3]);
      return {
        p: Prompt.cat(
          `The inner diagonal of ${NS.an(c * t)} ${c * t} by ${a * t} by ${b * t} box is `,
          Prompt.L('k\\sqrt{2}'),
          '. ',
          k,
          ' ='
        ),
        a: Answer.num(c * t),
        params: { kd, dims: [c * t, a * t, b * t] },
        steps: [
          `${a * t}² + ${b * t}² = ${c * t}², so the diagonal is ${math(`\\sqrt{${c * t}^2 + ${c * t}^2} = ${c * t}\\sqrt2`)}.`,
          `k = ${highlight(c * t)}`,
        ],
      };
    },
  });

  /* ---------- polygons: diagonals, triangles, perimeters ---------- */
  // e.g. The sum of the interior angles of a heptagon exceeds the sum for a pentagon by ______ °
  defineGenerator({
    id: 'polyMore',
    trick: 'polygons',
    col: { ms: 3, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick([
        'diagSides',
        'triVertex',
        'tri3',
        'perimExt',
        'sumExceeds',
        'sidesFromSum',
        'sidesFromInt',
        'central',
      ]);
      const divs = [3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36];
      if (kd === 'diagSides') {
        const n = rng.int(5, 30);
        const D = (n * (n - 3)) / 2;
        return {
          p: Prompt.cat(`A polygon with ${D} diagonals has how many sides?`),
          a: Answer.num(n),
          params: { kd, D },
          steps: [
            `${math('\\frac{n(n - 3)}{2}')} = ${D}, so ${math('n(n - 3)')} = ${2 * D}.`,
            `Two numbers 3 apart with product ${2 * D}: ${n} × ${n - 3}. n = ${highlight(n)}`,
          ],
        };
      }
      if (kd === 'triVertex') {
        const n = rng.int(5, 24);
        return {
          p: Prompt.cat(`How many triangles are formed by drawing every diagonal from one vertex of ${art(pname(n))}?`),
          a: Answer.num(n - 2),
          params: { kd, n },
          steps: [`The diagonals from one vertex cut an n-gon into n − 2 triangles.`, `${n} − 2 = ${highlight(n - 2)}`],
        };
      }
      if (kd === 'tri3') {
        const n = rng.int(5, 15);
        const v = Maths.C(n, 3);
        return {
          p: Prompt.cat(`How many triangles can be drawn using any three vertices of ${art(pname(n))}?`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `Any 3 of the ${n} vertices make a triangle: ${math(`\\binom{${n}}{3}`)}.`,
            `${n} × ${n - 1} × ${n - 2} ÷ 6 = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'perimExt') {
        const n = rng.pick(divs.filter(x => x <= 24));
        const s = rng.int(3, 30);
        return {
          p: Prompt.cat(
            `A regular polygon with an exterior angle of ${360 / n}° and a side of ${s} has a perimeter of`
          ),
          a: Answer.num(n * s),
          params: { kd, e: 360 / n, s },
          steps: [`Number of sides = 360 ÷ ${360 / n} = ${n}.`, `${n} × ${s} = ${highlight(n * s)}`],
        };
      }
      if (kd === 'sumExceeds') {
        const a = rng.int(7, 12),
          b = rng.int(3, a - 1);
        return {
          p: Prompt.cat(`The sum of the interior angles of ${art(pname(a))} exceeds the sum for ${art(pname(b))} by`),
          suffix: '°',
          a: Answer.num(180 * (a - b)),
          params: { kd, a, b },
          steps: [
            `Each extra side adds 180°. ${a} − ${b} = ${a - b} more sides.`,
            `${a - b} × 180° = ${highlight(180 * (a - b))}°`,
          ],
        };
      }
      if (kd === 'sidesFromSum') {
        const n = rng.int(5, 30);
        return {
          p: Prompt.cat(
            `If the interior angles of a polygon add to ${formatNum(180 * (n - 2))}°, the polygon has how many sides?`
          ),
          a: Answer.num(n),
          params: { kd, S: 180 * (n - 2) },
          steps: [`${formatNum(180 * (n - 2))} ÷ 180 = ${n - 2} triangles.`, `n = ${n - 2} + 2 = ${highlight(n)}`],
        };
      }
      if (kd === 'sidesFromInt') {
        const n = rng.pick(divs.filter(x => x >= 5));
        const ia = 180 - 360 / n;
        return {
          p: Prompt.cat(`A regular polygon with an interior angle of ${ia}° has how many sides?`),
          a: Answer.num(n),
          params: { kd, ia },
          steps: [`Exterior angle = 180° − ${ia}° = ${360 / n}°.`, `360 ÷ ${360 / n} = ${highlight(n)}`],
        };
      }
      const n = rng.pick(divs.filter(x => x >= 5 && x <= 12));
      return {
        p: Prompt.cat(`Each central angle of a regular ${pname(n)} measures`),
        suffix: '°',
        a: Answer.num(360 / n),
        params: { kd, n },
        steps: [`The ${n} central angles fill 360°.`, `360 ÷ ${n} = ${highlight(360 / n)}°`],
      };
    },
  });

  /* ---------- sets ---------- */
  const SETW = [
    'texas',
    'planet',
    'hornets',
    'numbers',
    'triangle',
    'square',
    'prism',
    'compute',
    'factor',
    'median',
    'graphic',
    'fourth',
    'dolphin',
    'monkey',
    'climb',
    'throws',
    'blacksmith',
  ];
  // Sets and Venn diagrams. e.g. If A = {s, q, u, a, r, e} and B = {n, u, m, b, e, r}, then the number of elements in A ∪ …
  defineGenerator({
    id: 'setsMore',
    trick: 'sets',
    col: { ms: 3, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick(['kSub', 'kSub', 'nFromSub', 'even', 'twoOr', 'unionInter', 'moreSub']);
      if (kd === 'kSub') {
        const w = rng.pick(SETW.filter(x => x.length <= 9));
        const n = w.length,
          k = rng.int(1, Math.min(4, n - 1));
        const v = Maths.C(n, k);
        return {
          p: Prompt.cat(`How many ${k}-element subsets does `, Prompt.L(setL(w.split(''))), ' have?'),
          a: Answer.num(v),
          params: { kd, n, k },
          steps: [`Choose ${k} of the ${n} elements: ${math(`\\binom{${n}}{${k}}`)}.`, `= ${highlight(v)}`],
        };
      }
      if (kd === 'nFromSub') {
        const n = rng.int(3, 11);
        return {
          p: Prompt.cat(`A set with ${formatNum(2 ** n)} subsets has how many elements?`),
          a: Answer.num(n),
          params: { kd, N: 2 ** n },
          steps: [
            `A set with n elements has ${math('2^n')} subsets.`,
            `${formatNum(2 ** n)} = ${math(`2^{${n}}`)}, so n = ${highlight(n)}`,
          ],
        };
      }
      if (kd === 'even') {
        const n = rng.int(3, 10);
        return {
          p: Prompt.cat(`A set with ${n} elements has how many subsets with an even number of elements?`),
          a: Answer.num(2 ** (n - 1)),
          params: { kd, n },
          steps: [
            `Exactly half of the ${math(`2^{${n}}`)} subsets have an even count (the empty set counts as even).`,
            `${math(`2^{${n - 1}}`)} = ${highlight(2 ** (n - 1))}`,
          ],
        };
      }
      if (kd === 'moreSub') {
        const n = rng.int(4, 8),
          k = rng.int(2, n - 1);
        const L = 'abcdefgh'.split('');
        const v = 2 ** n - 2 ** k;
        return {
          p: Prompt.cat(
            'How many more subsets does ',
            Prompt.L(setL(L.slice(0, n))),
            ' have than ',
            Prompt.L(setL(L.slice(0, k))),
            '?'
          ),
          a: Answer.num(v),
          params: { kd, n, k },
          steps: [`${math(`2^{${n}} - 2^{${k}}`)} = ${2 ** n} − ${2 ** k}.`, `= ${highlight(v)}`],
        };
      }
      if (kd === 'twoOr') {
        const w = rng.pick(SETW.filter(x => x.length >= 6 && x.length <= 9));
        const n = w.length;
        const k1 = rng.int(1, 3),
          k2 = rng.int(k1 + 1, n - 1);
        const v = Maths.C(n, k1) + Maths.C(n, k2);
        return {
          p: Prompt.cat(`How many subsets of `, Prompt.L(setL(w.split(''))), ` have either ${k1} or ${k2} elements?`),
          a: Answer.num(v),
          params: { kd, n, k1, k2 },
          steps: [
            `${math(`\\binom{${n}}{${k1}} + \\binom{${n}}{${k2}}`)} = ${Maths.C(n, k1)} + ${Maths.C(n, k2)}.`,
            `= ${highlight(v)}`,
          ],
        };
      }
      // union / intersection of the letters of two words
      let w1, w2, A1, B1, I;
      do {
        w1 = rng.pick(SETW);
        w2 = rng.pick(SETW);
        A1 = w1.split('').slice(0, 6);
        B1 = w2.split('').slice(0, 6);
        I = A1.filter(x => B1.includes(x));
      } while (w1 === w2 || I.length < 1);
      const U = A1.length + B1.length - I.length;
      const ask = rng.pick(['union', 'inter', 'both']);
      const v = ask === 'union' ? U : ask === 'inter' ? I.length : U + I.length;
      const q2 =
        ask === 'union'
          ? Prompt.cat(Prompt.L('A \\cup B'), ' has how many elements?')
          : ask === 'inter'
            ? Prompt.cat(Prompt.L('A \\cap B'), ' has how many elements?')
            : Prompt.cat(
                'the number of elements in ',
                Prompt.L('A \\cup B'),
                ' plus the number in ',
                Prompt.L('A \\cap B'),
                ' is'
              );
      return {
        p: Prompt.cat('If ', Prompt.L(`A = ${setL(A1)}`), ' and ', Prompt.L(`B = ${setL(B1)}`), ', then ', q2),
        a: Answer.num(v),
        params: { kd, A1, B1, ask },
        steps: [
          `Shared letters: ${math(I.join(', '))} (${I.length}). Union: ${A1.length} + ${B1.length} − ${I.length} = ${U}.`,
          ask === 'union'
            ? `${highlight(U)}`
            : ask === 'inter'
              ? `${highlight(I.length)}`
              : `${U} + ${I.length} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- dice, odds and probability ---------- */
  // e.g. A die is rolled twice. The probability of getting a 2 every time is ______
  defineGenerator({
    id: 'diceMore',
    trick: 'probability',
    col: { ms: 4, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick([
        'sumOr',
        'sumOr',
        'less',
        'between',
        'odds',
        'd4',
        'divisor',
        'oddsToP',
        'repeat',
        'marbles',
      ]);
      const tbl = 'Ways for sums 2 to 12 with two dice: 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1 (out of 36).';
      if (kd === 'sumOr') {
        let s, t;
        do {
          s = rng.int(2, 12);
          t = rng.int(2, 12);
        } while (s >= t);
        const w = ways(s) + ways(t);
        const v = frac(w, 36);
        return {
          p: Prompt.cat(`Two dice are rolled. The probability of a sum of ${s} or ${t} is`),
          a: Answer.num(v),
          params: { kd, s, t },
          steps: [`${s}: ${nways(ways(s))}; ${t}: ${nways(ways(t))}.`, `${w} out of 36: ${fr(w, 36)}`],
        };
      }
      if (kd === 'less' || kd === 'between') {
        let lo, hi;
        if (kd === 'less') {
          lo = 2;
          hi = rng.int(3, 9) - 1;
        } else {
          lo = rng.int(3, 8);
          hi = lo + rng.int(1, 3);
        }
        let w = 0;
        for (let s = lo; s <= hi; s++) w += ways(s);
        const v = frac(w, 36);
        const p =
          kd === 'less'
            ? Prompt.cat(`Two dice are rolled. The probability the sum is less than ${hi + 1} is`)
            : Prompt.cat(`Two dice are rolled. The probability the sum is between ${lo} and ${hi}, inclusive, is`);
        return {
          p,
          a: Answer.num(v),
          params: { kd, lo, hi },
          steps: [tbl, `Sums ${lo} to ${hi}: ${w} ways out of 36. ${fr(w, 36)}`],
        };
      }
      if (kd === 'odds') {
        const s = rng.int(2, 12);
        const w = ways(s);
        const g = Maths.gcd(w, 36 - w);
        const ans = `${w / g}:${(36 - w) / g}`;
        return {
          p: Prompt.cat(`Two dice are rolled. What are the odds that the sum is ${s}?`),
          a: Answer.text(ans, 'ratio'),
          params: { kd, s },
          steps: [`Odds compare ways for to ways against: ${w} to ${36 - w}.`, `In lowest terms: ${highlight(ans)}`],
        };
      }
      if (kd === 'd4') {
        const s = rng.int(2, 8);
        const w = 4 - Math.abs(5 - s);
        const v = frac(w, 16);
        return {
          p: Prompt.cat(`Two 4-sided dice are rolled. The probability their sum is ${s} is`),
          a: Answer.num(v),
          params: { kd, s },
          steps: [`16 outcomes. Sums 2 to 8 happen 1, 2, 3, 4, 3, 2, 1 ways.`, `${fr(w, 16)}`],
        };
      }
      if (kd === 'divisor') {
        const n = rng.pick([6, 8, 10, 12, 15, 16, 18, 20, 24, 30, 36]);
        const d = Maths.divisors(n).length;
        const v = frac(d, n);
        return {
          p: Prompt.cat(
            `A number is chosen at random from the first ${n} counting numbers. The probability it is a divisor of ${n} is`
          ),
          a: Answer.num(v),
          params: { kd, n },
          steps: [`Divisors of ${n}: ${Maths.divisors(n).join(', ')} (${d} of them).`, `${fr(d, n)}`],
        };
      }
      if (kd === 'oddsToP') {
        let a, b;
        do {
          a = rng.int(1, 12);
          b = rng.int(1, 12);
        } while (Maths.gcd(a, b) !== 1 || a === b);
        const v = frac(b, a + b);
        return {
          p: Prompt.cat(`If the odds of losing a game are ${a} : ${b}, the probability of winning is`),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `Odds of losing ${a} : ${b} means ${a} losing for every ${b} winning, ${a + b} in all.`,
            `P(win) = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'repeat') {
        const n = rng.int(2, 3),
          f = rng.int(1, 6);
        const v = frac(1, 6 ** n);
        return {
          p: Prompt.cat(
            `A die is rolled ${n === 2 ? 'twice' : 'three times'}. The probability of getting ${NS.an(f)} ${f} every time is`
          ),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `Each roll is ${NS.an(f)} ${f} with probability 1/6, and the rolls are independent.`,
            `${math(`\\left(\\tfrac16\\right)^{${n}}`)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      const red = rng.int(2, 9),
        blue = rng.int(2, 9);
      const k = rng.int(1, 15);
      const v = frac(red, red + blue + k);
      return {
        p: Prompt.cat(
          `A bag has ${red} red, ${blue} blue and k green marbles. If the probability of drawing a red marble is `,
          Prompt.Qi(v),
          ', then ',
          Prompt.L('k'),
          ' ='
        ),
        a: Answer.num(k),
        params: { kd, red, blue, P: [Number(v.n), Number(v.d)] },
        steps: [
          `${red} red out of the total: total = ${red} ÷ ${Qs(v)} = ${red + blue + k}.`,
          `k = ${red + blue + k} − ${red} − ${blue} = ${highlight(k)}`,
        ],
      };
    },
  });

  /* ---------- arrangements and committees ---------- */
  const WORDS = [
    'summer',
    'letter',
    'coffee',
    'banana',
    'pepper',
    'pizza',
    'cookie',
    'google',
    'puppy',
    'tomato',
    'llama',
    'balloon',
    'racecar',
    'dallas',
    'texas',
    'abilene',
    'amarillo',
    'tennessee',
    'mississippi',
    'number',
  ];
  // Permutations, combinations, factorials. e.g. How many ways can a committee of 2 be chosen from 8 people? ______
  defineGenerator({
    id: 'arrange',
    trick: 'counting',
    col: { ms: 4, hs: 0 },
    w: 1.2,
    gen(rng) {
      const kd = rng.pick(['word', 'word', 'word', 'line', 'committee', 'outfits']);
      if (kd === 'word') {
        const w = rng.pick(WORDS);
        const cnt = {};
        for (const ch of w) cnt[ch] = (cnt[ch] || 0) + 1;
        const reps = Object.entries(cnt).filter(([, c]) => c > 1);
        let v = fact(w.length);
        reps.forEach(([, c]) => {
          v /= fact(c);
        });
        return {
          p: Prompt.cat(
            `How many distinct ${w.length}-letter arrangements can be made from the letters of the word ${w.toUpperCase()}?`
          ),
          a: Answer.num(v),
          params: { kd, w },
          steps: [
            reps.length
              ? `${w.length} letters with repeats ${reps.map(([ch, c]) => `${ch.toUpperCase()} × ${c}`).join(', ')}: ${math(`\\frac{${w.length}!}{${reps.map(([, c]) => c + '!').join('\\,')}}`)}.`
              : `${w.length} different letters: ${w.length}!.`,
            `= ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'line') {
        const n = rng.int(4, 9);
        return {
          p: Prompt.cat(`In how many ways can ${n} people stand in a straight line?`),
          a: Answer.num(fact(n)),
          params: { kd, n },
          steps: [
            `${n} choices for first place, ${n - 1} for second, and so on: ${n}!.`,
            `= ${highlight(formatNum(fact(n)))}`,
          ],
        };
      }
      if (kd === 'committee') {
        const n = rng.int(6, 15),
          k = rng.int(2, 4);
        const v = Maths.C(n, k);
        return {
          p: Prompt.cat(`How many ways can a committee of ${k} be chosen from ${n} people?`),
          a: Answer.num(v),
          params: { kd, n, k },
          steps: [`Order doesn't matter: ${math(`\\binom{${n}}{${k}}`)}.`, `= ${highlight(v)}`],
        };
      }
      const a = rng.int(2, 8),
        b = rng.int(2, 6),
        c = rng.int(2, 7);
      return {
        p: Prompt.cat(
          `Joe has ${a} ties, ${b} pairs of pants and ${c} shirts. How many outfits of one tie, one pair of pants and one shirt can he make?`
        ),
        a: Answer.num(a * b * c),
        params: { kd, xs: [a, b, c] },
        steps: [`Multiply the choices.`, `${a} × ${b} × ${c} = ${highlight(a * b * c)}`],
      };
    },
  });

  /* ---------- polygonal numbers: sums and reverses ---------- */
  // e.g. The sum of the 7th and 8th triangular numbers is ______
  defineGenerator({
    id: 'polyNum',
    trick: 'polygonal',
    col: { ms: 3, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick(['triPair', 'triPair', 'pentTri', 'pentInv', 'triInv', 'triRecip', 'hex', 'pentBig']);
      const T = n => (n * (n + 1)) / 2,
        P = n => (n * (3 * n - 1)) / 2;
      if (kd === 'triPair') {
        const k = rng.int(4, 30);
        const v = (k + 1) ** 2;
        return {
          p: Prompt.cat(`The sum of the ${NS.ord(k)} and ${NS.ord(k + 1)} triangular numbers is`),
          a: Answer.num(v),
          params: { kd, k },
          steps: [
            `Two triangular numbers in a row always make a square: the ${NS.ord(k)} plus the ${NS.ord(k + 1)} is ${k + 1}².`,
            `${T(k)} + ${T(k + 1)} = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'pentTri') {
        const n = rng.int(4, 25);
        const v = 2 * n * n;
        return {
          p: Prompt.cat(`The sum of the ${NS.ord(n)} pentagonal number and the ${NS.ord(n)} triangular number is`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [`${math('\\frac{n(3n - 1)}{2} + \\frac{n(n + 1)}{2} = 2n^2')}.`, `2 × ${n}² = ${highlight(v)}`],
        };
      }
      if (kd === 'pentInv' || kd === 'triInv') {
        const n = rng.int(5, 30);
        const val = kd === 'pentInv' ? P(n) : T(n);
        return {
          p: Prompt.cat(
            `If ${formatNum(val)} is the ${math('n')}th ${kd === 'pentInv' ? 'pentagonal' : 'triangular'} number, then `,
            Prompt.L('n'),
            ' ='
          ),
          a: Answer.num(n),
          params: { kd, val },
          steps: [
            kd === 'pentInv'
              ? `${math('n(3n - 1)')} = ${2 * val}. Try n near ${math(`\\sqrt{${2 * val}/3}`)}.`
              : `${math('n(n + 1)')} = ${2 * val}: two consecutive numbers near ${math(`\\sqrt{${2 * val}}`)}.`,
            `n = ${highlight(n)}`,
          ],
        };
      }
      if (kd === 'triRecip') {
        const n = rng.int(3, 12);
        const v = frac(2 * n, n + 1);
        return {
          p: Prompt.cat(`The sum of the reciprocals of the first ${n} triangular numbers is`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `${math('\\frac{2}{n(n + 1)} = 2\\left(\\frac1n - \\frac1{n + 1}\\right)')}, so the sum telescopes to ${math('2\\left(1 - \\frac1{n + 1}\\right) = \\frac{2n}{n + 1}')}.`,
            `${math(`\\frac{${2 * n}}{${n + 1}}`)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'hex') {
        const n = rng.int(4, 30);
        const v = n * (2 * n - 1);
        return {
          p: Prompt.cat(`The ${NS.ord(n)} hexagonal number is`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [`Hexagonal: ${math('n(2n - 1)')}.`, `${n} × ${2 * n - 1} = ${highlight(v)}`],
        };
      }
      const n = rng.int(20, 60);
      return {
        p: Prompt.cat(`The ${NS.ord(n)} pentagonal number is`),
        a: Answer.num(P(n)),
        params: { kd, n },
        steps: [
          `Pentagonal: ${math('\\frac{n(3n - 1)}{2}')}.`,
          `${n} × ${3 * n - 1} ÷ 2 = ${highlight(formatNum(P(n)))}`,
        ],
      };
    },
  });

  /* ---------- lines: slopes, intercepts, parallel and perpendicular ---------- */
  // e.g. The slope of the line through (−8, −5) with an x-intercept of −6 is ______
  defineGenerator({
    id: 'lineMore',
    trick: 'coordinate',
    col: { ms: 3, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick([
        'slopeInt',
        'perpStd',
        'parA',
        'perpA',
        'intSum',
        'perpBis',
        'throughC',
        'ptXint',
        'midSum',
      ]);
      const nz = (lo, hi) => {
        let x;
        do {
          x = rng.int(lo, hi);
        } while (!x);
        return x;
      };
      if (kd === 'slopeInt') {
        const a = nz(-9, 9),
          b = nz(-9, 9);
        const v = frac(-b, a);
        return {
          p: Prompt.cat(`The slope of a line with x-intercept ${formatNum(a)} and y-intercept ${formatNum(b)} is`),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `It passes through (${formatNum(a)}, 0) and (0, ${formatNum(b)}). Slope = −(y-intercept) ÷ (x-intercept).`,
            `${math(`-\\frac{${b}}{${a}}`)} = ${highlight(Qi(v))}`,
          ],
        };
      }
      if (kd === 'perpStd') {
        const a = nz(-9, 9),
          b = nz(-9, 9),
          c = rng.int(-20, 20);
        const v = frac(b, a);
        return {
          p: Prompt.cat('The slope of a line perpendicular to ', Prompt.L(lineL(a, b, c)), ' is'),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `The line's slope is ${math('-\\frac{A}{B}')} = ${Qi(frac(-a, b))}. Perpendicular: flip it and change the sign, ${math('\\frac{B}{A}')}.`,
            `${highlight(Qi(v))}`,
          ],
        };
      }
      if (kd === 'parA' || kd === 'perpA') {
        const a1 = nz(-9, 9),
          b1 = nz(-9, 9);
        const t = rng.int(2, 4) * rng.sign();
        const b2 = b1 * t;
        // parallel: A/b2 = a1/b1 → A = a1·t. perpendicular: (a1/b1)(A/b2) = −1 → A = −b1·b2/a1
        let A0 = kd === 'parA' ? a1 * t : (-b1 * b2) / a1;
        if (!Number.isInteger(A0) || !A0) return this.gen(rng);
        return {
          p: Prompt.cat(
            Prompt.L(lineL(a1, b1, rng.int(1, 20))),
            ' and ',
            Prompt.L(`Ax${b2 < 0 ? ' - ' : ' + '}${Math.abs(b2)}y = ${rng.int(1, 30)}`),
            ` are ${kd === 'parA' ? 'parallel' : 'perpendicular'}. `,
            Prompt.L('A'),
            ' ='
          ),
          a: Answer.num(A0),
          params: { kd, a1, b1, b2 },
          steps: [
            `Slopes: ${Qi(frac(-a1, b1))} and ${math(`-\\frac{A}{${b2}}`)}.`,
            kd === 'parA'
              ? `Equal slopes: A = ${a1} × ${b2} ÷ ${b1} = ${highlight(formatNum(A0))}`
              : `Product of slopes −1: A = −${b1 < 0 ? `(${b1})` : b1} × ${b2 < 0 ? `(${b2})` : b2} ÷ ${a1 < 0 ? `(${a1})` : a1} = ${highlight(formatNum(A0))}`,
          ],
        };
      }
      if (kd === 'intSum') {
        const a = nz(-6, 6),
          b = nz(-6, 6);
        const c = a * b * rng.int(-5, 5) || a * b;
        const v = c / a + c / b;
        return {
          p: Prompt.cat('The sum of the x-intercept and the y-intercept of ', Prompt.L(lineL(a, b, c)), ' is'),
          a: Answer.num(v),
          params: { kd, a, b, c },
          steps: [
            `x-intercept: ${formatNum(c)} ÷ ${a < 0 ? `(${formatNum(a)})` : a} = ${formatNum(c / a)}. y-intercept: ${formatNum(c)} ÷ ${b < 0 ? `(${formatNum(b)})` : b} = ${formatNum(c / b)}.`,
            `Sum: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'perpBis') {
        const x1 = rng.int(-9, 9),
          y1 = rng.int(-9, 9);
        let x2, y2;
        do {
          x2 = rng.int(-9, 9);
          y2 = rng.int(-9, 9);
        } while (y2 === y1);
        const v = frac(-(x2 - x1), y2 - y1);
        return {
          p: Prompt.cat(
            `The slope of the perpendicular bisector of the segment from (${formatNum(x1)}, ${formatNum(y1)}) to (${formatNum(x2)}, ${formatNum(y2)}) is`
          ),
          a: Answer.num(v),
          params: { kd, x1, y1, x2, y2 },
          steps: [
            `Segment slope: ${x2 === x1 ? 'vertical, so the bisector is horizontal' : Qi(frac(y2 - y1, x2 - x1)) + '. The bisector is perpendicular: negative reciprocal'}.`,
            `${highlight(Qi(v))}`,
          ],
        };
      }
      if (kd === 'throughC') {
        const a = nz(-9, 9),
          b = nz(-9, 9),
          x = rng.int(-12, 12),
          y = rng.int(-12, 12);
        const v = a * x + b * y;
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(lineL(a, b, 'C')),
            ` passes through (${formatNum(x)}, ${formatNum(y)}), then `,
            Prompt.L('C'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b, x, y },
          steps: [
            `Substitute the point.`,
            `${a}(${formatNum(x)}) + ${b < 0 ? `(${b})` : b}(${formatNum(y)}) = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'ptXint') {
        const xi = rng.int(-10, 12);
        let x0, y0;
        do {
          x0 = rng.int(-9, 12);
          y0 = rng.int(-9, 12);
        } while (x0 === xi || !y0);
        const v = frac(y0, x0 - xi);
        return {
          p: Prompt.cat(
            `The slope of the line through (${formatNum(x0)}, ${formatNum(y0)}) with an x-intercept of ${formatNum(xi)} is`
          ),
          a: Answer.num(v),
          params: { kd, xi, x0, y0 },
          steps: [
            `Two points: (${formatNum(xi)}, 0) and (${formatNum(x0)}, ${formatNum(y0)}).`,
            `${formatNum(y0)} ÷ ${x0 - xi < 0 ? `(${formatNum(x0 - xi)})` : formatNum(x0 - xi)} = ${highlight(Qi(v))}`,
          ],
        };
      }
      const x1 = rng.int(-9, 12),
        y1 = rng.int(-9, 12),
        x2 = rng.int(-9, 12),
        y2 = rng.int(-9, 12);
      const v = frac(x1 + x2 + y1 + y2, 2);
      return {
        p: Prompt.cat(
          `The midpoint of (${formatNum(x1)}, ${formatNum(y1)}) and (${formatNum(x2)}, ${formatNum(y2)}) is ${math('(a, b)')}. `,
          Prompt.L('a + b'),
          ' ='
        ),
        a: Answer.num(v),
        params: { kd, x1, y1, x2, y2 },
        steps: [
          `${math('a')} = (${formatNum(x1)} + ${formatNum(x2)}) ÷ 2, ${math('b')} = (${formatNum(y1)} + ${formatNum(y2)}) ÷ 2. Add all four and halve.`,
          `${formatNum(x1 + x2 + y1 + y2)} ÷ 2 = ${highlight(Qs(v))}`,
        ],
      };
    },
  });

  /* ---------- parabolas: shifted vertices, axis of symmetry, number of real roots ---------- */
  // e.g. If f(x) = x² − 12x + 4, then f(x − 1) has an axis of symmetry of x = ______
  defineGenerator({
    id: 'vertexMore',
    trick: 'vertex',
    col: { ms: 4, hs: 0 },
    w: 1.3,
    gen(rng) {
      const kd = rng.pick([
        'trans',
        'trans',
        'findQ',
        'axisFact',
        'axisShift',
        'hk',
        'realRoots',
        'realRoots',
        'oneRoot',
      ]);
      const nz = (lo, hi) => {
        let x;
        do {
          x = rng.int(lo, hi);
        } while (!x);
        return x;
      };
      if (kd === 'trans' || kd === 'findQ') {
        const h0 = rng.int(-8, 8),
          k0 = nz(-8, 8),
          a = nz(-5, 5),
          p = nz(-6, 6),
          b = rng.int(-9, 9);
        const g = `${a === 1 ? '' : a === -1 ? '-' : a}f(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})${b ? (b < 0 ? ' - ' : ' + ') + Math.abs(b) : ''}`;
        const h = h0 + p,
          k = a * k0 + b;
        if (kd === 'findQ') {
          const gq = `Q\\,f(x ${p < 0 ? '+' : '-'} ${Math.abs(p)})${b ? (b < 0 ? ' - ' : ' + ') + Math.abs(b) : ''}`;
          return {
            p: Prompt.cat(
              `If f(x) is a parabola with vertex (${formatNum(h0)}, ${formatNum(k0)}), and `,
              Prompt.L(gq),
              ` has vertex (${formatNum(h)}, ${formatNum(k)}), then `,
              Prompt.L('Q'),
              ' ='
            ),
            a: Answer.num(a),
            params: { kd, k0, b, k },
            steps: [
              `Stretching by ${math('Q')} and adding ${formatNum(b)} moves the vertex's height from ${formatNum(k0)} to ${formatNum(k0)}Q ${b < 0 ? '−' : '+'} ${Math.abs(b)}.`,
              `${formatNum(k0)}Q ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${formatNum(k)}, so Q = ${highlight(formatNum(a))}`,
            ],
          };
        }
        const ask = rng.pick(['h', 'k', 'h + k']);
        const v = ask === 'h' ? h : ask === 'k' ? k : h + k;
        return {
          p: Prompt.cat(
            `If f(x) is a parabola with vertex (${formatNum(h0)}, ${formatNum(k0)}), and `,
            Prompt.L(`g(x) = ${g}`),
            ` has vertex ${math('(h, k)')}, then `,
            Prompt.L(ask),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, h0, k0, a, p, b, ask },
          steps: [
            `x − ${p < 0 ? `(${p})` : p} slides the vertex ${p > 0 ? 'right' : 'left'} ${Math.abs(p)}: h = ${formatNum(h)}. Multiply the height by ${formatNum(a)}, then add ${formatNum(b)}: k = ${formatNum(a)} × ${k0 < 0 ? `(${formatNum(k0)})` : k0} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${formatNum(k)}.`,
            `${ask} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'axisFact') {
        const a = rng.int(1, 5),
          c = rng.int(1, 5),
          b = nz(-9, 9),
          d = nz(-9, 9);
        const v = frac(b, a).add(frac(d, c)).div(2);
        const f = (x, y) => `(${x === 1 ? '' : x}x ${y < 0 ? '+' : '-'} ${Math.abs(y)})`;
        return {
          p: Prompt.cat('The axis of symmetry of ', Prompt.L(`f(x) = ${f(a, b)}${f(c, d)}`), ' is x ='),
          a: Answer.num(v),
          params: { kd, a, b, c, d },
          steps: [
            `The roots are ${Qs(frac(b, a))} and ${Qs(frac(d, c))}; the axis is halfway between them.`,
            `(${Qs(frac(b, a))} + ${Qp(frac(d, c))}) ÷ 2 = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'axisShift') {
        const b = nz(-12, 12),
          c = rng.int(-9, 9),
          p = nz(-6, 6);
        const v = frac(-b, 2).sub(p);
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`f(x) = ${NS.poly([1, b, c]).l}`),
            ', then ',
            Prompt.L(`f(x ${p < 0 ? '-' : '+'} ${Math.abs(p)})`),
            ' has an axis of symmetry of x ='
          ),
          a: Answer.num(v),
          params: { kd, b, p },
          steps: [
            `f has its axis at ${math('x = -\\frac{b}{2}')} = ${Qs(frac(-b, 2))}. Replacing ${math('x')} with ${math(`x ${p < 0 ? '-' : '+'} ${Math.abs(p)}`)} slides the graph ${p > 0 ? 'left' : 'right'} ${Math.abs(p)}.`,
            `${Qs(frac(-b, 2))} ${p > 0 ? '−' : '+'} ${Math.abs(p)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'hk') {
        const a = nz(-5, 5),
          h = rng.int(-9, 9),
          k = rng.int(-12, 12);
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(
              `f(x) = ${a === 1 ? '' : a === -1 ? '-' : a}${h ? `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})` : 'x'}^2${k ? ` ${k < 0 ? '-' : '+'} ${Math.abs(k)}` : ''}`
            ),
            ` has vertex ${math('(h, k)')}, then `,
            Prompt.L('h + k'),
            ' ='
          ),
          a: Answer.num(h + k),
          params: { kd, h, k },
          steps: [
            `Vertex form: the vertex is (${formatNum(h)}, ${formatNum(k)}).`,
            `${formatNum(h)} + ${k < 0 ? `(${k})` : k} = ${highlight(formatNum(h + k))}`,
          ],
        };
      }
      if (kd === 'oneRoot') {
        const a = rng.int(1, 6),
          b = nz(-12, 12);
        const v = frac(b * b, 4 * a);
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`${a === 1 ? '' : a}x^2${term(b, 'x')} + c = 0`),
            ' has exactly one real root, then ',
            Prompt.L('c'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `One root means the discriminant is 0: ${math(`${b * b} - ${4 * a}c = 0`)}.`,
            `${math('c')} = ${b * b} ÷ ${4 * a} = ${highlight(Qs(v))}`,
          ],
        };
      }
      // realRoots
      if (rng.chance(0.5)) {
        const a = nz(-5, 5),
          h = rng.int(-9, 9);
        const k = rng.pick([0, rng.int(1, 12), -rng.int(1, 12)]);
        const v = k === 0 ? 1 : a > 0 === k < 0 ? 2 : 0;
        return {
          p: Prompt.cat(
            'How many real roots does ',
            Prompt.L(
              `f(x) = ${a === 1 ? '' : a === -1 ? '-' : a}${h ? `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})` : 'x'}^2${k ? (k < 0 ? ' - ' : ' + ') + Math.abs(k) : ''}`
            ),
            ' have?'
          ),
          a: Answer.num(v),
          params: { kd, a, k, form: 'vertex' },
          steps: [
            `The vertex is at height ${formatNum(k)} and the parabola opens ${a > 0 ? 'up' : 'down'}.`,
            k === 0
              ? `It touches the x-axis once: ${highlight(1)}`
              : v
                ? `It crosses the x-axis: ${highlight(2)}`
                : `It never reaches the x-axis: ${highlight(0)}`,
          ],
        };
      }
      const a = nz(-6, 6),
        b = rng.int(-12, 12),
        c = nz(-15, 15);
      const D = b * b - 4 * a * c;
      const v = D > 0 ? 2 : D === 0 ? 1 : 0;
      return {
        p: Prompt.cat(Prompt.L(`${NS.poly([a, b, c]).l} = 0`), ' has how many real roots?'),
        a: Answer.num(v),
        params: { kd, a, b, c, form: 'std' },
        steps: [
          `Discriminant ${math('b^2 - 4ac')} = ${b * b} − (${4 * a * c}) = ${D}.`,
          `${D > 0 ? 'Positive' : D === 0 ? 'Zero' : 'Negative'}: ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- sum and product of roots, more ways ---------- */
  // e.g. If the product of the roots of ax² − 4x + 35 = 0 is −5, then a = ______
  defineGenerator({
    id: 'rootsMore',
    trick: 'roots',
    col: { ms: 4, hs: 0 },
    w: 1.5,
    gen(rng, level, difficulty = 1) {
      const B = difficulty >= 2 ? 45 : 20;
      const kd = rng.pick([
        'sum',
        'prod',
        'sumsq',
        'plus1',
        'pqpq',
        'mean',
        'mix',
        'harm',
        'findB',
        'findA',
        'cubicSum',
        'cubicCombo',
        'sqRoot',
        'pq',
        'shiftProd',
      ]);
      const nz = (lo, hi) => {
        let x;
        do {
          x = rng.int(lo, hi);
        } while (!x);
        return x;
      };
      if (kd === 'cubicSum' || kd === 'cubicCombo') {
        const a = rng.int(1, difficulty >= 2 ? 15 : 9),
          b = nz(-B, B),
          c = rng.int(-B, B),
          d = nz(-B, B);
        const S = frac(-b, a),
          Pr = frac(-d, a);
        const v = kd === 'cubicSum' ? S : S.add(Pr);
        return {
          p: Prompt.cat(
            'If P, Q and R are the roots of ',
            Prompt.L(`${NS.poly([a, b, c, d]).l} = 0`),
            ', then ',
            Prompt.L(kd === 'cubicSum' ? 'P + Q + R' : 'PQR + P + Q + R'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b, d },
          steps: [
            `For ${math('ax^3 + bx^2 + cx + d')}: ${math('P + Q + R = -\\frac ba')} = ${Qs(S)}${kd === 'cubicCombo' ? `, ${math('PQR = -\\frac da')} = ${Qs(Pr)}` : ''}.`,
            kd === 'cubicSum' ? `${highlight(Qs(v))}` : `${Qs(Pr)} + ${Qp(S)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'sqRoot') {
        const a = rng.pick([1, 4, 9, 2, 3]),
          s = rng.int(1, 9),
          b = rng.int(1, 6);
        let c;
        do {
          c = rng.int(-9, 9);
        } while (!c);
        const d = a * s * s;
        const big = rng.chance(0.5);
        const x1 = frac(c + s, b),
          x2 = frac(c - s, b);
        const v = big ? x1 : x2;
        return {
          p: Prompt.cat(
            `The ${big ? 'larger' : 'smaller'} root of `,
            Prompt.L(`${a === 1 ? '' : a}(${lin(b, -c)})^2 = ${d}`),
            ' is'
          ),
          a: Answer.num(v),
          params: { kd, a, b, c, d, big },
          steps: [
            `Divide by ${a} and take square roots: ${math(`${lin(b, -c)} = \\pm ${s}`)}.`,
            `x = (${c} ± ${s}) ÷ ${b}: ${Qs(x1)} or ${Qs(x2)}. ${big ? 'Larger' : 'Smaller'}: ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'pq') {
        const p = nz(-12, 12);
        let qq;
        do {
          qq = rng.int(-12, 12);
        } while (!qq || qq === p);
        const S = p + qq,
          Pr = p * qq;
        const v = Math.max(p, qq);
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`${NS.poly([1, S, Pr]).l} = (x + p)(x + q)`),
            `, then the greater of ${math('p')} and ${math('q')} is`
          ),
          a: Answer.num(v),
          params: { kd, S, Pr },
          steps: [
            `${math(`p + q = ${S}`)} and ${math(`pq = ${Pr}`)}.`,
            `${math('p')} and ${math('q')} are ${formatNum(p)} and ${formatNum(qq)}: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'shiftProd') {
        const m1 = rng.int(-9, 12),
          m2 = rng.int(-9, 12),
          t = nz(-6, 6);
        const v = (m1 + t) * (m2 + t);
        const f = x => (x ? `(x ${x < 0 ? '+' : '-'} ${Math.abs(x)})` : 'x');
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`f(x) = ${!m1 && !m2 ? 'x^2' : m1 ? f(m1) + f(m2) : f(m2) + f(m1)}`),
            ', the product of the roots of ',
            Prompt.L(`f(x ${t < 0 ? '+' : '-'} ${Math.abs(t)})`),
            ' is'
          ),
          a: Answer.num(v),
          params: { kd, m1, m2, t },
          steps: [
            `f has roots ${m1} and ${m2}. Replacing x with x ${t < 0 ? '+' : '−'} ${Math.abs(t)} moves each root ${t > 0 ? 'up' : 'down'} by ${Math.abs(t)}: ${m1 + t} and ${m2 + t}.`,
            `${m1 + t} × ${m2 + t} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'findB') {
        const a = rng.int(1, 6),
          s = nz(-9, 9),
          c = nz(-20, 20);
        const v = -a * s;
        return {
          p: Prompt.cat(
            'If P and Q are the roots of ',
            Prompt.L(`${a === 1 ? '' : a}x^2 + bx ${c < 0 ? '-' : '+'} ${Math.abs(c)} = 0`),
            ' and ',
            Prompt.L(`P + Q = ${s}`),
            ', then ',
            Prompt.L('b'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, s },
          steps: [
            `${math('P + Q = -\\frac ba')}, so b = −${a} × ${s < 0 ? `(${s})` : s}.`,
            `b = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'findA') {
        let a0, c, Pr;
        do {
          a0 = nz(-9, 9);
          Pr = nz(-9, 9);
          c = a0 * Pr;
        } while (Math.abs(c) < 4 || Math.abs(c) > 60);
        const b = nz(-15, 15);
        return {
          p: Prompt.cat(
            'If the product of the roots of ',
            Prompt.L(`ax^2${term(b, 'x')} ${c < 0 ? '-' : '+'} ${Math.abs(c)} = 0`),
            ` is ${formatNum(Pr)}, then `,
            Prompt.L('a'),
            ' ='
          ),
          a: Answer.num(a0),
          params: { kd, c, Pr },
          steps: [
            `Product of roots = ${math('\\frac ca')}, so ${math(`\\frac{${c}}{a} = ${Pr}`)}.`,
            `a = ${c} ÷ ${Pr < 0 ? `(${Pr})` : Pr} = ${highlight(formatNum(a0))}`,
          ],
        };
      }
      const a = rng.int(1, difficulty >= 2 ? 15 : 9),
        b = nz(-B, B),
        c = nz(-B, B);
      const S = frac(-b, a),
        Pr = frac(c, a);
      const eq = Prompt.L(`${NS.poly([a, b, c]).l} = 0`);
      const base = `${math('P + Q = -\\frac ba')} = ${Qs(S)} and ${math('PQ = \\frac ca')} = ${Qs(Pr)}.`;
      if (kd === 'mix') {
        const k = rng.pick([2, 3, 4, 5, 7]);
        const v = S.mul(S).add(Pr.mul(k - 2));
        return {
          p: Prompt.cat('If P and Q are the roots of ', eq, ', then ', Prompt.L(`P^2 + ${k}PQ + Q^2`), ' ='),
          a: Answer.num(v),
          params: { kd, a, b, c, k },
          steps: [
            base,
            `${math(`P^2 + ${k}PQ + Q^2 = (P + Q)^2 + ${k - 2 === 1 ? '' : k - 2}PQ`)} = ${Qs(S.mul(S))} + ${k - 2} × ${Qp(Pr)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      const T = {
        sum: ['P + Q', S, `${highlight(Qs(S))}`],
        prod: ['PQ', Pr, `${highlight(Qs(Pr))}`],
        sumsq: ['P^2 + Q^2', S.mul(S).sub(Pr.mul(2)), null],
        plus1: ['(P + 1)(Q + 1)', Pr.add(S).add(1), null],
        pqpq: ['PQ + P + Q', Pr.add(S), null],
        mean: ['\\text{the arithmetic mean of P and Q}', S.div(2), null],
        harm: ['\\text{the harmonic mean of P and Q}', Pr.mul(2).div(S), null],
      };
      const [lab, v] = T[kd];
      const how = {
        sumsq: `(P + Q)² − 2PQ`,
        plus1: `PQ + (P + Q) + 1`,
        pqpq: `PQ + (P + Q)`,
        mean: `(P + Q) ÷ 2`,
        harm: `2PQ ÷ (P + Q)`,
      }[kd];
      return {
        p:
          kd === 'mean' || kd === 'harm'
            ? Prompt.cat(
                'If P and Q are the roots of ',
                eq,
                `, then the ${kd === 'mean' ? 'arithmetic' : 'harmonic'} mean of P and Q is`
              )
            : Prompt.cat('If P and Q are the roots of ', eq, ', then ', Prompt.L(lab), ' ='),
        a: Answer.num(v),
        params: { kd, a, b, c },
        steps: [base, T[kd][2] || `${how} = ${highlight(Qs(v))}`],
      };
    },
  });

  /* ---------- x(x − k) < N ---------- */
  // e.g. How many positive integers satisfy x(x + 4) < 46? ______
  defineGenerator({
    id: 'quadIneq',
    trick: 'inequalities',
    col: { ms: 4, hs: 0 },
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['largest', 'largest', 'smallest', 'countPos']);
      const k = rng.int(difficulty >= 2 ? -15 : -6, difficulty >= 2 ? 15 : 6),
        N = rng.int(30, difficulty >= 2 ? 900 : 220);
      const f = x => x * (x - k);
      const expr = k === 0 ? 'x^2' : `x(x ${k > 0 ? '-' : '+'} ${Math.abs(k)})`;
      const rt = Math.sqrt(N);
      if (kd === 'smallest') {
        let x = 1;
        while (f(x) <= N) x++;
        return {
          p: Prompt.cat('The smallest positive integer x such that ', Prompt.L(`${expr} > ${N}`), ' is'),
          a: Answer.num(x),
          params: { kd, k, N },
          steps: [
            `${k ? `${math(expr)} is about ${math('x^2')}, so start` : 'Start'} near √${N} ≈ ${rt.toFixed(1)}.`,
            `${x - 1}: ${f(x - 1)} (not more than ${N}); ${x}: ${f(x)}. Answer ${highlight(x)}`,
          ],
        };
      }
      let x = 300;
      while (f(x) >= N) x--;
      if (kd === 'countPos') {
        const cnt = [];
        for (let y = 1; y <= x; y++) if (f(y) < N) cnt.push(y);
        if (!cnt.length) return this.gen(rng);
        return {
          p: Prompt.cat('How many positive integers satisfy ', Prompt.L(`${expr} < ${N}`), '?'),
          a: Answer.num(cnt.length),
          params: { kd, k, N },
          steps: [
            `Try near √${N} ≈ ${rt.toFixed(1)}: ${x} gives ${f(x)}, under ${N}, but ${x + 1} gives ${f(x + 1)}.`,
            `x = ${cnt[0]} through ${x}: ${highlight(cnt.length)}`,
          ],
        };
      }
      return {
        p: Prompt.cat('The largest integer x such that ', Prompt.L(`${expr} < ${N}`), ' is'),
        a: Answer.num(x),
        params: { kd, k, N },
        steps: [
          `${k ? `${math(expr)} is about ${math('x^2')}, so start` : 'Start'} near √${N} ≈ ${rt.toFixed(1)}.`,
          `${x}: ${f(x)} is under ${N}; ${x + 1}: ${f(x + 1)} is too big. Answer ${highlight(x)}`,
        ],
      };
    },
  });

  /* ---------- whole-number solutions ---------- */
  // e.g. How many ordered pairs of nonnegative integers (x, y) solve 3x + 5y = 47? ______
  defineGenerator({
    id: 'intPairs',
    trick: 'integerPairs',
    col: { ms: 4, hs: 0 },
    gen(rng, level, difficulty = 1) {
      if (rng.chance(0.5)) {
        // x² + y² = N with a single answer
        for (;;) {
          const x = rng.int(3, difficulty >= 2 ? 30 : 14),
            y = rng.int(1, x - 1);
          const N = x * x + y * y;
          const reps = [];
          for (let a = 1; a * a < N; a++) {
            const b2 = N - a * a;
            const b = Math.round(Math.sqrt(b2));
            if (b * b === b2 && a > b) reps.push([a, b]);
          }
          if (reps.length !== 1) continue;
          return {
            p: Prompt.cat(
              `If ${math('x')} and ${math('y')} are positive integers with `,
              Prompt.L(`x^2 + y^2 = ${N}`),
              ' and ',
              Prompt.L('x > y'),
              ', then ',
              Prompt.L('x + y'),
              ' ='
            ),
            a: Answer.num(x + y),
            params: { kd: 'sq', N },
            steps: [
              `Take squares below ${N} and look for a partner square: ${N} − ${x * x} = ${y * y}.`,
              `${math(`x = ${x}`)}, ${math(`y = ${y}`)}: ${highlight(x + y)}`,
            ],
          };
        }
      }
      let a, b;
      do {
        a = rng.int(2, 9);
        b = rng.int(2, difficulty >= 2 ? 17 : 11);
      } while (Maths.gcd(a, b) !== 1 || a >= b);
      const N = a * b * rng.int(1, difficulty >= 2 ? 9 : 5) + rng.int(0, a * b - 1);
      let cnt = 0,
        first = null,
        last = null;
      for (let y = 0; b * y <= N; y++)
        if ((N - b * y) % a === 0) {
          cnt++;
          if (first === null) first = y;
          last = y;
        }
      if (cnt < 2) return this.gen(rng);
      return {
        p: Prompt.cat(
          'How many ordered pairs of nonnegative integers (x, y) solve ',
          Prompt.L(`${a}x + ${b}y = ${N}`),
          '?'
        ),
        a: Answer.num(cnt),
        params: { kd: 'lin', a, b, N },
        steps: [
          `${math('y')} has to make ${math(`${N} - ${b}y`)} a multiple of ${a}. The first is ${math(`y = ${first}`)}, then every ${a} after that.`,
          `${math(`y = ${first}, ${first + a}, \\ldots, ${last}`)}: ${highlight(cnt)}`,
        ],
      };
    },
  });

  /* ---------- functions: f(m) − f(n) and friends ---------- */
  // e.g. If f(x) = −2x + 10 and x² + 2 = 11, the sum of the two possible values of f(x) is ______
  defineGenerator({
    id: 'funcDiff',
    trick: 'substitution',
    col: { ms: 3, hs: 0 },
    gen(rng) {
      const kd = rng.pick(['lin', 'lin', 'quad', 'comp', 'ints', 'zero']);
      const nz = (lo, hi) => {
        let x;
        do {
          x = rng.int(lo, hi);
        } while (!x);
        return x;
      };
      if (kd === 'lin' || kd === 'quad') {
        const a = nz(-9, 15),
          b = rng.int(-20, 20);
        let mm, n;
        do {
          mm = rng.int(-5, 120);
          n = rng.int(-5, 30);
        } while (mm === n);
        const f = kd === 'lin' ? NS.poly([a, b]).l : NS.poly([a, 0, b]).l;
        const v = kd === 'lin' ? a * (mm - n) : a * (mm * mm - n * n);
        return {
          p: Prompt.cat('If ', Prompt.L(`f(x) = ${f}`), ', then ', Prompt.L(`f(${mm}) - f(${n})`), ' ='),
          a: Answer.num(v),
          params: { kd, a, b, mm, n },
          steps: [
            kd === 'lin'
              ? `The ${formatNum(b)} cancels: f(${mm}) − f(${n}) = ${a} × (${mm} − ${n < 0 ? `(${n})` : n}).`
              : `The ${formatNum(b)} cancels: ${a}(${mm}² − ${n < 0 ? `(${n})` : n}²) = ${a} × (${mm - n}) × (${mm + n}).`,
            `= ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'comp') {
        const c = rng.int(1, 9),
          s = rng.int(2, 9),
          a = nz(-9, 9),
          b = rng.int(-15, 15);
        const t = s * s + c;
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`f(x) = ${NS.poly([a, b]).l}`),
            ' and ',
            Prompt.L(`x^2 + ${c} = ${t}`),
            ', the sum of the two possible values of ',
            Prompt.L('f(x)'),
            ' is'
          ),
          a: Answer.num(2 * b),
          params: { kd, c, s, a, b },
          steps: [
            `${math(`x^2 + ${c} = ${t}`)} means x = ${s} or −${s}.`,
            `(${a * s + b}) + (${-a * s + b}) = ${highlight(formatNum(2 * b))}`,
          ],
        };
      }
      if (kd === 'ints') {
        const a = nz(-9, 9),
          b = nz(-20, 20);
        const v = frac(-b, a).add(b);
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`f(x) = ${NS.poly([a, b]).l}`),
            ` has x-intercept ${math('(a, 0)')} and y-intercept ${math('(0, b)')}, then `,
            Prompt.L('a + b'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `${math('a')} = ${Qs(frac(-b, a))} (where f(x) = 0); ${math('b')} = f(0) = ${formatNum(b)}.`,
            `${highlight(Qs(v))}`,
          ],
        };
      }
      let a, c;
      do {
        a = rng.int(2, 9);
        c = rng.int(5, 60);
      } while (c % a === 0);
      const z = Math.floor(c / a);
      const v = 2 * z + 1;
      return {
        p: Prompt.cat(
          'The zero of ',
          Prompt.L(`f(x) = ${c} - ${a}x`),
          ` lies between consecutive integers ${math('p')} and ${math('q')}. `,
          Prompt.L('p + q'),
          ' ='
        ),
        a: Answer.num(v),
        params: { kd, a, c },
        steps: [
          `f(x) = 0 at x = ${c}/${a} = ${Qs(frac(c, a))}, between ${z} and ${z + 1}.`,
          `${z} + ${z + 1} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- money: interest, coins, cost per mile ---------- */
  // e.g. How many nickels are in $0.60? ______
  defineGenerator({
    id: 'moneyMore',
    trick: 'consumer',
    col: { ms: 2, hs: 0 },
    gen(rng) {
      const kd = rng.pick(['interest', 'interest', 'coins', 'coinMix', 'mileage']);
      const cents = c => (c / 100).toFixed(2);
      if (kd === 'interest') {
        const P = rng.pick([400, 500, 600, 800, 1000, 1200, 1400, 1500, 2000, 2500, 5000]),
          rate = rng.int(2, 9);
        const months = rng.chance(0.3);
        const t = months ? rng.pick([6, 18, 30, 9]) : rng.int(2, 6);
        const v = frac(P * rate * t, months ? 1200 : 100);
        return {
          p: Prompt.cat(
            `The simple interest on $${formatNum(P)} at ${rate}% a year for ${t} ${months ? 'months' : 'years'} is`
          ),
          pre: '$',
          a: Answer.num(v, 'money'),
          params: { kd, P, rate, t, months },
          steps: [
            `Interest = principal × rate × time${months ? ` (in years: ${t}/12)` : ''}.`,
            `${formatNum(P)} × ${rate}/100 × ${months ? `${t}/12` : t} = $${highlight(v.num().toFixed(2))}`,
          ],
        };
      }
      if (kd === 'coins') {
        const [name, c] = rng.pick([
          ['nickels', 5],
          ['dimes', 10],
          ['quarters', 25],
        ]);
        const n = rng.int(8, 90);
        return {
          p: Prompt.cat(`How many ${name} are in $${cents(n * c)}?`),
          a: Answer.num(n),
          params: { kd, c, total: n * c },
          steps: [`$${cents(n * c)} = ${n * c} cents.`, `${n * c} ÷ ${c} = ${highlight(n)}`],
        };
      }
      if (kd === 'coinMix') {
        const d = rng.int(2, 30),
          qn = rng.int(2, 20);
        const v = (10 * d + 25 * qn) / 5;
        return {
          p: Prompt.cat(`${d} dimes + ${qn} quarters = how many nickels?`),
          a: Answer.num(v),
          params: { kd, d, qn },
          steps: [`A dime is 2 nickels and a quarter is 5.`, `${d} × 2 + ${qn} × 5 = ${highlight(v)}`],
        };
      }
      const mi = rng.int(12, 250),
        c = rng.pick([15, 20, 25, 30, 35, 40, 45, 50]);
      const v = frac(mi * c, 100);
      return {
        p: Prompt.cat(`The cost of driving ${mi} miles at ${c} cents per mile is`),
        pre: '$',
        a: Answer.num(v, 'money'),
        params: { kd, mi, c },
        steps: [`${mi} × ${c} = ${mi * c} cents.`, `$${highlight(cents(mi * c))}`],
      };
    },
  });

  /* ---------- angles in arithmetic progression, parallelograms ---------- */
  // e.g. The angles of a triangle are in arithmetic progression and the smallest is 21°. The comm …
  defineGenerator({
    id: 'angleAP',
    trick: 'geoFacts',
    col: { ms: 3, hs: 0 },
    gen(rng) {
      const kd = rng.pick(['triAP', 'triDiff', 'quadAP', 'quadSmall', 'para']);
      if (kd === 'triAP' || kd === 'triDiff') {
        const a = rng.int(15, 59);
        const v = kd === 'triAP' ? 120 - a : 60 - a;
        return {
          p: Prompt.cat(
            `The angles of a triangle are in arithmetic progression and the smallest is ${a}°. ${kd === 'triAP' ? 'The largest angle is' : 'The common difference is'}`
          ),
          suffix: '°',
          a: Answer.num(v),
          params: { kd, a },
          steps: [
            `Angles in AP average to the middle one: 180 ÷ 3 = 60°.`,
            kd === 'triAP'
              ? `The largest is as far above 60 as ${a} is below: 120 − ${a} = ${highlight(v)}°`
              : `60 − ${a} = ${highlight(v)}°`,
          ],
        };
      }
      if (kd === 'quadAP' || kd === 'quadSmall') {
        const L = 3 * rng.int(31, 59);
        const a = 180 - L,
          d = (2 * L - 180) / 3;
        const v = kd === 'quadAP' ? a + 2 * d : a;
        return {
          p: Prompt.cat(
            `The angles of a quadrilateral are in arithmetic progression and the largest is ${L}°. ${kd === 'quadAP' ? 'The second largest angle is' : 'The smallest angle is'}`
          ),
          suffix: '°',
          a: Answer.num(v),
          params: { kd, L },
          steps: [
            `The smallest and largest add to 360 ÷ 2 = 180, so the smallest is ${a}°. Three gaps cover ${L} − ${a} = ${L - a}, so each gap is ${d}°.`,
            kd === 'quadAP' ? `${L} − ${d} = ${highlight(v)}°` : `${highlight(v)}°`,
          ],
        };
      }
      const [x, y] = rng.pick([
        [1, 2],
        [2, 3],
        [1, 4],
        [1, 5],
        [3, 7],
        [4, 5],
        [1, 3],
        [2, 7],
        [7, 11],
      ]);
      const v = (180 * y) / (x + y);
      if (!Number.isInteger(v)) return this.gen(rng);
      return {
        p: Prompt.cat(`Two consecutive angles of a parallelogram are in the ratio ${x} : ${y}. The larger angle is`),
        suffix: '°',
        a: Answer.num(v),
        params: { kd, x, y },
        steps: [
          `Consecutive angles add to 180°: ${x + y} parts, ${180 / (x + y)}° each.`,
          `${y} × ${180 / (x + y)} = ${highlight(v)}°`,
        ],
      };
    },
  });

  /* ---------- squares near 500 and 1000, and a0b squares ---------- */
  // e.g. 201² = ______
  defineGenerator({
    id: 'bigSquares',
    trick: 'squares50',
    col: { ms: 2, hs: 0 },
    eval: true,
    gen(rng) {
      const kd = rng.pick(['near1000', 'near1000', 'near500', 'a0b']);
      if (kd === 'a0b') {
        const a = rng.int(1, 9),
          b = rng.int(1, 9);
        const n = 100 * a + b;
        const v = n * n;
        return {
          p: Prompt.cat(Prompt.pow(n, 2), ' ='),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `(${100 * a} + ${b})² = ${formatNum(10000 * a * a)} + 2 × ${100 * a} × ${b} + ${b * b} = ${formatNum(10000 * a * a)} + ${formatNum(200 * a * b)} + ${b * b}.`,
            `= ${highlight(formatNum(v))}`,
          ],
        };
      }
      const base = kd === 'near1000' ? 1000 : 500;
      const d = rng.int(1, 19) * rng.sign();
      const n = base + d;
      const v = n * n;
      const front = kd === 'near1000' ? n + d : 250 + d;
      return {
        p: Prompt.cat(Prompt.pow(n, 2), ' ='),
        a: Answer.num(v),
        params: { kd, n },
        steps: [
          kd === 'near1000'
            ? `${n} is ${Math.abs(d)} ${d > 0 ? 'over' : 'under'} 1000. Front: ${n} ${d > 0 ? '+' : '−'} ${Math.abs(d)} = ${front} thousand.`
            : `${n} is ${Math.abs(d)} ${d > 0 ? 'over' : 'under'} 500. Front: 250 ${d > 0 ? '+' : '−'} ${Math.abs(d)} = ${front} thousand.`,
          `Back three digits: ${d * d} → ${String(d * d).padStart(3, '0')}. ${formatNum(front * 1000)} + ${d * d} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- alternating sums of squares ---------- */
  // e.g. 10² − 9² + 8² − 7² = ______
  defineGenerator({
    id: 'altSq',
    trick: 'diffsq',
    col: { ms: 2, hs: 0 },
    eval: true,
    series: true,
    gen(rng) {
      const half = rng.chance(0.35);
      const d = half ? 1 : rng.int(1, 4);
      const a0 = rng.int(Math.max(8, 3 * d + 2), 30) + (half ? 0.5 : 0);
      const xs = [0, 1, 2, 3].map(i => a0 - i * d);
      const pieces = [];
      xs.forEach((x, i) => {
        if (i) pieces.push(i % 2 ? ' − ' : ' + ');
        pieces.push(Prompt.pow(String(x), 2));
      });
      const v = Frac.parseNum(String(xs[0] + xs[1]))
        .add(Frac.parseNum(String(xs[2] + xs[3])))
        .mul(d);
      return {
        p: Prompt.cat(...pieces, ' ='),
        a: Answer.num(v),
        params: { xs: xs.map(String) },
        steps: [
          `Pair them as differences of squares: (${xs[0]}² − ${xs[1]}²) + (${xs[2]}² − ${xs[3]}²) = ${d} × (${xs[0]} + ${xs[1]}) + ${d} × (${xs[2]} + ${xs[3]}).`,
          `${d === 1 ? '' : d + ' × '}(${xs[0] + xs[1]} + ${xs[2] + xs[3]}) = ${highlight(dec(v))}`,
        ],
      };
    },
  });

  /* ---------- how many digits in 2^a · 5^b · k ---------- */
  // e.g. The sum of the digits of 2² × 5⁴ × 3 is ______
  defineGenerator({
    id: 'digitsCount',
    trick: 'exponents',
    col: { ms: 4, hs: 0 },
    gen(rng) {
      const four = rng.chance(0.35);
      const b = rng.int(3, 12);
      let a2 = Math.max(2, b + rng.int(-3, 4));
      if (four && a2 % 2) a2++;
      const extra = rng.pick([1, 1, 3, 7, 9, 3 ** 2, 7 ** 2]);
      const ask = rng.pick(['digits', 'digits', 'sum']);
      const N = 2n ** BigInt(a2) * 5n ** BigInt(b) * BigInt(extra);
      const s = N.toString();
      const v = ask === 'digits' ? s.length : [...s].reduce((t, ch) => t + +ch, 0);
      const parts = [
        four ? (a2 === 2 ? Prompt.n(4) : Prompt.pow(4, a2 / 2)) : Prompt.pow(2, a2),
        ' × ',
        Prompt.pow(5, b),
      ];
      if (extra > 1) {
        const [bb, e] = extra === 9 ? [3, 2] : extra === 49 ? [7, 2] : [extra, 1];
        parts.push(' × ', e === 2 ? Prompt.pow(bb, 2) : String(bb));
      }
      const t = Math.min(a2, b);
      const rest = N / 10n ** BigInt(t);
      return {
        p:
          ask === 'digits'
            ? Prompt.cat('How many digits are in ', ...parts, '?')
            : Prompt.cat('The sum of the digits of ', ...parts, ' is'),
        a: Answer.num(v),
        params: { a2, b, extra, ask },
        steps: [
          `${four ? `${math(`4^{${a2 / 2}}`)} is ${math(`2^{${a2}}`)}. ` : ''}Pair ${t} twos with ${t} fives to make ${math(`10^{${t}}`)}; what's left is ${rest.toString()}.`,
          ask === 'digits'
            ? `${rest.toString()} followed by ${t} zeros: ${highlight(v)} digits`
            : `The zeros add nothing: ${[...rest.toString()].join(' + ')} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- a/b + b/a given, find a and b ---------- */
  // e.g. If a/b + b/a = 2 1/56, where a and b are relatively prime and a > b, then a + b = ______
  defineGenerator({
    id: 'abRev',
    trick: 'aOverB',
    col: { ms: 4, hs: 0 },
    gen(rng) {
      let a, b;
      do {
        b = rng.int(2, 12);
        a = b + rng.int(1, 7);
      } while (Maths.gcd(a, b) !== 1 || (a - b) ** 2 >= a * b);
      const ab = a * b,
        dd = (a - b) ** 2;
      const ask = rng.chance(0.5) ? 'larger' : 'sum';
      const v = ask === 'larger' ? a : a + b;
      return {
        p: Prompt.cat(
          'If ',
          Prompt.L(`\\frac ab + \\frac ba = 2\\frac{${dd}}{${ab}}`),
          `, where ${math('a')} and ${math('b')} are relatively prime and `,
          Prompt.L('a > b'),
          ', then ',
          Prompt.L(ask === 'larger' ? 'a' : 'a + b'),
          ' ='
        ),
        a: Answer.num(v),
        params: { ab, dd, ask },
        steps: [
          `${math('\\frac ab + \\frac ba = 2 + \\frac{(a - b)^2}{ab}')}, so ${math(`ab = ${ab}`)} and ${math(`(a - b)^2 = ${dd}`)}: ${math(`a - b = ${a - b}`)}.`,
          `${math(`a = ${a}`)}, ${math(`b = ${b}`)}. ${ask === 'larger' ? `${math('a')} = ${highlight(a)}` : `${math('a + b')} = ${highlight(a + b)}`}`,
        ],
      };
    },
  });

  /* ---------- consecutive integers from a product ---------- */
  // e.g. Two consecutive positive integers have a product of 3306. Their sum is ______
  defineGenerator({
    id: 'consecProd',
    trick: 'consecutive',
    col: { ms: 4, hs: 0 },
    gen(rng, level, difficulty = 1) {
      const n = difficulty >= 2 ? rng.int(40, 160) : rng.int(12, 80);
      if (rng.chance(0.5)) {
        const P = (n - 1) * n * (n + 1);
        return {
          p: Prompt.cat(`Three consecutive integers have a product of ${formatNum(P)}. The middle integer is`),
          a: Answer.num(n),
          params: { kd: 'three', P },
          steps: [
            `The product is close to the middle number cubed: ${math(`\\sqrt[3]{${P}}`)} is just under ${n}.`,
            `Check: ${n - 1} × ${n} × ${n + 1} = ${formatNum(P)}. Middle: ${highlight(n)}`,
          ],
        };
      }
      const P = n * (n + 1);
      return {
        p: Prompt.cat(`Two consecutive positive integers have a product of ${formatNum(P)}. Their sum is`),
        a: Answer.num(2 * n + 1),
        params: { kd: 'two', P },
        steps: [
          `√${formatNum(P)} is just over ${n}, so try ${n} × ${n + 1} = ${formatNum(P)}.`,
          `${n} + ${n + 1} = ${highlight(2 * n + 1)}`,
        ],
      };
    },
  });

  /* ---------- starred estimates in columns 3 and 4 ---------- */
  // e.g. The hypotenuse of an isosceles right triangle with legs of 68 is ______
  defineGenerator({
    id: 'estMs3',
    trick: 'estimate',
    est: true,
    col: { ms: 3, hs: 0 },
    gen(rng) {
      const kd = rng.pick(['circA', 'circC', 'equiA', 'sqDiag', 'hypIso', 'hyp', 'sqSide', 'pentBig', 'diag']);
      let v, p, why;
      const pr = { kd };
      if (kd === 'circA') {
        const x = rng.int(11, 80);
        pr.x = x;
        v = Math.PI * x * x;
        p = `The area of a circle with radius ${x} is`;
        why = `π × ${x}² = ${x * x}π ≈ ${x * x} × 3.14.`;
      } else if (kd === 'circC') {
        const x = rng.int(11, 99);
        pr.x = x;
        v = 2 * Math.PI * x;
        p = `The circumference of a circle with radius ${x} is`;
        why = `2π × ${x} ≈ ${2 * x} × 3.14.`;
      } else if (kd === 'equiA') {
        const x = rng.int(12, 90);
        pr.x = x;
        v = (x * x * Math.sqrt(3)) / 4;
        p = `The area of an equilateral triangle with side ${x} is`;
        why = `${x}²/4 × √3 = ${(x * x) / 4} × 1.732.`;
      } else if (kd === 'sqDiag') {
        const x = rng.int(20, 900);
        pr.x = x;
        v = x * Math.SQRT2;
        p = `The diagonal of a square with side ${x} is`;
        why = `${x}√2 ≈ ${x} × 1.414.`;
      } else if (kd === 'hypIso') {
        const x = rng.int(20, 200);
        pr.x = x;
        v = x * Math.SQRT2;
        p = `The hypotenuse of an isosceles right triangle with legs of ${x} is`;
        why = `${x}√2 ≈ ${x} × 1.414.`;
      } else if (kd === 'hyp') {
        const x = rng.int(20, 90),
          y = rng.int(20, 90);
        pr.x = x;
        pr.y = y;
        v = Math.hypot(x, y);
        p = `The hypotenuse of a right triangle with legs ${x} and ${y} is`;
        why = `√(${x * x} + ${y * y}) = √${x * x + y * y}.`;
      } else if (kd === 'sqSide') {
        const x = 100 * rng.int(30, 900);
        pr.x = x;
        v = Math.sqrt(x);
        p = `The side of a square with area ${formatNum(x)} is`;
        why = `√${formatNum(x)}: find the nearest perfect square.`;
      } else if (kd === 'pentBig') {
        const x = rng.int(40, 150);
        pr.x = x;
        v = (x * (3 * x - 1)) / 2;
        p = `The ${NS.ord(x)} pentagonal number is`;
        why = `n(3n − 1)/2 = ${x} × ${3 * x - 1} ÷ 2.`;
      } else {
        const x = rng.int(40, 200);
        pr.x = x;
        v = (x * (x - 3)) / 2;
        p = `The number of diagonals of ${NS.an(x)} ${x}-sided polygon is`;
        why = `n(n − 3)/2 = ${x} × ${x - 3} ÷ 2.`;
      }
      return { p: Prompt.cat(p), a: Answer.est(ap(v)), params: pr, steps: [why, `≈ ${formatNum(Math.round(v))}`] };
    },
  });
  // Starred estimation problems. e.g. 203 mph = ______ feet per second
  defineGenerator({
    id: 'estMs4',
    trick: 'estimate',
    est: true,
    col: { ms: 4, hs: 0 },
    gen(rng) {
      const kd = rng.pick([
        'sphSA',
        'sphV',
        'cylV',
        'tetraV',
        'tetraSA',
        'cubeV',
        'boxV',
        'pyrV',
        'acres',
        'galIn3',
        'mph',
        'interest',
        'light',
      ]);
      let v, p, why;
      const pr = { kd };
      if (kd === 'sphSA') {
        const x = rng.int(6, 40);
        pr.x = x;
        v = 4 * Math.PI * x * x;
        p = `The surface area of a sphere with radius ${x} is`;
        why = `4π × ${x}² = ${4 * x * x}π.`;
      } else if (kd === 'sphV') {
        const x = rng.int(5, 25);
        pr.x = x;
        v = (4 / 3) * Math.PI * x ** 3;
        p = `The volume of a sphere with radius ${x} is`;
        why = `4/3 π × ${x}³ ≈ 4.19 × ${formatNum(x ** 3)}.`;
      } else if (kd === 'cylV') {
        const x = rng.int(3, 20),
          y = rng.int(5, 50);
        pr.x = x;
        pr.y = y;
        v = Math.PI * x * x * y;
        p = `The volume of a cylinder with radius ${x} and height ${y} is`;
        why = `π × ${x * x} × ${y} = ${x * x * y}π.`;
      } else if (kd === 'tetraV') {
        const x = rng.int(6, 40);
        pr.x = x;
        v = (x ** 3 * Math.SQRT2) / 12;
        p = `The volume of a regular tetrahedron with edge ${x} is`;
        why = `s³√2/12 = ${formatNum(x ** 3)} × 1.414 ÷ 12.`;
      } else if (kd === 'tetraSA') {
        const x = rng.int(8, 60);
        pr.x = x;
        v = x * x * Math.sqrt(3);
        p = `The surface area of a regular tetrahedron with edge ${x} is`;
        why = `s²√3 = ${x * x} × 1.732.`;
      } else if (kd === 'cubeV') {
        const x = rng.int(21, 99);
        pr.x = x;
        v = x ** 3;
        p = `The volume of a cube with edge ${x} is`;
        why = `${x}³ = ${x * x} × ${x}.`;
      } else if (kd === 'boxV') {
        const x = rng.int(15, 60),
          y = rng.int(15, 60),
          z = rng.int(15, 60);
        pr.xs = [x, y, z];
        v = x * y * z;
        p = `The volume of ${NS.an(x)} ${x} by ${y} by ${z} rectangular prism is`;
        why = `${x} × ${y} = ${x * y}; × ${z}.`;
      } else if (kd === 'pyrV') {
        const x = rng.int(8, 30),
          y = rng.int(8, 40);
        pr.x = x;
        pr.y = y;
        v = (x * x * y) / 3;
        p = `The volume of a square pyramid with base edge ${x} and height ${y} is`;
        why = `${x}² × ${y} ÷ 3.`;
      } else if (kd === 'acres') {
        const x = rng.int(20, 900);
        pr.x = x;
        v = 640 * x;
        p = `${x} square miles =`;
        pr.suf = 'acres';
        why = `640 acres in a square mile: ${x} × 640.`;
      } else if (kd === 'galIn3') {
        const x = rng.int(12, 300);
        pr.x = x;
        v = 231 * x;
        p = `${x} gallons =`;
        pr.suf = 'cubic inches';
        why = `231 cubic inches in a gallon: ${x} × 231.`;
      } else if (kd === 'mph') {
        const x = rng.int(25, 900);
        pr.x = x;
        v = (x * 22) / 15;
        p = `${x} mph =`;
        pr.suf = 'feet per second';
        why = `60 mph = 88 ft/s, so multiply by 22/15.`;
      } else if (kd === 'interest') {
        const x = rng.pick([2000, 3000, 5000, 7500, 12000]),
          y = rng.int(3, 9),
          z = rng.int(5, 30);
        pr.xs = [x, y, z];
        v = (x * y * z) / 100;
        p = `The simple interest on $${formatNum(x)} at ${y}% a year for ${z} years is`;
        why = `${formatNum(x)} × ${y}% × ${z}.`;
      } else {
        const x = rng.pick([1.5, 2.5, 3.5, 4.5, 6, 7.5]);
        pr.x = x;
        v = 186000 * x;
        p = `Light travels 186,000 miles per second. In ${x} seconds it travels`;
        pr.suf = 'miles';
        why = `186,000 × ${x}.`;
      }
      return {
        p: Prompt.cat(p),
        ...(pr.suf ? { suffix: pr.suf } : {}),
        ...(kd === 'interest' ? { pre: '$' } : {}),
        a: Answer.est(ap(v)),
        params: pr,
        steps: [why, `≈ ${formatNum(Math.round(v))}`],
      };
    },
  });

  /* ---------- sum of the reciprocals of the divisors (UIL high school, columns 3–4) ---------- */
  // e.g. The sum of the reciprocals of all the positive divisors of 15 is ______
  defineGenerator({
    id: 'divRecip',
    trick: 'divisors',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const sig = n => Maths.divisors(n).reduce((s, d) => s + d, 0);
      if (rng.chance(0.7)) {
        const n = rng.pick([6, 8, 10, 12, 14, 15, 18, 20, 21, 24, 28, 30, 35, 36, 40, 45, 48, 50, 60]);
        const ds = Maths.divisors(n);
        const v = frac(sig(n), n);
        return {
          p: Prompt.cat(`The sum of the reciprocals of all the positive divisors of ${n} is`),
          a: Answer.num(v),
          params: { kd: 'sum', n },
          steps: [
            `Over a common denominator of ${n}, the reciprocals of the divisors become the divisors themselves: ${math(`\\frac{${ds.slice().reverse().join(' + ')}}{${n}}`)}.`,
            `So it's (sum of divisors) ÷ ${n} = ${math(`\\frac{${sig(n)}}{${n}}`)} = ${highlight(Qs(v))}`,
          ],
        };
      }
      // reverse: the value is given, find the number (only values that pick out one number up to 100)
      for (;;) {
        const n = rng.int(4, 60);
        const v = frac(sig(n), n);
        const hits = [];
        for (let k = 2; k <= 100; k++) if (frac(sig(k), k).eq(v)) hits.push(k);
        if (hits.length !== 1) continue;
        return {
          p: Prompt.cat(
            'The sum of the reciprocals of all the positive divisors of ',
            Prompt.L('R'),
            ' is ',
            Prompt.Qi(v),
            '. ',
            Prompt.L('R'),
            ' ='
          ),
          a: Answer.num(n),
          params: { kd: 'rev', v: [Number(v.n), Number(v.d)] },
          steps: [
            `The sum of the reciprocals is (sum of the divisors of R) ÷ R. Try R = ${v.d} or a multiple of it.`,
            `${math(`\\frac{${sig(n)}}{${n}} = ${Prompt.Qi(v).l}`)}, so R = ${highlight(n)}`,
          ],
        };
      }
    },
  });

  /* ---------- (3)(7)(13)(k) = 40404: hidden 10101, 1001, 111 and 1111 (middle school, problems 61–80) ---------- */
  // e.g. If (101)(k) = 3333, then k = ______
  defineGenerator({
    id: 'hiddenK',
    trick: 'special',
    col: { ms: 4, hs: 0 },
    gen(rng) {
      const [B, fs] = rng.pick([
        [10101, [3, 7, 13, 37]],
        [10101, [3, 7, 13, 37]],
        [1001, [7, 11, 13]],
        [111, [3, 37]],
        [1111, [11, 101]],
      ]);
      const dd = rng.int(2, 9);
      const N = dd * B;
      const hide = rng.int(0, fs.length - 1);
      const shown = fs.filter((_, i) => i !== hide);
      const k = N / shown.reduce((a, b) => a * b, 1);
      return {
        p: Prompt.cat(
          'If ',
          Prompt.L(`${shown.map(f => `(${f})`).join('')}(k) = ${N}`),
          ', then ',
          Prompt.L('k'),
          ' ='
        ),
        a: Answer.num(k),
        params: { shown, N },
        steps: [
          `${N} = ${dd} × ${B}, and ${B} = ${fs.join(' × ')}.`,
          `The missing factor is ${fs[hide]}, so k = ${dd} × ${fs[hide]} = ${highlight(k)}`,
        ],
      };
    },
  });
})();

/* ===== generators/newer-types.js: types added after comparing with other drill sites and the real tests =====
   Rounded square roots, modular equations with a range, f′ given f(a), the chain rule, perfect and
   abundant numbers, area and volume after a scale change, three-digit same-front products, and
   fourth-root estimates. Each sits in the column where real tests put it. */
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
  // a value as a mixed number (markup)
  const Qs = x => Prompt.Qf(x).h;
  // LaTeX for ax + b
  const lin = (a, b) => NS.poly([a, b]).l;
  // two digits: 7 → "07"
  const pad2 = n => String(n).padStart(2, '0');
  // is n a perfect square
  const isSq = n => Number.isInteger(Math.sqrt(n));
  // a term with its sign: " + 3", " - 3", or for the first term "3" / "-3"
  const sgn = (b, first) => (b < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ') + Math.abs(b);

  /* ---------- same front, three digits: 342 × 348 ---------- */
  // e.g. 263 × 267 = ______
  defineGenerator({
    id: 'sameFront3',
    trick: 'sameFront',
    col: { ms: 2, hs: 2 },
    eval: true,
    w: { ms: 0.4, hs: 0.6 },
    gen(rng, level, difficulty = 1) {
      const f =
        level === 'ms'
          ? difficulty >= 2
            ? rng.int(10, 49)
            : difficulty === 0
              ? rng.int(10, 15)
              : rng.pick([10, 11, 12, 13, 14, 15, 20, 25, 30, 35, 40, 45])
          : difficulty >= 2
            ? rng.int(15, 99)
            : rng.int(10, 45);
      const b = rng.int(1, 9);
      const a1 = 10 * f + b,
        a2 = 10 * f + 10 - b;
      const [u, v] = rng.chance(0.5) ? [a1, a2] : [a2, a1];
      const fr = f * (f + 1),
        bk = b * (10 - b);
      return {
        p: Prompt.cat(Prompt.n(u), ' × ', Prompt.n(v), ' ='),
        a: Answer.num(u * v),
        params: { u, v },
        steps: [
          `Both start with ${f}, and the last digits add to 10 (${u % 10} + ${v % 10}).`,
          `Front: ${f} × ${f + 1} = ${formatNum(fr)}. Back, two digits: ${b} × ${10 - b} = ${pad2(bk)}.`,
          `Answer: ${highlight(formatNum(u * v))}`,
        ],
      };
    },
  });

  /* ---------- rounding square roots ---------- */
  const ROOTS = { 2: '1.414', 3: '1.732', 5: '2.236', 6: '2.449', 7: '2.646', 8: '2.828', 10: '3.162' };
  const PLACE = { 0: 'whole number', 1: 'tenth', 2: 'hundredth' };
  // keep away from the rounding line so 3-place memorized values settle it
  const clear = (y, d) => {
    const t = y * 10 ** d;
    const f = t - Math.floor(t);
    return Math.abs(f - 0.5) > 0.12;
  };
  // y rounded to d decimal places, as an exact fraction
  const rnd = (y, d) => Frac.parseNum((Math.round(y * 10 ** d) / 10 ** d).toFixed(d));
  // a step quoting √n: exact, from the table of known roots, or between two squares
  const approx = n => {
    const s = Math.floor(Math.sqrt(n));
    if (ROOTS[n]) return `√${n} ≈ ${ROOTS[n]}`;
    if (s * s === n) return `√${n} = ${s}`;
    const k = n - s * s;
    return `${s}² = ${s * s}, so √${n} ≈ ${s} + ${k}/${2 * s} ≈ ${(s + k / (2 * s)).toFixed(3)}, a touch high; it's ${Math.sqrt(n).toFixed(4)}`;
  };
  NS.ROOTS = ROOTS;
  // Rounding square roots. e.g. Round (√10 − √6) to the nearest tenth. ______
  defineGenerator({
    id: 'roundRoot',
    trick: 'roundRoots',
    col: { ms: 3, hs: 3 },
    w: { ms: 0.3, hs: 0.6 },
    gen(rng, level, difficulty = 1) {
      const msk = difficulty >= 2 ? ['one', 'one', 'mult', 'sum'] : ['one', 'one', 'one', 'mult'];
      const kd = rng.pick(level === 'ms' ? msk : ['one', 'sum', 'sum', 'diff', 'mult', 'three']);
      const mem = [2, 3, 5, 6, 7, 10];
      const nonSq = (lo, hi) => {
        let n;
        do {
          n = rng.int(lo, hi);
        } while (isSq(n));
        return n;
      };
      for (let t = 0; t < 60; t++) {
        let y, d, p, pr, why;
        if (kd === 'one') {
          const n = rng.chance(0.5) ? rng.pick(mem) : nonSq(11, level === 'ms' ? 60 : 150);
          d = rng.chance(0.5) ? 2 : 1;
          y = Math.sqrt(n);
          pr = { kd, n, d };
          p = Prompt.cat('Round ', Prompt.sqrt(n), ` to the nearest ${PLACE[d]}.`);
          why = [approx(n) + '.'];
        } else if (kd === 'mult') {
          const n = rng.pick([2, 3, 5]);
          const k = rng.pick([2, 3, 4, 5, 10, 100]);
          d = k === 100 ? 0 : 1;
          y = k * Math.sqrt(n);
          pr = { kd, n, k, d };
          p = Prompt.cat('Round ', Prompt.L(`${k}\\sqrt{${n}}`), ` to the nearest ${PLACE[d]}.`);
          why = [
            `√${n} ≈ ${ROOTS[n]}, so ${k}√${n} ≈ ${k} × ${ROOTS[n]} = ${(k * Number(ROOTS[n])).toFixed(3).replace(/\.?0+$/, '')}.`,
          ];
        } else if (kd === 'three') {
          const xs = rng.pick([
            [2, 3, 5],
            [3, 5, 7],
            [2, 5, 7],
            [2, 3, 7],
            [5, 6, 7],
          ]);
          const neg = rng.int(0, 2);
          const sg = xs.map((_, i) => (i === neg && i > 0 && rng.chance(0.5) ? -1 : 1));
          d = 1;
          y = xs.reduce((s, n, i) => s + sg[i] * Math.sqrt(n), 0);
          pr = { kd, xs, sg, d };
          p = Prompt.cat(
            'Round ',
            Prompt.L(`(${xs.map((n, i) => (i ? (sg[i] < 0 ? ' - ' : ' + ') : '') + `\\sqrt{${n}}`).join('')})`),
            ' to the nearest tenth.'
          );
          why = [
            xs.map(n => `√${n} ≈ ${ROOTS[n]}`).join(', ') + '.',
            `Together: ${xs.map((n, i) => (i ? (sg[i] < 0 ? ' − ' : ' + ') : '') + ROOTS[n]).join('')} = ${y.toFixed(3)}.`,
          ];
        } else {
          let a, b;
          do {
            a = rng.pick(mem.concat(level === 'hs' ? [11, 12, 13, 15, 17, 20] : []));
            b = rng.pick(mem);
          } while (a === b);
          const minus = kd === 'diff';
          if (minus && a < b) [a, b] = [b, a];
          d = 1;
          y = minus ? Math.sqrt(a) - Math.sqrt(b) : Math.sqrt(a) + Math.sqrt(b);
          pr = { kd, a, b, d };
          p = Prompt.cat(
            'Round ',
            Prompt.L(`(\\sqrt{${a}} ${minus ? '-' : '+'} \\sqrt{${b}})`),
            ' to the nearest tenth.'
          );
          why = [`${approx(a)}; ${approx(b)}.`, `${minus ? 'Difference' : 'Sum'} ≈ ${y.toFixed(3)}.`];
        }
        if (!clear(y, d) || (d > 0 && (Math.abs(y - Math.round(y)) < 0.05 || Math.round(y * 10 ** d) % 10 === 0)))
          continue;
        const v = rnd(y, d);
        return {
          p,
          a: Answer.num(v, d ? 'dec' : 'any'),
          params: pr,
          steps: [...why, `To the nearest ${PLACE[d]}: ${highlight(v.toDecStr())}`],
        };
      }
      return {
        p: Prompt.cat('Round ', Prompt.sqrt(2), ' to the nearest hundredth.'),
        a: Answer.num(Frac.parseNum('1.41'), 'dec'),
        params: { kd: 'one', n: 2, d: 2 },
        steps: ['√2 ≈ 1.414.', `To the nearest hundredth: ${highlight('1.41')}`],
      };
    },
  });

  /* ---------- modular equations in a range, and big powers mod a prime ---------- */
  const cong = (a, b, c, mod) => `${a === 1 ? '' : a}x${b ? sgn(b) : ''} \\equiv ${c} \\pmod{${mod}}`;
  // a^e mod m by repeated squaring, on BigInt
  const modPow = (a, e, mod) => {
    let res = 1n,
      B = BigInt(a) % BigInt(mod),
      E = BigInt(e);
    const Mo = BigInt(mod);
    while (E > 0n) {
      if (E & 1n) res = (res * B) % Mo;
      B = (B * B) % Mo;
      E >>= 1n;
    }
    return Number(res);
  };
  // Modular arithmetic. e.g. Find k, 0 ≤ k ≤ 6, if 4⁹⁶ ≡ k (mod 7). k = ______
  defineGenerator({
    id: 'modRange',
    trick: 'modular',
    col: { ms: 0, hs: 4 },
    w: 1.2,
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(
        difficulty >= 2 ? ['lin', 'lin', 'plus', 'pow', 'pow'] : ['lin', 'lin', 'lin', 'plus', 'pow']
      );
      if (kd === 'pow') {
        const p = rng.pick([5, 7, 11, 13]);
        let a;
        do {
          a = rng.int(2, difficulty >= 2 ? 30 : 12);
        } while (a % p === 0);
        const e = rng.int(difficulty >= 2 ? 50 : 20, difficulty >= 2 ? 999 : 120);
        const v = modPow(a, e, p);
        const ar = a % p;
        const er = e % (p - 1);
        return {
          p: Prompt.cat(`Find k, 0 ≤ k ≤ ${p - 1}, if `, Prompt.pow(a, e), ` ≡ k (mod ${p}). k =`),
          a: Answer.num(v),
          params: { kd, a, e, p },
          steps: [
            `${p} is prime, so ${math(`n^{${p - 1}} \\equiv 1 \\pmod{${p}}`)} for any n it doesn't divide (Fermat).${ar !== a ? ` First, ${a} ≡ ${ar}.` : ''} Only the exponent's remainder mod ${p - 1} matters: ${e} ÷ ${p - 1} leaves ${er}.`,
            `${math(`${ar}^{${er}}`)}${ar ** er <= 2000 ? ` = ${formatNum(ar ** er)}` : ''} ≡ ${highlight(v)} (mod ${p})`,
          ],
        };
      }
      for (let t = 0; t < 200; t++) {
        const mod = rng.pick(difficulty >= 2 ? [5, 6, 7, 8, 9, 10, 11, 12] : [5, 6, 7, 8, 9]);
        const a = kd === 'plus' ? 1 : rng.int(2, Math.min(5, mod - 1));
        const b = kd === 'plus' ? rng.int(mod + 1, 40) : rng.int(-6, 6);
        const c = rng.int(1, difficulty >= 2 ? 40 : 15);
        const L = rng.chance(0.5) ? 0 : rng.int(1, difficulty >= 2 ? 15 : 8);
        const U = L + rng.int(4, mod - 1);
        const sols = [];
        for (let z = L; z <= U; z++) if ((((a * z + b - c) % mod) + mod) % mod === 0) sols.push(z);
        if (sols.length !== 1) continue;
        const v = sols[0];
        const rhs = (((c - b) % mod) + mod) % mod;
        const pr = kd === 'plus' ? Prompt.L(`${b} + x \\equiv ${c} \\pmod{${mod}}`) : Prompt.L(cong(a, b, c, mod));
        let first = rhs;
        while (first % a !== 0 || (((a * (first / a) + b - c) % mod) + mod) % mod !== 0) first += mod;
        const base = first / a;
        return {
          p: Prompt.cat(`Find x, ${L} ≤ x ≤ ${U}, if `, pr, '. x ='),
          a: Answer.num(v),
          params: { kd, a, b, c, mod, L, U },
          steps: [
            kd === 'plus'
              ? `Reduce: ${b} ≡ ${((b % mod) + mod) % mod} (mod ${mod}), so x ≡ ${c} − ${((b % mod) + mod) % mod} ≡ ${(((c - b) % mod) + mod) % mod}.`
              : `Move the constant: ${a}x ≡ ${c} ${b < 0 ? '+' : '−'} ${Math.abs(b)} ≡ ${rhs} (mod ${mod}). Add ${mod}s to ${rhs} until ${a} divides it: ${a}x = ${first}, x = ${base}.`,
            `Solutions are ${base} plus multiples of ${mod / Maths.gcd(a, mod)}. The one from ${L} to ${U} is ${highlight(v)}`,
          ],
        };
      }
      return this.gen(rng, level, 0);
    },
  });

  /* ---------- more derivatives: f′ given with f(a), trig, chain rule ---------- */
  const S = {
    0: frac(0),
    30: frac(1, 2),
    90: frac(1),
    150: frac(1, 2),
    180: frac(0),
    210: frac(-1, 2),
    270: frac(-1),
    330: frac(-1, 2),
  };
  const C = {
    0: frac(1),
    60: frac(1, 2),
    90: frac(0),
    120: frac(-1, 2),
    180: frac(-1),
    240: frac(-1, 2),
    270: frac(0),
    300: frac(1, 2),
  };
  NS.TRIG_S = S;
  NS.TRIG_C = C;
  // Derivatives and tangent slopes. e.g. If f(x) = (x − 1)³, then f'(−2) = ______
  defineGenerator({
    id: 'derivMore',
    trick: 'derivatives',
    col: { ms: 0, hs: 4 },
    w: 0.6,
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['init', 'init', 'init', 'chain', 'chain', 'trig']);
      if (kd === 'init') {
        const form = rng.pick(['k', 'k', 'kx', 'kx2']);
        const k =
          form === 'k' ? rng.int(-6, 6) || 3 : form === 'kx' ? 2 * rng.int(1, 4) * rng.sign() : 3 * rng.int(1, 2);
        const a = rng.int(-3, 3),
          b = rng.int(-9, 9);
        let c;
        do {
          c = rng.int(-4, 5);
        } while (c === a);
        const e = form === 'k' ? 1 : form === 'kx' ? 2 : 3; // f = (k/e) x^e + C
        const co = frac(k, e);
        const C0 = frac(b).sub(co.mul(frac(a).pow(e)));
        const v = co.mul(frac(c).pow(e)).add(C0);
        const fp = form === 'k' ? `${k}` : form === 'kx' ? `${k}x` : `${k}x^2`;
        const F = form === 'k' ? `${k}x` : form === 'kx' ? `${k / 2}x^2` : `${k / 3}x^3`;
        return {
          p: Prompt.cat('If ', Prompt.L(`f'(x) = ${fp}`), ` and f(${a}) = ${formatNum(b)}, then f(${c}) =`),
          a: Answer.num(v),
          params: { kd, form, k, a, b, c },
          steps: [
            `Undo the derivative: f(x) = ${math(F.replace(/^1x/, 'x').replace(/^-1x/, '-x'))} + C.`,
            `f(${a}) = ${formatNum(b)} gives C = ${Qs(C0)}.`,
            `f(${c}) = ${highlight(Qs(v))}`,
          ],
        };
      }
      if (kd === 'trig') {
        const f = rng.pick(['sin', 'cos']);
        const k = rng.pick([1, 1, 2, 3, 4, 6]);
        const second = rng.chance(0.5);
        // f = k sin: f' = k cos, f'' = -k sin. f = k cos: f' = -k sin, f'' = -k cos
        const tbl = f === 'sin' ? (second ? S : C) : second ? C : S;
        const sign = f === 'sin' ? (second ? -1 : 1) : -1;
        const ang = rng.pick(
          Object.keys(tbl)
            .map(Number)
            .filter(z => z > 0)
        );
        const v = tbl[ang].mul(sign * k);
        const dname = second ? "f''" : "f'";
        const d1 =
          f === 'sin'
            ? second
              ? `-${k === 1 ? '' : k}\\sin x`
              : `${k === 1 ? '' : k}\\cos x`
            : second
              ? `-${k === 1 ? '' : k}\\cos x`
              : `-${k === 1 ? '' : k}\\sin x`;
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`f(x) = ${k === 1 ? '' : k}\\${f} x`),
            ', then ',
            Prompt.L(`${dname}(${ang}^\\circ)`),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, f, k, second, ang },
          steps: [
            `(sin x)′ = cos x and (cos x)′ = −sin x, so ${math(`${dname}(x) = ${d1}`)}.`,
            `At ${ang}°: ${highlight(Qs(v))}`,
          ],
        };
      }
      // chain rule
      if (rng.chance(0.55)) {
        const a = rng.int(1, difficulty >= 2 ? 4 : 3) * (rng.chance(0.2) ? -1 : 1),
          b = rng.int(-4, 4) || 1,
          n = rng.int(2, difficulty >= 2 ? 5 : 4);
        let x0;
        let inner;
        do {
          x0 = rng.int(-2, 2);
          inner = a * x0 + b;
        } while (Math.abs(inner) > 4 || inner === 0);
        const v = n * a * inner ** (n - 1);
        return {
          p: Prompt.cat('If ', Prompt.L(`f(x) = (${lin(a, b)})^{${n}}`), ', then ', Prompt.L(`f'(${x0})`), ' ='),
          a: Answer.num(v),
          params: { kd, form: 'lin', a, b, n, x0 },
          steps: [
            `Chain rule: bring down the power, lower it by one, then multiply by the inside's derivative: ${math(`f'(x) = ${n}(${lin(a, b)})^{${n - 1}} \\cdot ${a < 0 ? `(${a})` : a}`)}.`,
            `Inside at x = ${x0}: ${inner}. ${math(`${n} \\cdot (${inner})^{${n - 1}} \\cdot (${a})`)} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const c = rng.int(-3, 3),
        n = rng.int(2, 3);
      let x0;
      do {
        x0 = rng.int(-2, 2);
      } while (!x0 || Math.abs(x0 * x0 + c) > 6 || x0 * x0 + c === 0);
      const inner = x0 * x0 + c;
      const v = n * inner ** (n - 1) * 2 * x0;
      return {
        p: Prompt.cat('If ', Prompt.L(`f(x) = (x^2${c ? sgn(c) : ''})^{${n}}`), ', then ', Prompt.L(`f'(${x0})`), ' ='),
        a: Answer.num(v),
        params: { kd, form: 'sq', c, n, x0 },
        steps: [
          `Chain rule: ${math(`f'(x) = ${n}(x^2${c ? sgn(c) : ''})^{${n - 1}} \\cdot 2x`)}.`,
          `At x = ${x0} the inside is ${inner}: ${math(`${n} \\cdot (${inner})^{${n - 1}} \\cdot (${2 * x0})`)} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- perfect, abundant and deficient numbers ---------- */
  const sigma = n => Maths.divisors(n).reduce((s, d) => s + d, 0) - n; // proper divisors
  const PERF = [6, 28, 496, 8128];
  // abundant, deficient or perfect: compares n with the sum of its proper divisors
  const kind = n => (sigma(n) > n ? 'abundant' : sigma(n) < n ? 'deficient' : 'perfect');
  NS.properSum = sigma;
  // Perfect numbers and proper divisors. e.g. The sum of the first two perfect numbers is ______
  defineGenerator({
    id: 'perfectNum',
    trick: 'perfectNumbers',
    col: { ms: 0, hs: 4 },
    w: 0.25,
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['sum', 'sum', 'nth', 'proper', 'proper', 'proper']);
      if (kd === 'sum') {
        const k = rng.pick([2, 3, 4]);
        const v = PERF.slice(0, k).reduce((s, n) => s + n, 0);
        return {
          p: Prompt.cat(`The sum of the first ${['', '', 'two', 'three', 'four'][k]} perfect numbers is`),
          a: Answer.num(v),
          params: { kd, k },
          steps: [
            `The perfect numbers start 6, 28, 496, 8128.`,
            `${PERF.slice(0, k).join(' + ')} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'nth') {
        const k = rng.int(2, 4);
        const v = PERF[k - 1];
        return {
          p: Prompt.cat(`The ${['', 'first', 'second', 'third', 'fourth'][k]} perfect number is`),
          a: Answer.num(v),
          params: { kd, k },
          steps: [
            `Perfect numbers are ${math('2^{p-1}(2^p - 1)')} with ${math('2^p - 1')} prime: ${math('p')} = 2, 3, 5, 7 give 6, 28, 496, 8128.`,
            `Number ${k}: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'next') {
        const k = rng.int(12, difficulty >= 2 ? 90 : 50);
        let n = k + 1;
        while (sigma(n) <= n) n++;
        return {
          p: Prompt.cat(`The smallest abundant number greater than ${k} is`),
          a: Answer.num(n),
          params: { kd, k },
          steps: [
            `Abundant: the proper divisors add to more than the number. Every multiple of 6 past 6 is abundant, and so are 20, 70, 88, …`,
            `${n}: its proper divisors add to ${sigma(n)}, more than ${n}. Answer: ${highlight(n)}`,
          ],
        };
      }
      let n;
      do {
        n = rng.int(10, difficulty >= 2 ? 120 : 60);
      } while (kd === 'classify' && rng.chance(kind(n) === 'deficient' ? 0.6 : 0));
      if (kd === 'classify' && rng.chance(0.12)) n = rng.pick([6, 28]);
      const f = Maths.factor(n);
      const fs = f.map(([p, e]) => (e > 1 ? `${p}^{${e}}` : `${p}`)).join(' \\cdot ');
      const tot = sigma(n) + n;
      const how = `${n} = ${math(fs)}. All divisors: ${f.map(([p, e]) => `(${Array.from({ length: e + 1 }, (_, i) => p ** i).join(' + ')})`).join('')} = ${tot}; take away ${n} itself: ${sigma(n)}.`;
      if (kd === 'proper')
        return {
          p: Prompt.cat(`The sum of the proper divisors of ${n} is`),
          a: Answer.num(sigma(n)),
          params: { kd, n },
          steps: [how, `Sum of proper divisors: ${highlight(sigma(n))}`],
        };
      const kk = kind(n);
      return {
        p: Prompt.cat(`Is ${n} abundant, deficient, or perfect?`),
        a: Answer.text(kk, 'word'),
        params: { kd, n },
        steps: [
          how,
          `${sigma(n)} is ${sigma(n) > n ? 'more than' : sigma(n) < n ? 'less than' : 'equal to'} ${n}, so ${n} is ${highlight(kk)}`,
        ],
      };
    },
  });

  /* ---------- scale changes: perimeter → area, edge → volume ---------- */
  // e.g. When the perimeter of a square increases from 8 to 36, the increase in area is ______
  defineGenerator({
    id: 'scaleArea',
    trick: 'scaleChange',
    col: { ms: 4, hs: 3 },
    w: { ms: 0.25, hs: 0.35 },
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['pct', 'pct', 'fromTo', 'fromTo', 'circle', 'cube']);
      if (kd === 'pct' || kd === 'cube') {
        const up = rng.chance(0.7);
        const p =
          kd === 'cube'
            ? rng.pick(up ? [10, 20, 50, 100] : [10, 20, 50])
            : rng.pick(up ? [10, 20, 25, 30, 40, 50, 60, 100] : [10, 20, 30, 40, 50]);
        const f = frac(100 + (up ? p : -p), 100);
        const e = kd === 'cube' ? 3 : 2;
        const v = f.pow(e).sub(1).mul(100).abs();
        const fig =
          kd === 'cube'
            ? 'each edge of a cube'
            : rng.pick([
                'the perimeter of a square',
                'the side of a square',
                'the radius of a circle',
                'the circumference of a circle',
              ]);
        const what = kd === 'cube' ? 'volume' : 'area';
        const word = up ? 'increases' : 'decreases';
        return {
          p: Prompt.cat(`If ${fig} ${up ? 'increases' : 'decreases'} by ${p}%, the ${what} ${word} by`),
          suffix: '%',
          a: Answer.num(v, 'dec'),
          params: { kd, p, up, e },
          steps: [
            `Lengths scale by ${Frac.from(f).toDecStr()}, so the ${what} scales by ${Frac.from(f).toDecStr()}${e === 3 ? '³' : '²'} = ${f.pow(e).toDecStr()}.`,
            `That's ${/^(8|1[18](?!\d))/.test(v.toDecStr()) ? 'an' : 'a'} ${highlight(v.toDecStr())}% ${up ? 'increase' : 'decrease'}`,
          ],
        };
      }
      if (kd === 'circle') {
        let c1, c2;
        do {
          c1 = 2 * rng.int(2, 12);
          c2 = 2 * rng.int(2, 12);
        } while (c1 === c2);
        const up = c2 > c1;
        const v = Math.abs((c2 / 2) ** 2 - (c1 / 2) ** 2);
        return {
          p: Prompt.cat(
            `The circumference of a circle ${up ? 'increases' : 'decreases'} from ${c1}π to ${c2}π. The area ${up ? 'increases' : 'decreases'} by kπ. k =`
          ),
          a: Answer.num(v),
          params: { kd, c1, c2 },
          steps: [
            `Radii: ${c1 / 2} and ${c2 / 2}.`,
            `Change in area: (${Math.max(c1, c2) / 2}² − ${Math.min(c1, c2) / 2}²)π = (${Math.max(c1, c2) / 2} − ${Math.min(c1, c2) / 2})(${Math.max(c1, c2) / 2} + ${Math.min(c1, c2) / 2})π, so k = ${highlight(v)}`,
          ],
        };
      }
      const half = rng.chance(difficulty >= 2 ? 0.4 : 0.15) ? 2 : 0;
      let p1, p2;
      do {
        p1 = 4 * rng.int(2, difficulty >= 2 ? 25 : 12) + half;
        p2 = 4 * rng.int(2, difficulty >= 2 ? 25 : 12) + half;
      } while (p1 === p2 || Math.abs(p1 - p2) > (difficulty >= 2 ? 60 : 32));
      const up = p2 > p1;
      const s1 = frac(p1, 4),
        s2 = frac(p2, 4);
      const v = s2.mul(s2).sub(s1.mul(s1)).abs();
      const hi = up ? s2 : s1,
        lo = up ? s1 : s2;
      return {
        p: Prompt.cat(
          `When the perimeter of a square ${up ? 'increases' : 'decreases'} from ${p1} to ${p2}, the ${up ? 'increase' : 'decrease'} in area is`
        ),
        a: Answer.num(v, 'any'),
        params: { kd, p1, p2 },
        steps: [
          `Sides: ${p1} ÷ 4 = ${Frac.from(s1).toDecStr()} and ${p2} ÷ 4 = ${Frac.from(s2).toDecStr()}.`,
          `Difference of squares: (${hi.toDecStr()} − ${lo.toDecStr()})(${hi.toDecStr()} + ${lo.toDecStr()}) = ${highlight(v.toDecStr())}`,
        ],
      };
    },
  });

  /* ---------- fourth roots and other root estimates (starred) ---------- */
  const ap = x => Frac.parseNum(x.toFixed(6));
  // Starred estimation problems. e.g. ∜2804 × 16 = ______
  defineGenerator({
    id: 'estRoot',
    trick: 'estimate',
    est: true,
    col: { ms: 0, hs: 4 },
    w: 0.4,
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['fourth', 'fourth', 'sqrtsum', 'fifth']);
      if (kd === 'fourth') {
        const n = rng.int(difficulty >= 2 ? 5000 : 200, difficulty >= 2 ? 99999 : 9999);
        const k = rng.int(11, 99);
        const v = ap(Math.pow(n, 0.25) * k);
        const s = Math.floor(Math.pow(n, 0.25) + 1e-9);
        return {
          p: Prompt.cat(Prompt.L(`\\sqrt[4]{${n}}`), ' × ', Prompt.n(k), ' ='),
          a: Answer.est(v),
          params: { kd, n, k },
          steps: [
            `Fourth powers: ${s}⁴ = ${formatNum(s ** 4)} and ${s + 1}⁴ = ${formatNum((s + 1) ** 4)}, so the root is a bit over ${s}: about ${Math.pow(n, 0.25).toFixed(2)}.`,
            `× ${k} ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      if (kd === 'fifth') {
        const n = rng.int(1000, 99999);
        const k = rng.int(11, 99);
        const v = ap(Math.pow(n, 0.2) * k);
        const s = Math.floor(Math.pow(n, 0.2) + 1e-9);
        return {
          p: Prompt.cat(Prompt.L(`\\sqrt[5]{${n}}`), ' × ', Prompt.n(k), ' ='),
          a: Answer.est(v),
          params: { kd, n, k },
          steps: [
            `Fifth powers: ${s}⁵ = ${formatNum(s ** 5)} and ${s + 1}⁵ = ${formatNum((s + 1) ** 5)}, so the root is about ${Math.pow(n, 0.2).toFixed(2)}.`,
            `× ${k} ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      let a, b;
      do {
        a = rng.int(20, 999);
        b = rng.int(20, 999);
      } while (isSq(a) || isSq(b));
      const k = rng.int(11, 49);
      const v = ap((Math.sqrt(a) + Math.sqrt(b)) * k);
      return {
        p: Prompt.cat('(', Prompt.sqrt(a), ' + ', Prompt.sqrt(b), ') × ', Prompt.n(k), ' ='),
        a: Answer.est(v),
        params: { kd, a, b, k },
        steps: [
          `√${a} ≈ ${Math.sqrt(a).toFixed(1)} and √${b} ≈ ${Math.sqrt(b).toFixed(1)}; sum ≈ ${(Math.sqrt(a) + Math.sqrt(b)).toFixed(1)}.`,
          `× ${k} ≈ ${formatNum(Math.round(v.num()))}`,
        ],
      };
    },
  });

  /* ===== gaps found by checking the real tests against these generators (coverage check, Dec 2026) ===== */
  // integral sides of a triangle: the third side is strictly between the difference and the sum
  // e.g. If 16, 8, and x are the integral sides of a triangle, then the least value of x is ______
  defineGenerator({
    id: 'triIneq',
    trick: 'geoFacts',
    col: { ms: 3, hs: 3 },
    w: 0.3,
    gen(rng, level, difficulty = 1) {
      let a = rng.int(2, 12 + 6 * difficulty),
        b = rng.int(2, 14 + 6 * difficulty);
      if (a === b) b++;
      const lo = Math.abs(a - b) + 1,
        hi = a + b - 1;
      const kd = rng.pick(['least', 'greatest', 'count']);
      const sides = `If ${a}, ${b}, and x are the integral sides of a triangle, then`;
      if (kd === 'least')
        return {
          p: Prompt.cat(`${sides} the least value of x is`),
          a: Answer.num(lo),
          params: { kd, a, b },
          steps: [`The third side is more than the difference: x > ${Math.abs(a - b)}.`, `Least x = ${highlight(lo)}`],
        };
      if (kd === 'greatest')
        return {
          p: Prompt.cat(`${sides} the greatest value of x is`),
          a: Answer.num(hi),
          params: { kd, a, b },
          steps: [`The third side is less than the sum: x < ${a + b}.`, `Greatest x = ${highlight(hi)}`],
        };
      return {
        p: Prompt.cat(`How many integers x make ${a}, ${b}, and x the sides of a triangle?`),
        a: Answer.num(hi - lo + 1),
        params: { kd, a, b },
        steps: [
          `${Math.abs(a - b)} < x < ${a + b}, so x runs from ${lo} to ${hi}.`,
          `That's twice the smaller side, minus 1: ${highlight(hi - lo + 1)}`,
        ],
      };
    },
  });
  // calendar counting: days between dates, with "beginning" and "end" of a day
  const MON = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  // days in month m (0 = January) of year y
  const mlen = (m, y) =>
    [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];
  // Unit conversions. e.g. The number of prime-numbered calendar days in September is ______
  defineGenerator({
    id: 'calendar',
    trick: 'units',
    col: { ms: 2, hs: 2 },
    w: 0.3,
    gen(rng, level, difficulty = 1) {
      const kd = rng.pick(['span', 'span', 'primeDays', 'units']);
      const y = rng.pick([2024, 2025, 2026, 2027, 2028]);
      if (kd === 'primeDays') {
        const m = rng.int(0, 11),
          n = mlen(m, y);
        const P = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31].filter(d => d <= n);
        return {
          p: Prompt.cat(`The number of prime-numbered calendar days in ${MON[m]}${m === 1 ? `, ${y},` : ''} is`),
          a: Answer.num(P.length),
          params: { kd, m, y },
          steps: [`${MON[m]} has ${n} days.`, `Primes up to ${n}: ${P.join(', ')}. That's ${highlight(P.length)}`],
        };
      }
      if (kd === 'units') {
        const m = rng.pick([1, 3, 5, 8, 10, 0, 6]),
          n = mlen(m, y);
        const u = rng.pick(['hours', 'minutes']);
        const v = n * 24 * (u === 'minutes' ? 60 : 1);
        return {
          p: Prompt.cat(`The number of ${u} in ${MON[m]}, ${y}, is`),
          a: Answer.num(v),
          params: { kd, m, y, u },
          steps: [
            `${MON[m]} ${y} has ${n} days.`,
            `${n} × 24${u === 'minutes' ? ' × 60' : ''} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      // from the end (or beginning) of one day to the beginning (or end) of another, months apart
      const m1 = rng.int(0, 9),
        d1 = rng.int(1, mlen(m1, y)),
        m2 = Math.min(11, m1 + rng.int(1, 1 + difficulty)),
        d2 = rng.int(1, mlen(m2, y));
      const day = (m, d) => {
        let t = d;
        for (let i = 0; i < m; i++) t += mlen(i, y);
        return t;
      };
      const gap = day(m2, d2) - day(m1, d1);
      const from = rng.pick(['end', 'beginning']),
        to = rng.pick(['end', 'beginning']);
      const v = gap + (from === 'beginning' ? 1 : 0) + (to === 'end' ? 1 : 0) - 1;
      const name = (m, d) => `${MON[m]} ${d}${m === 1 || (m2 > 1 && m1 < 2) ? `, ${y}` : ''}`;
      return {
        p: Prompt.cat(`How many days are there from the ${from} of ${name(m1, d1)} to the ${to} of ${name(m2, d2)}?`),
        a: Answer.num(v),
        suffix: 'days',
        params: { kd, y, m1, d1, m2, d2, from, to },
        steps: [
          `Day ${day(m1, d1)} to day ${day(m2, d2)} of the year is ${gap} days apart.`,
          `${from === 'beginning' ? `From the beginning counts ${MON[m1]} ${d1} itself` : `From the end skips ${MON[m1]} ${d1}`}; ${to === 'end' ? `to the end counts ${MON[m2]} ${d2}` : `to the beginning stops before ${MON[m2]} ${d2}`}.`,
          `${highlight(v)} days`,
        ],
      };
    },
  });
  // three terms in a geometric sequence: the middle term squared is the product of the outer two
  // e.g. If b, 18, c forms a geometric sequence, then bc = ______
  defineGenerator({
    id: 'geoMiddle',
    trick: 'means',
    col: { ms: 2, hs: 2 },
    w: 0.25,
    gen(rng, level, difficulty = 1) {
      if (rng.chance(0.5)) {
        const mid = rng.int(3, 15 + 5 * difficulty) * rng.pick([1, 1, -1]);
        return {
          p: Prompt.cat(`If b, ${mid}, c forms a geometric sequence, then bc =`),
          a: Answer.num(mid * mid),
          params: { kd: 'prod', mid },
          steps: [
            `In a geometric sequence the middle term squared equals the product of its neighbors.`,
            `bc = ${mid}² = ${highlight(mid * mid)}`,
          ],
        };
      }
      const g = rng.int(2, 6 + difficulty),
        u = rng.int(1, 9),
        w = rng.int(1, 9);
      if (u === w) return this.gen(rng, level, difficulty);
      const a = g * u * u,
        b = g * w * w;
      return {
        p: Prompt.cat(`If ${a}, x, ${b} is a geometric sequence and x > 0, then x =`),
        a: Answer.num(g * u * w),
        params: { kd: 'mean', a, b },
        steps: [`x is the geometric mean: x² = ${a} × ${b}.`, `x = √(${a} × ${b}) = ${highlight(g * u * w)}`],
      };
    },
  });
  // probability of picking a kind of number from a small set, and matching dice
  const isPrime = n => {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  };
  // Probability and odds. e.g. The probability of rolling the same number on each die when rolling two fair 6-sided dic …
  defineGenerator({
    id: 'probSet',
    trick: 'probability',
    col: { ms: 3, hs: 3 },
    w: 0.3,
    gen(rng, level, difficulty = 1) {
      if (rng.chance(0.15)) {
        const k = rng.pick([2, 3]);
        const v = frac(1, 6 ** (k - 1));
        return {
          p: Prompt.cat(
            `The probability of rolling the same number on each die when rolling ${k === 2 ? 'two' : 'three'} fair 6-sided dice is`
          ),
          a: Answer.num(v),
          params: { kd: 'dice', k },
          steps: [
            `The first die can be anything; each other die must match it: (1/6) for each.`,
            `${highlight(Qs(v))}`,
          ],
        };
      }
      const sets = [
        ['the set of positive digits', [1, 2, 3, 4, 5, 6, 7, 8, 9]],
        ...[24, 36, 45, 48, 60, 72, 84, 90, 100].map(n => [
          `the set of factors of ${n}`,
          Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0),
        ]),
        ...[20, 25, 30].map(n => [
          `the positive integers less than or equal to ${n}`,
          Array.from({ length: n }, (_, i) => i + 1),
        ]),
      ];
      const props = [
        ['a prime number', isPrime],
        ['a composite number', n => n > 1 && !isPrime(n)],
        ['an even number', n => n % 2 === 0],
        ['a perfect square', n => Number.isInteger(Math.sqrt(n))],
        ['a multiple of 3', n => n % 3 === 0],
      ];
      const [sname, set] = rng.pick(sets),
        [pname, f] = rng.pick(props);
      const hit = set.filter(f);
      if (!hit.length || hit.length === set.length) return this.gen(rng, level, difficulty);
      const v = frac(hit.length, set.length);
      return {
        p: Prompt.cat(`The probability of randomly selecting ${pname} from ${sname} is`),
        a: Answer.num(v, 'frac'),
        params: { kd: 'set', set, pi: props.findIndex(z => z[0] === pname) },
        steps: [
          `The set has ${set.length} numbers: ${set.join(', ')}.`,
          `${hit.length} of them work: ${hit.join(', ')}.${pname === 'a prime number' || pname === 'a composite number' ? ' (1 is neither prime nor composite.)' : ''}`,
          `${hit.length}/${set.length} = ${highlight(Qs(v))}`,
        ],
      };
    },
  });
  // (mx + n)(qx + p) = ax² + bx + c: the product of all four constants is a × c
  // e.g. If (mx + n)(qx + p) = 12x² − 8x − 39, where m, n, q, and p are constants, then mnqp = __ …
  defineGenerator({
    id: 'factorConst',
    trick: 'roots',
    col: { ms: 4, hs: 3 },
    w: 0.25,
    gen(rng, level, difficulty = 1) {
      const m = rng.int(1, 6),
        qq = rng.int(1, 6),
        n = rng.int(1, 13) * rng.sign(),
        p = rng.int(1, 13) * rng.sign();
      if (m * qq === 1) return this.gen(rng, level, difficulty);
      const a = m * qq,
        b = m * p + n * qq,
        c = n * p;
      if (b === 0) return this.gen(rng, level, difficulty);
      return {
        p: Prompt.cat(
          'If ',
          Prompt.L(`(mx + n)(qx + p) = ${NS.poly([a, b, c]).l}`),
          ', where m, n, q, and p are constants, then mnqp ='
        ),
        a: Answer.num(a * c),
        params: { kd: '-', m, n, qq, p },
        steps: [
          `mq is the x² coefficient and np is the constant term, so mnqp = (mq)(np).`,
          `${a} × ${formatNum(c)} = ${highlight(formatNum(a * c))}`,
        ],
      };
    },
  });
  // lines and triangles from points, no three on a line
  // e.g. How many lines are determined by 9 coplanar points, no three of which are collinear? ___ …
  defineGenerator({
    id: 'linesPoints',
    trick: 'counting',
    col: { ms: 3, hs: 3 },
    w: 0.2,
    gen(rng, level, difficulty = 1) {
      const n = rng.int(5, 9 + 2 * difficulty),
        tri = rng.chance(0.4);
      const v = tri ? Maths.C(n, 3) : Maths.C(n, 2);
      return {
        p: Prompt.cat(
          `How many ${tri ? 'triangles' : 'lines'} are determined by ${n} coplanar points, no three of which are collinear?`
        ),
        a: Answer.num(v),
        params: { kd: tri ? 'tri' : 'line', n },
        steps: [
          `Each ${tri ? 'triangle uses 3' : 'line uses 2'} of the points, in any order.`,
          `${n}C${tri ? 3 : 2} = ${highlight(v)}`,
        ],
      };
    },
  });
  // the mean of the first n primes
  // e.g. The mean of the smallest 5 primes is ______
  defineGenerator({
    id: 'meanPrimes',
    trick: 'meanMedian',
    col: { ms: 1, hs: 0 },
    w: 0.2,
    gen(rng, level, difficulty = 1) {
      const P = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
      const k = rng.int(3 + difficulty, 5 + difficulty);
      const s = P.slice(0, k).reduce((t, v) => t + v, 0);
      const v = frac(s, k);
      return {
        p: Prompt.cat(`The mean of the smallest ${k} primes is`),
        a: Answer.num(v),
        params: { kd: '-', k },
        steps: [`${P.slice(0, k).join(' + ')} = ${s}`, `${s} ÷ ${k} = ${highlight(Qs(v))}`],
      };
    },
  });
})();

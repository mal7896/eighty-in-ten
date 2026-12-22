/* ===== generators/number-theory.js: number theory, sums, sequences, bases ===== */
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
  // a long number (given as digits) mod m, digit by digit
  const bigMod = (s, m) => {
    let r = 0;
    for (const ch of String(s)) r = (r * 10 + +ch) % m;
    return r;
  };

  /* ---------- remainders by divisibility tests ---------- */
  // e.g. 92,782 ÷ 4 has a remainder of ______
  defineGenerator({
    id: 'rem',
    trick: 'remainders',
    col: { ms: 1, hs: 1 },
    gen(rng, level) {
      const m = rng.pick(level === 'ms' ? [9, 9, 3, 4, 8, 11, 6, 5] : [9, 4, 8, 11, 11, 6, 12, 7]);
      const len = level === 'ms' ? rng.int(4, 6) : rng.int(5, 7);
      let s = String(rng.int(1, 9));
      for (let i = 1; i < len; i++) s += rng.int(0, 9);
      const rem = bigMod(s, m);
      const d = s.split('').map(Number);
      let steps;
      if (m === 9 || m === 3) {
        const sum = d.reduce((a, b) => a + b, 0);
        steps = [`Add the digits: ${d.join(' + ')} = ${sum}.`, `${sum} ÷ ${m} leaves ${highlight(rem)}`];
      } else if (m === 4 || m === 8) {
        const k = m === 4 ? 2 : 3;
        const tail = +s.slice(-k);
        steps = [`Only the last ${k} digits matter for ${m}: ${tail}.`, `${tail} ÷ ${m} leaves ${highlight(rem)}`];
      } else if (m === 5) steps = [`Only the last digit matters: ${d[d.length - 1]}.`, `Remainder ${highlight(rem)}`];
      else if (m === 11) {
        const rev = d.slice().reverse();
        const odd = rev.filter((_, i) => i % 2 === 0),
          even = rev.filter((_, i) => i % 2 === 1);
        const so = odd.reduce((a, b) => a + b, 0),
          se = even.reduce((a, b) => a + b, 0);
        steps = [
          `Alternating sum, starting from the ones digit: (${odd.join(' + ')}) − (${even.join(' + ')}) = ${so} − ${se} = ${so - se}.`,
          `${so - se} mod 11${so - se < 0 ? ' (add 11s until it is 0–10)' : ''} = ${highlight(rem)}`,
        ];
      } else if (m === 6 || m === 12) {
        const a = m === 6 ? 2 : 4;
        const ra = bigMod(s, a),
          r3 = bigMod(s, 3);
        steps = [
          `Split ${m} = ${a} × 3. Remainder by ${a}: ${ra}. Remainder by 3 (digit sum): ${r3}.`,
          `The number 0–${m - 1} with both of those remainders is ${highlight(rem)}`,
        ];
      } else {
        const groups = [];
        for (let e = s.length; e > 0; e -= 3) groups.push(+s.slice(Math.max(0, e - 3), e));
        const alt = groups.reduce((acc, g, i) => acc + (i % 2 ? -g : g), 0);
        steps = [
          `7 divides 1001, so split into groups of three from the right and alternate signs: ${groups.map((g, i) => (i ? (i % 2 ? ' − ' : ' + ') : '') + g).join('')} = ${alt}.`,
          `${alt} ÷ 7 leaves ${highlight(rem)}`,
        ];
      }
      return { p: Prompt.cat(Prompt.n(s), ` ÷ ${m} has a remainder of`), a: Answer.num(rem), params: { s, m }, steps };
    },
  });

  /* ---------- remainder of an expression ---------- */
  // e.g. 5¹⁶ ÷ 6 has a remainder of ______
  defineGenerator({
    id: 'remExpr',
    trick: 'remExpr',
    col: { ms: 3, hs: 2 },
    gen(rng, level) {
      const m = rng.pick([4, 5, 6, 7, 8, 9]);
      if (level === 'hs' && rng.chance(0.4)) {
        // power
        const b = rng.pick([m - 1, m + 1, 2 * m - 1, 2 * m + 1, m + 2]);
        const e = rng.int(5, 30);
        const rem = Number(BigInt(b) ** BigInt(e) % BigInt(m));
        const br = b % m;
        const neg = br === m - 1;
        return {
          p: Prompt.cat(Prompt.pow(b, e), ` ÷ ${m} has a remainder of`),
          a: Answer.num(rem),
          params: { b, e, m },
          steps: neg
            ? [
                `${b} leaves ${m - 1}, which is −1 mod ${m}.`,
                `(−1)^${e} = ${e % 2 ? -1 : 1}${e % 2 ? `, which is ${m - 1}` : ''}. Remainder ${highlight(rem)}`,
              ]
            : [
                `${b} leaves ${br}. Write out the remainders of ${br}, ${br}², ${br}³, … when divided by ${m} until they repeat.`,
                `Remainder ${highlight(rem)}`,
              ],
        };
      }
      const a = rng.int(11, 99),
        b = rng.int(11, 99),
        c = rng.int(11, 99);
      const plus = rng.chance(0.5);
      const val = plus ? a * b + c : a * b - c;
      const rem = ((val % m) + m) % m;
      const ra = a % m,
        rb = b % m,
        rc = c % m;
      return {
        p: Prompt.cat(`(${a} × ${b} ${plus ? '+' : '−'} ${c}) ÷ ${m} has a remainder of`),
        a: Answer.num(rem),
        params: { a, b, c, m, plus },
        steps: [
          `Replace each number by its remainder: (${ra} × ${rb} ${plus ? '+' : '−'} ${rc}) = ${plus ? ra * rb + rc : ra * rb - rc}.`,
          `${plus ? ra * rb + rc : ra * rb - rc} mod ${m} = ${highlight(rem)}`,
        ],
      };
    },
  });

  /* ---------- GCD and LCM ---------- */
  // e.g. The GCD of 27 and 12 is ______
  defineGenerator({
    id: 'gcdLcm',
    trick: 'gcdLcm',
    col: { ms: 2, hs: 1 },
    gen(rng, level) {
      const kd = rng.pick(level === 'ms' ? ['g', 'l', 'l3'] : ['g', 'l', 'l3', 'gl']);
      const g = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 12, 14, 15, 18]);
      let x, y;
      do {
        x = rng.int(2, 9);
        y = rng.int(2, 9);
      } while (Maths.gcd(x, y) !== 1 || x === y);
      const a = g * x,
        b = g * y;
      if (kd === 'g')
        return {
          p: Prompt.cat(`The GCD of ${a} and ${b} is`),
          a: Answer.num(g),
          params: { a, b },
          steps: [`${a} = ${g} × ${x}, ${b} = ${g} × ${y}, and ${x}, ${y} share nothing.`, `GCD = ${highlight(g)}`],
        };
      if (kd === 'l')
        return {
          p: Prompt.cat(`The LCM of ${a} and ${b} is`),
          a: Answer.num(Maths.lcm(a, b)),
          params: { a, b },
          steps: [
            `GCD is ${g}. LCM = a × b ÷ GCD = ${a} × ${b} ÷ ${g}.`,
            `= ${a} × ${y} = ${highlight(Maths.lcm(a, b))}`,
          ],
        };
      if (kd === 'gl')
        return {
          p: Prompt.cat(`The GCD of ${a} and ${b} times their LCM is`),
          a: Answer.num(a * b),
          params: { a, b },
          steps: [
            `GCD × LCM always equals the product of the two numbers.`,
            `${a} × ${b} = ${highlight(formatNum(a * b))}`,
          ],
        };
      const t = [rng.pick([4, 6, 8, 9, 10, 12]), rng.pick([14, 15, 16, 18, 20]), rng.pick([21, 24, 27, 30, 36])];
      const L = Maths.lcm(Maths.lcm(t[0], t[1]), t[2]);
      return {
        p: Prompt.cat(`The LCM of ${t[0]}, ${t[1]}, and ${t[2]} is`),
        a: Answer.num(L),
        params: { t },
        steps: [
          `Take the highest power of each prime: ${t
            .map(
              n =>
                `${n} = ${Maths.factor(n)
                  .map(([p, e]) => (e > 1 ? `${p}^${e}` : p))
                  .join('·')}`
            )
            .join('; ')}.`,
          `LCM = ${highlight(formatNum(L))}`,
        ],
      };
    },
  });

  /* ---------- divisors ---------- */
  // e.g. How many odd positive divisors does 84 have? ______
  defineGenerator({
    id: 'divisors',
    trick: 'divisors',
    col: { ms: 4, hs: 1 },
    gen(rng, level) {
      const n = rng.pick([
        24, 36, 48, 60, 72, 84, 90, 96, 100, 108, 120, 144, 180, 200, 210, 225, 240, 252, 360, 400, 500,
      ]);
      const f = Maths.factor(n);
      const fs = NS.m(f.map(([p, e]) => (e > 1 ? `${p}^{${e}}` : `${p}`)).join(' \\cdot '));
      const kd = level === 'ms' ? rng.pick(['count', 'count', 'sum']) : rng.pick(['count', 'sum', 'odd']);
      if (kd === 'count') {
        const c = f.reduce((s, [, e]) => s * (e + 1), 1);
        return {
          p: Prompt.cat(`How many positive integral divisors does ${n} have?`),
          a: Answer.num(c),
          params: { n },
          steps: [
            `${n} = ${fs}.`,
            `Add 1 to each exponent and multiply: ${f.map(([, e]) => e + 1).join(' × ')} = ${highlight(c)}`,
          ],
        };
      }
      if (kd === 'odd') {
        const c = f.filter(([p]) => p !== 2).reduce((s, [, e]) => s * (e + 1), 1);
        return {
          p: Prompt.cat(`How many odd positive divisors does ${n} have?`),
          a: Answer.num(c),
          params: { n },
          steps: [`${n} = ${fs}. Ignore the 2s.`, `Odd part exponents +1, multiplied: ${highlight(c)}`],
        };
      }
      const s = Maths.divisors(n).reduce((a, b) => a + b, 0);
      return {
        p: Prompt.cat(`The sum of the positive divisors of ${n} is`),
        a: Answer.num(s),
        params: { n },
        steps: [
          `${n} = ${fs}.`,
          `For each prime power ${NS.m('p^e')}, add ${NS.m('1 + p + \\cdots + p^e')}, then multiply the results: ${f.map(([p, e]) => `(${Array.from({ length: e + 1 }, (_, i) => p ** i).join('+')})`).join('')} = ${highlight(formatNum(s))}`,
        ],
      };
    },
  });

  /* ---------- primes ---------- */
  // e.g. The largest prime number less than 44 is ______
  defineGenerator({
    id: 'primes',
    trick: 'primes',
    col: { ms: 1, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['largestBelow', 'count', 'sum']);
      if (kd === 'largestBelow') {
        const n = rng.int(30, 130);
        let p = n - 1;
        while (!Maths.isPrime(p)) p--;
        return {
          p: Prompt.cat(`The largest prime number less than ${n} is`),
          a: Answer.num(p),
          params: { n },
          steps: [`Walk down from ${n - 1}, skipping evens and multiples of 3, 5, 7.`, `${highlight(p)} is prime.`],
        };
      }
      const lo = 10 * rng.int(1, 9),
        hi = lo + rng.pick([10, 20]);
      const ps = [];
      for (let i = lo; i <= hi; i++) if (Maths.isPrime(i)) ps.push(i);
      if (kd === 'count')
        return {
          p: Prompt.cat(`How many primes are between ${lo} and ${hi}?`),
          a: Answer.num(ps.length),
          params: { lo, hi },
          steps: [`They are ${ps.join(', ') || 'none'}.`, `Count: ${highlight(ps.length)}`],
        };
      const s = ps.reduce((a, b) => a + b, 0);
      return {
        p: Prompt.cat(`The sum of the primes between ${lo} and ${hi} is`),
        a: Answer.num(s),
        params: { lo, hi },
        steps: [`Primes: ${ps.join(', ') || 'none'}.`, `Sum: ${highlight(s)}`],
      };
    },
  });

  /* ---------- units digit of a power ---------- */
  // e.g. The units digit of 7²⁴ is ______
  defineGenerator({
    id: 'unitsDigit',
    trick: 'unitsDigit',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      const b = rng.pick([2, 3, 7, 8, 12, 13, 17, 23, 27, 4, 9, 14]);
      const e = rng.int(11, 99);
      const u = Number(BigInt(b) ** BigInt(e) % 10n);
      const cyc = [];
      let x = b % 10;
      do {
        cyc.push(x);
        x = (x * (b % 10)) % 10;
      } while (x !== cyc[0]);
      const pos = ((e - 1) % cyc.length) + 1;
      return {
        p: Prompt.cat('The units digit of ', Prompt.pow(b, e), ' is'),
        a: Answer.num(u),
        params: { b, e },
        steps: [
          `Units digits of powers of ${b % 10} cycle: ${cyc.join(', ')} (length ${cyc.length}).`,
          `${e} ÷ ${cyc.length} leaves ${e % cyc.length}, so take position ${pos} in the cycle.`,
          `Units digit: ${highlight(u)}`,
        ],
      };
    },
  });

  /* ---------- modular arithmetic (HS) ---------- */
  // e.g. Find x, 0 ≤ x ≤ 8, if 2x ≡ 4 (mod 9). x = ______
  defineGenerator({
    id: 'modular',
    trick: 'modular',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const m = rng.pick([5, 7, 9, 11, 13]);
      let a;
      do {
        a = rng.int(2, m - 1);
      } while (Maths.gcd(a, m) !== 1);
      const b = rng.int(1, m - 1);
      let x = 0;
      while ((a * x - b) % m !== 0) x++;
      if (rng.chance(0.5))
        return {
          p: Prompt.cat(`Find x, 0 ≤ x ≤ ${m - 1}, if ${a}x ≡ ${b} (mod ${m}). x =`),
          a: Answer.num(x),
          params: { a, b, m },
          steps: [
            `Try x = 0, 1, 2, … or add ${m}s to ${b} until ${a} divides it.`,
            `${a} × ${x} = ${a * x}, and ${a * x} ≡ ${b} (mod ${m}). x = ${highlight(x)}`,
          ],
        };
      const m1 = rng.pick([3, 4, 5]);
      let m2;
      do {
        m2 = rng.pick([7, 8, 9, 11]);
      } while (Maths.gcd(m1, m2) !== 1);
      const r1 = rng.int(1, m1 - 1),
        r2 = rng.int(1, m2 - 1);
      let y = 1;
      while (y % m1 !== r1 || y % m2 !== r2) y++;
      return {
        p: Prompt.cat(
          `The smallest positive integer that leaves remainder ${r1} when divided by ${m1} and remainder ${r2} when divided by ${m2} is`
        ),
        a: Answer.num(y),
        params: { m1, m2, r1, r2 },
        steps: [
          `List numbers that leave ${r2} mod ${m2}: ${r2}, ${r2 + m2}, ${r2 + 2 * m2}, …`,
          `First one that leaves ${r1} mod ${m1}: ${highlight(y)}`,
        ],
      };
    },
  });

  /* ---------- sums of series ---------- */
  // e.g. 1 + 3 + 5 + … + 53 = ______
  defineGenerator({
    id: 'sums',
    trick: 'sums',
    col: { ms: 2, hs: 1 },
    series: true,
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms'
          ? ['n', 'odd', 'even', 'arith', 'sq', 'cube']
          : ['n', 'odd', 'even', 'arith', 'sq', 'cube', 'alt']
      );
      if (kd === 'n') {
        const n = rng.int(12, 40);
        return {
          p: Prompt.cat(`1 + 2 + 3 + … + ${n} =`),
          a: Answer.num((n * (n + 1)) / 2),
          params: { kd, n },
          steps: [`n(n + 1)/2 = ${n} × ${n + 1} / 2.`, `= ${highlight((n * (n + 1)) / 2)}`],
        };
      }
      if (kd === 'odd') {
        const k = rng.int(8, 30);
        const last = 2 * k - 1;
        return {
          p: Prompt.cat(`1 + 3 + 5 + … + ${last} =`),
          a: Answer.num(k * k),
          params: { kd, k },
          steps: [
            `There are (${last} + 1)/2 = ${k} odd numbers. The sum of the first k odds is k².`,
            `${k}² = ${highlight(k * k)}`,
          ],
        };
      }
      if (kd === 'even') {
        const k = rng.int(8, 30);
        return {
          p: Prompt.cat(`2 + 4 + 6 + … + ${2 * k} =`),
          a: Answer.num(k * (k + 1)),
          params: { kd, k },
          steps: [`There are ${k} terms. Sum = k(k + 1).`, `${k} × ${k + 1} = ${highlight(k * (k + 1))}`],
        };
      }
      if (kd === 'arith') {
        const a = rng.int(2, 15),
          d = rng.int(2, 7),
          n = rng.int(6, 15);
        const L = a + (n - 1) * d;
        const s = (n * (a + L)) / 2;
        return {
          p: Prompt.cat(`${a} + ${a + d} + ${a + 2 * d} + … + ${L} =`),
          a: Answer.num(s),
          params: { kd, a, d, n },
          steps: [
            `Number of terms: (${L} − ${a})/${d} + 1 = ${n}.`,
            `Sum = terms × average of ends = ${n} × (${a} + ${L})/2 = ${highlight(s)}`,
          ],
        };
      }
      if (kd === 'sq') {
        const n = rng.int(5, level === 'ms' ? 10 : 15);
        const s = (n * (n + 1) * (2 * n + 1)) / 6;
        return {
          p: Prompt.cat(
            Prompt.pow(1, 2),
            ' + ',
            Prompt.pow(2, 2),
            ' + ',
            Prompt.pow(3, 2),
            ' + … + ',
            Prompt.pow(n, 2),
            ' ='
          ),
          a: Answer.num(s),
          params: { kd, n },
          steps: [`n(n + 1)(2n + 1)/6 = ${n} × ${n + 1} × ${2 * n + 1} / 6.`, `= ${highlight(s)}`],
        };
      }
      if (kd === 'cube') {
        const n = rng.int(5, 12);
        const t = (n * (n + 1)) / 2;
        return {
          p: Prompt.cat(Prompt.pow(1, 3), ' + ', Prompt.pow(2, 3), ' + … + ', Prompt.pow(n, 3), ' ='),
          a: Answer.num(t * t),
          params: { kd, n },
          steps: [`Sum of cubes = (1 + 2 + … + ${n})² = ${t}².`, `= ${highlight(formatNum(t * t))}`],
        };
      }
      const n = rng.int(8, 20);
      const v = ((n % 2 ? 1 : -1) * n * (n + 1)) / 2;
      return {
        p: Prompt.cat(
          Prompt.pow(1, 2),
          ' − ',
          Prompt.pow(2, 2),
          ' + ',
          Prompt.pow(3, 2),
          ' − … ',
          n % 2 ? '+ ' : '− ',
          Prompt.pow(n, 2),
          ' ='
        ),
        a: Answer.num(v),
        params: { kd, n },
        steps: [
          `Alternating squares give ±n(n + 1)/2, with the sign of the last term.`,
          `${n % 2 ? '' : '−'}${n} × ${n + 1}/2 = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- arithmetic sequence nth term ---------- */
  // e.g. The 13th term of 0, 2, 4, 6, … is ______
  defineGenerator({
    id: 'arithSeq',
    trick: 'sequences',
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      if (level === 'hs' && rng.chance(0.3)) {
        // geometric nth term
        const a = rng.int(1, 5),
          k = rng.pick([2, 3]),
          n = rng.int(5, 8);
        const v = a * k ** (n - 1);
        return {
          p: Prompt.cat(`The ${NS.ord(n)} term of ${a}, ${a * k}, ${a * k * k}, … is`),
          a: Answer.num(v),
          params: { a, k, n },
          steps: [
            `Each term is ×${k}. nth term = ${a} × ${k}^(${n}−1).`,
            `${a} × ${k ** (n - 1)} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const a = rng.int(-5, 15),
        d = rng.int(2, 9) * (rng.chance(0.2) ? -1 : 1),
        n = rng.int(12, 40);
      const v = a + (n - 1) * d;
      return {
        p: Prompt.cat(`The ${NS.ord(n)} term of ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, … is`),
        a: Answer.num(v),
        params: { a, d, n },
        steps: [`nth term = first + (n − 1) × difference.`, `${a} + ${n - 1} × ${d} = ${highlight(formatNum(v))}`],
      };
    },
  });

  /* ---------- infinite geometric series ---------- */
  // e.g. 4 − 2 + 1 + … = ______
  defineGenerator({
    id: 'geoSeries',
    trick: 'geoSeries',
    col: { ms: 4, hs: 3 },
    w: 1.6,
    gen(rng) {
      const num = rng.pick([1, 2, 1, 3, -1, -1, 2]),
        den = rng.pick([2, 3, 4, 5]);
      if (Math.abs(num) >= den) return this.gen(rng);
      const ratio = frac(num, den);
      const a = den * den * rng.int(1, 3);
      const t2 = frac(a).mul(ratio),
        t3 = t2.mul(ratio);
      const v = frac(a).div(frac(1).sub(ratio));
      return {
        p: Prompt.cat(
          `${a} ${t2.sign() < 0 ? '−' : '+'} `,
          Prompt.Qf(t2.abs()),
          ` ${t3.sign() < 0 ? '−' : '+'} `,
          Prompt.Qf(t3.abs()),
          ' + … ='.replace('+ … =', t3.sign() < 0 ? '+ … =' : '+ … =')
        ),
        a: Answer.num(v),
        params: { a, num, den },
        steps: [
          `Ratio r = ${Prompt.Qf(t2).h} ÷ ${a} = ${Prompt.Qf(ratio).h}.`,
          `Sum = first ÷ (1 − r) = ${a} ÷ ${Prompt.Qf(frac(1).sub(ratio)).h} = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- telescoping 1/(n(n+1)) ---------- */
  // e.g. 2/30 + 2/42 + 2/56 = ______
  defineGenerator({
    id: 'telescope',
    trick: 'telescope',
    col: { ms: 3, hs: 2 },
    eval: true,
    series: true,
    gen(rng, level) {
      const s = rng.int(1, level === 'ms' ? 5 : 8),
        k = rng.int(3, 5);
      const top = rng.pick([1, 1, 2, 3]);
      let v = frac(0);
      const parts = [];
      for (let i = 0; i < k; i++) {
        const n = s + i;
        v = v.add(frac(top, n * (n + 1)));
        parts.push(Prompt.frac(top, n * (n + 1)));
      }
      const terms = [];
      parts.forEach((p, i) => {
        if (i) terms.push(' + ');
        terms.push(p);
      });
      terms.push(' =');
      return {
        p: Prompt.cat(...terms),
        a: Answer.num(v),
        params: { s, k, top },
        steps: [
          `Denominators are ${Array.from({ length: k }, (_, i) => `${s + i}·${s + i + 1}`).join(', ')}.`,
          `Sum of numerators over (first factor × last factor): ${top * k}/(${s} × ${s + k}).`,
          `Answer: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- consecutive integers ---------- */
  // e.g. The sum of four consecutive even integers is 100. The smallest is ______
  defineGenerator({
    id: 'consec',
    trick: 'consecutive',
    col: { ms: 3, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['odd3', 'even4', 'int5']);
      if (kd === 'odd3') {
        const m = 2 * rng.int(5, 60) + 1;
        const s = 3 * m;
        return {
          p: Prompt.cat(`The sum of three consecutive odd integers is ${s}. The largest is`),
          a: Answer.num(m + 2),
          params: { m },
          steps: [`Middle = ${s} ÷ 3 = ${m}.`, `Largest = ${m} + 2 = ${highlight(m + 2)}`],
        };
      }
      if (kd === 'even4') {
        const a = 2 * rng.int(5, 50);
        const s = 4 * a + 12;
        return {
          p: Prompt.cat(`The sum of four consecutive even integers is ${s}. The smallest is`),
          a: Answer.num(a),
          params: { a },
          steps: [
            `${s} ÷ 4 = ${s / 4}, the point between the two middle numbers.`,
            `Middle pair: ${s / 4 - 1}, ${s / 4 + 1}. Smallest = ${highlight(a)}`,
          ],
        };
      }
      const m = rng.int(10, 90);
      const s = 5 * m;
      return {
        p: Prompt.cat(`The sum of five consecutive integers is ${s}. The largest is`),
        a: Answer.num(m + 2),
        params: { m },
        steps: [`Middle = ${s} ÷ 5 = ${m}.`, `Largest = ${highlight(m + 2)}`],
      };
    },
  });

  /* ---------- polygonal numbers & Fibonacci ---------- */
  // e.g. The 18th pentagonal number is ______
  defineGenerator({
    id: 'polygonal',
    trick: 'polygonal',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd =
        level === 'ms'
          ? rng.pick(['tri', 'tri', 'pent', 'pent', 'hex', 'fib'])
          : rng.pick(['tri', 'pent', 'hex', 'fib', 'fibsum']);
      const n = rng.int(6, 20);
      if (kd === 'tri')
        return {
          p: Prompt.cat(`The ${NS.ord(n)} triangular number is`),
          a: Answer.num((n * (n + 1)) / 2),
          params: { kd, n },
          steps: [`Triangular: n(n + 1)/2.`, `${n} × ${n + 1}/2 = ${highlight((n * (n + 1)) / 2)}`],
        };
      if (kd === 'pent')
        return {
          p: Prompt.cat(`The ${NS.ord(n)} pentagonal number is`),
          a: Answer.num((n * (3 * n - 1)) / 2),
          params: { kd, n },
          steps: [`Pentagonal: n(3n − 1)/2.`, `${n} × ${3 * n - 1}/2 = ${highlight((n * (3 * n - 1)) / 2)}`],
        };
      if (kd === 'hex')
        return {
          p: Prompt.cat(`The ${NS.ord(n)} hexagonal number is`),
          a: Answer.num(n * (2 * n - 1)),
          params: { kd, n },
          steps: [`Hexagonal: n(2n − 1).`, `${n} × ${2 * n - 1} = ${highlight(n * (2 * n - 1))}`],
        };
      if (kd === 'fib') {
        const k = rng.int(10, 16);
        const f = [1, 1];
        while (f.length < k) f.push(f[f.length - 1] + f[f.length - 2]);
        return {
          p: Prompt.cat(`The ${NS.ord(k)} term of 1, 1, 2, 3, 5, 8, … is`),
          a: Answer.num(f[k - 1]),
          params: { kd, k },
          steps: [
            `Each term is the sum of the two before it.`,
            `${f.slice(-4).join(', ')} → the ${NS.ord(k)} is ${highlight(f[k - 1])}`,
          ],
        };
      }
      const a = rng.int(1, 6),
        b = rng.int(1, 9);
      const f = [a, b];
      while (f.length < 10) f.push(f[f.length - 1] + f[f.length - 2]);
      const s = f.reduce((x, y) => x + y, 0);
      return {
        p: Prompt.cat(`The sum of the first 10 terms of ${f.slice(0, 6).join(', ')}, … is`),
        a: Answer.num(s),
        params: { kd, a, b },
        steps: [
          `For 10 terms of any Fibonacci-style sequence, the sum is 11 × the 7th term.`,
          `7th term = ${f[6]}. 11 × ${f[6]} = ${highlight(s)}`,
        ],
      };
    },
  });

  /* ---------- number bases ---------- */
  const toB = (n, b) => n.toString(b).toUpperCase();
  // Number bases. e.g. 371₈ = ______ base 10
  defineGenerator({
    id: 'bases',
    trick: 'bases',
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      const kd =
        level === 'ms' ? rng.pick(['to10', 'from10', 'from10', 'b2b']) : rng.pick(['to10', 'from10', 'b2b', 'b2b']);
      if (kd === 'to10') {
        const b = rng.pick([2, 3, 4, 5, 6, 7, 8]);
        const n = rng.int(b * b, b ** 3 * 2);
        const s = toB(n, b);
        const terms = s.split('').map((d, i) => `${d}×${b}^${s.length - 1 - i}`);
        return {
          p: Prompt.cat(Prompt.base(s, b), ' = '),
          suffix: 'base 10',
          a: Answer.num(n),
          params: { s, b },
          steps: [`Place values: ${terms.join(' + ')}.`, `= ${highlight(n)}`],
        };
      }
      if (kd === 'from10') {
        const b = rng.pick([2, 3, 4, 5, 6, 7, 8, 9]);
        const n = rng.int(b + 2, Math.min(300, b ** 3));
        const s = toB(n, b);
        const divs = [];
        let x = n;
        while (x) {
          divs.push(`${x} ÷ ${b} = ${Math.floor(x / b)} r ${x % b}`);
          x = Math.floor(x / b);
        }
        return {
          p: Prompt.cat(Prompt.base(String(n), 10), ' = '),
          suffix: `base ${b}`,
          a: Answer.text(s, 'base'),
          params: { n, b },
          steps: [
            `Divide by ${b} repeatedly and read the remainders bottom to top.`,
            divs.join('; '),
            `Answer: ${highlight(s)} in base ${b}`,
          ],
        };
      }
      const [b1, b2] = rng.pick(
        level === 'ms'
          ? [
              [2, 4],
              [2, 8],
              [4, 2],
              [8, 2],
            ]
          : [
              [2, 4],
              [2, 8],
              [4, 2],
              [8, 2],
              [2, 16],
              [3, 9],
              [9, 3],
            ]
      );
      const n = rng.int(9, b2 === 16 || b1 === 16 ? 255 : 120);
      const s = toB(n, b1),
        t = toB(n, b2);
      const g = Math.round(Math.log(Math.max(b1, b2)) / Math.log(Math.min(b1, b2)));
      return {
        p: Prompt.cat(Prompt.base(s, b1), ' = '),
        suffix: `base ${b2}`,
        a: Answer.text(t, 'base'),
        params: { n, b1, b2 },
        steps: [
          b1 < b2
            ? `Group the digits in blocks of ${g} from the right; each block becomes one digit in base ${b2}.`
            : `Expand each digit into ${g} digits in base ${b2}.`,
          `Answer: ${highlight(t)} in base ${b2}`,
        ],
      };
    },
  });

  // Number bases. e.g. 22₃ × 2₃ = ______ base 3
  defineGenerator({
    id: 'baseOps',
    trick: 'bases',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const b = rng.pick([4, 5, 6, 7, 8, 3]);
      const x = rng.int(b + 1, b * b * 2),
        y = rng.int(2, b * b * 2);
      const op = level === 'ms' ? rng.pick(['+', '+', '−']) : rng.pick(['+', '−', '×']);
      let a, steps;
      if (op === '×') {
        const y2 = rng.int(2, b - 1);
        a = x * y2;
        steps = [`Work in base 10: ${x} × ${y2} = ${a}.`, `Convert back to base ${b}: ${highlight(toB(a, b))}`];
        return {
          p: Prompt.cat(Prompt.base(toB(x, b), b), ' × ', Prompt.base(toB(y2, b), b), ' = '),
          suffix: `base ${b}`,
          a: Answer.text(toB(a, b), 'base'),
          params: { x, y: y2, b, op },
          steps,
        };
      }
      if (op === '−' && y > x) return this.gen(rng, level);
      a = op === '+' ? x + y : x - y;
      steps = [
        `Easiest: convert to base 10. ${NS.m(`${toB(x, b)}_{${b}} = ${x}`)} and ${NS.m(`${toB(y, b)}_{${b}} = ${y}`)}.`,
        `${x} ${op} ${y} = ${a}, back to base ${b}: ${highlight(toB(a, b))}`,
      ];
      return {
        p: Prompt.cat(Prompt.base(toB(x, b), b), ` ${op} `, Prompt.base(toB(y, b), b), ' = '),
        suffix: `base ${b}`,
        a: Answer.text(toB(a, b), 'base'),
        params: { x, y, b, op },
        steps,
      };
    },
  });

  // Number bases. e.g. 0.11₂ = ______ base 10 (fraction)
  defineGenerator({
    id: 'baseFrac',
    trick: 'bases',
    col: { ms: 0, hs: 4 },
    gen(rng) {
      const b = rng.pick([2, 4, 5, 8]);
      const d1 = rng.int(1, b - 1),
        d2 = rng.int(1, b - 1);
      const v = frac(d1, b).add(frac(d2, b * b));
      return {
        p: Prompt.cat(Prompt.base(`0.${d1}${d2}`, b), ' = '),
        suffix: 'base 10 (fraction)',
        a: Answer.num(v, 'frac'),
        params: { b, d1, d2 },
        steps: [
          `0.${d1}${d2} in base ${b} = ${d1}/${b} + ${d2}/${b * b}.`,
          `= ${d1 * b + d2}/${b * b} = ${highlight(Prompt.Qi(v).h)}`,
        ],
      };
    },
  });
})();

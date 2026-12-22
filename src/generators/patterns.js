/* ===== generators/patterns.js: more patterns (several from math-magic.org's trick lists) ===== */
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

  /* ---------- subtracting reverses ---------- */
  // e.g. 322 − 223 = ______
  defineGenerator({
    id: 'subrev',
    trick: 'subReverse',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng, level) {
      const kd = rng.pick(level === 'ms' ? ['2', '3', '3', '4z'] : ['3', '3', '4z', '4']);
      let x, y, steps;
      if (kd === '2') {
        const a = rng.int(2, 9),
          b = rng.int(1, a - 1);
        x = 10 * a + b;
        y = 10 * b + a;
        steps = [
          `Two-digit reverses always differ by 9 × (difference of the digits).`,
          `9 × (${a} − ${b}) = ${highlight(x - y)}`,
        ];
      } else if (kd === '3') {
        let a = rng.int(2, 9),
          c = rng.int(1, a - 1),
          b = rng.int(0, 9);
        x = 100 * a + 10 * b + c;
        y = 100 * c + 10 * b + a;
        steps = [
          `The middle digit cancels. Three-digit reverses differ by 99 × (first digit − last digit).`,
          `99 × ${a - c} = ${highlight(x - y)}`,
        ];
      } else if (kd === '4z') {
        const a = rng.int(2, 9),
          d = rng.int(1, a - 1);
        x = 1000 * a + d;
        y = 1000 * d + a;
        steps = [
          `With zeros in the middle, the difference is 999 × (first − last).`,
          `999 × ${a - d} = ${highlight(formatNum(x - y))}`,
        ];
      } else {
        const a = rng.int(3, 9),
          d = rng.int(1, a - 1),
          b = rng.int(0, 9),
          c = rng.int(0, 9);
        x = 1000 * a + 100 * b + 10 * c + d;
        y = 1000 * d + 100 * c + 10 * b + a;
        steps = [
          `Outer digits give 999 × (${a} − ${d}) = ${formatNum(999 * (a - d))}. Middle digits give 90 × (${b} − ${c}) = ${90 * (b - c)}.`,
          `${formatNum(999 * (a - d))} ${b - c < 0 ? '−' : '+'} ${Math.abs(90 * (b - c))} = ${highlight(formatNum(x - y))}`,
        ];
      }
      const flip = rng.chance(0.3);
      if (flip) {
        [x, y] = [y, x];
        steps = [
          steps[0] + ' Here the bigger number comes second, so the answer is negative.',
          steps[1].replace(/<mark>([^<]*)<\/mark>/, (m0, v) => `<mark>−${v}</mark>`),
        ];
      }
      return { p: Prompt.cat(Prompt.n(x), ' − ', Prompt.n(y), ' ='), a: Answer.num(x - y), params: { x, y }, steps };
    },
  });

  /* ---------- a² + (ka)² ---------- */
  // e.g. 8² + 56² = ______
  defineGenerator({
    id: 'sqmult',
    trick: 'squareMultiples',
    col: { ms: 2, hs: 2 },
    eval: true,
    gen(rng, level) {
      const k = rng.pick([2, 3, 3, 7, 10, 4]);
      const a = k === 10 ? rng.int(11, 49) : k === 7 ? rng.int(3, 9) : rng.int(6, level === 'ms' ? 25 : 40);
      const b = k * a;
      const sw = rng.chance(0.35);
      const v = a * a + b * b;
      return {
        p: sw
          ? Prompt.cat(Prompt.pow(b, 2), ' + ', Prompt.pow(a, 2), ' =')
          : Prompt.cat(Prompt.pow(a, 2), ' + ', Prompt.pow(b, 2), ' ='),
        a: Answer.num(v),
        params: { a, k },
        steps: [
          `${b} is ${k} × ${a}, so ${math(`${a}^2 + (${k}\\cdot ${a})^2 = (1 + ${k * k})\\cdot ${a}^2`)}.`,
          `${1 + k * k} × ${a * a} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- a² + b² − (a − b)² = 2ab ---------- */
  // e.g. 63² − 35² − 28² = ______
  defineGenerator({
    id: 'twoab',
    trick: 'twoAB',
    col: { ms: 3, hs: 2 },
    eval: true,
    gen(rng) {
      const a = rng.int(21, 79),
        b = rng.int(11, a - 5);
      const c = a - b;
      const plus = rng.chance(0.3);
      if (plus) {
        const s = a + b;
        const v = s * s - a * a - b * b;
        return {
          p: Prompt.cat(Prompt.pow(s, 2), ' − ', Prompt.pow(a, 2), ' − ', Prompt.pow(b, 2), ' ='),
          a: Answer.num(v),
          params: { a, b, plus },
          steps: [
            `${s} = ${a} + ${b}, and ${math('(a+b)^2 - a^2 - b^2 = 2ab')}.`,
            `2 × ${a} × ${b} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const v = a * a + b * b - c * c;
      return {
        p: Prompt.cat(Prompt.pow(a, 2), ' + ', Prompt.pow(b, 2), ' − ', Prompt.pow(c, 2), ' ='),
        a: Answer.num(v),
        params: { a, b, plus },
        steps: [
          `${c} = ${a} − ${b}, and ${math('a^2 + b^2 - (a-b)^2 = 2ab')}.`,
          `2 × ${a} × ${b} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- √(n(n+1)(n+2)(n+3) + 1) ---------- */
  // e.g. √(22 × 23 × 24 × 25 + 1) = ______
  defineGenerator({
    id: 'fourcons',
    trick: 'fourConsecutive',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      const n = rng.int(2, 25);
      const v = n * n + 3 * n + 1;
      return {
        p: Prompt.cat(Prompt.sqrt(`${n} × ${n + 1} × ${n + 2} × ${n + 3} + 1`), ' ='),
        a: Answer.num(v),
        params: { n },
        steps: [
          `Four consecutive numbers multiplied, plus 1, is always a perfect square: the square of (first × last + 1).`,
          `${n} × ${n + 3} + 1 = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- dividing by 9 into a mixed number ---------- */
  // e.g. 24,465 ÷ 9 = ______ (mixed number)
  defineGenerator({
    id: 'div9',
    trick: 'divideBy9',
    col: { ms: 2, hs: 1 },
    gen(rng, level) {
      let n;
      do {
        n = rng.int(level === 'ms' ? 101 : 1001, level === 'ms' ? 2999 : 99999);
      } while (n % 9 === 0);
      const v = frac(n, 9);
      const d = String(n).split('').map(Number);
      const sums = d.map((_, i) => d.slice(0, i + 1).reduce((x, y) => x + y, 0));
      return {
        p: Prompt.cat(Prompt.n(n), ' ÷ 9 ='),
        a: Answer.num(v, 'mixed'),
        form: '(mixed number)',
        params: { n },
        steps: [
          `Write running digit sums left to right: ${sums.join(', ')}.`,
          `All but the last sum are the digits of the whole part (carry when a sum passes 9). The last sum over 9 is the fraction; if it is 9 or more, move each extra 9 into the whole part.`,
          `Answer: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- relatively prime count (Euler's phi) ---------- */
  // e.g. How many positive integers less than 84 are relatively prime to 84? ______
  defineGenerator({
    id: 'relprime',
    trick: 'relPrime',
    col: { ms: 4, hs: 3 },
    w: 1.4,
    gen(rng, level, difficulty = 1) {
      const n = rng.pick(
        difficulty >= 2
          ? [84, 90, 96, 100, 105, 120, 126, 135, 140, 150, 168, 180, 210, 225, 240, 252, 300, 315, 360]
          : [12, 15, 18, 20, 21, 24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 60, 63, 72, 75, 80, 84, 90, 96, 100]
      );
      const ps = Maths.factor(n).map(([p]) => p);
      let phi = n;
      ps.forEach(p => {
        phi = (phi / p) * (p - 1);
      });
      const wd = rng.pick(['less than', 'less than', 'less than or equal to']);
      return {
        p: Prompt.cat(`How many positive integers ${wd} ${n} are relatively prime to ${n}?`),
        a: Answer.num(phi),
        params: { n },
        steps: [
          `${n} has prime factors ${ps.length > 1 ? ps.slice(0, -1).join(', ') + ' and ' + ps[ps.length - 1] : ps[0]}. Take ${n} and multiply by ${ps.map(p => `${math(`\\left(1 - \\tfrac1{${p}}\\right)`)}`).join('')}.`,
          `${n} × ${ps.map(p => `${p - 1}/${p}`).join(' × ')} = ${highlight(phi)}`,
        ],
      };
    },
  });

  /* ---------- [n! ± (n−2)!] / (n−1)! ---------- */
  // e.g. (10! + 8!)/9! = ______ (mixed number)
  defineGenerator({
    id: 'factpm',
    trick: 'factorialTrick',
    col: { ms: 0, hs: 3 },
    gen(rng) {
      const n = rng.int(4, 15);
      const plus = rng.chance(0.5);
      const v = frac(n).add(frac(plus ? 1 : -1, n - 1));
      return {
        p: Prompt.cat(Prompt.frac(`${n}! ${plus ? '+' : '−'} ${n - 2}!`, `${n - 1}!`), ' ='),
        a: Answer.num(v, 'mixed'),
        form: '(mixed number)',
        params: { n, plus },
        steps: [
          `Divide each term by ${n - 1}!: ${math(`\\frac{${n}!}{${n - 1}!} = ${n}`)} and ${math(`\\frac{${n - 2}!}{${n - 1}!} = \\frac{1}{${n - 1}}`)}.`,
          `${n} ${plus ? '+' : '−'} 1/${n - 1} = ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- 1/a + 1/ab + 1/ab² ---------- */
  // e.g. 1/3 + 1/6 + 1/12 = ______
  defineGenerator({
    id: 'fracchain',
    trick: 'fractionChain',
    col: { ms: 3, hs: 2 },
    eval: true,
    gen(rng) {
      const a = rng.int(2, 6),
        b = rng.int(2, 5);
      const minus = rng.chance(0.35);
      const v = minus
        ? frac(1, a)
            .sub(frac(1, a * b))
            .sub(frac(1, a * b * b))
        : frac(1, a)
            .add(frac(1, a * b))
            .add(frac(1, a * b * b));
      const top = minus ? b * b - b - 1 : b * b + b + 1;
      return {
        p: Prompt.cat(
          Prompt.frac(1, a),
          minus ? ' − ' : ' + ',
          Prompt.frac(1, a * b),
          minus ? ' − ' : ' + ',
          Prompt.frac(1, a * b * b),
          ' ='
        ),
        a: Answer.num(v),
        params: { a, b, minus },
        steps: [
          `Each denominator is ${b} times the one before, so use ${a * b * b} for all three.`,
          `Numerators: ${b * b} ${minus ? '−' : '+'} ${b} ${minus ? '−' : '+'} 1 = ${top}. So ${top}/${a * b * b}, reduced: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });
})();

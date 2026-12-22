/* ===== generators/estimation.js: estimation (*) problems: every 10th problem, ±5% ===== */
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
  // a float as an exact fraction (to 6 decimal places), for estimate answers
  const approxQ = x => {
    const k = 1e6;
    return frac(Math.round(x * k), k);
  };
  // n rounded to two significant digits
  const round2 = n => {
    const p = 10 ** Math.max(0, String(Math.abs(Math.round(n))).length - 2);
    return Math.round(n / p) * p;
  };

  // Starred estimation problems. e.g. 886 × 281 = ______
  defineGenerator({
    id: 'est1',
    trick: 'estimate',
    est: true,
    col: { ms: 1, hs: 1 },
    gen(rng, level) {
      const kd = rng.pick(['mul', 'mul', 'add', 'div']);
      if (kd === 'mul') {
        const a = rng.int(level === 'ms' ? 112 : 211, 989),
          b = rng.int(level === 'ms' ? 31 : 112, level === 'ms' ? 98 : 989);
        const v = a * b;
        return {
          p: Prompt.cat(Prompt.n(a), ' × ', Prompt.n(b), ' ='),
          a: Answer.est(v),
          params: { a, b },
          steps: [
            `Round one number, keep the other: ${a} × ${round2(b)} ≈ ${formatNum(a * round2(b))}.`,
            `Any integer within 5% of ${formatNum(v)} counts.`,
          ],
        };
      }
      if (kd === 'add') {
        const xs = [rng.int(1000, 9999), rng.int(1000, 9999), rng.int(100, 9999)];
        const v = xs[0] + xs[1] - xs[2];
        return {
          p: Prompt.cat(Prompt.n(xs[0]), ' + ', Prompt.n(xs[1]), ' − ', Prompt.n(xs[2]), ' ='),
          a: Answer.est(v),
          params: { xs },
          steps: [
            `Round to hundreds: ${Math.round(xs[0] / 100) * 100} + ${Math.round(xs[1] / 100) * 100} − ${Math.round(xs[2] / 100) * 100}.`,
            `≈ ${formatNum(Math.round(xs[0] / 100) * 100 + Math.round(xs[1] / 100) * 100 - Math.round(xs[2] / 100) * 100)} (exact ${formatNum(v)})`,
          ],
        };
      }
      const b = rng.int(12, 98),
        qq = rng.int(level === 'ms' ? 21 : 120, level === 'ms' ? 300 : 999);
      const a = b * qq + rng.int(0, b - 1);
      const v = frac(a, b);
      return {
        p: Prompt.cat(Prompt.n(a), ' ÷ ', Prompt.n(b), ' ='),
        a: Answer.est(v),
        params: { a, b },
        steps: [`How many ${b}s fit? ${b} × ${qq} = ${formatNum(b * qq)}.`, `≈ ${qq}`],
      };
    },
  });

  // Starred estimation problems. e.g. 39 × 49 × 11 = ______
  defineGenerator({
    id: 'est2',
    trick: 'estimate',
    est: true,
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      const kd = rng.pick(['pct', 'frac1000', 'triple', 'mul4']);
      if (kd === 'pct') {
        const p = rng.pick([12.5, 37.5, 62.5, 87.5, 33, 66, 83, 16, 11, 44]);
        const n = rng.int(1000, 99999);
        const v = Frac.parseNum(String(p)).mul(n).div(100);
        const fr = {
          12.5: '1/8',
          37.5: '3/8',
          62.5: '5/8',
          87.5: '7/8',
          33: '1/3',
          66: '2/3',
          83: '5/6',
          16: '1/6',
          11: '1/9',
          44: '4/9',
        }[p];
        return {
          p: Prompt.cat(`${p}% of ${formatNum(n)} =`),
          a: Answer.est(v),
          params: { p, n },
          steps: [`${p}% is about ${fr}.`, `${fr} of ${formatNum(n)} ≈ ${formatNum(Math.round(v.num()))}`],
        };
      }
      if (kd === 'frac1000') {
        const [x, fr, k] = rng.pick([
          [8333, '5/6', 10000],
          [1667, '1/6', 10000],
          [3333, '1/3', 10000],
          [6667, '2/3', 10000],
          [125, '1/8', 1000],
          [375, '3/8', 1000],
          [625, '5/8', 1000],
          [875, '7/8', 1000],
          [143, '1/7', 1000],
          [1111, '1/9', 10000],
        ]);
        void k;
        const n = rng.int(12, 99);
        const v = x * n;
        return {
          p: Prompt.cat(Prompt.n(x), ' × ', Prompt.n(n), ' ='),
          a: Answer.est(v),
          params: { x, n },
          steps: [
            `${formatNum(x)} is about ${fr} of ${formatNum(k)}.`,
            `${n} × ${fr} = ${
              Prompt.Qf(
                frac(n)
                  .mul(Frac.parseNum(fr.split('/')[0]))
                  .div(+fr.split('/')[1])
              ).h
            }, × ${formatNum(k)} ≈ ${formatNum(Math.round(v / 100) * 100)}`,
          ],
        };
      }
      if (kd === 'triple') {
        const a = rng.int(11, 49),
          b = rng.int(11, 49),
          c = rng.int(11, 49);
        const v = a * b * c;
        return {
          p: Prompt.cat(`${a} × ${b} × ${c} =`),
          a: Answer.est(v),
          params: { a, b, c },
          steps: [
            `Multiply two exactly, round the third: ${a} × ${b} = ${a * b}, × ${round2(c)} ≈ ${formatNum(a * b * round2(c))}.`,
            `Exact: ${formatNum(v)}`,
          ],
        };
      }
      const a = rng.int(1001, 9999),
        b = rng.int(101, 999);
      const v = a * b;
      return {
        p: Prompt.cat(Prompt.n(a), ' × ', Prompt.n(b), ' ='),
        a: Answer.est(v),
        params: { a, b },
        steps: [
          `Round to two significant digits on one side: ${formatNum(a)} × ${round2(b)}.`,
          `≈ ${formatNum(a * round2(b))} (exact ${formatNum(v)})`,
        ],
      };
    },
  });

  // Starred estimation problems. e.g. 37² × 27 = ______
  defineGenerator({
    id: 'est3',
    trick: 'estimate',
    est: true,
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms' ? ['sqrt', 'chain', 'conv', 'sevenths'] : ['sqrt', 'chain', 'sevenths', 'sqprod']
      );
      if (kd === 'sqrt') {
        const n = rng.int(1000, 99999);
        const v = approxQ(Math.sqrt(n));
        const s = Math.floor(Math.sqrt(n));
        return {
          p: Prompt.cat(Prompt.sqrt(Prompt.n(n)), ' ='),
          a: Answer.est(v),
          params: { n },
          steps: [
            `${s}² = ${formatNum(s * s)} and ${s + 1}² = ${formatNum((s + 1) ** 2)}.`,
            `So it's about ${s} (any integer from ${Math.ceil(v.num() * 0.95)} to ${Math.floor(v.num() * 1.05)} counts).`,
          ],
        };
      }
      if (kd === 'chain') {
        const a = rng.int(101, 999),
          b = rng.int(11, 99),
          c = rng.int(11, 99);
        const v = frac(a * b, c);
        return {
          p: Prompt.cat(Prompt.n(a), ' × ', Prompt.n(b), ' ÷ ', Prompt.n(c), ' ='),
          a: Answer.est(v),
          params: { a, b, c },
          steps: [
            `Look for cancelling first: ${b}/${c} ≈ ${(b / c).toFixed(2)}.`,
            `${a} × ${(b / c).toFixed(2)} ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      if (kd === 'conv') {
        const n = rng.int(100, 999);
        const v = Frac.parseNum('2.54').mul(n);
        return {
          p: Prompt.cat(`${n} inches =`),
          suffix: 'centimeters',
          a: Answer.est(v),
          params: { n },
          steps: [`1 in = 2.54 cm, about 2.5.`, `${n} × 2.5 = ${formatNum(n * 2.5)} (exact ${Prompt.dec(v).h})`],
        };
      }
      if (kd === 'sevenths') {
        const [x, fr, k] = rng.pick([
          [1428.57, '1/7', 10000],
          [2857.14, '2/7', 10000],
          [4285.71, '3/7', 10000],
          [5714.28, '4/7', 10000],
          [7142.85, '5/7', 10000],
          [8571.42, '6/7', 10000],
          [142.857, '1/7', 1000],
        ]);
        const n = rng.int(12, 99);
        const v = Frac.parseNum(String(x)).mul(n);
        return {
          p: Prompt.cat(Prompt.dec(String(x)), ' × ', Prompt.n(n), ' ='),
          a: Answer.est(v),
          params: { x, n },
          steps: [
            `${x} is ${fr} of ${formatNum(k)}.`,
            `${n} × ${fr} × ${formatNum(k)} ≈ ${formatNum(Math.round(v.num()))}`,
          ],
        };
      }
      const a = rng.int(21, 99),
        b = rng.int(21, 99);
      const v = a * a * b; // a² × b
      return {
        p: Prompt.cat(Prompt.pow(a, 2), ' × ', Prompt.n(b), ' ='),
        a: Answer.est(v),
        params: { a, b },
        steps: [`${a}² = ${a * a}.`, `${a * a} × ${b} ≈ ${formatNum(a * a * round2(b))}`],
      };
    },
  });

  // Starred estimation problems. e.g. 27³ = ______
  defineGenerator({
    id: 'est4',
    trick: 'estimate',
    est: true,
    col: { ms: 4, hs: 4 },
    gen(rng, level) {
      const kd = rng.pick(level === 'ms' ? ['pow', 'div', 'sqrtmul'] : ['pow', 'pi', 'sqrtmul', 'cube']);
      if (kd === 'pow') {
        const b = rng.int(11, level === 'ms' ? 19 : 29);
        const e = b < 20 ? 4 : 3;
        const v = b ** e;
        return {
          p: Prompt.cat(Prompt.pow(b, e), ' ='),
          a: Answer.est(v),
          params: { b, e },
          steps: [
            e === 4 ? `${b}⁴ = (${b}²)² = ${b * b}².` : `${b}³ = ${b}² × ${b} = ${b * b} × ${b}.`,
            `≈ ${formatNum(v)}`,
          ],
        };
      }
      if (kd === 'pi') {
        const n = rng.pick([3, 4, 5]);
        const k = rng.int(2, 9);
        const v = approxQ(k * Math.PI ** n);
        return {
          p: Prompt.cat(`${k}`, Prompt.pow(Prompt.i('π'), n), ' ='),
          a: Answer.est(v),
          params: { k, n },
          steps: [`π² ≈ 9.87 ≈ 10, π³ ≈ 31, π⁴ ≈ 97.4, π⁵ ≈ 306.`, `${k} × π^${n} ≈ ${formatNum(Math.round(v.num()))}`],
        };
      }
      if (kd === 'cube') {
        const n = rng.int(1000, 99999);
        const v = approxQ(Math.cbrt(n));
        const s = Math.floor(Math.cbrt(n) + 1e-9);
        const m = rng.int(11, 99);
        const val = v.mul(m);
        return {
          p: Prompt.cat(Prompt.cbrt(Prompt.n(n)), ' × ', Prompt.n(m), ' ='),
          a: Answer.est(val),
          params: { n, m },
          steps: [
            `${s}³ = ${formatNum(s ** 3)}, ${s + 1}³ = ${formatNum((s + 1) ** 3)}, so ∛${formatNum(n)} ≈ ${v.num().toFixed(1)}.`,
            `× ${m} ≈ ${formatNum(Math.round(val.num()))}`,
          ],
        };
      }
      if (kd === 'div') {
        const a = rng.int(10000, 99999),
          b = rng.int(101, 999);
        const v = frac(a, b);
        return {
          p: Prompt.cat(Prompt.n(a), ' ÷ ', Prompt.n(b), ' ='),
          a: Answer.est(v),
          params: { a, b },
          steps: [`${formatNum(a)} ÷ ${b} ≈ ${formatNum(a)} ÷ ${round2(b)}.`, `≈ ${Math.round(v.num())}`],
        };
      }
      const n = rng.int(200, 9999),
        m = rng.int(11, 99);
      const v = approxQ(Math.sqrt(n) * m);
      const s = Math.round(Math.sqrt(n));
      return {
        p: Prompt.cat(Prompt.sqrt(Prompt.n(n)), ' × ', Prompt.n(m), ' ='),
        a: Answer.est(v),
        params: { n, m },
        steps: [
          `√${formatNum(n)} ≈ ${Math.sqrt(n).toFixed(1)} (${s}² = ${formatNum(s * s)}).`,
          `× ${m} ≈ ${formatNum(Math.round(v.num()))}`,
        ],
      };
    },
  });
})();

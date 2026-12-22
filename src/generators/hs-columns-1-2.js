/* ===== generators/hs-columns-1-2.js: problem types drawn from recent UIL and TMSCA high school tests, columns 1 and 2 ===== */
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
  // an answer line in the middle of a prompt
  const blank = () => Prompt.L('\\underline{\\phantom{0000}}', '');
  // cents as dollars: 1234 → 12.34
  const cents = c => (c < 0 ? '−' : '') + (Math.abs(c) / 100).toFixed(2);
  // a decimal string as an exact fraction / a fraction as a decimal without the leading 0 (.25)
  const decQ = s => Frac.parseNum(s);
  const decStr = v =>
    Frac.from(v)
      .toDecStr()
      .replace(/^(-?)0\./, '$1.');

  /* ---------- plain adding and subtracting (problems 1 and 2 on nearly every test) ---------- */
  // e.g. 738 − 687 + 2 = ______
  defineGenerator({
    id: 'addsub',
    trick: 'addSub',
    col: { ms: 1, hs: 1 },
    lead: true,
    gen(rng, level) {
      const kd = rng.pick(['add', 'add', 'sub', 'sub', 'neg', 'three', 'blank', 'money']);
      if (kd === 'add') {
        const a = rng.int(110, 999),
          b = rng.int(1001, 2999);
        const [x, y] = rng.chance(0.5) ? [a, b] : [b, a];
        const v = x + y;
        const big = Math.max(x, y),
          sm = Math.min(x, y),
          hund = Math.floor(sm / 100) * 100;
        return {
          p: Prompt.cat(Prompt.n(x), ' + ', Prompt.n(y), ' ='),
          a: Answer.num(v),
          params: { kd, x, y },
          steps: [
            `Start from the bigger number and add the smaller one in pieces: ${formatNum(big)} + ${hund} = ${formatNum(big + hund)}.`,
            `${formatNum(big + hund)} + ${sm - hund} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'sub' || kd === 'neg') {
        let x = rng.int(1001, 2999),
          y = rng.int(110, 999);
        if (kd === 'neg') {
          x = rng.int(1500, 2099);
          y = x + rng.int(12, 140);
        }
        const v = x - y;
        if (v > 0) {
          const up = Math.ceil(y / 100) * 100;
          return {
            p: Prompt.cat(Prompt.n(x), ' − ', Prompt.n(y), ' ='),
            a: Answer.num(v),
            params: { kd, x, y },
            steps: [
              `Round ${y} up to ${up}: ${formatNum(x)} − ${up} = ${formatNum(x - up)}.`,
              `You took away ${up - y} too many, so add it back: ${formatNum(x - up)} + ${up - y} = ${highlight(formatNum(v))}`,
            ],
          };
        }
        return {
          p: Prompt.cat(Prompt.n(x), ' − ', Prompt.n(y), ' ='),
          a: Answer.num(v),
          params: { kd, x, y },
          steps: [
            `The second number is bigger, so the answer is negative. Find the gap: ${formatNum(y)} − ${formatNum(x)} = ${y - x}.`,
            `Answer: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'three') {
        const a = rng.int(301, 899),
          b = rng.int(150, a - 50),
          c = rng.int(2, 30);
        const plus = rng.chance(0.5);
        const v = plus ? a - b + c : a + b - c;
        return {
          p: plus
            ? Prompt.cat(Prompt.n(a), ' − ', Prompt.n(b), ' + ', Prompt.n(c), ' =')
            : Prompt.cat(Prompt.n(a), ' + ', Prompt.n(b), ' − ', Prompt.n(c), ' ='),
          a: Answer.num(v),
          params: { kd, a, b, c, plus },
          steps: [
            plus ? `Left to right: ${a} − ${b} = ${a - b}.` : `Left to right: ${a} + ${b} = ${a + b}.`,
            plus ? `${a - b} + ${c} = ${highlight(formatNum(v))}` : `${a + b} − ${c} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'blank') {
        const f = rng.pick(['xMinus', 'plusX', 'minusX']);
        const a = rng.int(1100, 3999),
          b = rng.int(105, 999);
        if (f === 'xMinus') {
          const v = a + b;
          return {
            p: Prompt.cat(blank(), ' − ', Prompt.n(b), ' = ', Prompt.n(a)),
            a: Answer.num(v),
            params: { kd, f, a, b },
            steps: [
              `The blank minus ${b} leaves ${formatNum(a)}, so the blank is ${formatNum(a)} + ${b}.`,
              `= ${highlight(formatNum(v))}`,
            ],
          };
        }
        if (f === 'plusX') {
          const v = b;
          return {
            p: Prompt.cat(Prompt.n(a), ' + ', blank(), ' = ', Prompt.n(a + b)),
            a: Answer.num(v),
            params: { kd, f, a, b },
            steps: [
              `The blank is the gap from ${formatNum(a)} up to ${formatNum(a + b)}.`,
              `${formatNum(a + b)} − ${formatNum(a)} = ${highlight(v)}`,
            ],
          };
        }
        const v = b;
        return {
          p: Prompt.cat(Prompt.n(a), ' − ', blank(), ' = ', Prompt.n(a - b)),
          a: Answer.num(v),
          params: { kd, f, a, b },
          steps: [
            `The blank is the gap from ${formatNum(a - b)} up to ${formatNum(a)}.`,
            `${formatNum(a)} − ${formatNum(a - b)} = ${highlight(v)}`,
          ],
        };
      }
      // money: three prices
      const cs = [rng.int(101, 999), rng.int(101, 999), rng.int(1001, 2999)];
      const minus = rng.chance(0.35);
      const v = minus ? cs[0] - cs[1] + cs[2] : cs[0] + cs[1] + cs[2];
      return {
        p: Prompt.cat(`$${cents(cs[0])} ${minus ? '−' : '+'} $${cents(cs[1])} + $${cents(cs[2])} =`),
        pre: '$',
        a: Answer.num(frac(v, 100), 'money'),
        params: { kd, cs, minus },
        steps: [
          `Work in cents: ${cs[0]} ${minus ? '−' : '+'} ${cs[1]} + ${cs[2]} = ${v} cents.`,
          `That's $${highlight(cents(v))}`,
        ],
      };
    },
  });

  /* ---------- decimal adding and subtracting ---------- */
  // e.g. 91.1 − 38.8 = ______ (decimal)
  defineGenerator({
    id: 'decAS',
    trick: 'addSub',
    col: { ms: 1, hs: 1 },
    lead: true,
    eval: true,
    gen(rng, level, difficulty = 1) {
      // real tests use small decimals here (12.4 − 8.55); the 3-digit, 3-place ones are for Hard and up
      const d =
        difficulty >= 2
          ? () => {
              const p = rng.pick([1, 2, 3]);
              return Frac.from(frac(rng.int(10 ** p * 10, 10 ** p * 999), 10 ** p));
            }
          : () => {
              const p = rng.pick([1, 2, 2]);
              return Frac.from(frac(rng.int(10 ** p, 10 ** p * (rng.chance(0.7) ? 99 : 199)), 10 ** p));
            };
      const kd = rng.pick(['add', 'sub', 'three']);
      let xs = kd === 'three' ? [d(), d(), d()] : [d(), d()];
      if (kd !== 'add' && xs[0].cmp(xs[1]) < 0) [xs[0], xs[1]] = [xs[1], xs[0]];
      const ops =
        kd === 'add'
          ? ['+']
          : kd === 'sub'
            ? ['−']
            : rng.pick([
                ['−', '−'],
                ['−', '+'],
                ['+', '−'],
              ]);
      let v = xs[0];
      ops.forEach((o, i) => {
        v = o === '+' ? v.add(xs[i + 1]) : v.sub(xs[i + 1]);
      });
      const pr = [Prompt.dec(xs[0])];
      ops.forEach((o, i) => pr.push(` ${o} `, Prompt.dec(xs[i + 1])));
      pr.push(' =');
      const places = Math.max(...xs.map(x => (x.toDecStr().split('.')[1] || '').length));
      const pad = x => {
        const s = x.toDecStr();
        const [w, f = ''] = s.split('.');
        return places ? `${w}.${f.padEnd(places, '0')}` : w;
      };
      return {
        p: Prompt.cat(...pr),
        form: '(decimal)',
        a: Answer.num(v, 'dec'),
        params: { xs: xs.map(x => x.toDecStr()), ops },
        steps: [
          `Line up the decimal points (fill in zeros): ${xs.map(pad).join(' ').replace(/ /g, ' · ')}.`.replace(
            / · /g,
            ' and '
          ),
          `${pad(xs[0])} ${ops.map((o, i) => `${o} ${pad(xs[i + 1])}`).join(' ')} = ${highlight(decStr(v))}`,
        ],
      };
    },
  });

  /* ---------- dividing by friendly numbers ---------- */
  // e.g. 639 ÷ .2 = ______
  defineGenerator({
    id: 'divide',
    trick: 'divideFriendly',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng) {
      const kd = rng.pick(['by5', 'by25', 'byDec', 'byDec', 'smallDec', 'mixed']);
      if (kd === 'by5') {
        const n = rng.int(1001, 9999);
        const v = frac(n, 5);
        return {
          p: Prompt.cat(Prompt.n(n), ' ÷ 5 ='),
          form: v.isInt() ? undefined : '(decimal)',
          a: Answer.num(v, v.isInt() ? 'any' : 'dec'),
          params: { kd, n, d: '5' },
          steps: [
            `Dividing by 5 is the same as doubling and dividing by 10.`,
            `${formatNum(n)} × 2 = ${formatNum(2 * n)}, then ÷ 10 = ${highlight(decStr(v))}`,
          ],
        };
      }
      if (kd === 'by25') {
        const n = rng.int(101, 2999);
        const v = frac(n, 25);
        return {
          p: Prompt.cat(Prompt.n(n), ' ÷ 25 ='),
          form: v.isInt() ? undefined : '(decimal)',
          a: Answer.num(v, v.isInt() ? 'any' : 'dec'),
          params: { kd, n, d: '25' },
          steps: [
            `Dividing by 25 is the same as multiplying by 4 and dividing by 100.`,
            `${formatNum(n)} × 4 = ${formatNum(4 * n)}, then ÷ 100 = ${highlight(decStr(v))}`,
          ],
        };
      }
      if (kd === 'byDec') {
        const ds = rng.pick(['0.25', '0.125', '0.4', '0.8', '1.25', '0.75', '2.5', '0.2', '0.375', '0.625']);
        const dv = decQ(ds);
        const inv = Frac.from(1).div(dv);
        let n = rng.int(12, 640);
        if (!Frac.from(n).mul(inv).terminates()) n *= Number(inv.d);
        const v = Frac.from(n).mul(inv);
        return {
          p: Prompt.cat(Prompt.n(n), ' ÷ ', Prompt.dec(ds), ' ='),
          a: Answer.num(v),
          params: { kd, n, d: ds },
          steps: [
            `${Prompt.dec(ds).h} = ${Prompt.Qi(dv).h}, and dividing by a fraction means multiplying by its flip, ${Prompt.Qi(inv).h}.`,
            `${formatNum(n)} × ${Prompt.Qi(inv).h} = ${highlight(v.terminates() && !v.isInt() ? decStr(v) : Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'smallDec') {
        const dvr = rng.pick([4, 5, 6, 8]);
        const v = Frac.from(frac(rng.int(301, 1999), dvr === 8 ? 200 : 100));
        const n = v.mul(dvr);
        const w = Math.floor(n.num() / dvr) * dvr;
        return {
          p: Prompt.cat(Prompt.dec(n), ' ÷ ', Prompt.n(dvr), ' ='),
          form: '(decimal)',
          a: Answer.num(v, 'dec'),
          params: { kd, n: n.toDecStr(), d: String(dvr) },
          steps: [
            `Split it into a part that divides evenly and the rest: ${w} + ${decStr(n.sub(w))}.`,
            `${w / dvr} + ${decStr(n.sub(w))} ÷ ${dvr} = ${highlight(decStr(v))}`,
          ],
        };
      }
      const dvr = rng.pick([6, 7, 8, 12, -5, 5, 3]);
      const n = rng.int(1001, 2999);
      if (n % dvr === 0) return this.gen(rng);
      const v = frac(n, dvr);
      const w = Math.trunc(n / dvr),
        rem = Math.abs(n - w * dvr);
      return {
        p: Prompt.cat(Prompt.n(n), ' ÷ ', dvr < 0 ? `(${dvr})` : Prompt.n(dvr), ' ='),
        form: '(mixed number)',
        a: Answer.num(v, 'mixed'),
        params: { kd, n, d: String(dvr) },
        steps: [
          `${formatNum(n)} ÷ ${Math.abs(dvr)} = ${Math.abs(w)} remainder ${rem}${dvr < 0 ? ', and a positive divided by a negative is negative' : ''}.`,
          `Answer: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- percents with fractions and decimals in them ---------- */
  // e.g. 1% = ______ (decimal)
  defineGenerator({
    id: 'pctConv',
    trick: 'fdpTable',
    col: { ms: 1, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['p2d', 'p2d', 'p2f', 'p2f', 'f2p']);
      if (kd === 'p2d') {
        const p = rng.pick([
          Frac.from(frac(rng.int(1, 99), 100)),
          Frac.from(frac(rng.int(1, 19), 4)),
          Frac.from(frac(rng.int(21, 79), 4)),
          Frac.from(frac(rng.int(3, 39), 8)),
          Frac.from(rng.int(101, 350)),
        ]);
        const v = p.div(100);
        const show =
          p.isInt() || (p.terminates() && p.d <= 2n) ? Prompt.dec(p) : p.cmp(1) > 0 ? Prompt.Qf(p) : Prompt.dec(p);
        return {
          p: Prompt.cat(show, '% ='),
          form: '(decimal)',
          a: Answer.num(v, 'dec'),
          params: { kd, p: p.toFracStr() },
          steps: [
            `Percent means "out of 100", so divide by 100: move the decimal point two places left.`,
            `${show.h}% = ${Prompt.dec(p).h} ÷ 100 = ${highlight(decStr(v))}`,
          ],
        };
      }
      if (kd === 'p2f') {
        const p = rng.pick([
          Frac.from(rng.int(1, 99)),
          Frac.from(frac(rng.int(1, 49) * 2 + 1, 2)),
          Frac.from(frac(rng.int(1, 39) * 4 + rng.pick([1, 3]), 4)),
          Frac.from(frac(rng.int(1, 19) * 3 + rng.pick([1, 2]), 3)),
          Frac.from(frac(rng.pick([1, 3, 5, 7, 9]), 4)),
          Frac.from(rng.int(105, 375)),
        ]);
        const v = p.div(100);
        const show = p.isInt() ? Prompt.n(p.n.toString()) : p.cmp(1) < 0 ? Prompt.dec(p) : Prompt.Qf(p);
        return {
          p: Prompt.cat(show, '% ='),
          form: v.cmp(1) > 0 ? '(improper fraction)' : '(fraction)',
          a: Answer.num(v, 'frac'),
          params: { kd, p: p.toFracStr() },
          steps: [
            `Put it over 100: ${show.h}% = ${Prompt.Qi(p).h} ÷ 100.`,
            `${Prompt.Qi(p).h} × ${math('\\tfrac{1}{100}')} = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      const [a, b] = rng.pick([
        [1, 16],
        [3, 16],
        [5, 16],
        [1, 8],
        [3, 8],
        [5, 8],
        [7, 8],
        [1, 32],
        [27, 25],
        [7, 40],
        [9, 40],
        [13, 20],
        [11, 80],
        [5, 4],
        [17, 16],
      ]);
      const v = frac(100 * a, b);
      return {
        p: Prompt.cat(Prompt.frac(a, b), ' ='),
        suffix: v.isInt() ? '%' : '% (decimal)',
        a: Answer.num(v, 'dec'),
        params: { kd, a, b },
        steps: [
          `A fraction becomes a percent when you multiply by 100.`,
          `${Prompt.frac(a, b).h} × 100 = ${highlight(decStr(v))}%`,
        ],
      };
    },
  });

  /* ---------- n × k ± k·j: pull out the common factor ---------- */
  // e.g. 6 × 99 + 6 = ______
  defineGenerator({
    id: 'factorK',
    trick: 'factorOut',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng) {
      const k = rng.pick([2, 3, 4, 4, 5, 6, 6, 8, 9, 12]);
      const round = rng.pick([100, 1000, 1000, 2000, 1500, 2500, 1200]);
      const j = rng.int(1, Math.min(12, round / 50));
      const plus = rng.chance(0.7);
      const n = plus ? round - j : round + j;
      const c = k * j;
      const v = n * k + (plus ? c : -c);
      const order = rng.chance(0.5);
      const p = order
        ? Prompt.cat(Prompt.n(n), ' × ', Prompt.n(k), plus ? ' + ' : ' − ', Prompt.n(c), ' =')
        : Prompt.cat(Prompt.n(k), ' × ', Prompt.n(n), plus ? ' + ' : ' − ', Prompt.n(c), ' =');
      return {
        p,
        a: Answer.num(v),
        params: { n, k, c, plus },
        steps: [
          `${c} = ${k} × ${j}, so both parts have a factor of ${k}: ${k} × (${formatNum(n)} ${plus ? '+' : '−'} ${j}).`,
          `${k} × ${formatNum(round)} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- number patterns built on 9 and 8 ---------- */
  // e.g. 9 × 9 + 7 = ______
  defineGenerator({
    id: 'ninePat',
    trick: 'ninePatterns',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng) {
      const kd = rng.pick(['ones', 'eights', 'eightsDown', 'nineEight', 'repunitSq']);
      if (kd === 'ones') {
        const d = rng.int(2, 8);
        const n = Number('123456789'.slice(0, d));
        const v = 9 * n + d + 1;
        return {
          p: Prompt.cat('9 × ', Prompt.n(n), ' + ', String(d + 1), ' ='),
          a: Answer.num(v),
          params: { kd, n, d },
          steps: [
            `The pattern: 9 × 12 + 3 = 111, 9 × 123 + 4 = 1111, and so on. The answer has one more 1 than the number has digits.`,
            `${d} digits → ${d + 1} ones: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'eights') {
        const d = rng.int(1, 5);
        const n = Number('98765'.slice(0, d));
        const add = 8 - d;
        const v = n * 9 + add;
        return {
          p: Prompt.cat(Prompt.n(n), ' × 9 + ', String(add), ' ='),
          a: Answer.num(v),
          params: { kd, n, add },
          steps: [
            `The pattern: 9 × 9 + 7 = 88, 98 × 9 + 6 = 888, 987 × 9 + 5 = 8888. Each step down adds an 8.`,
            `${d} digit${d > 1 ? 's' : ''} → ${d + 1} eights: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'eightsDown') {
        const d = rng.int(2, 6);
        const n = Number('654321'.slice(6 - d));
        const v = 9 * n - 1;
        return {
          p: Prompt.cat('9 × ', Prompt.n(n), ' − 1 ='),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `9 × 21 − 1 = 188, 9 × 321 − 1 = 2888, 9 × 4321 − 1 = 38888: one less than the first digit, then a row of 8s.`,
            `${d - 1}, then ${d} eights: ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'nineEight') {
        const d = rng.int(2, 8);
        const n = Number('123456789'.slice(0, d));
        const v = n * 8 + d;
        return {
          p: Prompt.cat(Prompt.n(n), ' × 8 + ', String(d), ' ='),
          a: Answer.num(v),
          params: { kd, n, d },
          steps: [
            `The pattern: 12 × 8 + 2 = 98, 123 × 8 + 3 = 987. The digits count down from 9.`,
            `${d} digits counting down from 9: ${highlight(formatNum(v))}`,
          ],
        };
      }
      const d = rng.int(3, 7);
      const n = Number('1'.repeat(d));
      const v = BigInt(n) * BigInt(n);
      return {
        p: Prompt.cat(Prompt.pow(n, 2), ' ='),
        a: Answer.num(new Frac(v)),
        params: { kd, n },
        steps: [
          `A string of ones squared counts up and back down: 111² = 12321.`,
          `Up to ${d} and back: ${highlight(formatNum(v.toString()))}`,
        ],
      };
    },
  });

  /* ---------- a² − b² = c × ___ ---------- */
  // e.g. 13² − 9² = 22 × ______
  defineGenerator({
    id: 'dsqBlank',
    trick: 'diffsq',
    col: { ms: 2, hs: 1 },
    gen(rng) {
      let a, b;
      do {
        a = rng.int(11, 39);
        b = rng.int(5, a + 9);
      } while (a === b || Math.abs(a - b) > 12);
      const v0 = a * a - b * b;
      const choices = [a + b, Math.abs(a - b), 9].filter(c => c > 1 && v0 % c === 0);
      const c = rng.pick(choices);
      const v = v0 / c;
      return {
        p: Prompt.cat(Prompt.pow(a, 2), ' − ', Prompt.pow(b, 2), ' = ', Prompt.n(c), ' × ', blank()),
        a: Answer.num(v),
        params: { a, b, c },
        steps: [
          `${math('a^2 - b^2 = (a - b)(a + b)')}: ${a}² − ${b}² = (${a - b})(${a + b}).`,
          `${a - b} × ${a + b} = ${v0}, and ${v0} ÷ ${c} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- GCD and LCM combinations ---------- */
  // e.g. The sum of the LCM and the GCD of 42 and 28 is ______
  defineGenerator({
    id: 'gcdLcm2',
    trick: 'gcdLcm',
    col: { ms: 2, hs: 1 },
    gen(rng) {
      const g = rng.pick([2, 3, 4, 6, 7, 8, 12, 13, 14, 17]);
      let x, y;
      do {
        x = rng.int(2, 7);
        y = rng.int(2, 8);
      } while (x === y || Maths.gcd(x, y) !== 1);
      const a = g * x,
        b = g * y;
      const L = (a * b) / g;
      const kd = rng.pick(['sum', 'diff', 'times']);
      if (kd === 'sum')
        return {
          p: Prompt.cat(`The sum of the LCM and the GCD of ${a} and ${b} is`),
          a: Answer.num(L + g),
          params: { kd, a, b },
          steps: [`GCD(${a}, ${b}) = ${g}. LCM = ${a} × ${b} ÷ ${g} = ${L}.`, `${L} + ${g} = ${highlight(L + g)}`],
        };
      if (kd === 'diff')
        return {
          p: Prompt.cat(`The GCD of ${a} and ${b} minus their LCM is`),
          a: Answer.num(g - L),
          params: { kd, a, b },
          steps: [`GCD = ${g}. LCM = ${a} × ${b} ÷ ${g} = ${L}.`, `${g} − ${L} = ${highlight(formatNum(g - L))}`],
        };
      return {
        p: Prompt.cat(`The LCM of ${a} and ${b} is ${a} ×`),
        a: Answer.num(L / a),
        params: { kd, a, b },
        steps: [
          `The LCM is ${a} times whatever ${b} has that ${a} doesn't: ${b} ÷ GCD(${a}, ${b}) = ${b} ÷ ${g}.`,
          `= ${highlight(L / a)}`,
        ],
      };
    },
  });

  /* ---------- more divisor questions ---------- */
  // e.g. The product of the proper divisors of 25 is ______
  defineGenerator({
    id: 'divisors2',
    trick: 'divisors',
    col: { ms: 3, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['sum', 'properSum', 'properProd', 'primeSum', 'bigPrime', 'countProd']);
      if (kd === 'sum' || kd === 'properSum') {
        const n = rng.pick([12, 16, 18, 20, 24, 25, 26, 28, 30, 32, 36, 40, 45, 49, 50, 64, 81, 100]);
        const f = Maths.factor(n);
        const s = f.reduce((t, [p, e]) => (t * (p ** (e + 1) - 1)) / (p - 1), 1);
        const v = kd === 'sum' ? s : s - n;
        return {
          p: Prompt.cat(
            kd === 'sum' ? `The sum of the positive divisors of ${n} is` : `The sum of the proper divisors of ${n} is`
          ),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `${n} = ${f.map(([p, e]) => (e > 1 ? `${p}^${e}` : p)).join(' × ')}. Sum of divisors: ${f.map(([p, e]) => `(${Array.from({ length: e + 1 }, (_, i) => p ** i).join(' + ')})`).join(' × ')} = ${s}.`,
            kd === 'sum' ? `= ${highlight(s)}` : `Proper divisors leave out ${n} itself: ${s} − ${n} = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'properProd') {
        const n = rng.pick([8, 16, 25, 27, 49, 32, 81, 10, 14, 15, 21]);
        const ds = Maths.divisors(n).filter(d => d < n);
        const v = ds.reduce((x, y) => x * y, 1);
        return {
          p: Prompt.cat(`The product of the proper divisors of ${n} is`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [`Proper divisors of ${n}: ${ds.join(', ')}.`, `${ds.join(' × ')} = ${highlight(formatNum(v))}`],
        };
      }
      if (kd === 'primeSum') {
        const n = rng.pick([26, 30, 42, 66, 70, 78, 105, 135, 110, 130, 154, 165, 182, 210]);
        const ps = Maths.factor(n).map(([p]) => p);
        const v = ps.reduce((x, y) => x + y, 0);
        return {
          p: Prompt.cat(`The sum of the prime divisors of ${n} is`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `${n} = ${Maths.factor(n)
              .map(([p, e]) => (e > 1 ? `${p}^${e}` : p))
              .join(' × ')}. Each prime counts once.`,
            `${ps.join(' + ')} = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'bigPrime') {
        const [a, b] = [rng.pick([38, 34, 46, 51, 57, 58, 62, 69, 74, 87, 93]), rng.pick([27, 12, 25, 16, 45, 35])];
        const n = a * b;
        const ps = Maths.factor(n).map(([p]) => p);
        const v = Math.max(...ps);
        return {
          p: Prompt.cat(`The largest prime divisor of ${a} × ${b} is`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `Factor each part instead of multiplying: ${a} = ${Maths.factor(a)
              .map(([p, e]) => (e > 1 ? `${p}^${e}` : p))
              .join(' × ')}, ${b} = ${Maths.factor(b)
              .map(([p, e]) => (e > 1 ? `${p}^${e}` : p))
              .join(' × ')}.`,
            `Largest prime: ${highlight(v)}`,
          ],
        };
      }
      const ps = rng.pick([
        [2, 3, 5, 7],
        [2, 3, 5],
        [2, 5, 6],
        [2, 3, 4, 5],
        [4, 9, 5],
        [8, 3, 7],
      ]);
      const n = ps.reduce((x, y) => x * y, 1);
      const f = Maths.factor(n);
      const v = f.reduce((t, [, e]) => t * (e + 1), 1);
      return {
        p: Prompt.cat(`The number of positive integral divisors of ${ps.join(' × ')} is`),
        a: Answer.num(v),
        params: { kd, n },
        steps: [
          `Write it as primes: ${f.map(([p, e]) => (e > 1 ? `${p}^${e}` : p)).join(' × ')}.`,
          `Add 1 to each exponent and multiply: ${f.map(([, e]) => e + 1).join(' × ')} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- mean, median, mode, range ---------- */
  // e.g. The arithmetic mean of 3, 14, 3 and ______ is 19.
  defineGenerator({
    id: 'stats',
    trick: 'meanMedian',
    col: { ms: 1, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['medMode', 'rangeMode', 'missing', 'mean', 'medModeRange']);
      if (kd === 'missing') {
        const k = rng.int(4, 6);
        const xs = Array.from({ length: k - 1 }, () => rng.int(2, 30));
        const mean = rng.int(Math.ceil(xs.reduce((a, b) => a + b) / k) + 1, 35);
        const v = mean * k - xs.reduce((a, b) => a + b);
        return {
          p: Prompt.cat(`The arithmetic mean of ${xs.join(', ')} and `, blank(), ` is ${mean}.`),
          a: Answer.num(v),
          params: { kd, xs, mean },
          steps: [
            `${k} numbers with mean ${mean} add up to ${k} × ${mean} = ${k * mean}.`,
            `${k * mean} − (${xs.join(' + ')}) = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'mean') {
        const k = rng.pick([5, 6, 8]);
        let xs;
        do {
          xs = Array.from({ length: k }, () => rng.int(1, 12));
        } while (xs.reduce((a, b) => a + b) % k !== 0 && rng.chance(0.6));
        const v = frac(
          xs.reduce((a, b) => a + b),
          k
        );
        return {
          p: Prompt.cat(`The arithmetic mean of ${xs.join(', ')} is`),
          a: Answer.num(v),
          params: { kd, xs },
          steps: [
            `Add them: ${xs.join(' + ')} = ${xs.reduce((a, b) => a + b)}.`,
            `Divide by ${k}: ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      // a list with one clear mode
      let xs;
      do {
        const md = rng.int(0, 9);
        xs = rng.shuffle([md, md, md, ...Array.from({ length: rng.int(5, 8) }, () => rng.int(0, 9))]);
      } while (!uniqueMode(xs));
      const s = xs.slice().sort((a, b) => a - b),
        L = s.length;
      const med = L % 2 ? frac(s[(L - 1) / 2]) : frac(s[L / 2 - 1] + s[L / 2], 2);
      const mode = uniqueMode(xs);
      const range = s[L - 1] - s[0];
      const sorted = `In order: ${s.join(', ')}.`;
      if (kd === 'medMode') {
        const v = med.add(mode);
        return {
          p: Prompt.cat(`The sum of the median and the mode of ${xs.join(', ')} is`),
          a: Answer.num(v),
          params: { kd, xs },
          steps: [
            sorted,
            `Median ${Prompt.Qf(med).h}, mode ${mode}: ${Prompt.Qf(med).h} + ${mode} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'rangeMode') {
        const v = range - mode;
        return {
          p: Prompt.cat(`For the set {${xs.join(', ')}}, the range minus the mode is`),
          a: Answer.num(v),
          params: { kd, xs },
          steps: [
            sorted,
            `Range ${s[L - 1]} − ${s[0]} = ${range}. Mode ${mode}. ${range} − ${mode} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const v = med.add(mode).add(range);
      return {
        p: Prompt.cat(`The sum of the median, the mode and the range of ${xs.join(', ')} is`),
        a: Answer.num(v),
        params: { kd, xs },
        steps: [sorted, `Median ${Prompt.Qf(med).h} + mode ${mode} + range ${range} = ${highlight(Prompt.Qf(v).h)}`],
      };
    },
  });
  // the most common value, or null when there's a tie
  function uniqueMode(xs) {
    const c = {};
    xs.forEach(x => {
      c[x] = (c[x] || 0) + 1;
    });
    const top = Math.max(...Object.values(c));
    const ks = Object.keys(c).filter(k => c[k] === top);
    return ks.length === 1 ? +ks[0] : null;
  }

  /* ---------- shopping, tax and pay ---------- */
  // e.g. A weekly salary of $640 is increased 5%. The new salary is $______
  defineGenerator({
    id: 'consumer2',
    trick: 'consumer',
    col: { ms: 2, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['unitCost', 'gallons', 'perUnit', 'tax', 'salary', 'salary2', 'pctMoney']);
      if (kd === 'unitCost') {
        const n = rng.pick([3, 4, 5, 6]);
        const each = rng.int(8, 45);
        const c = n * each;
        const k = rng.pick([10, 12, 15, 20, 24]);
        const v = each * k;
        return {
          p: Prompt.cat(`If ${n} pens cost ${c} cents, then ${k} pens cost`),
          pre: '$',
          a: Answer.num(frac(v, 100), 'money'),
          params: { kd, n, c, k },
          steps: [
            `One pen costs ${c} ÷ ${n} = ${each} cents.`,
            `${k} × ${each} = ${v} cents = $${highlight(cents(v))}`,
          ],
        };
      }
      if (kd === 'gallons') {
        const g = rng.pick([5, 6, 8, 12, 15]);
        const pc = rng.int(249, 399);
        const v = g * pc;
        return {
          p: Prompt.cat(`${g} gallons at $${cents(pc)} a gallon costs`),
          pre: '$',
          a: Answer.num(frac(v, 100), 'money'),
          params: { kd, g, pc },
          steps: [
            `Round the price up to $${cents(Math.ceil(pc / 100) * 100)} and take back the extra: ${g} × ${Math.ceil(pc / 100) * 100 - pc} = ${g * (Math.ceil(pc / 100) * 100 - pc)} cents.`,
            `${g} × $${cents(Math.ceil(pc / 100) * 100)} − $${cents(g * (Math.ceil(pc / 100) * 100 - pc))} = $${highlight(cents(v))}`,
          ],
        };
      }
      if (kd === 'perUnit') {
        const [u, big, k] = rng.pick([
          ['ounce', 'a pound', 16],
          ['pint', 'a gallon', 8],
          ['cup', 'a quart', 4],
          ['quart', 'a gallon', 4],
        ]);
        const pc = rng.int(35, 260);
        const n = rng.pick([2, 3, 4].filter(t => t < k));
        const v = pc * k;
        return {
          p: Prompt.cat(`If ${n} ${u}s sell for $${cents(pc * n)}, then ${big} costs`),
          pre: '$',
          a: Answer.num(frac(v, 100), 'money'),
          params: { kd, pc, n, k, u },
          steps: [
            `${big[0].toUpperCase() + big.slice(1)} is ${k} ${u}s, and one ${u} costs $${cents(pc)}.`,
            `${k} × $${cents(pc)} = $${highlight(cents(v))}`,
          ],
        };
      }
      if (kd === 'tax') {
        const price = rng.pick([20, 40, 60, 80, 120, 200]);
        const rate = rng.pick([frac(13, 2), frac(15, 2), frac(17, 2), frac(25, 4), frac(33, 4)]);
        const v = Frac.from(price).mul(rate).div(100);
        return {
          p: Prompt.cat(`The sales tax on a $${price}.00 item at ${Prompt.dec(rate).h}% is`),
          pre: '$',
          a: Answer.num(v, 'money'),
          params: { kd, price, rate: rate.toFracStr() },
          steps: [
            `${Prompt.dec(rate).h}% of ${price} = ${price} × ${Prompt.dec(rate).h} ÷ 100.`,
            `= $${highlight(Number(v.num()).toFixed(2))}`,
          ],
        };
      }
      if (kd === 'salary' || kd === 'salary2') {
        const s = rng.pick([600, 640, 720, 780, 800, 840, 900, 960]);
        const p1 = rng.pick([5, 10, 4, 3]);
        const up = rng.chance(0.7);
        let v = Frac.from(s)
          .mul(100 + (up ? p1 : -p1))
          .div(100);
        let step2 = '';
        if (kd === 'salary2') {
          const p2 = rng.pick([2, 5, 10]);
          const before = v;
          v = v.mul(100 + p2).div(100);
          if (!v.mul(100).isInt()) return this.gen(rng);
          step2 = ` Then ${p2}% more: ${Number(before.num()).toFixed(2)} × ${(1 + p2 / 100).toFixed(2)} = ${Number(v.num()).toFixed(2)}.`;
          return {
            p: Prompt.cat(
              `A weekly salary of $${s} is raised ${p1}%, and then the new salary is raised ${p2}%. The final salary is`
            ),
            pre: '$',
            a: Answer.num(v, 'money'),
            params: { kd, s, p1, p2, up },
            steps: [
              `${p1}% of ${s} is ${(s * p1) / 100}, so ${s} + ${(s * p1) / 100} = ${s + (s * p1) / 100}.${step2}`,
              `$${highlight(Number(v.num()).toFixed(2))}`,
            ],
          };
        }
        return {
          p: Prompt.cat(`A weekly salary of $${s} is ${up ? 'increased' : 'decreased'} ${p1}%. The new salary is`),
          pre: '$',
          a: Answer.num(v, 'money'),
          params: { kd, s, p1, up },
          steps: [
            `${p1}% of ${s} = ${Prompt.dec(frac(s * p1, 100)).h}.`,
            `${s} ${up ? '+' : '−'} ${Prompt.dec(frac(s * p1, 100)).h} = $${highlight(Number(v.num()).toFixed(2))}`,
          ],
        };
      }
      const [pq, pf] = rng.pick([
        ['37.5', frac(3, 8)],
        ['62.5', frac(5, 8)],
        ['12.5', frac(1, 8)],
        ['87.5', frac(7, 8)],
        ['75', frac(3, 4)],
        ['20', frac(1, 5)],
        ['60', frac(3, 5)],
      ]);
      const amt = Number(pf.d) * rng.int(30, 600);
      const v = pf.mul(frac(amt, 100));
      return {
        p: Prompt.cat(`${pq}% of $${cents(amt)} is`),
        pre: '$',
        a: Answer.num(v, 'money'),
        params: { kd, pq, amt },
        steps: [
          `${pq}% = ${Prompt.Qi(pf).h}.`,
          `${Prompt.Qi(pf).h} × ${cents(amt)} = $${highlight(Number(v.num()).toFixed(2))}`,
        ],
      };
    },
  });

  /* ---------- conversions with a given rate ---------- */
  // e.g. If 2 grams = .08 oz, then 3 oz = ______ grams
  defineGenerator({
    id: 'rateConv',
    trick: 'units',
    col: { ms: 2, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['gram', 'gram2', 'deka']);
      if (kd === 'gram') {
        const oz = rng.pick([2, 4, 6, 8, 12, 1.6, 3.2, 0.8, 9.6]);
        const v = Frac.from(String(oz)).div(decQ('0.04'));
        return {
          p: Prompt.cat(`If 1 gram = .04 oz, then ${oz} oz =`),
          suffix: 'grams',
          a: Answer.num(v),
          params: { kd, oz: String(oz), per: '0.04', g: 1 },
          steps: [`Each gram is .04 oz, so divide: ${oz} ÷ .04 = ${oz} × 25.`, `= ${highlight(Prompt.Qf(v).h)} grams`],
        };
      }
      if (kd === 'gram2') {
        const g = rng.pick([2, 5, 4]);
        const per = Frac.from(frac(4 * g, 100));
        const oz = rng.pick([6, 3, 12, 2.4, 1.2]);
        const v = Frac.from(String(oz)).div(per).mul(g);
        return {
          p: Prompt.cat(`If ${g} grams = ${Prompt.dec(per).h} oz, then ${oz} oz =`),
          suffix: 'grams',
          a: Answer.num(v),
          params: { kd, oz: String(oz), per: per.toDecStr(), g },
          steps: [
            `${g} grams is ${Prompt.dec(per).h} oz, so 1 oz is ${g} ÷ ${Prompt.dec(per).h} grams.`,
            `${oz} × ${g} ÷ ${Prompt.dec(per).h} = ${highlight(Prompt.Qf(v).h)} grams`,
          ],
        };
      }
      const per = rng.pick(['0.4', '0.35', '0.5']);
      const oz = rng.pick(
        per === '0.35' ? ['7', '2.1', '14'] : per === '0.5' ? ['3', '4.5', '6'] : ['2.6', '4', '6', '1.2']
      );
      const dk = Frac.from(oz).div(decQ(per));
      const v = dk.mul(10);
      return {
        p: Prompt.cat(`If 1 dekagram = ${Prompt.dec(per).h} oz, then ${oz} oz =`),
        suffix: 'grams',
        a: Answer.num(v),
        params: { kd, oz, per, g: 10 },
        steps: [
          `${oz} ÷ ${Prompt.dec(per).h} = ${Prompt.Qf(dk).h} dekagrams. A dekagram is 10 grams.`,
          `${Prompt.Qf(dk).h} × 10 = ${highlight(Prompt.Qf(v).h)} grams`,
        ],
      };
    },
  });

  /* ---------- units, mixed and partial ---------- */
  const U = {
    gallon: { quart: 4, pint: 8, cup: 16, 'fluid ounce': 128 },
    quart: { pint: 2, cup: 4, 'fluid ounce': 32 },
    foot: { inch: 12 },
    yard: { foot: 3, inch: 36 },
    peck: { quart: 8 },
    bushel: { peck: 4, quart: 32 },
    fathom: { foot: 6, inch: 72 },
    minute: { second: 60 },
    hour: { minute: 60 },
    pound: { ounce: 16 },
  };
  // the plural of a unit name
  const pl = u =>
    ({
      foot: 'feet',
      inch: 'inches',
      'fluid ounce': 'fluid ounces',
      pint: 'pints',
      quart: 'quarts',
      cup: 'cups',
      gallon: 'gallons',
      yard: 'yards',
      peck: 'pecks',
      bushel: 'bushels',
      fathom: 'fathoms',
      minute: 'minutes',
      second: 'seconds',
      hour: 'hours',
      pound: 'pounds',
      ounce: 'ounces',
    })[u];
  NS.UCONV = U;
  // Unit conversions. e.g. 8 bushels = ______ pecks
  defineGenerator({
    id: 'unitsMore',
    trick: 'units',
    col: { ms: 2, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['fracOf', 'pctOf', 'down', 'up']);
      if (kd === 'fracOf') {
        const [big, small] = rng.pick([
          ['gallon', 'quart'],
          ['gallon', 'pint'],
          ['foot', 'inch'],
          ['yard', 'foot'],
          ['pound', 'ounce'],
          ['hour', 'minute'],
        ]);
        const f = U[big][small];
        let a, b, num, den, tot;
        do {
          a = rng.int(1, 6);
          b = rng.int(1, f - 1);
          tot = a * f + b;
          den = rng.pick([2, 3, 4, 5, 7, 8]);
          num = rng.int(1, den - 1);
        } while (tot % den || Maths.gcd(num, den) !== 1);
        const target = small === 'quart' && rng.chance(0.5) ? 'pint' : small;
        const tf = target === small ? 1 : U[small][target];
        const v = ((tot * num) / den) * tf;
        return {
          p: Prompt.cat(Prompt.frac(num, den), ` of ${a} ${a > 1 ? pl(big) : big} ${b} ${b > 1 ? pl(small) : small} =`),
          suffix: pl(target),
          a: Answer.num(v),
          params: { kd, big, small, a, b, num, den, target },
          steps: [
            `Convert to ${pl(small)} first: ${a} × ${f} + ${b} = ${tot} ${pl(small)}${tf > 1 ? `, which is ${tot * tf} ${pl(target)}` : ''}.`,
            `${Prompt.frac(num, den).h} of ${tot * tf} = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'pctOf') {
        const [small, n] = rng.pick([
          ['cup', rng.pick([2, 3, 4, 6, 10, 12])],
          ['fluid ounce', rng.pick([16, 32, 8, 48, 64, 96])],
          ['pint', rng.pick([1, 3, 5, 6])],
          ['quart', rng.pick([1, 3])],
        ]);
        const f = U.gallon[small];
        const v = frac(100 * n, f);
        return {
          p: Prompt.cat(`${n} ${n > 1 ? pl(small) : small} is what percent of a gallon?`),
          suffix: '%',
          a: Answer.num(v),
          params: { kd, small, n },
          steps: [`A gallon is ${f} ${pl(small)}.`, `${n} ÷ ${f} × 100 = ${highlight(Prompt.Qf(v).h)}%`],
        };
      }
      const [big, small] = rng.pick([
        ['bushel', 'peck'],
        ['fathom', 'foot'],
        ['quart', 'cup'],
        ['gallon', 'quart'],
        ['minute', 'second'],
        ['yard', 'inch'],
        ['foot', 'inch'],
      ]);
      const f = U[big][small];
      if (kd === 'down') {
        const n = rng.pick([frac(rng.int(2, 30)), frac(rng.int(3, 19), 2), frac(rng.int(5, 39), 4)]);
        const v = n.mul(f);
        return {
          p: Prompt.cat(n.isInt() ? Prompt.n(n.n.toString()) : Prompt.Qf(n), ` ${pl(big)} =`),
          suffix: pl(small),
          a: Answer.num(v),
          params: { kd, big, small, n: n.toFracStr() },
          steps: [
            `Big unit to small unit: multiply. 1 ${big} = ${f} ${pl(small)}.`,
            `${Prompt.Qf(n).h} × ${f} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const n = rng.int(f + 1, f * 150);
      const v = frac(n, f);
      const dec = v.terminates();
      return {
        p: Prompt.cat(Prompt.n(n), ` ${pl(small)} =`),
        suffix: pl(big) + (dec && !v.isInt() ? ' (decimal)' : ''),
        a: Answer.num(v, dec ? 'any' : 'mixed'),
        params: { kd, big, small, n: String(n) },
        steps: [
          `Small unit to big unit: divide. 1 ${big} = ${f} ${pl(small)}.`,
          `${formatNum(n)} ÷ ${f} = ${highlight(dec ? decStr(v) : Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- percents: two at a time ---------- */
  // e.g. 25 is what percent more than 15? ______ %
  defineGenerator({
    id: 'pctPlus',
    trick: 'percent',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['isPctOf', 'isPctOf', 'repPct', 'chain', 'moreLess', 'relChain']);
      if (kd === 'isPctOf') {
        const f = rng.pick(['ofBlank', 'pctBlank']);
        if (f === 'ofBlank') {
          const a = rng.pick([12, 16, 18, 19, 24, 25, 36, 48]);
          const k = rng.pick([2, 3, 4, 1.5]);
          const b = a * k;
          const x = k === 1.5 ? rng.int(3, 40) * 30 : rng.int(3, 40) * k * 10;
          const v = Frac.from(frac(a * x)).div(Frac.from(String(b)));
          return {
            p: Prompt.cat(`${a}% of ${formatNum(x)} is ${b}% of`),
            a: Answer.num(v),
            params: { kd, f, a, x, b: String(b) },
            steps: [
              `${a}% of ${formatNum(x)} = ${b}% of the blank, and ${b}% is ${k} times ${a}%, so the blank is ${formatNum(x)} ÷ ${k}.`,
              `= ${highlight(Prompt.Qf(v).h)}`,
            ],
          };
        }
        const a = rng.pick([12, 18, 20, 24, 30, 36, 15]);
        const x = rng.pick([200, 300, 400, 600, 800, 900]);
        const y = rng.pick([100, 200, 300, 150, 400].filter(t => t !== x));
        const v = frac(a * x, y);
        return {
          p: Prompt.cat(`${a}% of ${x} is what percent of ${y}?`),
          suffix: '%',
          a: Answer.num(v),
          params: { kd, f, a, x, y },
          steps: [
            `${a}% of ${x} = ${Prompt.Qf(frac(a * x, 100)).h}.`,
            `${Prompt.Qf(frac(a * x, 100)).h} out of ${y} is ${highlight(Prompt.Qf(v).h)}%`,
          ],
        };
      }
      if (kd === 'repPct') {
        const [label, percentFrac] = rng.pick([
          ['58.333…', frac(7, 12)],
          ['41.666…', frac(5, 12)],
          ['83.333…', frac(5, 6)],
          ['16.666…', frac(1, 6)],
          ['66.666…', frac(2, 3)],
          ['44.444…', frac(4, 9)],
          ['55.555…', frac(5, 9)],
          ['14.2857…', frac(1, 7)],
        ]);
        const base = rng.int(2, 15) * Number(percentFrac.d);
        const part = percentFrac.mul(base);
        return {
          p: Prompt.cat(`${formatNum(Number(part.n))} is ${label}% of`),
          a: Answer.num(base),
          params: { kd, frac: percentFrac.toFracStr(), part: part.toFracStr() },
          steps: [
            `${label}% is ${Prompt.Qi(percentFrac).h}.`,
            `${Number(part.n)} ÷ ${Prompt.Qi(percentFrac).h} = ${highlight(formatNum(base))}`,
          ],
        };
      }
      if (kd === 'chain') {
        const [f1, f1l] = rng.pick([
          [frac(1, 4), Prompt.frac(1, 4).h],
          [frac(5, 8), Prompt.frac(5, 8).h],
          [frac(3, 8), Prompt.frac(3, 8).h],
          [frac(2, 5), Prompt.frac(2, 5).h],
          [frac(2, 3), Prompt.frac(2, 3).h],
        ]);
        const [p2, f2] = rng.pick([
          ['37.5', frac(3, 8)],
          ['75', frac(3, 4)],
          ['25', frac(1, 4)],
          ['62.5', frac(5, 8)],
          ['40', frac(2, 5)],
        ]);
        const n = rng.pick([32, 48, 64, 40, 80, 96, 120, 160]);
        const v = f1.mul(f2).mul(n);
        return {
          p: Prompt.cat(`${f1l} of ${p2}% of ${n} is`),
          a: Answer.num(v),
          params: { kd, f1: f1.toFracStr(), f2: f2.toFracStr(), n },
          steps: [
            `${p2}% = ${Prompt.Qi(f2).h}. Multiply the fractions first: ${f1l} × ${Prompt.Qi(f2).h} = ${Prompt.Qi(f1.mul(f2)).h}.`,
            `${Prompt.Qi(f1.mul(f2)).h} × ${n} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      if (kd === 'moreLess') {
        let a, b;
        do {
          a = rng.pick([frac(rng.int(4, 60)), frac(rng.int(7, 49) * 2 + 1, 2)]);
          b = rng.pick([frac(rng.int(4, 60)), frac(rng.int(7, 49) * 2 + 1, 2)]);
        } while (a.eq(b) || !b.sub(a).abs().div(a).mul(100).mul(3).isInt());
        const v = b.sub(a).abs().div(a).mul(100);
        const more = b.cmp(a) > 0;
        return {
          p: Prompt.cat(Prompt.Qf(b), ` is what percent ${more ? 'more' : 'less'} than `, Prompt.Qf(a), '?'),
          suffix: '%',
          a: Answer.num(v),
          params: { kd, a: a.toFracStr(), b: b.toFracStr() },
          steps: [
            `Change ÷ original: ${Prompt.Qf(b.sub(a).abs()).h} ÷ ${Prompt.Qf(a).h}.`,
            `× 100 = ${highlight(Prompt.Qf(v).h)}%`,
          ],
        };
      }
      const [f1, f2] = [
        rng.pick([frac(4, 5), frac(3, 4), frac(2, 3), frac(3, 5), frac(5, 8)]),
        rng.pick([frac(1, 2), frac(1, 4), frac(2, 5), frac(3, 4)]),
      ];
      const v = Frac.from(1).div(f1.mul(f2)).mul(100);
      if (!v.isInt() && !v.mul(3).isInt()) return this.gen(rng);
      return {
        p: Prompt.cat(
          'If P is ',
          Prompt.Qi(f1),
          ' of Q and Q is ',
          Prompt.Qi(f2),
          ' of R, then R is what percent of P?'
        ),
        suffix: '%',
        a: Answer.num(v),
        params: { kd, f1: f1.toFracStr(), f2: f2.toFracStr() },
        steps: [
          `P = ${Prompt.Qi(f1).h} × ${Prompt.Qi(f2).h} × R = ${Prompt.Qi(f1.mul(f2)).h} R.`,
          `So R is ${Prompt.Qi(Frac.from(1).div(f1.mul(f2))).h} of P = ${highlight(Prompt.Qf(v).h)}%`,
        ],
      };
    },
  });

  /* ---------- sums of decimals and repeating decimals ---------- */
  // e.g. .125 + .375 − .75 = ______ (fraction)
  defineGenerator({
    id: 'repSum',
    trick: 'repeating',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['decFrac', 'repSum', 'recip']);
      if (kd === 'decFrac') {
        const den = rng.pick([8, 16]);
        const ks = rng
          .shuffle(Array.from({ length: den - 1 }, (_, i) => i + 1).filter(i => (den === 16 ? i % 2 : true)))
          .slice(0, 3)
          .sort((a, b) => a - b);
        const signs = rng.pick([
          ['+', '+'],
          ['+', '−'],
          ['−', '+'],
        ]);
        let v = frac(ks[0], den);
        ks.slice(1).forEach((k, i) => {
          v = signs[i] === '+' ? v.add(frac(k, den)) : v.sub(frac(k, den));
        });
        const ds = ks.map(k => Prompt.dec(frac(k, den)).h);
        return {
          p: Prompt.cat(`${ds[0]} ${signs[0]} ${ds[1]} ${signs[1]} ${ds[2]} =`),
          form: '(fraction)',
          a: Answer.num(v, 'frac'),
          params: { kd, ks, den, signs },
          steps: [
            `These are ${den}ths: ${ks.map(k => `${k}/${den}`).join(', ')}.`,
            `${ks[0]} ${signs[0]} ${ks[1]} ${signs[1]} ${ks[2]} = ${ks[0] + (signs[0] === '+' ? ks[1] : -ks[1]) + (signs[1] === '+' ? ks[2] : -ks[2])}, over ${den}: ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      if (kd === 'repSum') {
        const ds = rng.distinct(3, 1, 8);
        const v = frac(ds[0] + ds[1] + ds[2], 9);
        return {
          p: Prompt.cat(ds.map(d => `.${d}${d}${d}…`).join(' + '), ' ='),
          a: Answer.num(v),
          params: { kd, ds },
          steps: [
            `Each one is ninths: ${ds.map(d => `${d}/9`).join(' + ')}.`,
            `${ds.reduce((a, b) => a + b)}/9 = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const [txt, val] = rng.pick([
        ['2.777…', frac(25, 9)],
        ['0.08333…', frac(1, 12)],
        ['0.41666…', frac(5, 12)],
        ['1.41666…', frac(17, 12)],
        ['0.91666…', frac(11, 12)],
        ['1.222…', frac(11, 9)],
        ['0.1666…', frac(1, 6)],
        ['2.333…', frac(7, 3)],
        ['0.58333…', frac(7, 12)],
      ]);
      const which = rng.pick(['multiplicative', 'multiplicative', 'additive']);
      const v = which === 'additive' ? val.neg() : Frac.from(1).div(val);
      return {
        p: Prompt.cat(`The ${which} inverse of ${txt.replace(/^0\./, '.')} is`),
        a: Answer.num(v),
        params: { kd, val: val.toFracStr(), which },
        steps: [
          `${txt.replace(/^0\./, '.')} = ${Prompt.Qi(val).h}.`,
          which === 'additive'
            ? `Change the sign: ${highlight(Prompt.Qi(v).h)}`
            : `Flip it: ${highlight(Prompt.Qf(v).h)}`,
        ],
      };
    },
  });

  /* ---------- the term next to a given term ---------- */
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  NS.SEQFAM = {
    arith: (a, d) => n => a + (n - 1) * d,
    tri: () => n => (n * (n + 1)) / 2,
    prime: () => n => PRIMES[n - 1],
    cube: () => n => n ** 3,
    geo: (a, k) => n => a * k ** (n - 1),
    plus: a => n => a + ((n - 1) * n) / 2,
    sq: () => n => n * n,
  };
  // The nth term. e.g. The 11th term of 1, 2, 4, 7, 11, … is 56. The 10th term is ______
  defineGenerator({
    id: 'seqNeighbor',
    trick: 'sequences',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['arith', 'tri', 'prime', 'cube', 'geo', 'plus', 'sq']);
      let f, a, d, why;
      if (kd === 'arith') {
        a = rng.int(1, 30);
        d = rng.int(2, 9);
        f = NS.SEQFAM.arith(a, d);
        why = n => `Each step adds ${d}.`;
      } else if (kd === 'tri') {
        f = NS.SEQFAM.tri();
        why = n => `Term n of the triangular numbers is the previous one plus n.`;
      } else if (kd === 'prime') {
        f = NS.SEQFAM.prime();
        why = () => `These are the primes.`;
      } else if (kd === 'cube') {
        f = NS.SEQFAM.cube();
        why = () => `These are the cubes.`;
      } else if (kd === 'geo') {
        a = 1;
        d = rng.pick([2, 3]);
        f = NS.SEQFAM.geo(1, d);
        why = () => `Each term is ${d} times the one before.`;
      } else if (kd === 'plus') {
        a = rng.int(1, 3);
        f = NS.SEQFAM.plus(a);
        why = n => `The gaps go up by one each time (1, 2, 3, …), so term n is term n − 1 plus ${'n − 1'}.`;
      } else {
        f = NS.SEQFAM.sq();
        why = () => `These are the squares.`;
      }
      const n = kd === 'prime' ? rng.int(9, 20) : kd === 'geo' ? rng.int(6, d === 2 ? 11 : 8) : rng.int(10, 18);
      const back = kd === 'arith' && rng.chance(0.5) ? rng.pick([-3, -2, 2, 3, 5]) : -1;
      const t = n + back;
      const first = [1, 2, 3, 4, 5].map(f);
      const v = f(t);
      const gap =
        back === -1
          ? kd === 'tri'
            ? `${formatNum(f(n))} − ${n} = ${highlight(formatNum(v))}`
            : kd === 'plus'
              ? `${formatNum(f(n))} − ${n - 1} = ${highlight(formatNum(v))}`
              : kd === 'geo'
                ? `${formatNum(f(n))} ÷ ${d} = ${highlight(formatNum(v))}`
                : kd === 'arith'
                  ? `${formatNum(f(n))} − ${d} = ${highlight(formatNum(v))}`
                  : `It's term ${t}: ${highlight(formatNum(v))}`
          : `${back > 0 ? 'Go up' : 'Go down'} ${Math.abs(back)} steps of ${d}: ${formatNum(f(n))} ${back > 0 ? '+' : '−'} ${Math.abs(back) * d} = ${highlight(formatNum(v))}`;
      return {
        p: Prompt.cat(
          `The ${NS.ord(n)} term of ${first.map(formatNum).join(', ')}, … is ${formatNum(f(n))}. The ${NS.ord(t)} term is`
        ),
        a: Answer.num(v),
        params: { kd, a, d, n, t },
        steps: [why(n), gap],
      };
    },
  });

  /* ---------- more sums ---------- */
  // e.g. Σ(k=1 to 10) (2k − 4) = ______
  defineGenerator({
    id: 'sumsMore',
    trick: 'sums',
    col: { ms: 2, hs: 2 },
    series: true,
    gen(rng) {
      const kd = rng.pick(['tri', 'oddCount', 'sigma', 'cubeRoot']);
      if (kd === 'tri') {
        const n = rng.int(5, 11);
        const ts = Array.from({ length: n }, (_, i) => ((i + 1) * (i + 2)) / 2);
        const v = (n * (n + 1) * (n + 2)) / 6;
        return {
          p: Prompt.cat(`${ts.slice(0, 4).join(' + ')} + … + ${ts[n - 1]} =`),
          a: Answer.num(v),
          params: { kd, n },
          steps: [
            `These are the first ${n} triangular numbers. Their sum is ${math('\\tfrac{n(n+1)(n+2)}{6}')}.`,
            `${n} × ${n + 1} × ${n + 2} ÷ 6 = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'oddCount') {
        const k = rng.pick([5, 5, 7]);
        const a = rng.int(11, 60),
          d = rng.int(5, 15) * (rng.chance(0.2) ? -1 : 1);
        const xs = Array.from({ length: k }, (_, i) => a + i * d);
        if (xs.some(x => x <= 0)) return this.gen(rng);
        const mid = xs[(k - 1) / 2];
        const v = k * mid;
        return {
          p: Prompt.cat(xs.join(' + '), ' ='),
          a: Answer.num(v),
          params: { kd, xs },
          steps: [
            `Evenly spaced with an odd count, so the sum is the count times the middle term.`,
            `${k} × ${mid} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'sigma') {
        const n = rng.int(5, 12);
        const f = rng.pick(['alt', 'lin']);
        let v = 0;
        if (f === 'alt') {
          for (let k = 1; k <= n; k++) v += (-1) ** k * k;
          return {
            p: Prompt.cat(Prompt.L(`\\sum_{k=1}^{${n}} (-1)^k\\,k`), ' ='),
            a: Answer.num(v),
            params: { kd, f, n },
            steps: [
              `Write it out: −1 + 2 − 3 + 4 − … Pair the terms: each pair (−odd + even) is +1.`,
              n % 2
                ? `${(n - 1) / 2} pairs give ${(n - 1) / 2}, then the last term −${n}: ${highlight(v)}`
                : `${n / 2} pairs, each +1: ${highlight(v)}`,
            ],
          };
        }
        const c = rng.int(2, 5),
          d = rng.int(-4, 4) || 1;
        for (let k = 1; k <= n; k++) v += c * k + d;
        return {
          p: Prompt.cat(Prompt.L(`\\sum_{k=1}^{${n}} (${c}k ${d < 0 ? '-' : '+'} ${Math.abs(d)})`), ' ='),
          a: Answer.num(v),
          params: { kd, f, n, c, d },
          steps: [
            `${c} times (1 + 2 + … + ${n}) plus ${n} copies of ${d}: ${c} × ${(n * (n + 1)) / 2} ${d < 0 ? '−' : '+'} ${n * Math.abs(d)}.`,
            `= ${highlight(v)}`,
          ],
        };
      }
      const n = rng.int(3, 9);
      const v = (n * (n + 1)) / 2;
      const terms = Array.from({ length: n }, (_, i) => `${i + 1}^3`).join(' + ');
      return {
        p: Prompt.cat(Prompt.L(`\\sqrt{${n <= 4 ? terms : `1^3 + 2^3 + \\cdots + ${n}^3`}}`), ' ='),
        a: Answer.num(v),
        params: { kd, n },
        steps: [
          `The sum of the first n cubes is the square of 1 + 2 + … + n.`,
          `So the root is 1 + 2 + … + ${n} = ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- sums and products of two numbers ---------- */
  // e.g. Two positive numbers have a difference of 6 and a product of 27. Their sum is ______
  defineGenerator({
    id: 'symPQ',
    trick: 'symmetricSums',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['pq', 'two', 'sq']);
      let p, qq;
      do {
        p = rng.int(3, 19) * rng.sign();
        qq = rng.int(2, 19);
      } while (p === qq || p === -qq);
      if (kd === 'pq') {
        const P = p * qq,
          D = p - qq,
          S = Math.abs(p + qq);
        return {
          p: Prompt.cat(
            'If ',
            Prompt.L(`pq = ${P}`),
            ' and ',
            Prompt.L(`p - q = ${D}`),
            ', then ',
            Prompt.L('|p + q|'),
            ' ='
          ),
          a: Answer.num(S),
          params: { kd, P, D },
          steps: [
            `${math('(p+q)^2 = (p-q)^2 + 4pq')} = ${D * D} + ${4 * P} = ${S * S}.`,
            `${math('|p+q|')} = ${highlight(S)}`,
          ],
        };
      }
      if (kd === 'two') {
        const a = Math.abs(p),
          b = qq;
        const big = Math.max(a, b),
          sm = Math.min(a, b);
        if (big === sm) return this.gen(rng);
        const D = big - sm,
          P = big * sm,
          S = big + sm;
        return {
          p: Prompt.cat(`Two positive numbers have a difference of ${D} and a product of ${P}. Their sum is`),
          a: Answer.num(S),
          params: { kd, P, D },
          steps: [`(sum)² = (difference)² + 4 × product = ${D * D} + ${4 * P} = ${S * S}.`, `Sum = ${highlight(S)}`],
        };
      }
      const S = p + qq,
        P = p * qq;
      const v = S * S - 2 * P;
      return {
        p: Prompt.cat(
          'If ',
          Prompt.L(`x + y = ${S}`),
          ' and ',
          Prompt.L(`xy = ${P}`),
          ', then ',
          Prompt.L('x^2 + y^2'),
          ' ='
        ),
        a: Answer.num(v),
        params: { kd, S, P },
        steps: [
          `${math('x^2 + y^2 = (x+y)^2 - 2xy')}.`,
          `${S * S} − ${2 * P < 0 ? `(${2 * P})` : 2 * P} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- writing numbers from words ---------- */
  const ONES = [
    '',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
  ];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  // numbers in words: w100 below 100, w1000 below 1000, NS.numWords below a million
  const w100 = n => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
  const w1000 = n =>
    [Math.floor(n / 100) ? ONES[Math.floor(n / 100)] + ' hundred' : '', n % 100 ? w100(n % 100) : '']
      .filter(Boolean)
      .join(' ');
  NS.numWords = n =>
    [Math.floor(n / 1000) ? w1000(Math.floor(n / 1000)) + ' thousand' : '', n % 1000 ? w1000(n % 1000) : '']
      .filter(Boolean)
      .join(' ');
  const FRACW = [
    [1, 2, 'a half'],
    [1, 4, 'a fourth'],
    [3, 4, 'three-fourths'],
    [1, 5, 'a fifth'],
    [2, 5, 'two-fifths'],
    [3, 5, 'three-fifths'],
    [4, 5, 'four-fifths'],
    [1, 8, 'an eighth'],
    [3, 8, 'three-eighths'],
    [5, 8, 'five-eighths'],
    [7, 8, 'seven-eighths'],
    [3, 10, 'three-tenths'],
    [7, 10, 'seven-tenths'],
  ];
  // Numbers written in words. e.g. Write eight and two-fifths million twenty thousand forty-six in digits. ______
  defineGenerator({
    id: 'numWords',
    trick: 'numberWords',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const W = rng.int(1, 9);
      const [a, b, fw] = rng.pick(FRACW);
      const rest = rng.pick([
        rng.int(1001, 99999),
        rng.int(10, 999),
        rng.int(1, 99) * 1000 + rng.int(1, 99),
        rng.int(1, 9) * 1000 + rng.int(1, 9) * 100 + rng.int(1, 99),
        rng.int(10, 99) * 1000,
      ]);
      const v = W * 1000000 + (a * 1000000) / b + rest;
      const plus = rng.chance(0.35);
      const phrase = `${ONES[W]} and ${fw} million`;
      const p = plus
        ? `${phrase[0].toUpperCase() + phrase.slice(1)} plus ${NS.numWords(rest)} is`
        : `Write ${phrase} ${NS.numWords(rest)} in digits.`;
      return {
        p: Prompt.cat(p),
        a: Answer.num(v),
        params: { kd: plus ? 'plus' : 'write', W, a, b, rest, text: p },
        steps: [
          `${ONES[W][0].toUpperCase() + ONES[W].slice(1)} and ${fw} million = ${W} × 1,000,000 + ${Prompt.frac(a, b).h} × 1,000,000 = ${formatNum(W * 1000000 + (a * 1000000) / b)}.`,
          `Add ${NS.numWords(rest)} (${formatNum(rest)}): ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- divisibility: find the missing digit ---------- */
  // e.g. The 4-digit number 338k is divisible by 11. k = ______
  defineGenerator({
    id: 'divisibility',
    trick: 'divisibilityRules',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const d = rng.pick([3, 4, 6, 6, 8, 9, 11, 12, 15, 18]);
      for (let tries = 0; tries < 200; tries++) {
        const len = rng.int(4, 5);
        const digs = Array.from({ length: len - 1 }, (_, i) => (i === 0 ? rng.int(1, 9) : rng.int(0, 9)));
        const pos = rng.chance(0.7) ? len - 1 : rng.int(1, len - 1);
        const ok = [];
        for (let k = 0; k <= 9; k++) {
          const ds = digs.slice();
          ds.splice(pos, 0, k);
          if (Number(ds.join('')) % d === 0) ok.push(k);
        }
        if (ok.length !== 1) continue;
        const k = ok[0];
        const shown = digs.slice();
        shown.splice(pos, 0, 'k');
        const rule = {
          3: 'digit sum divisible by 3',
          4: 'last two digits divisible by 4',
          6: 'even and digit sum divisible by 3',
          8: 'last three digits divisible by 8',
          9: 'digit sum divisible by 9',
          11: 'alternating digit sum divisible by 11',
          12: 'divisible by both 3 and 4',
          15: 'divisible by both 3 and 5',
          18: 'even and digit sum divisible by 9',
        }[d];
        return {
          p: Prompt.cat(`The ${len}-digit number ${shown.join('')} is divisible by ${d}. k =`),
          a: Answer.num(k),
          params: { digs, pos, d },
          steps: [`Divisible by ${d} means: ${rule}.`, `Only one digit works: k = ${highlight(k)}`],
        };
      }
      return this.gen(rng);
    },
  });

  /* ---------- exponent rules ---------- */
  // e.g. If A⁸ × A⁻¹ ÷ A⁷ = A^k and A ≠ 1, then k = ______
  defineGenerator({
    id: 'expRules',
    trick: 'exponents',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['laws', 'factor', 'solve']);
      if (kd === 'laws') {
        const a = rng.int(2, 9),
          b = -rng.int(1, 5),
          c = rng.int(1, 9);
        const v = a + b - c;
        return {
          p: Prompt.cat('If ', Prompt.L(`A^{${a}} \\times A^{${b}} \\div A^{${c}} = A^k`), ' and A ≠ 1, then k ='),
          a: Answer.num(v),
          params: { kd, a, b, c },
          steps: [
            `Multiplying adds exponents, dividing subtracts them.`,
            `${a} + (${b}) − ${c} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'factor') {
        const b = rng.pick([3, 4, 5, 6, 7]);
        const e = rng.int(4, 9);
        const k = b - 1;
        return {
          p: Prompt.cat(Prompt.L(`${b}^{${e}} - ${b}^{${e - 1}} = ${k} \\times ${b}^{n}`), '. n ='),
          a: Answer.num(e - 1),
          params: { kd, b, e },
          steps: [
            `Factor out ${b}^${e - 1}: ${b}^${e - 1}(${b} − 1) = ${k} × ${b}^${e - 1}.`,
            `n = ${highlight(e - 1)}`,
          ],
        };
      }
      const b = rng.pick([2, 3, 4, 5]);
      const x = rng.int(2, b === 2 ? 10 : 5);
      const t = b ** x;
      const pw = rng.pick([
        [1, 0],
        [2, 0],
        [1, 1],
        [1, -1],
      ]);
      const v = pw[0] === 2 ? x * x : x + pw[1];
      return {
        p: Prompt.cat(
          `If ${b}^x = ${formatNum(t)}, then ${pw[0] === 2 ? 'x² =' : pw[1] === 0 ? 'x =' : `x ${pw[1] > 0 ? '+' : '−'} 1 =`}`
        ),
        a: Answer.num(v),
        params: { kd, b, t, pw },
        steps: [`${formatNum(t)} = ${b}^${x}, so x = ${x}.`, `Answer: ${highlight(v)}`],
      };
    },
  });

  /* ---------- expanding: sums and products of coefficients ---------- */
  // e.g. In the expansion of (x + y)⁴, the sum of the coefficients of the x³y and xy³ terms is __ …
  defineGenerator({
    id: 'expandSum',
    trick: 'binomial',
    col: { ms: 4, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['sq', 'sqAlt', 'prod2', 'coefProd', 'termCoef', 'mixedTerms']);
      if (kd === 'sq' || kd === 'sqAlt') {
        const a = rng.int(2, 9) * rng.sign(),
          b = rng.int(1, 9) * rng.sign();
        const at = kd === 'sq' ? 1 : -1;
        const v = (a * at + b) ** 2;
        const bin = `(${a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)})`
          .replace('(1x', '(x')
          .replace('(-1x', '(−x')
          .replace('(-', '(−');
        return {
          p: Prompt.cat(
            Prompt.L(`${bin.replace(/−/g, '-')}^2 = ax^2 + bx + c`),
            '. ',
            Prompt.L(kd === 'sq' ? 'a + b + c' : 'a - b + c'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `${math(kd === 'sq' ? 'a + b + c' : 'a - b + c')} is the value of the expression at ${math(kd === 'sq' ? 'x = 1' : 'x = -1')}.`,
            `(${a * at} ${b < 0 ? '−' : '+'} ${Math.abs(b)})² = ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'prod2') {
        const a = rng.int(1, 5),
          b = rng.int(1, 9) * rng.sign(),
          c = rng.int(1, 5),
          d = rng.int(1, 9) * rng.sign();
        const v = (a + b) * (c + d);
        const f = (x, y) => `(${x === 1 ? '' : x}x ${y < 0 ? '−' : '+'} ${Math.abs(y)})`;
        return {
          p: Prompt.cat(
            Prompt.L(`${f(a, b)}${f(c, d)} = ax^2 + bx + c`.replace(/−/g, '-')),
            '. ',
            Prompt.L('a + b + c'),
            ' ='
          ),
          a: Answer.num(v),
          params: { kd, a, b, c, d },
          steps: [`Set ${math('x = 1')}: (${a + b})(${c + d}).`, `= ${highlight(v)}`],
        };
      }
      const a = rng.int(1, 3),
        b = rng.int(1, 3) * rng.sign(),
        n = rng.int(3, 5);
      const co = k => Maths.C(n, k) * a ** (n - k) * b ** k;
      const binL = `(${a === 1 ? '' : a}x ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}y)^{${n}}`;
      if (kd === 'coefProd') {
        let v = 1;
        for (let k = 0; k <= n; k++) v *= co(k);
        if (Math.abs(v) > 60000) return this.gen(rng);
        return {
          p: Prompt.cat('The product of the coefficients of the terms in the expansion of ', Prompt.L(binL), ' is'),
          a: Answer.num(v),
          params: { kd, a, b, n },
          steps: [
            `The coefficients are ${Array.from({ length: n + 1 }, (_, k) => co(k)).join(', ')}.`,
            `Their product is ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'termCoef') {
        const t = rng.int(2, n);
        const v = co(t - 1);
        return {
          p: Prompt.cat(`The coefficient of the ${NS.ord(t)} term in the expansion of `, Prompt.L(binL), ' is'),
          a: Answer.num(v),
          params: { kd, a, b, n, t },
          steps: [
            `Term ${t} uses ${math(`\\binom{${n}}{${t - 1}}`)} = ${Maths.C(n, t - 1)}, with x to the ${n - t + 1} and y to the ${t - 1}.`,
            `${Maths.C(n, t - 1)} × ${a}^${n - t + 1} × (${b})^${t - 1} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      const v = co(1) + co(n - 1);
      return {
        p: Prompt.cat(
          'In the expansion of ',
          Prompt.L(binL),
          ', the sum of the coefficients of the ',
          Prompt.L(`x^{${n - 1}}y`),
          ' and ',
          Prompt.L(`xy^{${n - 1}}`),
          ' terms is'
        ),
        a: Answer.num(v),
        params: { kd, a, b, n },
        steps: [
          `x^${n - 1}y: ${n} × ${a}^${n - 1} × ${b} = ${co(1)}. xy^${n - 1}: ${n} × ${a} × (${b})^${n - 1} = ${co(n - 1)}.`,
          `${co(1)} + ${co(n - 1)} = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- polynomials that are really a perfect power ---------- */
  // e.g. If f(x) = x² − 18x + 81, then f(20) = ______
  defineGenerator({
    id: 'hiddenPow',
    trick: 'hiddenPowers',
    col: { ms: 2, hs: 2 },
    gen(rng, level) {
      const kd = rng.pick(level === 'ms' ? ['sq', 'sq', 'ab'] : ['sq', 'sq', 'cube', 'four', 'ab', 'diffCube']);
      if (kd === 'sq') {
        const a = rng.pick([1, 1, 2, 3, 4]),
          b = rng.int(1, 9) * rng.sign();
        const x = rng.int(5, 25);
        const v = (a * x + b) ** 2;
        const cs = [a * a, 2 * a * b, b * b];
        return {
          p: Prompt.cat(`If f(x) = `, NS.poly ? NS.poly(cs) : Prompt.L(`${cs[0]}x^2`), `, then f(${x}) =`),
          a: Answer.num(v),
          params: { kd, cs, x },
          steps: [
            `f(x) = (${a === 1 ? '' : a}x ${b < 0 ? '−' : '+'} ${Math.abs(b)})², a perfect square.`,
            `(${a * x} ${b < 0 ? '−' : '+'} ${Math.abs(b)})² = ${a * x + b}² = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'cube' || kd === 'four') {
        const n = kd === 'cube' ? 3 : 4;
        const s = rng.pick([1, -1]);
        const c = rng.pick([1, 1, 2, 3]);
        const cs = Array.from({ length: n + 1 }, (_, k) => c * Maths.C(n, k) * s ** k);
        const x = rng.int(2, kd === 'cube' ? 11 : 6) * (rng.chance(0.2) ? -1 : 1);
        const v = c * (x + s) ** n;
        return {
          p: Prompt.cat(`If f(x) = `, NS.poly(cs), `, then f(${x}) =`),
          a: Answer.num(v),
          params: { kd, cs, x },
          steps: [
            `The coefficients ${cs.map(Math.abs).join(', ')} are ${c > 1 ? `${c} times ` : ''}a row of Pascal's triangle, so f(x) = ${c > 1 ? c : ''}(x ${s < 0 ? '−' : '+'} 1)^${n}.`,
            `${c > 1 ? `${c} × ` : ''}(${x + s})^${n} = ${highlight(formatNum(v))}`,
          ],
        };
      }
      if (kd === 'ab') {
        const a = rng.int(3, 15),
          b = rng.int(3, 15) * rng.sign();
        const v = (a + b) ** 2;
        return {
          p: Prompt.cat(`If a = ${a} and b = ${b}, then a² + 2ab + b² =`),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [`That's (a + b)².`, `(${a + b})² = ${highlight(formatNum(v))}`],
        };
      }
      const x = rng.int(-9, 9),
        y = rng.int(-9, 9);
      if (x === y) return this.gen(rng);
      const v = x ** 3 - y ** 3;
      return {
        p: Prompt.cat(`If x = ${x} and y = ${y}, then (x − y)(x² + xy + y²) =`),
        a: Answer.num(v),
        params: { kd, x, y },
        steps: [
          `That's ${math('x^3 - y^3')}.`,
          `${x}³ − (${y})³ = ${x ** 3} − (${y ** 3}) = ${highlight(formatNum(v))}`,
        ],
      };
    },
  });

  /* ---------- similar figures: scale factors ---------- */
  // e.g. A 5" by 6" picture is enlarged to 10" by 12". Its perimeter is multiplied by ______
  defineGenerator({
    id: 'similarity',
    trick: 'geoFacts',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const a = rng.int(2, 6),
        b = rng.int(a + 1, 9),
        k = rng.pick([2, 3, 4, 5]);
      const what = rng.pick(['perimeter', 'area']);
      const v = what === 'area' ? k * k : k;
      return {
        p: Prompt.cat(
          `${NS.An(a)} ${a}" by ${b}" picture is enlarged to ${a * k}" by ${b * k}". Its ${what} is multiplied by`
        ),
        a: Answer.num(v),
        params: { a, b, k, what },
        steps: [
          `Every length is multiplied by ${k}.`,
          what === 'area'
            ? `Area grows by the square: ${k}² = ${highlight(v)}`
            : `Perimeter is a length: ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- special right triangles ---------- */
  // e.g. A 30°–60°–90° triangle has a longer leg of 2√3. The sum of the lengths of the other two …
  defineGenerator({
    id: 'specialTri',
    trick: 'rightTri',
    col: { ms: 3, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['t45', 't45x', 't30', 't30ft']);
      if (kd === 't45') {
        const a = rng.int(2, 12);
        const h2 = 2 * a * a;
        return {
          p: Prompt.cat(
            `The hypotenuse of a 45°–45°–90° triangle is `,
            Prompt.sqrt(h2),
            `. The sum of the lengths of the legs is`
          ),
          a: Answer.num(2 * a),
          params: { kd, h2 },
          steps: [`Legs are hypotenuse ÷ √2: √${h2} ÷ √2 = √${h2 / 2} = ${a}.`, `${a} + ${a} = ${highlight(2 * a)}`],
        };
      }
      if (kd === 't45x') {
        const a = rng.int(2, 9);
        const h2 = 2 * a * a;
        return {
          p: Prompt.cat(`An isosceles right triangle has sides x, x and `, Prompt.sqrt(h2), `. x =`),
          a: Answer.num(a),
          params: { kd, h2 },
          steps: [`x² + x² = ${h2}, so x² = ${h2 / 2}.`, `x = ${highlight(a)}`],
        };
      }
      if (kd === 't30') {
        const s = rng.int(2, 12);
        return {
          p: Prompt.cat(
            `A 30°–60°–90° triangle has a longer leg of `,
            Prompt.L(`${s}\\sqrt{3}`),
            `. The sum of the lengths of the other two sides is`
          ),
          a: Answer.num(3 * s),
          params: { kd, s },
          steps: [
            `The longer leg is √3 times the short leg, so the short leg is ${s}. The hypotenuse is twice that, ${2 * s}.`,
            `${s} + ${2 * s} = ${highlight(3 * s)}`,
          ],
        };
      }
      const ft = rng.int(1, 3),
        inch = rng.int(1, 11);
      const s = ft * 12 + inch;
      return {
        p: Prompt.cat(`The shortest side of a 30°–60°–90° triangle is ${ft}' ${inch}". The longest side is`),
        suffix: 'inches',
        a: Answer.num(2 * s),
        params: { kd, s },
        steps: [
          `${ft}' ${inch}" = ${s} inches. The hypotenuse is twice the short side.`,
          `2 × ${s} = ${highlight(2 * s)} inches`,
        ],
      };
    },
  });
})();

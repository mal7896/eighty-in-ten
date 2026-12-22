/* ===== generators/measurement-and-counting.js: measurement, memorization, sets, counting, probability ===== */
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

  /* ---------- unit conversions ---------- */
  // [from, to, factor as Q (1 from = f to), plural labels, level]
  const CONV = [
    ['miles', 'feet', frac(5280)],
    ['miles', 'yards', frac(1760)],
    ['yards', 'inches', frac(36)],
    ['feet', 'inches', frac(12)],
    ['yards', 'feet', frac(3)],
    ['gallons', 'quarts', frac(4)],
    ['gallons', 'pints', frac(8)],
    ['gallons', 'cups', frac(16)],
    ['quarts', 'pints', frac(2)],
    ['quarts', 'cups', frac(4)],
    ['pints', 'cups', frac(2)],
    ['cups', 'fluid ounces', frac(8)],
    ['quarts', 'fluid ounces', frac(32)],
    ['gallons', 'fluid ounces', frac(128)],
    ['pounds', 'ounces', frac(16)],
    ['tons', 'pounds', frac(2000)],
    ['hours', 'minutes', frac(60)],
    ['days', 'hours', frac(24)],
    ['weeks', 'days', frac(7)],
    ['minutes', 'seconds', frac(60)],
    ['square feet', 'square inches', frac(144)],
    ['square yards', 'square feet', frac(9)],
    ['cubic yards', 'cubic feet', frac(27)],
    ['cubic feet', 'cubic inches', frac(1728)],
    ['gallons', 'cubic inches', frac(231)],
    ['inches', 'centimeters', frac(254, 100)],
    ['meters', 'centimeters', frac(100)],
    ['kilometers', 'meters', frac(1000)],
    ['liters', 'milliliters', frac(1000)],
    ['kilograms', 'grams', frac(1000)],
  ];
  // Unit conversions. e.g. 6 cups = ______ fluid ounces
  defineGenerator({
    id: 'units',
    trick: 'units',
    col: { ms: 2, hs: 1 },
    gen(rng, level) {
      const [from, to, f] = rng.pick(CONV);
      const one =
        from === 'feet'
          ? 'foot'
          : from === 'square feet'
            ? 'square foot'
            : from === 'cubic feet'
              ? 'cubic foot'
              : from.replace(/s$/, '');
      const flip = rng.chance(0.35) && !['inches'].includes(from);
      if (!flip) {
        const n =
          from === 'miles' || from === 'tons'
            ? rng.pick([
                frac(1, 4),
                frac(1, 2),
                frac(3, 4),
                frac(1, 8),
                frac(3, 8),
                frac(2),
                frac(3),
                frac(1, 3),
                frac(2, 3),
              ])
            : from === 'inches'
              ? frac(rng.pick([5, 10, 20, 50, 100, 12, 36]))
              : frac(rng.int(2, from.includes('cubic') ? 5 : 15));
        const v = n.mul(f);
        return {
          p: Prompt.cat(Prompt.Qf(n), ` ${n.cmp(1) === 0 ? one : from} =`),
          suffix: to,
          a: Answer.num(v),
          params: { from, to, n: n.toFracStr(), dir: 'fwd' },
          steps: [
            `1 ${one} = ${Prompt.Qf(f).h.includes('fr') ? Prompt.dec(f).h : formatNum(f.n.toString())} ${to}.`,
            `${Prompt.Qf(n).h} × ${Prompt.Qf(f).h.includes('fr') ? Prompt.dec(f).h : formatNum(f.n.toString())} = ${highlight(Prompt.Qf(v).h)}`,
          ],
        };
      }
      const k = rng.pick([frac(1, 2), frac(1, 4), frac(3, 4), frac(2), frac(3), frac(5), frac(3, 2)]);
      const n = f.mul(k);
      if (!n.isInt()) return this.gen(rng, level);
      return {
        p: Prompt.cat(
          Prompt.n(n.n.toString()),
          ` ${n.cmp(1) === 0 ? { feet: 'foot', inches: 'inch', 'square feet': 'square foot', 'square inches': 'square inch', 'cubic feet': 'cubic foot', 'cubic inches': 'cubic inch' }[to] || to.replace(/s$/, '') : to} =`
        ),
        suffix: from,
        a: Answer.num(k),
        params: { from, to, n: n.toFracStr(), dir: 'back' },
        steps: [
          `1 ${one} = ${formatNum(f.n.toString())} ${to}.`,
          `${formatNum(n.n.toString())} ÷ ${formatNum(f.n.toString())} = ${highlight(Prompt.Qf(k).h)}`,
        ],
      };
    },
  });

  /* ---------- Roman numerals ---------- */
  const toRoman = n => {
    const v = [
      [1000, 'M'],
      [900, 'CM'],
      [500, 'D'],
      [400, 'CD'],
      [100, 'C'],
      [90, 'XC'],
      [50, 'L'],
      [40, 'XL'],
      [10, 'X'],
      [9, 'IX'],
      [5, 'V'],
      [4, 'IV'],
      [1, 'I'],
    ];
    let s = '';
    for (const [a, b] of v)
      while (n >= a) {
        s += b;
        n -= a;
      }
    return s;
  };
  NS.toRoman = toRoman;
  // n split into thousands, hundreds, tens and ones, for Roman numeral steps
  const romanParts = n => {
    const out = [];
    const th = Math.floor(n / 1000) * 1000,
      hu = Math.floor((n % 1000) / 100) * 100,
      te = Math.floor((n % 100) / 10) * 10,
      on = n % 10;
    [th, hu, te, on].forEach(x => {
      if (x) out.push(`${x} = ${toRoman(x)}`);
    });
    return out.join(', ');
  };
  // Roman numerals. e.g. DLXVII = ______ (Arabic numeral)
  defineGenerator({
    id: 'roman',
    trick: 'roman',
    col: { ms: 1, hs: 1 },
    gen(rng) {
      const kd = rng.pick(['toArabic', 'toArabic', 'arith']);
      if (kd === 'toArabic') {
        let n;
        do {
          n = rng.int(40, 3999);
        } while (toRoman(n).length < 5);
        const s = toRoman(n);
        return {
          p: Prompt.cat(`${s} =`),
          suffix: '(Arabic numeral)',
          a: Answer.num(n),
          params: { s },
          steps: [`Split into place values: ${romanParts(n)}.`, `Total: ${highlight(n)}`],
        };
      }
      const x = rng.int(500, 2500),
        y = rng.int(40, 900);
      const plus = rng.chance(0.5);
      const v = plus ? x + y : x - y;
      return {
        p: Prompt.cat(`${toRoman(x)} ${plus ? '+' : '−'} ${toRoman(y)} =`),
        suffix: '(Arabic numeral)',
        a: Answer.num(v),
        params: { x, y, plus },
        steps: [`${toRoman(x)} = ${x}, ${toRoman(y)} = ${y}.`, `${x} ${plus ? '+' : '−'} ${y} = ${highlight(v)}`],
      };
    },
  });

  /* ---------- temperature and speed ---------- */
  // e.g. 15 miles per hour = ______ feet per second
  defineGenerator({
    id: 'tempSpeed',
    trick: 'tempSpeed',
    col: { ms: 2, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['c2f', 'f2c', 'mph', 'fps']);
      if (kd === 'c2f') {
        const c = 5 * rng.int(-8, 20);
        const f = (c * 9) / 5 + 32;
        return {
          p: Prompt.cat(`${c}°C =`),
          suffix: '°F',
          a: Answer.num(f),
          params: { c },
          steps: [
            `F = 9/5 C + 32. Double ${c} and take off a tenth: ${2 * c} − ${c / 5} = ${(9 * c) / 5}.`,
            `${(9 * c) / 5} + 32 = ${highlight(f)}`,
          ],
        };
      }
      if (kd === 'f2c') {
        const f = 32 + 9 * rng.int(-8, 20);
        const c = ((f - 32) * 5) / 9;
        return {
          p: Prompt.cat(`${f}°F =`),
          suffix: '°C',
          a: Answer.num(c),
          params: { f },
          steps: [`C = 5/9 (F − 32) = 5/9 × ${f - 32}.`, `= ${highlight(c)}`],
        };
      }
      if (kd === 'mph') {
        const m = 15 * rng.int(1, 6);
        const v = (m * 22) / 15;
        return {
          p: Prompt.cat(`${m} miles per hour =`),
          suffix: 'feet per second',
          a: Answer.num(v),
          params: { m },
          steps: [`15 mph = 22 ft/s.`, `${m} mph = ${m / 15} × 22 = ${highlight(v)} ft/s`],
        };
      }
      const ft = 22 * rng.int(1, 6);
      const v = (ft * 15) / 22;
      return {
        p: Prompt.cat(`${ft} feet per second =`),
        suffix: 'miles per hour',
        a: Answer.num(v),
        params: { ft },
        steps: [`22 ft/s = 15 mph.`, `${ft} ft/s = ${ft / 22} × 15 = ${highlight(v)} mph`],
      };
    },
  });

  /* ---------- powers & roots to memorize ---------- */
  // e.g. ∛216 = ______
  defineGenerator({
    id: 'powers',
    trick: 'powers',
    col: { ms: 1, hs: 1 },
    eval: true,
    gen(rng, level) {
      const kd = rng.pick(
        level === 'ms' ? ['sq', 'sq', 'sqrt', 'cube', 'p2'] : ['sq', 'sqrt', 'cube', 'cbrt', 'p2', 'p3']
      );
      if (kd === 'sq') {
        const n = rng.int(11, level === 'ms' ? 30 : 50);
        return {
          p: Prompt.cat(Prompt.pow(n, 2), ' ='),
          a: Answer.num(n * n),
          params: { kd, n },
          steps: [
            `Memorize squares through ${level === 'ms' ? 30 : 50}. If you blank: ${n < 50 && n > 40 ? `(50 − ${50 - n})² = (25 − ${50 - n}) | ${(50 - n) ** 2}` : `round to a friendly number and adjust`}.`,
            `${n}² = ${highlight(n * n)}`,
          ],
        };
      }
      if (kd === 'sqrt') {
        const n = rng.int(11, level === 'ms' ? 30 : 60);
        return {
          p: Prompt.cat(Prompt.sqrt(n * n), ' ='),
          a: Answer.num(n),
          params: { kd, n },
          steps: [
            `Last digit ${String(n * n).slice(-1)} means the root ends in ${[0, 1, 9, 4, 6, 5].includes(n % 10) ? n % 10 : ''}${n % 10 !== (10 - (n % 10)) % 10 ? ` or ${(10 - (n % 10)) % 10}` : ''}; size tells which.`,
            `√${n * n} = ${highlight(n)}`,
          ],
        };
      }
      if (kd === 'cube') {
        const n = rng.int(4, level === 'ms' ? 12 : 20);
        return {
          p: Prompt.cat(Prompt.pow(n, 3), ' ='),
          a: Answer.num(n ** 3),
          params: { kd, n },
          steps: [`Memorize cubes through ${level === 'ms' ? 12 : 20}.`, `${n}³ = ${highlight(formatNum(n ** 3))}`],
        };
      }
      if (kd === 'cbrt') {
        const n = rng.int(4, 20) * rng.pick([1, 1, -1]);
        return {
          p: Prompt.cat(Prompt.cbrt(n ** 3), ' ='),
          a: Answer.num(n),
          params: { kd, n },
          steps: [
            `Cube roots of perfect cubes: the last digit of the cube tells you the last digit of the root.`,
            `∛${n ** 3} = ${highlight(n)}`,
          ],
        };
      }
      if (kd === 'p2') {
        const e = rng.int(6, level === 'ms' ? 10 : 14);
        return {
          p: Prompt.cat(Prompt.pow(2, e), ' ='),
          a: Answer.num(2 ** e),
          params: { kd, e },
          steps: [`2¹⁰ = 1024 is the anchor.`, `2^${e} = ${highlight(formatNum(2 ** e))}`],
        };
      }
      const [b, e] = rng.pick([
        [3, 5],
        [3, 6],
        [3, 7],
        [5, 4],
        [5, 5],
        [6, 4],
        [7, 4],
        [4, 5],
        [4, 6],
      ]);
      return {
        p: Prompt.cat(Prompt.pow(b, e), ' ='),
        a: Answer.num(b ** e),
        params: { kd, b, e },
        steps: [
          `Build it up: ${Array.from({ length: e }, (_, i) => b ** (i + 1)).join(', ')}.`,
          `${b}^${e} = ${highlight(formatNum(b ** e))}`,
        ],
      };
    },
  });

  /* ---------- sets ---------- */
  // e.g. How many subsets does {M, A, T, H, S, U, P} have? ______
  defineGenerator({
    id: 'sets',
    trick: 'sets',
    col: { ms: 3, hs: 2 },
    gen(rng) {
      const kd = rng.pick(['subsets', 'proper', 'venn', 'union']);
      if (kd === 'subsets' || kd === 'proper') {
        const n = rng.int(3, 7);
        const letters = 'MATHSUPER'.slice(0, n).split('').join(', ');
        const v = 2 ** n - (kd === 'proper' ? 1 : 0);
        return {
          p: Prompt.cat(`How many ${kd === 'proper' ? 'proper ' : ''}subsets does {${letters}} have?`),
          a: Answer.num(v),
          params: { n, kd },
          steps: [
            `A set with ${n} elements has 2^${n} = ${2 ** n} subsets${kd === 'proper' ? '; proper subsets leave out the set itself' : ''}.`,
            `Answer: ${highlight(v)}`,
          ],
        };
      }
      if (kd === 'venn') {
        const T = rng.int(25, 40),
          a = rng.int(10, 20),
          b = rng.int(8, 18),
          both = rng.int(3, Math.min(a, b) - 1);
        const neither = T - (a + b - both);
        if (neither < 0) return this.gen(rng);
        return {
          p: Prompt.cat(
            `In a class of ${T}, ${a} play soccer, ${b} play tennis, and ${both} play both. How many play neither?`
          ),
          a: Answer.num(neither),
          params: { T, a, b, both },
          steps: [
            `At least one: ${a} + ${b} − ${both} = ${a + b - both}.`,
            `Neither: ${T} − ${a + b - both} = ${highlight(neither)}`,
          ],
        };
      }
      const n1 = rng.int(4, 9),
        n2 = rng.int(3, 8),
        k = rng.int(1, Math.min(n1, n2) - 1);
      const v = n1 + n2 - k;
      return {
        p: Prompt.cat(`Set A has ${n1} elements, set B has ${n2}, and A ∩ B has ${k}. How many elements are in A ∪ B?`),
        a: Answer.num(v),
        params: { n1, n2, k },
        steps: [`|A ∪ B| = |A| + |B| − |A ∩ B|.`, `${n1} + ${n2} − ${k} = ${highlight(v)}`],
      };
    },
  });

  /* ---------- permutations, combinations, factorials ---------- */
  // e.g. ₆P₂ = ______
  defineGenerator({
    id: 'counting',
    trick: 'counting',
    col: { ms: 3, hs: 3 },
    gen(rng, level) {
      const kd = rng.pick(['C', 'P', 'factdiv', 'word']);
      if (kd === 'C') {
        const n = rng.int(5, level === 'ms' ? 10 : 14),
          k = rng.int(2, 4);
        return {
          p: Prompt.L(`{}_{${n}}C_{${k}} =`),
          a: Answer.num(Maths.C(n, k)),
          params: { kd, n, k },
          steps: [
            `Multiply ${k} numbers counting down from ${n}, then divide by ${k}!.`,
            `${Array.from({ length: k }, (_, i) => n - i).join(' × ')} ÷ ${Maths.fact(k)} = ${highlight(Maths.C(n, k))}`,
          ],
        };
      }
      if (kd === 'P') {
        const n = rng.int(5, 10),
          k = rng.int(2, 3);
        return {
          p: Prompt.L(`{}_{${n}}P_{${k}} =`),
          a: Answer.num(Maths.P(n, k)),
          params: { kd, n, k },
          steps: [
            `Multiply ${k} numbers counting down from ${n}.`,
            `${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = ${highlight(Maths.P(n, k))}`,
          ],
        };
      }
      if (kd === 'factdiv') {
        const a = rng.int(6, 12),
          b = a - rng.int(2, 3);
        const v = Maths.fact(a) / Maths.fact(b);
        return {
          p: Prompt.cat(Prompt.frac(`${a}!`, `${b}!`), ' ='),
          a: Answer.num(v),
          params: { kd, a, b },
          steps: [
            `Cancel ${b}! from both: ${Array.from({ length: a - b }, (_, i) => a - i).join(' × ')}.`,
            `= ${highlight(formatNum(v))}`,
          ],
        };
      }
      const w = rng.pick([
        'BOOK',
        'LEVEL',
        'APPLE',
        'TEXAS',
        'BANANA',
        'COOKIE',
        'STATS',
        'RADAR',
        'SENSE',
        'NUMBER',
        'LETTER',
        'GEESE',
        'PEPPER',
        'TOOTH',
      ]);
      const cnt = {};
      for (const ch of w) cnt[ch] = (cnt[ch] || 0) + 1;
      const reps = Object.entries(cnt).filter(([, c]) => c > 1);
      const v = reps.reduce((acc, [, c]) => acc / Maths.fact(c), Maths.fact(w.length));
      return {
        p: Prompt.cat(
          `How many distinct ${w.length}-letter arrangements can be made from the letters of the word ${w}?`
        ),
        a: Answer.num(v),
        params: { kd, w },
        steps: [
          `${w.length}! = ${Maths.fact(w.length)}${reps.length ? `, divided by ${reps.map(([ch, c]) => `${c}! for the ${ch}s`).join(' and ')}` : ''}.`,
          `= ${highlight(v)}`,
        ],
      };
    },
  });

  /* ---------- probability & odds ---------- */
  // e.g. Two fair dice are rolled. The probability their sum is 3 is ______
  defineGenerator({
    id: 'prob',
    trick: 'probability',
    col: { ms: 4, hs: 3 },
    gen(rng) {
      const kd = rng.pick(['dice', 'coins', 'marbles', 'odds']);
      if (kd === 'dice') {
        const s = rng.int(2, 12);
        const ways = 6 - Math.abs(7 - s);
        const v = frac(ways, 36);
        return {
          p: Prompt.cat(`Two fair dice are rolled. The probability their sum is ${s} is`),
          a: Answer.num(v),
          params: { s },
          steps: [`Ways to make ${s}: ${ways} out of 36.`, `${ways}/36 = ${highlight(Prompt.Qi(v).h)}`],
        };
      }
      if (kd === 'coins') {
        const n = rng.int(3, 6),
          k = rng.int(1, n - 1);
        const v = frac(Maths.C(n, k), 2 ** n);
        return {
          p: Prompt.cat(`A fair coin is tossed ${n} times. The probability of exactly ${k} heads is`),
          a: Answer.num(v),
          params: { n, k },
          steps: [
            `${NS.m(`\\binom{${n}}{${k}} = ${Maths.C(n, k)}`)} ways out of ${NS.m(`2^{${n}} = ${2 ** n}`)}.`,
            `${Maths.C(n, k)}/${2 ** n} = ${highlight(Prompt.Qi(v).h)}`,
          ],
        };
      }
      const red = rng.int(2, 9),
        blue = rng.int(2, 9),
        green = rng.int(1, 6);
      const T = red + blue + green;
      if (kd === 'marbles') {
        const v = frac(red * (red - 1), T * (T - 1));
        return {
          p: Prompt.cat(
            `A bag has ${red} red, ${blue} blue, and ${green} green marbles. Two are drawn without replacement. The probability both are red is`
          ),
          a: Answer.num(v),
          params: { red, blue, green },
          steps: [`${red}/${T} × ${red - 1}/${T - 1}.`, `= ${highlight(Prompt.Qi(v).h)}`],
        };
      }
      const g = Maths.gcd(red, T - red);
      const o1 = red / g,
        o2 = (T - red) / g;
      return {
        p: Prompt.cat(
          `A bag has ${red} red, ${blue} blue, and ${green} green marbles. The odds in favor of drawing a red marble are`
        ),
        a: Answer.text(`${o1}:${o2}`, 'ratio', [`${o1}/${o2}`]),
        params: { red, blue, green },
        steps: [
          `Odds in favor = favorable : unfavorable = ${red} : ${T - red}.`,
          `Reduced: ${highlight(`${o1} : ${o2}`)}`,
        ],
      };
    },
  });
})();

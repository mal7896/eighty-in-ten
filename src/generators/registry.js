/* ===== generators/registry.js: how a problem type is defined =====
   Every problem type ("generator") is registered with defineGenerator({...}) (NS.G). A generator is:
     id       unique name (saved with each missed problem, and used by the checks in test/verify*.js)
     trick    the lesson it belongs to (a key of NS.TRICKS in tricks.js)
     col      { ms, hs }: where it appears on a test for each level, 1 = problems 1–20 … 4 = 61–80;
              0 or missing means that level never sees it
     w        how often it's picked for a test, a number or { ms, hs }
     gen(rng, level, difficulty)
              makes one problem using the seeded random generator rng (so a seed always gives the same
              problem), for level 'ms' or 'hs'. difficulty is 0 Warm-up … 3 Super-hard; most generators use
              it to widen their number ranges. Returns { p: prompt, a: answer spec, params, steps, suffix?, pre? }:
                p       the prompt, built with Prompt (core.js)
                a       the answer, from Answer.num(…) and friends (core.js)
                params  everything needed to check the answer another way: test/verify*.js recomputes every
                        answer from params by a different method
                steps   the shortcut, shown after the answer; the answer in the last step is wrapped in highlight()
                suffix / pre   text after or before the answer blank (cm², $)
   This file also holds helpers every generator file uses. */
// every registered problem type, in registration order (tests pick from it by weight, so order matters)
NS.GENS = [];
// hyphen-minus to a real minus sign (−) in step text, where it means "negative" or "minus"
NS.fixMinus = s => String(s).replace(/(^|[\s(=:,×+·\/≈\[|])-(?=[\d.(i]|x\b)/g, '$1−');
// Registers a problem type. Wraps its gen() so every problem's steps use real minus signs and money answers
// end in dollars and cents.
NS.G = function (def) {
  const raw = def.gen;
  def.gen = function (rng, level, difficulty) {
    const o = raw.call(this, rng, level, difficulty);
    o.steps = o.steps.map(NS.fixMinus);
    // money answers end in dollars and cents in the steps too (33.60, not 33 3/5), as the key writes them
    if (o.a && o.a.form === 'money' && o.steps.length) {
      const k = o.steps.length - 1;
      const i = o.steps[k].lastIndexOf('<mark>');
      if (i >= 0)
        o.steps[k] =
          o.steps[k].slice(0, i) +
          `<mark>${NS.money(o.a.v)}</mark>` +
          o.steps[k].slice(o.steps[k].indexOf('</mark>', i) + 7);
    }
    return o;
  };
  NS.GENS.push(def);
};
// the same building blocks as in every generator file (see algebra.js), for multiplication.js
const { H: Prompt, M: Maths, ans: Answer, q: frac, Q: Frac } = NS;
// highlight: marks the answer in a step
NS.hl = x => `<mark>${x}</mark>`;
// formatNum: 12345 → 12,345 and −5 with a real minus sign
NS.fmtn = x => Maths.fmt(x).replace(/^-/, '−');

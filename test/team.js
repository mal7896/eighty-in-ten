// Result codes: round trips (marks, name, score), typo detection, and codes that must be refused.
const NS = require('./load')({ TextEncoder, TextDecoder, btoa, atob, Uint8Array });
let fails = 0;
const check = (c, m) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const r = new NS.Rng(7);
for (let k = 0; k < 400; k++) {
  const full = k % 3 !== 0;
  const code = NS.testCode(
    k % 2 ? 'hs' : 'ms',
    full ? [1, 2, 3, 4] : [1 + (k % 4)],
    1000 + k,
    ['warmup', 'contest', 'hard', 'super'][k % 4]
  );
  const n = full ? 80 : 20,
    last = r.int(0, n);
  let marks = '';
  for (let i = 0; i < n; i++) marks += i >= last ? '-' : r.pick(['o', 'o', 'o', 'x', 's']);
  const name = ['', 'Ana María', 'Lee', 'Đức Anh', 'O’Brien-Smith', '王小明'][k % 6];
  const c = NS.resultCode(code, marks, name);
  const b = NS.readResultCode(c);
  check(b && b.marks === marks && b.name === name && b.code === code, `round trip ${c}`);
  const right = [...marks].filter(x => x === 'o').length,
    off = [...marks].filter(x => x === 'x' || x === 's').length;
  check(b && b.score === 5 * right - 4 * off, `score ${c}`);
  check(b && b.last === marks.replace(/-+$/, '').length, `last attempted ${c}`);
  // every single-character slip in the marks is caught
  const s = c.indexOf('.', 6) + 1,
    e = c.indexOf('.', s) < 0 ? c.length : c.indexOf('.', s);
  const i = s + (k % (e - s)),
    ch = A[(A.indexOf(c[i]) + 1 + (k % 63)) % 64];
  check(!NS.readResultCode(c.slice(0, i) + ch + c.slice(i + 1)), `typo caught ${c}`);
}
for (const bad of ['', 'junk', 'EITR1.HF-ZRJD-X.', 'EITR1.ZZ-ZZZZ.AAAAAAAA', 'EITR1.HF-ZRJD-X.AAAA'])
  check(!NS.readResultCode(bad), `refused ${bad}`);
console.log('Result codes:', fails ? `${fails} failures` : 'OK');
process.exit(fails ? 1 : 0);

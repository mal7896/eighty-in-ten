// Goal plan: the score math, the student's own best blocks, the points ranking, and the saved fields.
const NS = require('./load')({});
let fails = 0;
const check = (c, m) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
const blank = () => ({
  v: 1,
  level: 'hs',
  settings: {},
  levels: { ms: { tricks: {}, tests: [], days: {}, misses: [] }, hs: { tricks: {}, tests: [], days: {}, misses: [] } },
});
NS.store.data = NS.cleanProgress(blank());
check(NS.goalPlan('hs', 250) === null, 'no full tests, no plan');
// three full tests on real codes: reach 40, 50, 60, with a few wrong answers and block times
const code = k => NS.testCode('hs', [1, 2, 3, 4], 1000 + k, 'contest');
const mk = (k, last, wrongEvery) => {
  let m = '';
  let c = 0,
    w = 0;
  for (let i = 0; i < 80; i++) {
    if (i >= last) {
      m += '-';
      continue;
    }
    const bad = i % wrongEvery === 3;
    m += bad ? 'x' : 'o';
    bad ? w++ : c++;
  }
  return {
    t: k,
    kind: 'full',
    col: 1,
    code: code(k),
    score: 5 * c - 4 * w,
    correct: c,
    wrong: w,
    skipped: 0,
    last,
    m,
    bt: [
      [120, 20],
      [180, 20],
      [last > 40 ? 150 : 0, Math.max(0, Math.min(20, last - 40))],
      [0, 0],
    ],
  };
};
const d = blank();
d.levels.hs.tests = [mk(1, 40, 10), mk(2, 50, 10), mk(3, 60, 10)];
d.levels.hs.goal = 250;
NS.store.data = NS.cleanProgress(d);
check(
  NS.store.data.levels.hs.goal === 250 &&
    NS.store.data.levels.hs.tests[0].m.length === 80 &&
    NS.store.data.levels.hs.tests[2].bt.length === 4,
  'progress cleaning keeps goal, marks and block times'
);
const P = NS.goalPlan('hs', 250);
check(Math.abs(P.reach - 50) < 1e-9 && Math.abs(P.acc - 0.9) < 1e-9, `reach and accuracy ${P.reach} ${P.acc}`);
check(P.needReach === Math.ceil(250 / (9 * 0.9 - 4)), 'reach needed at current accuracy');
check(Math.abs(P.needAcc - (250 / 50 + 4) / 9) < 1e-9, 'accuracy needed at current reach');
check(
  P.options.every(o => o.reach * (9 * o.a - 4) >= 250 && (o.reach - 1) * (9 * o.a - 4) < 250),
  'each option is the least reach for its accuracy'
);
check(
  Math.abs(P.best[0] - 6) < 1e-9 && Math.abs(P.best[1] - 9) < 1e-9 && Math.abs(P.best[2] - 7.5) < 1e-9,
  `best blocks ${P.best}`
);
check(
  P.paceReach === 80 || P.paceReach === Math.min(80, 20 + 20 + Math.floor((600 - 120 - 180) / 7.5)),
  `pace reach ${P.paceReach}`
);
check(P.list.length && P.list.every((x, i, a) => !i || a[i - 1].pts >= x.pts), 'points list sorted');
check(P.list[0].pts > 0, 'top trick has points');
// bad saved fields are dropped
const bad = blank();
bad.levels.hs.goal = 999;
bad.levels.hs.tests = [{ ...mk(4, 30, 10), m: 'zz', bt: 'no' }];
const c2 = NS.cleanProgress(bad);
check(
  !('goal' in c2.levels.hs) && !c2.levels.hs.tests[0].m && !c2.levels.hs.tests[0].bt,
  'bad goal and fields dropped'
);
console.log('Goal checks:', fails ? `${fails} failures` : 'OK');
process.exit(fails ? 1 : 0);

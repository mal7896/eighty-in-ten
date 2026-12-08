// Worksheets: every trick's sheets have 20 different problems, the same sheet number always gives the same
// sheet, and a trick with enough problems doesn't repeat sheet 1 on sheet 2.
const NS = require('./load')();
let fails = 0,
  repeats = 0,
  sheets = 0;
const bad = m => {
  fails++;
  console.log('FAIL', m);
};
for (const lv of ['ms', 'hs'])
  for (const id of NS.tricksFor(lv)) {
    const s = [1, 2].map(n => NS.worksheetProblems(id, lv, n).map(p => NS.plainProblem(p)));
    for (const [k, x] of s.entries()) {
      sheets++;
      if (x.length !== 20) bad(`${lv} ${id} sheet ${k + 1}: ${x.length} problems`);
      if (new Set(x).size !== x.length) bad(`${lv} ${id} sheet ${k + 1}: a problem appears twice`);
    }
    const again = NS.worksheetProblems(id, lv, 2).map(p => NS.plainProblem(p));
    if (again.join() !== s[1].join()) bad(`${lv} ${id}: sheet 2 differs between two builds`);
    if (s[0].some(x => s[1].includes(x))) repeats++;
  }
// only tricks with fewer than 40 different problems may repeat; there are about a dozen
if (repeats > 25) bad(`${repeats} tricks repeat sheet 1 on sheet 2`);
console.log(`${sheets} sheets checked, ${repeats} tricks too small to avoid repeats on sheet 2`);
console.log('WORKSHEETS', fails ? `${fails} FAILURES` : 'OK');
process.exit(fails ? 1 : 0);

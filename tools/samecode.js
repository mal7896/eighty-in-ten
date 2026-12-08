// Checks that a cleanup changed only comments and formatting, not what the code does.
// Every JavaScript and CSS file is minified now and as of a git commit (default HEAD) and the two must match;
// Python files must parse to the same syntax tree. Run from the repository:
//   node tools/samecode.js [commit]
// Needs the dev libraries: cd vendor && npm install
const { execFileSync } = require('child_process');
const fs = require('fs'),
  path = require('path');
const esbuild = require('../vendor/node_modules/esbuild');

const root = path.join(__dirname, '..');
const ref = process.argv[2] || 'HEAD';
const files = execFileSync('git', ['ls-files', 'src', 'tools', 'test', 'build.py'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter(f => /\.(js|css|py)$/.test(f));

const old = f => {
  try {
    return execFileSync('git', ['show', `${ref}:${f}`], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (e) {
    return null; // a new file: nothing to compare with
  }
};
const minify = (code, ext) => esbuild.transformSync(code, { loader: ext, minify: true, legalComments: 'none' }).code;
const pyTree = code =>
  execFileSync('python3', ['-c', 'import ast, sys; print(ast.dump(ast.parse(sys.stdin.read())))'], {
    input: code,
    encoding: 'utf8',
  });

let changed = 0,
  compared = 0;
for (const f of files) {
  const before = old(f);
  if (before === null) continue;
  const now = fs.readFileSync(path.join(root, f), 'utf8');
  const ext = path.extname(f).slice(1);
  const a = ext === 'py' ? pyTree(before) : minify(before, ext);
  const b = ext === 'py' ? pyTree(now) : minify(now, ext);
  compared++;
  if (a !== b) {
    changed++;
    let i = 0;
    while (a[i] === b[i]) i++;
    console.log(
      `CODE CHANGED  ${f}\n  was: …${a.slice(Math.max(0, i - 60), i + 60)}…\n  now: …${b.slice(Math.max(0, i - 60), i + 60)}…`
    );
  }
}
console.log(
  `${compared} files compared with ${ref}: ${changed ? `${changed} with code changes` : 'only comments and formatting differ'}.`
);
process.exit(changed ? 1 : 0);

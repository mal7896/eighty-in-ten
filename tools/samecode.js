// Proves a cleanup didn't change what the code does. Compares the working tree with a git commit (default HEAD):
//
//   page scripts   Every file in src/files.json, joined in load order as build.py joins them, with comments and
//                  spacing removed and every local variable renamed by its position (_$0, _$1 …). The two must
//                  match exactly, so comments, formatting, splitting or merging files, and renaming local
//                  variables are allowed; any other change shows up, with the first place it differs.
//   stylesheets    Joined in cascade order and minified; must match exactly.
//   tools, tests   Each JavaScript file minified, each Python file parsed, and compared one to one.
//
// Run from the repository:  node tools/samecode.js [commit]
// Needs the dev libraries:  cd vendor && npm install
const { execFileSync } = require('child_process');
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const lib = name => require(path.join(__dirname, '..', 'vendor', 'node_modules', name));
const esbuild = lib('esbuild'),
  espree = lib('espree'),
  eslintScope = lib('eslint-scope');

const root = path.join(__dirname, '..');
const ref = process.argv[2] || 'HEAD';

// the commit's files, unpacked into a temporary folder
const old = fs.mkdtempSync(path.join(os.tmpdir(), 'samecode-'));
execFileSync('sh', ['-c', `git archive ${ref} src tools test build.py | tar -x -C "${old}"`], { cwd: root });

// The page's scripts and styles as build.py joins them. Older commits listed the scripts in build.py and had
// one style.css; newer ones list everything in src/files.json.
function pageSources(dir) {
  const read = f => fs.readFileSync(path.join(dir, 'src', f), 'utf8');
  if (fs.existsSync(path.join(dir, 'src', 'files.json'))) {
    const files = JSON.parse(read('files.json'));
    return {
      js: files.scripts.map(read).join('\n') + '\n(function () {\n' + files.app.map(read).join('\n') + '\n})();\n',
      css: files.styles.map(read).join('\n'),
    };
  }
  const order = JSON.parse(
    fs
      .readFileSync(path.join(dir, 'build.py'), 'utf8')
      .match(/^order = (\[.*\])/m)[1]
      .replace(/'/g, '"')
  );
  return { js: order.map(read).join('\n'), css: read('style.css') };
}

// Renames every local variable (anything not global) to _$<n>, numbered in the order scopes and declarations
// appear, using eslint-scope so each reference follows its own variable. Two programs that differ only in local
// names come out identical.
function canonical(js) {
  const strip = code => esbuild.transformSync(code, { loader: 'js', minifyWhitespace: true }).code;
  const code = strip(js);
  const ast = espree.parse(code, { ecmaVersion: 2022, range: true });
  const scopes = eslintScope.analyze(ast, { ecmaVersion: 2022 }).scopes;
  const edits = [];
  let n = 0;
  for (const scope of scopes) {
    if (scope.type === 'global') continue;
    for (const v of scope.variables) {
      const name = '_$' + n++;
      for (const id of new Set([...v.identifiers, ...v.references.map(r => r.identifier)])) edits.push([id, name]);
    }
  }
  // a shorthand property ({ level }) keeps its key: { level: _$4 }
  const shorthand = new Set();
  (function walk(node) {
    if (!node || typeof node.type !== 'string') return;
    if (node.type === 'Property' && node.shorthand) {
      const v = node.value.type === 'AssignmentPattern' ? node.value.left : node.value;
      shorthand.add(v);
    }
    for (const k in node) {
      if (k === 'range') continue;
      const c = node[k];
      if (Array.isArray(c)) c.forEach(walk);
      else if (c && typeof c.type === 'string') walk(c);
    }
  })(ast);
  edits.sort((a, b) => b[0].range[0] - a[0].range[0]);
  let out = code;
  for (const [id, name] of edits) {
    const text = shorthand.has(id) ? `${id.name}: ${name}` : name;
    out = out.slice(0, id.range[0]) + text + out.slice(id.range[1]);
  }
  return strip(out);
}

const minify = (code, loader) =>
  esbuild.transformSync(code, { loader, minify: true, legalComments: 'none' }).code;
const pyTree = code =>
  execFileSync('python3', ['-c', 'import ast, sys; print(ast.dump(ast.parse(sys.stdin.read())))'], {
    input: code,
    encoding: 'utf8',
  });

let problems = 0;
function compare(label, a, b) {
  if (a === b) return console.log(`same      ${label}`);
  problems++;
  let i = 0;
  while (a[i] === b[i]) i++;
  console.log(
    `CHANGED   ${label}\n  was: …${a.slice(Math.max(0, i - 80), i + 80)}…\n  now: …${b.slice(Math.max(0, i - 80), i + 80)}…`
  );
}

const before = pageSources(old),
  now = pageSources(root);
compare('page scripts (all of src/, joined)', canonical(before.js), canonical(now.js));
compare('stylesheets (all of src/, joined)', minify(before.css, 'css'), minify(now.css, 'css'));

// tools and tests: file by file, where the file exists in both
const tracked = dir =>
  execFileSync('git', ['ls-files', dir], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter(f => /\.(js|py)$/.test(f));
for (const f of [...tracked('tools'), ...tracked('test'), 'build.py']) {
  const was = path.join(old, f),
    is = path.join(root, f);
  if (!fs.existsSync(was) || !fs.existsSync(is)) continue;
  const [a, b] = [was, is].map(p => fs.readFileSync(p, 'utf8'));
  if (f.endsWith('.py')) compare(f, pyTree(a), pyTree(b));
  else compare(f, minify(a, 'js'), minify(b, 'js'));
}
fs.rmSync(old, { recursive: true, force: true });
console.log(problems ? `\n${problems} changed.` : '\nOnly comments, formatting, file layout and local names differ.');
process.exit(problems ? 1 : 0);

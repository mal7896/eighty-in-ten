// Loads the app's non-page code (core, generators, lessons, engine, memorize) into a Node context, in the
// same order as the page, so tests and tools can call NS directly. Usage: const NS = require('./load')();
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
// the same list build.py uses (src/files.json); the app's own files are left out, since they need a page
const ORDER = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'files.json'), 'utf8')).scripts;
module.exports = function load(extra = {}) {
  const ctx = { ...extra, console, Math, BigInt, Number, String, Array, Object, Set, Map, JSON, Error, RegExp };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ORDER) {
    const p = path.join(__dirname, '..', 'src', f);
    if (!fs.existsSync(p)) continue;
    vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  }
  return ctx.NS;
};
module.exports.ORDER = ORDER;

# How Eighty in Ten is put together

Eighty in Ten is one HTML page with no server. Everything (making problems, grading, lessons, progress) runs in
the student's browser. `build.py` joins the files in `src/` into that page, shrinks the joined code with
esbuild (`src/` stays as written), and builds the GitHub Pages site around it.

```
src/
  files.json        every source file, in the order build.py joins them
  core.js           exact fractions, seeded random numbers, prompt markup, rendering, answer checking
  generators/       the problem types, one file per topic (registry.js explains how one is defined)
  tricks.js         the lesson library, topics and lesson order
  engine.js         difficulty, tests, test codes, scoring, worksheets, goals, saved progress
  memorize.js       Memorize: fact tables and flashcards
  app/              everything on screen, one file per screen (see the table below)
  styles/           the look, one file per area, in cascade order
  icons/ public/    site icons, and files that must sit at the site root
tools/              the static site: trick pages, practice-test page, sitemap, PDFs, offline service worker,
                    and samecode.js, which checks a cleanup changed nothing
test/               checks: generators against independent answers, rendering, progress, and browser runs
dist/               built pages for the claude.ai artifact and for local testing
docs/               the built GitHub Pages site (served as is)
vendor/             KaTeX, and the formatter, minifier and parser used to build and check the code
```

## Where to find things

| To see how… | Look in |
| --- | --- |
| a problem type is defined | `generators/registry.js` (the fields), then any file in `generators/`: each generator has an example problem in a comment above it |
| a problem of a given kind is made | search `generators/` for its example text or its `id`; `test/verify*.js` has the independent check for each id |
| a typed answer is graded | `NS.check` in `core.js` |
| fractions stay exact | `class Q` in `core.js` (`Frac` in the generator files) |
| difficulty works | `NS.makeProblem` and `NS.workScore` in `engine.js` |
| an 80-problem test is built | `NS.buildTest` in `engine.js` |
| a test code becomes a test | `NS.testCode` / `NS.readTestCode` in `engine.js` |
| progress is saved and cleaned | `NS.store` and `NS.cleanProgress` (with the saved format written above it) in `engine.js` |
| the screen changes when the address changes | `onHashChange` and `route` in `app/routing.js` |
| a button does what it does | its `data-act` name, defined in `Object.assign(ACT, { … })` in that screen's file in `app/` |
| Home | `app/home.js` |
| the Tricks list and lessons ("Try it", worked examples) | `app/lessons.js` |
| choosing a practice round | `app/practice-setup.js` |
| a practice round while it runs, Auto difficulty, the summary | `app/practice-round.js` |
| starred (estimation) problems: "% off", the chart | `app/estimates.js` |
| taking a test: the sheet, the clock, no erasing | `app/test-taking.js` |
| grading a test and the results page | `app/test-results.js` |
| the test menu and test codes | `app/test-menu.js` |
| team codes and the coach's results page | `app/team.js` (reading result codes: `NS.readResultCode` in `engine.js`) |
| printed tests, keys and worksheets | `app/print.js` (layout) and `styles/print-sheet.css` (measurements) |
| Memorize | `app/memorize.js` (screens) and `memorize.js` (the facts) |
| Progress, goal score, moving progress to another device | `app/progress.js` |
| Display and reading settings | `app/display.js` |
| the on-screen number pad | `app/keypad.js` |
| the offline copy and the iPhone tip | `app/install.js` and `tools/sw.js` |
| what runs when the page opens | `app/startup.js` |

## The global `NS`

`core.js` creates one global object, `NS`, and every other file adds to it. Each file in `generators/` and the
other library files wraps itself in `(function () { … })()`, so only what's put on `NS` is visible to the
others. Load order matters and is set in `src/files.json`: core, generators, lessons, engine, memorize, then
the app. The Node tests load the same files without the page (`test/load.js`), which is why only `app/`
touches the DOM.

## Problems

A problem type is a generator, registered with `defineGenerator({ id, trick, col, w, gen })` (the fields are
explained in `generators/registry.js`). `gen(rng, level, difficulty)` makes every random choice with the seeded
generator `rng`, so the same seed always gives the same problem. That's what makes test codes, team tests,
saved misses and printed keys work.

The generator files use the same short list of building blocks from `core.js`, under readable names: `Prompt`
builds prompts, `Answer` makes answer specs, `Frac` and `frac()` are exact fractions, `Maths` has integer
helpers, and `highlight()` marks the answer in a step.

A generated problem is `{ p, a, params, steps, suffix?, pre? }`:

- `p` is the prompt, built with `Prompt`. Math sits between `\u0001` and `\u0002` markers as LaTeX;
  `NS.render` typesets it with KaTeX, and `NS.plainProblem` turns it into copyable text.
- `a` is the answer spec from `Answer` (`Answer.num`, `Answer.text` …): the exact value as a fraction, plus the
  form the contest wants (`dec`, `money`, `mixed`, a base …) and whether it's a starred estimate.
- `params` holds what a checker needs to work the answer out again by a different method
  (`test/verify*.js`).
- `steps` are the shortcut, shown after an answer. The answer in the last step is wrapped in `<mark>`.

`NS.check(spec, typed)` grades a typed answer by the UIL Number Sense handbook: exact value, the asked-for
form, money to the cent, no leading or trailing zeros, commas in the right places, and 5% for starred
problems. When the value is right but the form isn't, it returns a note saying why.

### Difficulty

To make a problem at a difficulty, `NS.makeProblem` generates eight candidates from the same seed, ranks
them by how much work they take (`NS.workScore`: digits in, digits out, fractions, negatives), and picks
from the band for that difficulty, level and column. The bands were fitted to real tests
(`test/real_profile.json`, checked by `test/difficulty.js`).

### Worksheets

`NS.worksheetProblems(trick, level, sheet)` gives a worksheet's 20 problems: ten warm-up, then ten contest.
Each sheet takes the next ten from two lists of different problems, so sheet 2 repeats nothing from sheet 1
unless the trick has fewer than about 40 problems in all. Then the sheets cycle through all of them, drawing
on hard problems too.

### Tests and codes

`NS.buildTest(level, seed, cols, diff)` builds 80 problems (or one block of 20) in contest order. It picks
generators by weight for each column, and every 10th problem is an estimate. `NS.testCode` packs the level,
columns, seed and difficulty into a short code like `HF-ZRJD-X`, and `NS.readTestCode` unpacks it, so the
same code gives the same test on any device. Adding or changing a generator changes what old codes build,
so the printed PDFs are reprinted after such changes (`tools/pdfs.py`).

A test taken on paper is scored by starting the same code in paper mode (`startTest(spec, true)`): no
clock, typing slips can be fixed, and the result is saved like an online test with `paper: 1`.

### Result codes and team results

After a test, the results page shows a result code for the student's coach:
`EITR1.<test code>.<marks><check>[.<name>]` (`NS.resultCode` / `NS.readResultCode` in `engine.js`). It
holds only right, wrong or skipped for each problem up to the last one attempted, packed three to a
character, plus a check character that catches typos and an optional name. It never holds the answers.
The coach pastes codes into `#team`, which groups them by test, rebuilds each test from its code, and
lists scores and the problems missed most. It all runs in the coach's browser, with no accounts or server.

## The page (`app/`)

The files in `app/` are joined by `build.py` inside one function, so they share one scope: a helper defined in
`app/helpers.js` can be used in `app/test-results.js`. `app/start.js` explains the pattern at the top.

- **Routing.** `location.hash` picks the view: `#home`, `#tricks`, `#t-<trick>`, `#memorize[-<set>]`,
  `#practice`, `#test`, `#progress`, `#display`, `#team`, `#print-<code>` and `#ws-<trick>-<level>-<sheet>`.
  `onHashChange()` and `route()` in `app/routing.js` call the view, which writes `main.innerHTML`.
- **Actions.** Buttons carry `data-go` (change view) or `data-act` (run a function in the `ACT` table). One
  click listener handles them all, so views are plain HTML strings. Each screen's file adds its own actions
  with `Object.assign(ACT, { … })`.
- **State.** `state` (`app/shell.js`) holds what lasts only while the page is open: the running round or test,
  the pickers' choices. Anything kept goes in `store` (`NS.store`), saved to `localStorage` under
  `eighty-in-ten:v1`; `levelProgress()` is the current level's part of it. Its format is written out above
  `NS.cleanProgress` in `engine.js`. Every load passes through that cleaner, and so does every progress code.

### The printed UIL sheet

Printed tests, keys and worksheets match the real UIL sheet measured in points on letter paper:
`@page` margins of 36pt top, 22pt right, 30pt bottom and 18pt left, header lines placed at exact
coordinates (`placedLine()` in `app/print.js`), two answer columns of 275pt and 278.7pt with a 16.6pt gap, and
Tinos, a Times-compatible font. `fitPaper()` lays the problems out and shrinks the type a step at a time until
every page fits. Nothing may be wider than the page, or the browser scales every page down.

## The GitHub Pages site

`build.py` writes `docs/`, which GitHub Pages serves:

- `index.html`, the app, with search-engine tags and `window.EIT_SITE = 1`. That flag turns on the parts
  only the site has: links to the trick pages, and the offline copy.
- `tricks/`, `practice-tests/` and `sitemap.xml`, written by `tools/site.js` from the same lessons and
  generators, so a trick page's examples come from the real generators.
- `practice-tests/*.pdf` and `worksheets/*.pdf`, printed by `tools/pdfs.py` through the app's own print view.
  It's run by hand, since it takes a few minutes.
- `sw.js`, the offline service worker (`tools/sw.js`, stamped with a version for each build). It saves the
  app page, icons, KaTeX and fonts, serves them when there's no connection, and lets the page offer
  "A new version is ready" when a new build has downloaded.

The claude.ai artifact (`dist/index.html`) is the same app without those site-only parts.

## Tests

| Check | What it covers |
|---|---|
| `node test/verify.js` | every generator, thousands of seeds each, against an independent answer from `params`; `MUT=1` checks the checkers catch a wrong answer |
| `node test/latex.js` | every prompt, step and lesson typesets |
| `node test/memo.js` | every Memorize card |
| `node test/goal.js` | the goal plan's math |
| `node test/worksheets.js` | every trick's worksheets have 20 different problems and don't repeat when they can avoid it |
| `node test/team.js` | result codes round-trip, score correctly, catch typos and refuse bad codes |
| `node test/transfer.js` | progress codes round-trip and bad ones are refused |
| `node test/difficulty.js` | difficulty ordering, variety, and match to real tests |
| `python3 test/e2e*.py` | browser runs of the whole app: practice, tests, printing, display settings, paper scoring, team results, and the test review and estimate feedback (`test/browser.py` has the shared setup) |
| `node tools/samecode.js` | after a cleanup: proves the page runs the same code (only comments, formatting, file layout and local names changed) |

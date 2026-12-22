# Working on Eighty in Ten

Read [ARCHITECTURE.md](ARCHITECTURE.md) first for how the pieces fit. This page covers common changes and
how to check them.

## Setup

```
cd vendor && npm install && cd ..    # KaTeX, plus the formatter and the code-change check
python3 build.py                     # writes dist/ and docs/
open dist/preview.html               # the app, locally
```

The browser tests need Playwright with Chrome (`pip install playwright`).

## Adding a problem type

1. **Find real examples** in UIL or TMSCA tests, and copy their wording exactly. Prompts state no rules or
   hints the real test leaves out. For example, a Fibonacci-like sum shows enough terms to see the pattern
   rather than explaining it.
2. **Write the generator** with `defineGenerator({ … })` in the `src/generators/` file for its topic
   (`generators/registry.js` explains each field). Choose `col` from where the type appears on real tests,
   and keep `w` small (0.2–0.4) unless it's common. Use `difficulty` (0 Warm-up … 3 Super-hard) to widen
   number ranges, and put the answer in the last step in `highlight()`. Put a comment above it with an
   example problem, like the others.
3. **Write an independent checker** in `test/verify_new.js` (or the matching `verify_*.js`). It works the
   answer out from `params` by a different method: brute force, a date library, plain arithmetic. Don't
   copy the generator's formula.
4. **Link it to a lesson.** Use an existing `trick` id from `tricks.js`, and add a line to that lesson's
   `how` list if the new type needs its own step.
5. **Check it:**
   ```
   node test/verify.js            # 0 failures
   MUT=1 node test/verify.js 60   # plants a wrong answer in each generator; each one must be flagged
   node test/latex.js             # 0 parse failures
   node test/difficulty.js        # harder settings still mean harder problems
   ```
6. **Reprint the PDFs.** New types change what existing test codes build, so run
   `python3 tools/pdfs.py && python3 build.py`.

## Adding a lesson

Lessons live in `NS.TRICKS` in `tricks.js`: `title`, `s` (when to use it), `how` (steps), `why` (the
algebra), `watch` (the usual mistake), and `unit` (one of `NS.UNITS`). Math goes between `$…$`. Add the id
to `NS.PATH` for each level where it's taught. A lesson only appears once a generator uses its id.

## Changing a screen

Each screen has its own file in `src/app/` (the table in [ARCHITECTURE.md](ARCHITECTURE.md#where-to-find-things)
says which). A screen is a `view…()` function that writes `main.innerHTML`; its buttons name an action with
`data-act="…"`, defined in the same file's `Object.assign(ACT, { … })`. A new file goes into the `app` list in
`src/files.json`, in the order it should load. Names defined in one app file can be used in any other.

## Changing the look

`styles/base.css` defines colors as tokens on `:root`, redefined for dark mode and high contrast. Use the tokens
rather than literal colors. The highlighter yellow (`--hi`) is the only accent; green and red mean right
and wrong. Don't change the print rules at the end without checking printed sheets against a real UIL
test. `test/e2e_features.py` checks positions and that nothing runs off the page.

## Formatting and cleanups

The code is formatted with Prettier (`.prettierrc.json`):

```
vendor/node_modules/.bin/prettier --write "src/**/*.js" "src/styles/*.css" "tools/*.js" "test/*.js" tools/site.css
node tools/samecode.js           # proves only comments, formatting, file layout and local names changed
```

Always run `samecode.js` after reformatting or renaming. During the first cleanup, Prettier 3.3.3 rewrote
`${[1, 2, 3, 4].map(…)` inside a template string as `${[4].map(…)`, and this check caught it.

## Before publishing

Run every check:

```
node test/verify.js && node test/latex.js && node test/memo.js && node test/goal.js && node test/team.js
node test/worksheets.js && node test/transfer.js && node test/difficulty.js
python3 test/e2e.py && python3 test/e2e_difficulty.py && python3 test/e2e_features.py && python3 test/e2e_display.py && python3 test/e2e_team.py && python3 test/e2e_review.py
```

Then build. The build shrinks the joined code for the page (comments and spacing only), so the browser tests
run on exactly what students get. The claude.ai artifact is `dist/index.html`, and GitHub Pages serves
`docs/` from `main`.

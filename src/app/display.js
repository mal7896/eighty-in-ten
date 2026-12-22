/* ===== app/display.js: Display and reading settings =====
   Theme, text size, contrast, a more readable font, less motion, and when to show the number pad. Each choice is
   saved in settings and applied as a data-… attribute on <html>, which the stylesheets read. */
// each setting: [key, label, [[value, label], …], help text]
const DISPLAY_OPTIONS = [
  [
    'theme',
    'Theme',
    [
      ['system', 'Match device'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ],
    {
      system: 'Follows your device’s light or dark setting.',
      light: 'Dark text on a light background.',
      dark: 'Light text on a dark background. Easier on the eyes at night.',
    },
  ],
  [
    'tsize',
    'Text size',
    [
      ['m', 'Standard'],
      ['l', 'Large'],
      ['xl', 'Extra large'],
    ],
    {
      m: 'The usual size.',
      l: 'About 15% larger: text, problems and answer boxes.',
      xl: 'About 30% larger. On a narrow screen the menu moves to the bottom bar.',
    },
  ],
  [
    'contrast',
    'Contrast',
    [
      ['std', 'Standard'],
      ['high', 'High'],
    ],
    {
      std: 'Soft grey for secondary text and lines.',
      high: 'Black and white with darker lines, underlined links and a thicker focus outline.',
    },
  ],
  [
    'font',
    'Font',
    [
      ['std', 'Standard'],
      ['hyper', 'Atkinson Hyperlegible'],
    ],
    {
      std: 'Source Sans for text and Source Serif for headings.',
      hyper:
        'A typeface made for readers with low vision. Letters and numbers that look alike, such as 1, l and I or 0 and O, have clearly different shapes.',
    },
  ],
  [
    'motion',
    'Motion',
    [
      ['auto', 'Match device'],
      ['reduce', 'Reduce'],
    ],
    {
      auto: 'Small animations play unless your device asks for less motion.',
      reduce: 'No shaking, fading or sliding, and no smooth scrolling.',
    },
  ],
  [
    'pad',
    'Number pad',
    [
      ['auto', 'Touch screens only'],
      ['always', 'Always show'],
    ],
    {
      auto: 'The on-screen keypad shows on phones and tablets.',
      always:
        'Shows the keypad in practice, lessons and Memorize on every device, for anyone who would rather click than type.',
    },
  ],
];
const DISPLAY_DEFAULTS = { theme: 'system', tsize: 'm', contrast: 'std', font: 'std', motion: 'auto', pad: 'auto' };
// a display setting's current value
const dset = k => store.data.settings[k] || DISPLAY_DEFAULTS[k];
// The Display and reading page, with a sample problem that shows each change.
function viewDisplay() {
  const ex = NS.makeProblem('sameFront', currentLevel() || 'ms', 31);
  const back = currentLevel() ? '' : `<button class="back" data-go="level">${ICONS.left} Choose your level</button>`;
  const changed = DISPLAY_OPTIONS.some(([k]) => dset(k) !== DISPLAY_DEFAULTS[k]);
  main.innerHTML = `<div class="setup">${back}<header class="pagehead"${back ? ' style="margin-top:10px"' : ''}><h1>Display and reading</h1>
      <p class="lede">Make the site easier to read and use. These settings are saved in this browser and move with your progress code.</p></header>
      <div class="cfg">${DISPLAY_OPTIONS.map(([k, label, opts, notes]) => `<div class="cfg-row"><span class="cfg-l" id="dl-${k}">${label}</span><div class="cfg-v"><div class="seg" role="group" aria-labelledby="dl-${k}">${opts.map(([v, n]) => `<button data-act="dset" data-k="${k}" data-v="${v}" aria-pressed="${dset(k) === v}">${n}</button>`).join('')}</div><p class="note-s">${notes[dset(k)]}</p></div></div>`).join('')}</div>
      <h2 class="label">Preview</h2>
      <div class="card dprev" aria-label="Preview">
        <p class="eyebrow">Problems 1–20, contest level</p>
        <div class="prob" style="margin:10px 0 6px">${renderMath(ex.p.h, true)}</div>
        <div class="row" style="gap:12px;align-items:baseline"><span class="ans ok dprev-a" aria-hidden="true">${escapeHtml(NS.keyText(ex.a))}</span><span class="feedback ok" style="margin:0">Right, 3.1s</span></div>
        <ol class="steps" style="margin-top:14px">${ex.steps
          .slice(-2)
          .map(x => `<li>${renderMath(x, true)}</li>`)
          .join('')}</ol>
        <p class="faint small" style="margin-top:10px">Secondary text looks like this. <a href="#display" onclick="return false">Links look like this.</a></p>
        ${dset('pad') === 'always' || isTouch ? keypadHtml(ex).replace('class="keypad"', 'class="keypad" aria-hidden="true" inert') : ''}
      </div>
      ${changed ? '<p style="margin-top:18px"><button class="btn ghost" data-act="dreset">Back to the standard settings</button></p>' : ''}
    </div>${footer()}`;
}

// puts the saved display settings on <html> as data-theme, data-tsize, data-contrast …
function applyTheme() {
  const settings = store.data.settings,
    root = document.documentElement;
  const t = settings.theme || 'system';
  if (t === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  for (const k of ['tsize', 'contrast', 'font', 'motion']) {
    if (settings[k] && settings[k] !== DISPLAY_DEFAULTS[k]) root.setAttribute('data-' + k, settings[k]);
    else root.removeAttribute('data-' + k);
  }
  document.body.classList.toggle('showpad', settings.pad === 'always');
}
// smooth scrolling only when motion is welcome
NS.reduceMotion = () =>
  store.data.settings.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;

Object.assign(ACT, {
  // change one setting / reset them all
  dset(data) {
    store.data.settings[data.k] = data.v;
    if (data.v === DISPLAY_DEFAULTS[data.k]) delete store.data.settings[data.k];
    store.save();
    applyTheme();
    state.keepScroll = true;
    viewDisplay();
    const b = $(`[data-act="dset"][data-k="${data.k}"][data-v="${data.v}"]`);
    if (b) b.focus({ preventScroll: true });
  },
  dreset() {
    Object.keys(DISPLAY_DEFAULTS).forEach(k => delete store.data.settings[k]);
    store.save();
    applyTheme();
    state.keepScroll = true;
    viewDisplay();
    toast('Standard settings restored');
  },
});

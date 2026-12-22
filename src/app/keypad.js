/* ===== app/keypad.js: the on-screen number pad (phones and tablets) =====
   The pad types into whichever answer box was focused last. In a test it has Previous and Next instead of
   Enter, and no delete key, since a real test allows no erasing. */
// keys beyond 0–9 that an answer needs: Roman numerals, i for complex numbers, : for ratios, A–F for bases
function extraKeys(p) {
  if (!p) return [];
  if (p.a.type === 'text') {
    if (p.a.kind === 'roman') return ['I', 'V', 'X', 'L', 'C', 'D', 'M'];
    if (p.a.kind === 'complex') return ['i', '+', '−'];
    if (p.a.kind === 'ratio') return [':'];
    if (p.a.kind === 'base') return /[A-F]/.test(p.a.v) ? ['A', 'B', 'C', 'D', 'E', 'F'] : [];
  }
  return [];
}
// nav: the test keypad, with Previous and Next, and no delete key (no erasing on a test) unless canErase
function keypadHtml(p, nav, canErase) {
  const ex = extraKeys(p);
  return `<div class="keypad" role="group" aria-label="Keypad">
      ${nav ? `<div class="extra"><button type="button" class="fn" data-key="prev">↑ Previous</button>${ex.map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}<button type="button" class="fn" data-key="next">Next ↓</button></div>` : ''}
      ${!nav && ex.length ? `<div class="extra">${ex.map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}</div>` : ''}
      ${['7', '8', '9'].map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}${nav && !canErase ? '<span class="kgap" aria-hidden="true"></span>' : '<button type="button" class="fn" data-key="back" aria-label="Delete">⌫</button>'}
      ${['4', '5', '6'].map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}<button type="button" data-key="/">/</button>
      ${['1', '2', '3'].map(k => `<button type="button" data-key="${k}">${k}</button>`).join('')}<button type="button" data-key="-">−</button>
      <button type="button" data-key="0">0</button><button type="button" data-key=".">.</button><button type="button" class="fn" data-key=" " aria-label="Space, for mixed numbers">space</button><button type="button" class="enter" data-key="enter">Enter</button>
    </div>`;
}
// the answer box the pad types into: the last one focused
let activeInput = null;
document.addEventListener('focusin', e => {
  if (e.target.classList && e.target.classList.contains('ans')) activeInput = e.target;
});
// tapping the pad must not take focus away from the answer box
document.addEventListener('pointerdown', e => {
  if (e.target.closest('.keypad')) e.preventDefault();
}); // keep focus in the input
// a pad key was tapped: type it, or send Enter / ArrowUp to the answer box for Next / Previous
document.addEventListener('click', e => {
  const k = e.target.closest('[data-key]');
  if (!k) return;
  const inp = activeInput && document.body.contains(activeInput) ? activeInput : $('.ans:not([disabled])');
  if (!inp) return;
  const key = k.dataset.key;
  if (key === 'enter' || key === 'next') {
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    return;
  }
  if (key === 'prev') {
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    return;
  }
  if (inp.disabled) return;
  if (key === 'back') inp.value = inp.value.slice(0, -1);
  else inp.value += key === '−' ? '-' : key;
  inp.dispatchEvent(new Event('input', { bubbles: true }));
});

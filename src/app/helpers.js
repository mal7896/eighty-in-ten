/* ===== app/helpers.js: small helpers used across screens ===== */
// the level being studied: 'ms', 'hs', or undefined before one is picked
const currentLevel = () => store.data.level;
// the saved progress for that level: tricks, tests, misses, days practiced (see NS.cleanProgress)
const levelProgress = () => store.lv();
// a short message that appears for 1.8 seconds, read aloud by screen readers
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}
// markup to plain text, roughly (tags become spaces)
const stripTags = h => h.replace(/<[^>]+>/g, ' ');
// prompt markup (text with LaTeX between \u0001 and \u0002) to HTML; display=true sets math larger
const renderMath = (x, d) => NS.render(x, { display: !!d });
// a wordy prompt ("The sum of the first 10 …") gets a smaller type size than a bare expression
const isLongPrompt = p => {
  const t = stripTags(p.p.h.replace(/\u0001[^\u0002]*\u0002/g, ' 1 ')).replace(/\b(log|sin|cos|tan|lim|mod|dx)\b/g, '');
  return /[a-z]{3,}/.test(t) || t.length > 48;
};
// The answer blank for problem p: a ruled line with the input, plus any text that goes before it ($),
// after it (cm²) and a format note (decimal).
function blankHtml(p, attrs = '') {
  const inm = isTouch ? 'none' : p.a.type === 'text' ? 'text' : 'text';
  return `<span class="blank">${p.pre ? `<span class="suffix">${escapeHtml(p.pre)}</span>` : ''}<input class="ans" ${attrs} autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="${inm}" aria-label="Your answer">${p.suffix ? `<span class="suffix">${escapeHtml(p.suffix)}</span>` : ''}${p.form ? `<span class="formhint">${escapeHtml(p.form)}</span>` : ''}</span>`;
}
// while a student types 3/4 or 1 3/4, a typeset preview of it (empty for anything else)
function fractionPreview(v) {
  const t = String(v).trim();
  if (!/\//.test(t)) return '';
  const m = /^(-?)(\d+)[ _](\d+)\/(\d+)$/.exec(t);
  if (m) return NS.tex(`${m[1] ? '-' : ''}${m[2]}\\frac{${m[3]}}{${m[4]}}`);
  const f = /^(-?)(\d+)\/(\d+)$/.exec(t);
  if (f) return NS.tex(`${f[1] ? '-' : ''}\\frac{${f[2]}}{${f[3]}}`);
  return '';
}
// seconds as m:ss
const formatClock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const trickName = id => NS.TRICKS[id].title;
// a trick's status (New, Learning, Accurate, Fast) as a small label, with "Hard ✓" when earned
const statusPill = (st, quiet) =>
  (quiet && st.key === 'new'
    ? ''
    : `<span class="pill ${st.key}">${st.label}${st.acc !== null && st.key !== 'new' ? ` (${Math.round(st.acc * 100)}%)` : ''}</span>`) +
  (st.hard ? '<span class="pill hardok" title="80% or better on Hard problems">Hard ✓</span>' : '');

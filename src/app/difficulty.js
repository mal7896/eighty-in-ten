/* ===== app/difficulty.js: difficulty choices (Warm-up, Contest, Hard, Super-hard, and Auto for practice) ===== */
// practice only: difficulty that adjusts itself during a round (autoAdjust in practice-round.js)
const DIFF_AUTO = {
  id: 'auto',
  name: 'Auto',
  blurb:
    'Starts at Contest and adjusts as you go: four quick right answers in a row move you up a level, misses move you down.',
};
// name and description of a difficulty id
const difficultyInfo = id => (id === 'auto' ? DIFF_AUTO : NS.DIFFS[NS.diffIdx(id)]);
// a row of difficulty buttons; act is the action each runs, cur the one now chosen
const difficultyPicker = (act, cur, withAuto) =>
  `<div class="seg diffseg" role="group" aria-label="Difficulty">${(withAuto ? [DIFF_AUTO, ...NS.DIFFS] : NS.DIFFS).map(d => `<button data-act="${act}" data-d="${d.id}" aria-pressed="${cur === d.id}">${d.name}</button>`).join('')}</div><p class="small muted diffnote">${difficultyInfo(cur).blurb}</p>`;
// a small label naming a difficulty
const difficultyChip = (id, extra = '') => `<span class="dchip d-${id}">${difficultyInfo(id).name}${extra}</span>`;
// a random seed for a new test or round
function newSeed() {
  return NS.newSeed();
}

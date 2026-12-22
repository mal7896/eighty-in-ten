/* ===== app/estimates.js: starred (estimation) problems =====
   On a starred problem any answer within 5% of the exact value is right. These helpers say how far off an
   answer was, save that history (levelProgress().est, in tenths of a percent), and draw it. */
// the integers within 5% of a starred problem's exact value: [lowest, highest]
function withinFivePercent(p) {
  const v = p.a.v.num();
  return [Math.ceil(Math.min(v * 0.95, v * 1.05) - 1e-9), Math.floor(Math.max(v * 0.95, v * 1.05) + 1e-9)];
}
// the answer key, or for a starred problem the range of accepted whole numbers
function keyOrRange(p) {
  if (!p.est) return renderMath(NS.keyHtml(p.a));
  const [lo, hi] = withinFivePercent(p);
  return `${NS.fmtn(lo)} — ${NS.fmtn(hi)}`;
}
// saves how far off a starred answer was (L.est, tenths of a percent)
function saveEstimateOffset(off) {
  const e = (levelProgress().est = levelProgress().est || []);
  e.push(Math.max(-1000, Math.min(1000, Math.round(off * 1000))));
  if (e.length > 100) e.shift();
}
// Starred answers on a line from 10% low to 10% high, with the 5% band shaded. Takes tenths of a percent.
function estimateStripSvg(tenths) {
  const W = 560,
    x0 = 30,
    x1 = W - 30;
  // tenths of a percent to an x position (clamped to ±10%)
  const px = t => x0 + ((Math.max(-100, Math.min(100, t)) + 100) / 200) * (x1 - x0);
  const marks = [
    [-100, '10% low'],
    [-50, '5%'],
    [0, 'exact'],
    [50, '5%'],
    [100, '10% high'],
  ];
  const e = NS.estSummary(tenths);
  return `<svg class="pace est" viewBox="0 0 ${W} 74" role="img" aria-label="${e.inside} of ${e.n} starred answers within 5%">
      <rect x="${px(-50)}" y="6" width="${px(50) - px(-50)}" height="40" class="band"/>
      <line x1="${px(0)}" x2="${px(0)}" y1="6" y2="46" class="g"/>
      ${marks.map(([t, l]) => `<text x="${px(t)}" y="66" text-anchor="middle">${l}</text>`).join('')}
      ${tenths.map((t, i) => `<circle cx="${px(t).toFixed(1)}" cy="${14 + (i % 5) * 6}" r="4" class="${Math.abs(t) <= 50 ? 'in' : 'out'}"/>`).join('')}
    </svg>`;
}
// What a set of starred answers says: within 5%, how far off, which way they lean, and one thing to try
function estimateSummaryHtml(tenths) {
  const e = NS.estSummary(tenths);
  const lean =
    Math.abs(e.lean) >= 0.5 ? `, leaning ${Math.abs(e.lean).toFixed(1)}% ${e.lean > 0 ? 'high' : 'low'}` : '';
  const tip =
    e.n >= 5 && Math.abs(e.lean) >= 1.5
      ? `Your estimates lean ${e.lean > 0 ? 'high' : 'low'}. When you round, round some numbers ${e.lean > 0 ? 'down' : 'up'} to balance it out.`
      : e.n >= 5 && e.inside === e.n && e.typical <= 1
        ? 'All well inside 5%. You can afford to round harder and answer faster.'
        : '';
  return `<p class="small muted">${e.inside} of ${e.n} within 5%. Typically ${e.typical.toFixed(1)}% off${lean}.</p>
      ${estimateStripSvg(tenths)}${tip ? `<p class="small" style="margin-top:8px">${tip}</p>` : ''}`;
}

/* ===== app/install.js: the offline copy and the iPhone Home Screen tip (GitHub Pages site only) =====
   The site registers a service worker (tools/sw.js) that keeps a copy of the app for use without a connection.
   When a new version has downloaded, a small note offers to reload; it waits while a round or test runs. */

// Safari on iPhone and iPad can clear a site's saved data after about a week unused, unless the site is on the
// Home Screen. The tip shows only there, only in Safari's browser view, and only once a student has progress.
// an iPhone or iPad (iPadOS reports itself as a Mac with a touch screen)
const isIOS = () =>
  NS._forceIOS ||
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// opened from the Home Screen rather than in Safari
const isStandalone = () =>
  !NS._forceIOS &&
  (navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
const IOS_TIP =
  'On iPhone, add this site to your Home Screen so Safari keeps your progress: tap Share, then Add to Home Screen.';
// show the Home Screen tip: in Safari on an iPhone or iPad, until it's dismissed
const iosTipDue = () => {
  if (!SITE && !NS._forceIOS) return false;
  if (!isIOS() || isStandalone()) return false;
  try {
    return !localStorage.getItem('eighty-in-ten:iostip');
  } catch (e) {
    return true;
  }
};
// Offline copy (the GitHub Pages site only; claude.ai doesn't allow it). When a new release has downloaded in
// the background, a small note offers a reload. It waits until no practice round or test is running.
function showUpdate(sw) {
  if ($('.upd')) return;
  const el = document.createElement('div');
  el.className = 'upd';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>A new version is ready.</span><button class="btn link small" data-act="swReload">Reload</button><button class="x" data-act="swLater" aria-label="Not now" title="Not now">${ICONS.x}</button>`;
  state.swWaiting = sw;
  document.body.appendChild(el);
}
// tests call this to show the note
NS._showUpdate = () => showUpdate(null);
// Register the offline copy. When a new version is waiting, show the note; once it takes over, reload.
if (SITE && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker
    .register('sw.js')
    .then(reg => {
      const ready = sw => {
        if (sw && navigator.serviceWorker.controller) showUpdate(sw);
      };
      ready(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        if (sw)
          sw.addEventListener('statechange', () => {
            if (sw.state === 'installed') ready(sw);
          });
      });
    })
    .catch(() => {
      /* no offline copy; the site works as before */
    });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (state.swWaiting !== undefined && !reloading) {
      reloading = true;
      location.reload();
    }
  });
}

Object.assign(ACT, {
  // the note's Reload button / Not now
  swReload() {
    const sw = state.swWaiting;
    if (sw) sw.postMessage('skip');
    else location.reload();
  },
  swLater() {
    const el = $('.upd');
    if (el) el.remove();
  },
  // dismiss the Home Screen tip for good
  iosTipOff() {
    try {
      localStorage.setItem('eighty-in-ten:iostip', '1');
    } catch (e) {
      /* shows again next time */
    }
    const el = $('#iostip');
    if (el) el.remove();
  },
});

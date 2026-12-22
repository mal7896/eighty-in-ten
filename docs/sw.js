// Offline copy of Eighty in Ten. build.py writes this file into docs/ with a new version for every release.
// The app page and icons are saved on install and served from the saved copy, so the site opens with no
// connection. A new release installs in the background and waits; the page offers a reload to switch to it.
const VERSION = 'c82c464983';
const APP = 'eit-app-' + VERSION;
const EXT = 'eit-ext'; // KaTeX and the fonts, from cdnjs and Google Fonts
const EXTRA = ["https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js", "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:wght@400;600&display=swap", "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap", "https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700&display=swap", "https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&display=swap", "https://fonts.googleapis.com/css2?family=Tinos:wght@400;700&display=swap"];
const PAGES = 'eit-pages';
const CORE = [
  './',
  'site.webmanifest',
  'favicon.svg',
  'favicon.ico',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
];

self.addEventListener('install', e => {
  // the app page and icons must be saved; KaTeX and the fonts are saved too if they can be reached,
  // including the font files each Google Fonts stylesheet points to, so math and type look right offline
  const extra = caches
    .open(EXT)
    .then(c =>
      Promise.all(
        EXTRA.map(u =>
          fetch(u, { mode: 'cors' })
            .then(res => {
              if (!res.ok) return;
              const copy = res.clone();
              const saved = c.put(u, copy);
              if (!u.includes('fonts.googleapis.com')) return saved;
              return res
                .text()
                .then(css =>
                  Promise.all([
                    saved,
                    ...[...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)].map(m => c.add(m[1]).catch(() => null)),
                  ])
                );
            })
            .catch(() => null)
        )
      )
    )
    .catch(() => null);
  e.waitUntil(
    caches
      .open(APP)
      .then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => extra)
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('eit-app-') && k !== APP).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// the page asks for the waiting version when the student taps Reload
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
});

const scope = new URL(self.registration.scope);
// is this request for the app page itself
const isApp = url =>
  url.origin === scope.origin && (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html');

// a page that was never opened online can't be shown offline; say so plainly and point back to the app
const offlinePage = () =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline | Eighty in Ten</title>
<body style="margin:0;padding:48px 20px;font:17px/1.6 system-ui,sans-serif;background:#f7f6f2;color:#1c1b18"><div style="max-width:34em;margin:0 auto">
<h1 style="font:600 1.6rem/1.2 Georgia,serif;margin:0 0 10px">You're offline</h1><p>This page hasn't been saved on this device yet. Pages you open while online are kept for next time.</p>
<p><a href="${scope.pathname}" style="color:inherit">Open the practice app</a>. It works offline.</p></div></body>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // the app itself: the saved copy first (query strings like ?level=hs don't change the page)
  if (isApp(url)) {
    e.respondWith(caches.open(APP).then(c => c.match('./').then(hit => hit || fetch(req))));
    return;
  }
  // KaTeX and fonts: from the saved copy, or saved the first time they load
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'cdnjs.cloudflare.com'
  ) {
    e.respondWith(
      caches.open(EXT).then(c =>
        c.match(req).then(
          hit =>
            hit ||
            fetch(req).then(res => {
              if (res.status === 200 || res.type === 'opaque') c.put(req, res.clone()).catch(() => null);
              return res;
            })
        )
      )
    );
    return;
  }
  // everything else on the site (icons, trick pages, PDFs): the network first, the last saved copy when offline
  if (url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    e.respondWith(
      fetch(req)
        .then(res => {
          // only whole files: a PDF viewer may ask for pieces (206), which can't be saved
          if (res.status === 200) {
            const copy = res.clone();
            caches
              .open(PAGES)
              .then(c => c.put(req, copy))
              .catch(() => null);
          }
          return res;
        })
        .catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? offlinePage() : Response.error())))
    );
  }
});

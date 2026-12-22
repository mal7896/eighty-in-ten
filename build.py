# Builds Eighty in Ten from src/ into three copies of one self-contained page, then the static site around it:
#   dist/index.html    the claude.ai artifact (KaTeX loaded from cdnjs, fonts from Google Fonts)
#   dist/preview.html  the same page with KaTeX inlined and a document skeleton, for local tests (test/*.py)
#   docs/              the GitHub Pages site: the app page with search-engine tags, icons, the trick and
#                      practice-test pages and sitemap (tools/site.js), and the offline service worker (sw.js)
# Run: python3 build.py   (needs vendor/node_modules for KaTeX: cd vendor && npm install)
import pathlib, re, base64
root = pathlib.Path(__file__).parent
# The source files, in load order, are listed in src/files.json:
#   scripts  core first (it creates NS), then every generator, the lessons, the engine (which indexes the
#            generators and lessons) and memorize. Each wraps itself in (function () { … })().
#   app      the page code, split by screen. They're joined inside one (function () { … })() here, so they
#            share one scope: a helper defined in app/helpers.js is visible in app/tests.js.
#   styles   the stylesheets, in cascade order (a later file wins a tie)
import json
files = json.loads((root/'src'/'files.json').read_text())
read = lambda f: (root/'src'/f).read_text()
js = '\n'.join(map(read, files['scripts'])) + '\n(function () {\n' + '\n'.join(map(read, files['app'])) + '\n})();\n'
css = '\n'.join(map(read, files['styles']))
# Shrink the bundled code and styles for the page: esbuild drops comments, spaces and line breaks, tidies
# trivial syntax, and shortens local variable names (the source can use long, descriptive names at no cost to
# the page). Names on NS and everything else that's shared stay as written. src/ stays as written; only the
# built page is compact. Without esbuild (cd vendor && npm install) the page is built unshrunk.
esb = root/'vendor'/'node_modules'/'.bin'/'esbuild'
def shrink(code, loader):
    import subprocess
    flags = ['--minify'] if loader == 'js' else ['--minify-whitespace', '--minify-syntax']
    r = subprocess.run([str(esb), f'--loader={loader}', *flags, '--log-level=warning'], input=code, capture_output=True, text=True)
    if r.returncode: raise SystemExit('esbuild could not shrink the ' + loader + ':\n' + r.stderr)
    return r.stdout
if esb.exists():
    js, css = shrink(js, 'js'), shrink(css, 'css')
else:
    print('note: esbuild is not installed, so the page is built without shrinking (cd vendor && npm install)')
# KaTeX's stylesheet, with the fonts the app uses inlined as data URIs (the rest are dropped to save space)
kdir = root/'vendor'/'node_modules'/'katex'/'dist'
kcss = (kdir/'katex.min.css').read_text()
keep = ('KaTeX_AMS', 'KaTeX_Main', 'KaTeX_Math', 'KaTeX_Size1', 'KaTeX_Size2', 'KaTeX_Size3', 'KaTeX_Size4')
def face(m):
    block = m.group(0)
    fam = re.search(r'font-family:"?(KaTeX_[A-Za-z0-9]+)', block).group(1)
    if fam not in keep: return ''
    f = re.search(r'url\((fonts/[^)]+\.woff2)\)', block).group(1)
    data = base64.b64encode((kdir/f).read_bytes()).decode()
    return re.sub(r'src:[^}]+', 'src:url(data:font/woff2;base64,' + data + ') format("woff2")', block).replace('font-display:block', 'font-display:swap')
kcss = re.sub(r'@font-face\{[^}]+\}', face, kcss)
kjs_local = (kdir/'katex.min.js').read_text()
# Google Fonts: Source Serif 4 (headings), Source Sans 3 (text), Atkinson Hyperlegible and its mono (the
# readable-font setting and answer boxes), Tinos (Times-compatible, for the printed UIL sheets)
fonts = ['family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700', 'family=Source+Sans+3:wght@400;600;700', 'family=Atkinson+Hyperlegible+Mono:wght@400;600', 'family=Tinos:wght@400;700', 'family=Atkinson+Hyperlegible:wght@400;700']
links = '\n'.join(f'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?{f}&display=swap">' for f in fonts)
# the page body the artifact publisher wraps in its own skeleton: title, fonts, styles, KaTeX, the app
html = f'''<title>Eighty in Ten</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="Learn and drill the shortcuts for TMSCA and UIL Number Sense, middle school and high school.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{links}
<style>
{kcss}
</style>
<style>
{css}
</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>
<script>
{js}
</script>
'''
# the artifact is published as a whole document: the same light skeleton the artifact host puts around a page,
# plus a short description the host uses for search
ART = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
       '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
       'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
       'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n')
SEARCH = ('<meta name="claude:search" content="A study app for UIL and TMSCA Number Sense contests. Students read a lesson on each '
          'mental-math shortcut, drill it with timed practice, memorize facts with flashcards, and take full 80-problem practice '
          'tests graded by contest rules. Also printable tests, worksheets and team results for coaches.">\n')
(root/'dist'/'index.html').write_text(ART + html.replace('<title>Eighty in Ten</title>\n', '<title>Eighty in Ten</title>\n' + SEARCH, 1))
# local preview with a document skeleton like the publisher adds
(root/'dist'/'preview.html').write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>:root{color-scheme:light;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}body{margin:0;font:14px system-ui}[hidden]{display:none!important}</style></head><body>' + html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js"></script>', '<script>' + kjs_local + '</script>') + '</body></html>')
# standalone site for GitHub Pages (docs/ folder): same page with its own document skeleton
ICONS = ('<link rel="icon" href="favicon.ico" sizes="48x48"><link rel="icon" href="favicon.svg" type="image/svg+xml">'
         '<link rel="apple-touch-icon" href="apple-touch-icon.png"><link rel="manifest" href="site.webmanifest">'
         '<meta name="theme-color" content="#f7f6f2" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#131311" media="(prefers-color-scheme: dark)">')
skel = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>:root{color-scheme:light;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>' + ICONS + '</head><body>'
(root/'docs').mkdir(exist_ok=True)
# the site icon: a highlighter-yellow tile with 80 on it; sources in src/icons
# plus files that must sit at the site root, such as the Google Search Console verification file (src/public)
for d in ('icons', 'public'):
    for f in (root/'src'/d).iterdir(): (root/'docs'/f.name).write_bytes(f.read_bytes())
# the site's address, used in canonical links, social tags and the sitemap; change it here if the site moves
SITE_URL = 'https://mal7896.github.io/eighty-in-ten/'
seo = f'''<title>Free UIL &amp; TMSCA Number Sense Practice Tests and Tricks | Eighty in Ten</title>
<meta name="description" content="Free UIL and TMSCA Number Sense practice: full 80-problem practice tests to take online or print, a lesson on every trick, and timed drills for middle school and high school.">
<link rel="canonical" href="{SITE_URL}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Eighty in Ten"><meta property="og:title" content="Free UIL &amp; TMSCA Number Sense Practice Tests and Tricks">
<meta property="og:description" content="Full practice tests to take online or print, a lesson on every trick, and timed drills."><meta property="og:url" content="{SITE_URL}"><meta property="og:image" content="{SITE_URL}icon-512.png">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebApplication","name":"Eighty in Ten","url":"{SITE_URL}","applicationCategory":"EducationalApplication","operatingSystem":"Any","description":"Free practice for UIL and TMSCA Number Sense: full practice tests, lessons on every trick, and timed drills.","educationalLevel":["Middle school","High school"],"offers":{{"@type":"Offer","price":"0","priceCurrency":"USD"}}}}</script>
<script>window.EIT_SITE = 1</script>'''
noscript = '''<noscript><h1>Free UIL and TMSCA Number Sense practice</h1><p>Eighty in Ten has full 80-problem practice tests, a lesson on every Number Sense trick, and timed drills for middle school and high school. The practice app needs JavaScript; the lessons and printable tests work without it.</p><p><a href="tricks/">Every Number Sense trick</a> · <a href="practice-tests/">Printable practice tests</a></p></noscript>'''
# the GitHub copy swaps the artifact's short title and description for the search-friendly ones above
docs_html = html.replace('<title>Eighty in Ten</title>\n', '', 1)
docs_html = re.sub(r'<meta name="description"[^>]*>\n', '', docs_html, count=1)
(root/'docs'/'index.html').write_text(skel.replace('</head>', seo + '</head>') + noscript + docs_html + '</body></html>')
# the trick, practice-test and sitemap pages
import subprocess
subprocess.run(['node', str(root/'tools'/'site.js'), SITE_URL], check=True)
(root/'docs'/'.nojekyll').write_text('')  # serve files as they are, without GitHub's Jekyll step
# the offline copy: a new version for every change to the app page, so phones pick up each release
import hashlib, json
ver = hashlib.sha1((root/'docs'/'index.html').read_bytes()).hexdigest()[:10]
extra = sorted(set(re.findall(r'https://(?:cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/[^"\' )]+', (root/'docs'/'index.html').read_text())))
(root/'docs'/'sw.js').write_text((root/'tools'/'sw.js').read_text().replace('__VERSION__', ver).replace('__EXTRA__', json.dumps([u.replace('&amp;', '&') for u in extra])))
print(len(html)//1024, 'KB')

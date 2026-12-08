# Prints the practice tests listed in tools/tests.json, and a worksheet for every trick at each level
# (listed in tools/worksheets.json, which tools/site.js writes), to PDF through the app's own print view.
# Each page is checked to fit before it's saved.
# Run after build.py, then run build.py again so the sitemap lists them:
#   python3 tools/pdfs.py && python3 build.py
import asyncio, json, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'practice-tests'
LV = {'M': 'Middle school', 'H': 'High school'}

async def main():
    tests = json.loads((ROOT / 'tools' / 'tests.json').read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1275, 'height': 900})
        await pg.goto((ROOT / 'dist' / 'preview.html').as_uri())
        await pg.wait_for_function('window.NS && NS._state')
        for t in tests:
            code = t['code']
            await pg.evaluate("location.hash = 'home'"); await pg.wait_for_timeout(100)
            await pg.evaluate(f"location.hash = 'print-{code}'")
            await pg.wait_for_function("document.querySelector('#paper') && document.querySelector('#paper').dataset.fit")
            await pg.wait_for_timeout(600)
            fits = await pg.evaluate("[...document.querySelectorAll('.upage')].every(p => NS._pageFits(p))")
            if not fits: raise SystemExit(f'{code}: a page does not fit')
            hard = code.endswith('-H')
            title = f"{'UIL ' if code[0] == 'H' else ''}Number Sense Practice Test, {LV[code[0]]}{' (Hard)' if hard else ''}, code {code}"
            await pg.evaluate(f"document.title = {json.dumps(title)}")
            await pg.pdf(path=str(OUT / t['file']), format='Letter', prefer_css_page_size=True, print_background=True)
            print(t['file'], (OUT / t['file']).stat().st_size // 1024, 'KB')
        # a worksheet for every trick at each level it is taught (sheet 1), listed by tools/site.js
        WS = ROOT / 'docs' / 'worksheets'; WS.mkdir(parents=True, exist_ok=True)
        for w in json.loads((ROOT / 'tools' / 'worksheets.json').read_text()):
            await pg.evaluate("location.hash = 'home'"); await pg.wait_for_timeout(50)
            await pg.evaluate(f"location.hash = 'ws-{w['id']}-{w['lv']}-1'")
            await pg.wait_for_function("document.querySelector('#paper') && document.querySelector('#paper').dataset.fit")
            await pg.wait_for_timeout(250)
            if not await pg.evaluate("[...document.querySelectorAll('.upage')].every(p => NS._pageFits(p))"): raise SystemExit(f"worksheet {w['id']}: a page does not fit")
            if not await pg.evaluate("[...document.querySelectorAll('.uhd .ua2, .ukh .ua2')].every(e => e.scrollWidth <= e.clientWidth + 1)"): raise SystemExit(f"worksheet {w['id']}: a header line runs over")
            await pg.evaluate("document.title = 'Number Sense Worksheet: ' + document.querySelectorAll('.uhd .t14')[1].innerText")
            await pg.pdf(path=str(WS / w['file']), format='Letter', prefer_css_page_size=True, print_background=True)
        print('worksheets', len(list(WS.glob('*.pdf'))))
        await b.close()

asyncio.run(main())

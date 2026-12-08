# Browser check of paper scoring, result codes, the Team results page, and spoken labels on math:
# a paper test has no clock and allows fixing typos; it's graded and saved like an online test; each
# results page shows a result code (with a remembered name); pasting codes gives a table and the most
# missed problems; every piece of math carries a readable label for screen readers.
import asyncio, sys
from playwright.async_api import async_playwright
fails = []
def check(c, msg):
    if not c: fails.append(msg); print('FAIL', msg)
ANS = """p => p.a.est ? String(Math.round(Number(p.a.v.num()))) : p.a.type === 'text' ? p.a.v : p.a.form === 'money' ? NS.money(p.a.v).replace('−', '-') : p.a.form === 'dec' && !p.a.v.isInt() ? p.a.v.toDecStr().replace(/^(-?)0\\./, '$1.') : p.a.v.toMixedStr()"""
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/ns/dist/preview.html')
        await pg.evaluate("()=>{localStorage.setItem('eighty-in-ten:v1', JSON.stringify({v:1,level:'hs',settings:{},levels:{ms:{tricks:{},tests:[],days:{},misses:[]},hs:{tricks:{},tests:[],days:{},misses:[]}}})); location.reload()}")
        await pg.wait_for_function("window.NS && NS._state")
        codes = []
        for k, (name, n) in enumerate([('Ana', 30), ('Ben', 40), ('', 25)]):
            await pg.evaluate("NS._state.test = null; location.hash='home'"); await pg.wait_for_timeout(100); await pg.evaluate("location.hash='test'"); await pg.wait_for_timeout(250)
            await pg.fill('#tcode', 'HF-ZRJD-X'); await pg.click('[data-act="codeStart"][data-paper="1"]'); await pg.wait_for_timeout(300)
            if k == 0:
                check(await pg.query_selector('#tclock') is None and await pg.query_selector('.paperlbl') is not None, 'paper test shows no clock')
                await pg.keyboard.type('12'); await pg.keyboard.press('Backspace')
                check(await pg.input_value('#a0') == '1', 'typos can be fixed when scoring a paper test')
                await pg.fill('#a0', '')
            await pg.evaluate(f"""(()=>{{ const T=NS._state.test; const ans={ANS}; for (let i=0;i<{n};i++) {{ const inp=document.querySelector('#a'+i); inp.value = (i%5===2) ? '1' : ans(T.probs[i]); inp.dispatchEvent(new Event('input',{{bubbles:true}})); }} }})()""")
            await pg.click('[data-act="finishTest"]'); await pg.wait_for_timeout(150); await pg.click('#confirmbar .btn'); await pg.wait_for_timeout(400)
            eyebrow = await pg.inner_text('.card .eyebrow')
            check('scored from paper' in eyebrow and 'NaN' not in eyebrow, f'results say scored from paper: {eyebrow}')
            check(await pg.query_selector('svg.pace') is None, 'no pacing chart for a paper test')
            if name: await pg.fill('#tname', name)
            else: await pg.fill('#tname', '')
            codes.append(await pg.inner_text('#rcode'))
            if k == 0: await (await pg.query_selector('.coachcard')).screenshot(path='/tmp/claude-0/-home-claude/95553048-2e74-515a-bf44-6ee128d0757f/scratchpad/team_card.png')
        saved = await pg.evaluate("NS.store.data.levels.hs.tests.map(t => [t.paper, t.last, t.score])")
        check(all(t[0] == 1 for t in saved) and [t[1] for t in saved] == [30, 40, 25], f'paper tests saved: {saved}')
        check(await pg.evaluate("NS.store.data.settings.tname === undefined"), 'an empty name is forgotten')
        # an online test still has its clock, and its results header has a real time
        await pg.evaluate("NS._state.test = null; location.hash='home'"); await pg.wait_for_timeout(100); await pg.evaluate("location.hash='test'"); await pg.wait_for_timeout(250)
        await pg.click('[data-act="startTest"]'); await pg.wait_for_timeout(300)
        check(await pg.query_selector('#tclock') is not None, 'online test keeps the clock')
        await pg.keyboard.type('5'); await pg.click('[data-act="finishTest"]'); await pg.wait_for_timeout(150); await pg.click('#confirmbar .btn'); await pg.wait_for_timeout(300)
        eb = await pg.inner_text('.card .eyebrow'); check('finished at' in eb and 'NaN' not in eb, f'online results time: {eb}')
        # Back during a test stays on the test and asks first; leaving stops the test and shows the menus again
        await pg.evaluate("NS._state.test = null; location.hash='home'"); await pg.wait_for_timeout(100); await pg.evaluate("location.hash='test'"); await pg.wait_for_timeout(250)
        await pg.click('[data-act="startTest"]'); await pg.wait_for_timeout(300)
        await pg.go_back(); await pg.wait_for_timeout(300)
        check(await pg.query_selector('#tclock') is not None and await pg.evaluate("location.hash") == '#test', 'Back keeps the test on screen')
        check('Leave this test' in await pg.inner_text('#confirmbar'), 'Back asks before leaving a test')
        await pg.click('#confirmbar [data-c="n"]'); await pg.wait_for_timeout(150)
        check(await pg.evaluate("!!NS._state.test && !NS._state.test.done") and await pg.query_selector('#confirmbar') is None, 'Keep going carries on with the test')
        await pg.evaluate("location.hash='tricks'"); await pg.wait_for_timeout(300); await pg.click('#confirmbar [data-c="y"]'); await pg.wait_for_timeout(300)
        check(await pg.evaluate("NS._state.test === null && location.hash !== '#test' && !document.body.classList.contains('in-session')"), 'Leave test stops it and shows the menus')
        check(await pg.evaluate("location.hash") == '#tricks' and await pg.query_selector('#tclock') is None, 'leaving goes where the student was headed')
        # the coach's page
        await pg.evaluate("location.hash='team'"); await pg.wait_for_timeout(300)
        await pg.fill('#teamin', '\n'.join(codes) + '\nEITR1.bogus\n' + codes[0]); await pg.click('[data-act="teamRead"]'); await pg.wait_for_timeout(300)
        rows = await pg.evaluate("[...document.querySelectorAll('#teamout tbody tr')].map(r => [...r.cells].map(c => c.innerText.trim()))")
        check(len(rows) == 4 and rows[0][0] == 'Ben' and rows[1][0] == 'Ana' and rows[2][0] == 'Student 3' and rows[3][0].startswith('Average'), f'team table {rows}')
        check(await pg.evaluate("document.querySelectorAll('.teammiss li').length") >= 1, 'most-missed problems listed')
        check('couldn’t be read' in await pg.inner_text('#teamout'), 'a bad code is reported')
        check('pasted more than once' in await pg.inner_text('#teamout'), 'a code pasted twice is counted once')
        await pg.screenshot(path='/tmp/claude-0/-home-claude/95553048-2e74-515a-bf44-6ee128d0757f/scratchpad/team_page.png', full_page=True)
        # math has spoken labels
        lab = await pg.evaluate("[...document.querySelectorAll('.katex')].slice(0, 400).every(k => k.getAttribute('role') === 'img' && (k.getAttribute('aria-label') || '').trim().length > 0)")
        check(lab, 'every piece of math has a label')
        for W in [390, 360]:
            await pg.set_viewport_size({'width': W, 'height': 800}); await pg.wait_for_timeout(150)
            w = await pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
            check(w[0] <= w[1], f'team page fits at {W}px: {w}')
        check(not errs, 'page errors: ' + str(errs[:3]))
        await b.close()
asyncio.run(m())
print('TEAM E2E', 'OK' if not fails else f'{len(fails)} FAILURES')
sys.exit(1 if fails else 0)

# Browser check of the test review and estimation feedback: after a test, problems lost on tricks the student
# already knows are listed with what they cost; starred answers show how far off they were, in practice, in
# the round summary, on the test sheet and on the Progress page.
import asyncio, sys, os
from playwright.async_api import async_playwright
fails = []
SHOT = os.environ.get('SHOTS')  # a folder for screenshots, if wanted
def check(c, msg):
    if not c: fails.append(msg); print('FAIL', msg)
async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1100, 'height': 900}, device_scale_factor=2 if SHOT else 1); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/ns/dist/preview.html')
        await pg.evaluate("()=>{localStorage.setItem('eighty-in-ten:v1', JSON.stringify({v:1,level:'hs',settings:{},levels:{ms:{tricks:{},tests:[],days:{},misses:[]},hs:{tricks:{},tests:[],days:{},misses:[]}}})); location.reload()}")
        await pg.wait_for_function("window.NS && NS._state")
        # make every trick on the first 20 problems of a test "Accurate": 12 right of 12 at Contest
        known = await pg.evaluate("""(()=>{ const s=NS.readTestCode('HF-ZRJD-X'); const t=NS.buildTest(s.lv,s.seed,s.cols,s.diff);
            const ids=[...new Set(t.slice(0,20).map(p=>p.trick))];
            for (const id of ids) NS.store.data.levels.hs.tricks[id]={att:Array.from({length:12},()=>[1,60000]),n:12,ok:12,lesson:true};
            NS.store.save(); return ids.length; })()""")
        check(known > 3, f'{known} known tricks set up')
        await pg.evaluate("location.hash='test'"); await pg.wait_for_timeout(250)
        await pg.fill('#tcode', 'HF-ZRJD-X'); await pg.click('[data-act="codeStart"][data-paper="1"]'); await pg.wait_for_timeout(300)
        # answer 1–12 with a wrong "1" on #3 and #7, blanks on #5 and #9 (skips), and starred #10 off by about 3%
        await pg.evaluate("""(()=>{ const T=NS._state.test;
            const ans=p=>p.a.form==='money'?NS.money(p.a.v).replace('−','-'):p.a.form==='dec'&&!p.a.v.isInt()?p.a.v.toDecStr().replace(/^(-?)0\\./,'$1.'):p.a.v.toMixedStr();
            for (let i=0;i<12;i++){ const inp=document.querySelector('#a'+i); let v=ans(T.probs[i]);
              if (i===2||i===6) v='1'; if (i===4||i===8) v='';
              if (T.probs[i].a.est) v=String(Math.round(T.probs[i].a.v.num()*1.03));
              inp.value=v; inp.dispatchEvent(new Event('input',{bubbles:true})); } })()""")
        await pg.click('[data-act="finishTest"]'); await pg.wait_for_timeout(150); await pg.click('#confirmbar .btn'); await pg.wait_for_timeout(400)
        card = await pg.evaluate("[...document.querySelectorAll('.card')].find(c => /You know these tricks/.test(c.innerText))?.innerText || ''")
        check('#5' in card and '#9' in card and 'skipped' in card, f'skips on known tricks listed: {card[:200]!r}')
        check('#3' in card and '#7' in card, 'wrong answers on known tricks listed')
        check('36 points' in card, 'the card says what they cost (4 × 9)')
        sheet = await pg.inner_text('main')
        check('3.0% high' in sheet, 'the starred answer on the sheet says how far off it was')
        if SHOT:
            el = await pg.evaluate_handle("[...document.querySelectorAll('.card')].find(c => /You know these tricks/.test(c.innerText))")
            await el.screenshot(path=f'{SHOT}/review_card.png')
        check(await pg.evaluate("(NS.store.data.levels.hs.est||[]).length") == 1, 'the starred answer from the test is saved')
        # estimation drill: feedback says how far off; the summary and Progress page show the spread
        await pg.evaluate("NS._state.test=null; location.hash='home'"); await pg.wait_for_timeout(200)
        await pg.click('[data-act="quickEst"]'); await pg.wait_for_timeout(300)
        texts = []
        for k, f in enumerate([1.02, 0.99, 1.07, 1.012, 0.97, 1.03, 1.0, 1.045, 0.93, 1.01]):
            await pg.evaluate(f"(()=>{{ const p=NS._state.session.cur; const i=document.querySelector('#sin'); i.value=String(Math.round(p.a.v.num()*{f})); }})()")
            await pg.click('[data-act="sSubmit"]'); await pg.wait_for_timeout(120)
            texts.append(await pg.inner_text('#sfb'))
            if NS_wait := await pg.evaluate("NS._state.session && NS._state.session.state==='shown'"):
                await pg.click('[data-act="sNext"]')
            await pg.wait_for_timeout(600)
        check(any('high' in t for t in texts) and any('low' in t for t in texts), f'feedback says how far off: {texts[:4]}')
        check(any('Within 5% is' in t for t in texts), 'a miss gives the 5% range')
        await pg.wait_for_function("document.querySelector('main').innerText.includes('How close your estimates were')", timeout=8000)
        summ = await pg.evaluate("[...document.querySelectorAll('.card')].find(c => /How close your estimates were/.test(c.innerText)).innerText")
        check('8 of 10 within 5%' in summ, f'round summary: {summ[:120]!r}')
        if SHOT:
            el = await pg.evaluate_handle("[...document.querySelectorAll('.card')].find(c => /How close your estimates were/.test(c.innerText))")
            await el.screenshot(path=f'{SHOT}/est_summary.png')
        await pg.evaluate("NS._state.session=null; location.hash='progress'"); await pg.wait_for_timeout(300)
        prog = await pg.inner_text('main')
        check('Estimation' in prog and 'Your last 11 starred answers' in prog, 'Progress page has the estimation section')
        if SHOT:
            el = await pg.evaluate_handle("[...document.querySelectorAll('.sect')].find(c => /Estimation/.test(c.innerText))")
            await el.screenshot(path=f'{SHOT}/est_progress.png')
        # the history survives a progress code
        ok = await pg.evaluate("(async()=>{ const c=await NS.exportProgress(NS.store.data); const r=await NS.readProgress(c); return r.data.levels.hs.est.length })()")
        check(ok == 11, f'starred history survives a progress code ({ok})')
        for W in [390, 360]:
            await pg.set_viewport_size({'width': W, 'height': 800}); await pg.wait_for_timeout(150)
            w = await pg.evaluate("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
            check(w[0] <= w[1], f'progress page fits at {W}px: {w}')
        check(not errs, 'page errors: ' + str(errs[:3]))
        await b.close()
asyncio.run(m())
print('REVIEW E2E', 'OK' if not fails else f'{len(fails)} FAILURES')
sys.exit(1 if fails else 0)

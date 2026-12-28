import re, json, time, sys
from playwright.sync_api import sync_playwright
import os
C=json.load(open(os.environ.get('CONTENT','src/content.json')))
W=C['words']
form2=[]
def owner(form):
    f=form.lower()
    for w in W:
        if f in w['forms']: return w
    return None
errors=[]; counts={}; speak_res=[]
MOCK='''window.webkitSpeechRecognition = window.SpeechRecognition = class { constructor(){ this.lang=''; } start(){ const t=window.__say||''; setTimeout(()=>{ const r=[{transcript:t, confidence:.9}]; r.isFinal=true; this.onresult&&this.onresult({results:[r]}); this.onend&&this.onend(); }, 200); } stop(){} abort(){} };'''
def run_items(pg, maxsteps=120, shots=None, answer_right=True):
    for k in range(maxsteps):
        pg.wait_for_timeout(120)
        if pg.locator('text=Stop for now').count() or pg.locator('text=Back to the path').count() or pg.locator('text=Skip these').count(): return 'end'
        t=None
        try:
          if True:
            pass
        except Exception: pass
        if pg.locator('text=/works ·/').count():
            if shots and 'grammar' not in counts: pg.wait_for_timeout(300); pg.screenshot(path=shots+'grammar.png')
            t='grammar'; pg.get_by_role('button', name=re.compile('Got it|J’ai compris')).click()
        elif pg.get_by_text('Which picture matches').count():
            t='picture'
            if shots and 'picture' not in counts: pg.screenshot(path=shots+'picture.png')
            btns=pg.locator('button.pic-choice')
            # find right one by svg equality is hard: click each? pick first
            btns.nth(0).click(); pg.wait_for_timeout(900)
            nb=pg.locator('.stage > button', has_text='Next')
            if nb.count(): nb.click()
        elif pg.locator('text=/^Try it ·/').count():
            t='gcheck'
            if shots and 'gcheck' not in counts: pg.screenshot(path=shots+'gcheck.png')
            pg.locator('button.choice').first.click(); pg.wait_for_timeout(1300)
            if shots and 'gcheck' not in counts: pg.screenshot(path=shots+'gcheck-after.png')
            nb=pg.locator('.stage > button', has_text='Next')
            if nb.count(): nb.click()
        elif pg.get_by_text('Write it with your finger').count():
            t='trace'
            if shots and 'trace' not in counts: pg.wait_for_timeout(600); pg.screenshot(path=shots+'trace.png')
            pg.get_by_role('button', name=re.compile('Skip|Next')).last.click()
        elif pg.locator('text=/^Tough word ·/').count():
            t='tough'
            if shots and 'tough' not in counts: pg.screenshot(path=shots+'tough.png')
            pg.locator('textarea#hook').fill('my hook %d' % counts.get('tough',0))
            pg.get_by_role('button', name=re.compile('Keep my hook|^Next')).last.click()
        elif pg.get_by_text('Say it aloud', exact=True).count():
            t='speak'
            said=pg.evaluate("(()=>{const e=document.querySelector('.said').cloneNode(true); e.querySelectorAll('rt').forEach(r=>r.remove()); return e.textContent})()")
            pg.evaluate("t=>{window.__say=t}", said if counts.get('speak',0)%2==0 else said.split(' ')[0])
            pg.locator('button.mic').first.click(); pg.wait_for_timeout(700)
            if shots and counts.get('speak',0)<2: pg.screenshot(path=shots+'speak%d.png'%counts.get('speak',0))
            speak_res.append(pg.locator('[role=status]').first.inner_text())
            nb=pg.locator('.stage button', has_text='Next')
            if not nb.count(): pg.locator('.stage button.mic').first.click(); pg.wait_for_timeout(700); nb=pg.locator('.stage button', has_text=re.compile('Next|Skip this'))
            nb.first.click()
        elif pg.get_by_text('Listen. What does it mean?').count():
            t='hear'
            if shots and 'hear' not in counts: pg.screenshot(path=shots+'hear.png')
            pg.locator('button.choice').first.click(); pg.wait_for_timeout(300)
            if shots and 'hear' not in counts: pg.screenshot(path=shots+'hear-after.png')
            pg.locator('.stage > button', has_text='Next').click()
        elif pg.get_by_text('Put the words in order').count():
            t='order'
            if shots and 'order' not in counts: pg.screenshot(path=shots+'order.png')
            en=pg.locator('h1').first.inner_text(); tgt=None
            for w in W:
                for e in w['ex']:
                    if e['en']==en: tgt=[s['t'] for s in e['segs'] if s['kind']=='word']
            for x in tgt:
                pg.locator('button.tile-free', has_text=re.compile('^'+re.escape(x)+'$', re.I)).first.click()
            pg.get_by_role('button', name='Check').click(); pg.wait_for_timeout(200)
            pg.locator('.stage button', has_text='Next').last.click()
        elif pg.get_by_text(re.compile('Write it in ')).count():
            t='translate'
            en=pg.locator('h1').first.inner_text(); sv=None
            for w in W:
                for e in w['ex']:
                    if e['en']==en: sv=''.join(s['t'] for s in e['segs'])
            if shots and 'translate' not in counts: pg.screenshot(path=shots+'translate-q.png')
            pg.locator('#tr').fill(sv if answer_right else 'nej'); pg.get_by_role('button', name='Check').click(); pg.wait_for_timeout(250)
            if shots and 'translate' not in counts: pg.screenshot(path=shots+'translate-a.png')
            pg.locator('form button[type=submit]').click()
        elif pg.get_by_text(re.compile('What do you think')).count():
            t='intro'
            if shots and 'intro' not in counts: pg.screenshot(path=shots+'intro.png')
            pg.locator('button.choice').first.click(); pg.wait_for_timeout(150)
            if shots and 'intro' not in counts: pg.screenshot(path=shots+'intro-after.png')
            pg.locator('aside button.btn-primary').click()
        elif pg.get_by_text(re.compile('What does')).count():
            t='meaning'
            try: tgt=pg.locator('.stage .w-new').first.inner_text(timeout=1500)
            except Exception: continue
            w=owner(tgt)
            right=w['en'].split(';')[0] if w else None
            b=pg.locator('button.choice', has_text=right) if (right and answer_right) else pg.locator('button.choice').first
            (b.first if b.count() else pg.locator('button.choice').first).click(); pg.wait_for_timeout(800)
            nb=pg.locator('.stage > button', has_text='Next')
            if nb.count(): nb.click()
        elif pg.locator('.stage .gap-slot').count() and not pg.locator('#answer').count():
            t='pick'
            if shots and 'pick' not in counts: pg.screenshot(path=shots+'pick.png')
            pg.locator('button.choice').first.click(); pg.wait_for_timeout(1200)
            nb=pg.locator('.stage > button', has_text='Next')
            if nb.count(): nb.click()
        elif pg.locator('#answer').count():
            t='write'
            pg.locator('#answer').fill('x'); pg.get_by_role('button',name='Check').click(); pg.wait_for_timeout(200); pg.locator('form button[type=submit]').click()
        elif pg.get_by_text('Listen, then write').count():
            t='listen'; pg.get_by_role('button', name='Skip', exact=True).last.click()
        elif pg.locator('article h1').count():
            t='story'
            if shots and 'story' not in counts: pg.screenshot(path=shots+'story.png')
            pg.locator('aside button.btn-primary').click()
        if t:
            counts[t]=counts.get(t,0)+1
        pg.wait_for_timeout(150)
    return 'timeout'

def put(pg, state):
    pg.evaluate("""s => new Promise(r => { const q = indexedDB.open('keyval-store'); q.onupgradeneeded=()=>q.result.createObjectStore('keyval'); q.onsuccess = () => { const tx = q.result.transaction('keyval','readwrite'); tx.objectStore('keyval').put(s, 'lagom-progress-v1'); tx.oncomplete = () => r(); }; })""", state)
    pg.evaluate("localStorage.clear()")
def get(pg):
    return pg.evaluate("""() => new Promise(r => { const q = indexedDB.open('keyval-store'); q.onsuccess = () => { const g = q.result.transaction('keyval').objectStore('keyval').get('lagom-progress-v1'); g.onsuccess = () => r(g.result); }; })""")

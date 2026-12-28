# Tâche 1 : réponses d'une série de suédois dans le journal fin (temps de réponse, mot confondu) et abandon.
import re, json
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':390,'height':844}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/')
    pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,langs:['sv'],wake:'07:00',sleep:'23:00',goals:['langues'],material:[],zones:[],likes:[]})); }"""); pg.reload(); pg.wait_for_timeout(800)
    pg.locator('.sh-card', has_text='suédois').first.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(2500)
    for i in range(70):
        btn=pg.locator('button:not([disabled])', has_text=re.compile(r'^(Continuer|Suivant|J’ai compris|Compris|C’est parti|Je connais|OK)', re.I))
        if btn.count():
            try: btn.first.click(timeout=2000)
            except Exception: pass
        else:
            o=pg.locator('.stage button.choice:not([disabled]), .stage .pic-choice:not([disabled])')
            if o.count(): o.last.click(timeout=2000); pg.wait_for_timeout(300)
            elif pg.get_by_role('button', name='Passer').count(): pg.get_by_role('button', name='Passer').first.click(timeout=2000)
        pg.wait_for_timeout(400)
        if i==45: pg.screenshot(path='/tmp/shots/jr-lang.png')
    pg.get_by_role('button', name='Pause et retour').click(); pg.wait_for_timeout(500)
    fine=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events-fine')||'[]')")
    ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events'))")
    print('answers', len(fine), [ (e['act']['id'], e['out']) for e in fine[:6]])
    print('session-end', [e['out'] for e in ev if e['type']=='session-end'])
ok = len(fine)>=5 and all(isinstance(e['out']['ms'],int) for e in fine) and any(e['out'].get('err')=='confusion' and e['out'].get('with') for e in fine) and any(e['type']=='session-end' and e['out']['done'] is False for e in ev)
print('fails', [] if ok else ['journal langue'])
print('errors', errors)

import re, json
# A4 « Dormir moins bête » : entrée dans Maintenant et Apprendre une heure avant le coucher, 5 cartes plein écran
# (insolite, mot, art ou vin, révision ou montagne, énigme), 3 réactions, événement `react` sans autre donnée,
# « Bonne nuit », puis le lendemain la réponse de l'énigme dans Maintenant. Captures iPad et téléphone.
from playwright.sync_api import sync_playwright
errors=[]
SET = """(off) => { const d=new Date(Date.now()+off*60e3); const hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, sleep:hm, wake:'07:00', goals:[], langs:['ru'], material:[], zones:[], likes:[]})); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'phone':(390,844),'ipad':(1180,820)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        # hors de la fenêtre (coucher dans 5 h) : pas d'entrée
        pg.evaluate(SET, 300); pg.reload(); pg.wait_for_timeout(700)
        if pg.locator('.bt-entry').count(): errors.append(f'{name}: entrée visible hors de la fenêtre')
        # coucher dans 30 min : entrée dans Maintenant et dans Apprendre
        pg.evaluate(SET, 30); pg.reload(); pg.wait_for_timeout(700)
        if pg.locator('.bt-entry').count()!=1: errors.append(f'{name}: entrée absente de Maintenant')
        pg.get_by_role('button', name='Apprendre', exact=True).first.click(); pg.wait_for_timeout(400)
        if pg.locator('.bt-entry').count()!=1: errors.append(f'{name}: entrée absente d’Apprendre')
        pg.locator('.bt-entry').click(); pg.wait_for_timeout(1500)
        cards=pg.locator('.bt-card:not(.bt-end)')
        n=cards.count(); kicks=[cards.nth(i).locator('.bt-kick').inner_text().lower() for i in range(n)]
        print(name, n, kicks)
        if n!=5: errors.append(f'{name}: {n} cartes au lieu de 5')
        if not any('insolite' in k for k in kicks) or not any('un mot' in k for k in kicks) or 'nigme' not in kicks[-1]: errors.append(f'{name}: composition {kicks}')
        if pg.locator('.bt input, .bt .opt, .bt [data-choice]').count(): errors.append(f'{name}: un test dans le rituel')
        pg.screenshot(path=f'/tmp/shots/bt-{name}-1.png')
        for i in range(n):
            pg.locator(f'#bt-{i} .bt-r').nth(i%3).click(); pg.wait_for_timeout(500)
            if i==1: pg.screenshot(path=f'/tmp/shots/bt-{name}-2.png')
        pg.screenshot(path=f'/tmp/shots/bt-{name}-end.png')
        if not pg.locator('.bt-end').is_visible() or 'Bonne nuit' not in pg.locator('.bt-end').inner_text(): errors.append(f'{name}: pas de « Bonne nuit »')
        if pg.locator('.bt-end button').count()!=1: errors.append(f'{name}: une suite est proposée après « Bonne nuit »')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type==='react')")
        if len(ev)!=5: errors.append(f'{name}: {len(ev)} événements react')
        for e in ev:
            extra=set(e)-{'id','r','v','device','t','type','kind','ctx','act'}
            if extra: errors.append(f'{name}: champs en trop {extra}')
            if any(v is not None for v in (e.get('ctx') or {}).values()): errors.append(f'{name}: contexte envoyé {e.get("ctx")}')
            if e['r'] not in ('savais','waouh','encore'): errors.append(f'{name}: réaction {e["r"]}')
        pg.locator('.bt-end button').click(); pg.wait_for_timeout(400)
        if pg.locator('.bt').count(): errors.append(f'{name}: le rituel ne se ferme pas')
        if pg.locator('.bt-entry').count(): errors.append(f'{name}: entrée encore là après le rituel')
        bt=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-bedtime'))")
        if bt.get('riddle') is None: errors.append(f'{name}: énigme non gardée')
        # le lendemain matin : réponse dans Maintenant
        pg.evaluate("() => { const b=JSON.parse(localStorage.getItem('lagom-bedtime')); b.night='2000-01-01'; b.t=Date.now()-10*3600e3; localStorage.setItem('lagom-bedtime', JSON.stringify(b)); }")
        pg.evaluate(SET, 300); pg.reload(); pg.wait_for_timeout(700)
        y=pg.locator('.bt-yday')
        if y.count()!=1 or 'hier soir' not in y.inner_text().lower() or 'Pourquoi' not in y.inner_text(): errors.append(f'{name}: réponse de l’énigme absente le lendemain')
        else: y.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/bt-{name}-matin.png'); print(name, y.inner_text().replace('\n',' | ')[:160])
        ctx.close()
    b.close()
print('errors', errors)

import re, json, sys
from playwright.sync_api import sync_playwright
mod=sys.argv[1]; errors=[]; seen={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':1180,'height':820}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(500)
    pg.evaluate("m => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true})); localStorage.setItem('lagom-lang','k:'+m); }", mod); pg.reload(); pg.wait_for_timeout(1200)
    pg.screenshot(path=f'/tmp/shots/know-{mod}-home.png')
    for rnd in range(2):
        (pg.locator('.km-learn').first if pg.locator('.km-learn').count() and rnd==0 else pg.locator('button', has_text='Une autre série').first).click(); pg.wait_for_timeout(400)
        for k in range(80):
            if pg.get_by_text('Bien joué.').count(): break
            kick=pg.locator('.know-kicker').first.inner_text() if pg.locator('.know-kicker').count() else (pg.locator('h1').first.inner_text()[:30])
            key=kick.split('·')[0].strip(); 
            if key not in seen: pg.screenshot(path=f'/tmp/shots/know-{mod}-{len(seen)}.png')
            seen[key]=seen.get(key,0)+1
            if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
            if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
            elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(150); pg.get_by_role('button', name='Je savais').click()
            else:
                for t in range(9):
                    pg.locator('.stage button.choice:not([disabled])').first.click(); pg.wait_for_timeout(120)
                    if pg.get_by_role('button', name=re.compile('Continuer')).count(): break
                if key=="Dans l'ordre": pg.screenshot(path=f'/tmp/shots/know-{mod}-seq-done.png')
                if k==3 and rnd==0: pg.screenshot(path=f'/tmp/shots/know-{mod}-fb.png')
                pg.get_by_role('button', name=re.compile('Continuer')).click()
            pg.wait_for_timeout(150)
        print('round', rnd, 'end:', pg.get_by_text('Bien joué.').count())
        if rnd==0: pg.screenshot(path=f'/tmp/shots/know-{mod}-end.png')
    s=pg.evaluate("m => JSON.parse(localStorage.getItem('lagom-know-'+m+'-mirror'))", mod)
    print('introduced', len(s['introduced']), 'cards', len(s['cards']), 'kinds', seen)
    pg.get_by_role('button', name=re.compile('Arrêter')).click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='← Apprendre').click(); pg.wait_for_timeout(400)
    pg.screenshot(path=f'/tmp/shots/know-picker.png', full_page=True)
    print('errors', errors); b.close()

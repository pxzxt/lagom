import re
# Catalogue (tâche 1c0) dans l'app : une activité du nouveau catalogue lancée depuis Maintenant
# montre son premier pas et son astuce pendant le minuteur. python3 tools/tests/catalog_ui.py
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['calme','orga'], langs:[], material:[], zones:[], likes:[], engine:'v2'})); localStorage.setItem('lagom-mood', JSON.stringify([{t:Date.now(), mood:'stresse'}])); }")
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(400)
        found=False
        for k in range(8):
            cards=pg.locator('.sh-card', has_text='sans écran')
            if not cards.count():
                pg.locator('.sh-card').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(250)
                continue
            cards.first.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(300)
            if pg.locator('.sh-active-tip').count(): found=True; break
            pg.get_by_role('button', name='Arrêter').click(); pg.wait_for_timeout(300)
            pg.locator('.sh-card', has_text='sans écran').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(300)
        if not found: errors.append(f'{tag}: aucune activité avec astuce lancée')
        else:
            t=pg.locator('.sh-active').inner_text(); print(tag, t.replace('\n',' | '))
            if 'L’astuce' not in t or not pg.locator('.sh-active-step').inner_text().strip(): errors.append(f'{tag}: premier pas ou astuce manquant')
            pg.locator('.sh-active').screenshot(path=f'/tmp/shots/cat-{tag}-active.png')
            pg.get_by_role('button', name='J’ai fini').click(); pg.wait_for_timeout(300)
            ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')).map(e=>e.type+':'+(e.act&&e.act.id))")
            if not any(e.startswith('do:v:') for e in ev): errors.append(f'{tag}: activité finie non notée ({ev[-4:]})')
        ctx.close()
    b.close()
print('errors', errors)

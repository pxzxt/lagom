import re
# Moteur v2 dans l'interface : humeur en un geste, raisons, « Nouveau pour toi », choix dans Moi,
# et l'humeur jamais écrite dans lagom-events (night/MOTEUR-V2.md §9).
import json
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.add_init_script("try{localStorage.getItem('lagom-stats')||localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['calme','langues'], langs:['sv'], material:[], zones:[], likes:['dehors'], engine:'v2'})); }""")
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(300)
        n0=pg.locator('.sh-card').count()
        if n0!=3: errors.append(f'{tag}: {n0} cartes v2')
        pg.locator('.sh-ck-sum').click(); pg.wait_for_timeout(200)
        pg.get_by_role('group', name='Humeur').get_by_role('button', name='Stressé').click(); pg.wait_for_timeout(300)
        pg.screenshot(path=f'/tmp/shots/e2-{tag}-now.png', full_page=True)
        cards=[pg.locator('.sh-card').nth(i).inner_text().replace('\n',' | ') for i in range(pg.locator('.sh-card').count())]
        print(tag,'stressé',cards)
        if len(cards)!=3: errors.append(f'{tag}: {len(cards)} cartes après humeur')
        if not any('sans écran' in c for c in cards): errors.append(f'{tag}: rien hors écran')
        pg.get_by_role('button', name='OK').click(); pg.wait_for_timeout(200)
        if 'Stressé' not in pg.locator('.sh-ck-sum').inner_text(): errors.append(f'{tag}: humeur absente du résumé')
        pg.locator('.sh-card').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(200)
        pg.locator('.sh-card', has_text='sans écran').first.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='J’ai fini').click(); pg.wait_for_timeout(200)
        st=pg.evaluate("() => ({ev: localStorage.getItem('lagom-events'), mood: localStorage.getItem('lagom-mood')})")
        if 'stresse' in (st['ev'] or '') or '"mood"' in (st['ev'] or ''): errors.append(f'{tag}: humeur dans lagom-events')
        if 'stresse' not in (st['mood'] or ''): errors.append(f'{tag}: humeur non gardée localement')
        print(tag,'events', [e['type'] for e in json.loads(st['ev'])])
        pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('.sh-row').first.click(); pg.wait_for_timeout(300)
        eng=pg.locator('.sh-engine')
        if not eng.count(): errors.append(f'{tag}: pas de réglage moteur')
        else:
            eng.scroll_into_view_if_needed(); txt=eng.inner_text(); print(tag,'moi',txt.replace('\n',' | '))
            if 'Ce que Lagom a compris de toi' not in txt: errors.append(f'{tag}: pas de « compris »')
            eng.screenshot(path=f'/tmp/shots/e2-{tag}-moi.png')
            eng.get_by_role('button', name='Qui apprend aussi tes habitudes (en essai)').click(); pg.wait_for_timeout(200)
            if pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-profile')).engine")!='v3': errors.append(f'{tag}: choix v3')
            pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(300)
            n3=pg.locator('.sh-card').count(); print(tag,'v3 cartes',[pg.locator('.sh-card-title').nth(i).inner_text() for i in range(n3)])
            if n3!=3: errors.append(f'{tag}: {n3} cartes v3')
            pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300); pg.locator('.sh-row').first.click(); pg.wait_for_timeout(300); eng=pg.locator('.sh-engine')
            eng.get_by_role('button', name='Classique').click(); pg.wait_for_timeout(200)
            if pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-profile')).engine")!='v1': errors.append(f'{tag}: retour au classique')
        ctx.close()
    b.close()
print('errors', errors)

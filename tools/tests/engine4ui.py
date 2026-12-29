import re
# Moteur v4 (bandit contextuel bayésien, tâche 1b3) dans l'interface : choix dans Moi, 3 cartes,
# avec 4 semaines d'historique ; le réglage se garde et les anciennes données restent.
import json
from playwright.sync_api import sync_playwright
errors=[]
HIST = """() => { const ev=[]; const now=Date.now(); const ids=[['c:sm10','corps'],['v:lire','vie'],['k:new','savoir']];
  for (let d=28; d>=1; d--) for (const h of [8,20]) { const t=now-d*864e5+(h-new Date(now).getHours())*36e5;
    for (const [id,dom] of ids) ev.push({t, type:'show', id, dom, place:'maison', energy:2, free_min:30});
    const k = h===8 ? 0 : 1; ev.push({t:t+6e4, type:'start', id:ids[k][0], dom:ids[k][1]}, {t:t+6e5, type:'do', id:ids[k][0], dom:ids[k][1], min:10}); }
  localStorage.setItem('lagom-events', JSON.stringify(ev)); return ev.length; }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['forme','culture'], langs:[], material:[], zones:[], likes:['dehors']})); }""")
        n_ev=pg.evaluate(HIST)
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('.sh-row').first.click(); pg.wait_for_timeout(300)
        eng=pg.locator('.sh-engine')
        if not eng.count(): errors.append(f'{tag}: pas de réglage moteur'); ctx.close(); continue
        eng.scroll_into_view_if_needed()
        eng.get_by_role('button', name='Qui teste ce qui marche pour toi (en essai)').click(); pg.wait_for_timeout(200)
        if pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-profile')).engine")!='v4': errors.append(f'{tag}: choix v4')
        eng.screenshot(path=f'/tmp/shots/e4-{tag}-moi.png')
        pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(400)
        n=pg.locator('.sh-card').count(); titles=[pg.locator('.sh-card-title').nth(i).inner_text() for i in range(n)]
        print(tag,'v4 cartes',titles)
        if n!=3: errors.append(f'{tag}: {n} cartes v4')
        pg.screenshot(path=f'/tmp/shots/e4-{tag}-now.png', full_page=False)
        pg.locator('.sh-card').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(300)
        if pg.locator('.sh-card').count()!=3: errors.append(f'{tag}: cartes après Passer')
        left=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')).length")
        if left < n_ev: errors.append(f'{tag}: événements perdus {left} < {n_ev}')
        ctx.close()
    b.close()
print('errors', errors)

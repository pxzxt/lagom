import re, json
# Fin de la tâche 1b2 dans l'interface :
#  - Maintenant (moteur v3) : la variante tirée au hasard est notée dans l'événement « show » (act.mrt)
#  - Moi : l'expérience « court ou long ? » et le rappel unique 10 min avant le pic, exporté au calendrier (.ics)
#  - Savoirs : règle des 85 % → 5 choix quand tout est réussi, 3 choix quand ça coince
# python3 tools/tests/level2b_ui.py   (aperçu lancé sur le port 4173)
from playwright.sync_api import sync_playwright
errors=[]
SEED_OPENS = """() => { const ev=[]; const now=Date.now(); for(let d=1; d<=14; d++){ const t=new Date(now-d*864e5); t.setHours(8,5,0,0); ev.push({v:1,t:+t,type:'show',kind:'shown',act:{id:'x'+d,dom:'vie'}}); const u=new Date(now-d*864e5); u.setHours(20,30,0,0); if(d%2) ev.push({v:1,t:+u,type:'show',kind:'shown',act:{id:'y'+d,dom:'vie'}}); }
  localStorage.setItem('lagom-events', JSON.stringify(ev)); }"""
def fine(ok):
    return "m => localStorage.setItem('lagom-events-fine', JSON.stringify([...Array(20)].map((_,i)=>({v:1,t:Date.now()-1000+i,type:'answer',act:{id:'know:'+m+':c'+i},out:{ok:%s}}))))" % ('true' if ok else 'false')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block', accept_downloads=True); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['calme','langues'], langs:['sv'], material:[], zones:[], likes:['dehors'], engine:'v3'})); localStorage.setItem('lagom-mrt-p','1'); }")
        pg.evaluate(SEED_OPENS)
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(400)
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events'))")
        shows=[e for e in ev if e.get('type')=='show' and e['act'].get('mrt')]
        print(tag,'variantes', [e['act']['mrt'] for e in shows])
        if len(shows)!=3 or not all(re.fullmatch(r'court:[ab]', e['act']['mrt']) for e in shows): errors.append(f'{tag}: variante absente des « show » ({len(shows)})')
        if pg.locator('.sh-card').count()!=3: errors.append(f'{tag}: cartes {pg.locator(".sh-card").count()}')
        pg.screenshot(path=f'/tmp/shots/l2b-{tag}-now.png', full_page=True)
        # Moi : expérience + rappel
        pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('.sh-row').first.click(); pg.wait_for_timeout(300)
        eng=pg.locator('.sh-engine'); eng.scroll_into_view_if_needed(); txt=eng.inner_text(); print(tag,'moi',txt.replace('\n',' | '))
        if 'court ou long' not in txt or 'pas encore assez de données (3 moments mesurés' not in txt: errors.append(f'{tag}: résumé de l’expérience')
        if '07:50' not in txt: errors.append(f'{tag}: rappel 07:50 attendu (pic 8 h)')
        eng.screenshot(path=f'/tmp/shots/l2b-{tag}-moi.png')
        with pg.expect_download() as dl: eng.get_by_role('button', name='Mettre ce rappel dans mon calendrier').click()
        ics=open(dl.value.path()).read(); print(tag,'ics', ics.replace('\r\n',' / ')[:400])
        for need in ['T080000', 'RRULE:FREQ=DAILY', 'TRIGGER:-PT10M', 'SUMMARY:Lagom']:
            if need not in ics: errors.append(f'{tag}: .ics sans {need}')
        ctx.close()
    # Savoirs : nombre de choix selon la réussite récente du module (iPad)
    for (ok, want) in [(True, 5), (False, 3)]:
        ctx=b.new_context(viewport={'width':1180,'height':820}, service_workers='block'); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("m => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true})); localStorage.setItem('lagom-lang','k:'+m); }", 'quotidien')
        pg.evaluate(fine(ok), 'quotidien'); pg.reload(); pg.wait_for_timeout(1200)
        counts=[]
        for rnd in range(2):
            (pg.locator('.km-learn').first if rnd==0 else pg.locator('button', has_text='Une autre série').first).click(); pg.wait_for_timeout(400)
            for k in range(80):
                if pg.get_by_text('Bien joué.').count(): break
                pg.evaluate(fine(ok), 'quotidien')  # le niveau reste celui voulu pour la carte suivante
                if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
                if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
                elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(150); pg.get_by_role('button', name='Je savais').click()
                else:
                    n=pg.locator('.stage button.choice').count(); counts.append(n)
                    if n==want and not pg.locator('.l2b-shot').count(): pg.screenshot(path=f'/tmp/shots/l2b-know-{want}.png')
                    for t in range(9):
                        pg.locator('.stage button.choice:not([disabled])').first.click(); pg.wait_for_timeout(120)
                        if pg.get_by_role('button', name=re.compile('Continuer')).count(): break
                    pg.evaluate(fine(ok), 'quotidien')
                    pg.get_by_role('button', name=re.compile('Continuer')).click()
                pg.wait_for_timeout(150)
        print('savoir', 'réussi' if ok else 'raté', 'choix vus', counts)
        if want not in counts: errors.append(f'savoir: aucun écran à {want} choix ({counts})')
        # les questions à choix fixes (réponse + mauvaises réponses écrites) gardent leur nombre : seul le 3 ou le 5 calculé change
        if ok and 3 in counts: errors.append(f'savoir: 3 choix alors que tout est réussi ({counts})')
        ctx.close()
    b.close()
print('errors', errors)

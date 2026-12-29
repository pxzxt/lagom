import re, json
# 1d Plans « Quand… alors je… » : bouton « Je le planifie » sur une proposition et sur le défi du jour,
# choix rapides (situations, temps libres, action), champ libre, tâche créée dans Journée avec `plan`,
# export calendrier (.ics), le lendemain « C'était prévu : tu l'as fait ? » -> événement `transfer`,
# texte libre jamais dans un événement, aucune tâche existante perdue. Captures iPad et téléphone.
from playwright.sync_api import sync_playwright
errors=[]
PROFILE = """() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, sleep:'23:30', wake:'06:00', goals:['social'], langs:['sv'], material:[], zones:[], likes:[], age:'25-34', life:'salarie', vibe:'doux', country:'CH', social:'duo', frein:'temps'}))"""
OLD_TASK = """() => localStorage.setItem('lagom-tasks', JSON.stringify([{id:'old1', title:'Tâche existante', date:'2026-01-01', time:'10:00', dur:30, repeat:'daily', cat:'perso', done:{}}]))"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'phone':(390,844),'ipad':(1180,820)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block', accept_downloads=True); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate(PROFILE); pg.evaluate(OLD_TASK); pg.reload(); pg.wait_for_timeout(800)
        btn=pg.locator('.sh-card .pl-btn')
        if btn.count()<1: errors.append(f'{name}: pas de « Je le planifie » sur les propositions'); ctx.close(); continue
        title=pg.locator('.sh-card').first.locator('.sh-card-title').inner_text()
        btn.first.click(); pg.wait_for_timeout(400)
        sheet=pg.locator('.pl-sheet')
        if not sheet.count(): errors.append(f'{name}: la feuille ne s’ouvre pas'); ctx.close(); continue
        nsit=sheet.locator('.pl-when .chip').count(); nmom=sheet.locator('.pl-mom .chip').count(); nact=sheet.locator('.pl-act .chip').count()
        print(name, 'situations', nsit, 'moments', nmom, 'actions', nact)
        if nsit<5 or nmom<2 or nact<2: errors.append(f'{name}: choix rapides manquants {nsit} {nmom} {nact}')
        if title not in sheet.locator('.pl-act').inner_text(): errors.append(f'{name}: l’action ne reprend pas la proposition')
        sheet.locator('.pl-when .chip').nth(3).click()   # je rentre chez moi
        sheet.locator('.pl-mom .chip').nth(1).click()
        sentence=sheet.locator('.pl-sentence').inner_text()
        print(name, sentence)
        if not sentence.startswith('« Quand je rentre chez moi, alors je'): errors.append(f'{name}: phrase {sentence}')
        pg.screenshot(path=f'/tmp/shots/pl-{name}-sheet.png', full_page=False)
        sheet.locator('.pl-save').click(); pg.wait_for_timeout(300)
        if 'C’est prévu' not in sheet.inner_text(): errors.append(f'{name}: pas de confirmation')
        with pg.expect_download() as dl: sheet.locator('.pl-ics').click()
        ics=open(dl.value.path()).read()
        if 'BEGIN:VEVENT' not in ics: errors.append(f'{name}: .ics vide')
        pg.screenshot(path=f'/tmp/shots/pl-{name}-ok.png')
        sheet.locator('.pl-ok').click(); pg.wait_for_timeout(300)
        tasks=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-tasks'))")
        if not any(t['id']=='old1' for t in tasks): errors.append(f'{name}: tâche existante perdue')
        plans=[t for t in tasks if t.get('plan')]
        if len(plans)!=1 or not plans[0].get('time') or plans[0]['plan']['when']!='je rentre chez moi': errors.append(f'{name}: tâche du plan {plans}')
        # défi du jour, avec champs libres
        pg.locator('.sh-seg button', has_text='Défi du jour').click(); pg.wait_for_timeout(300)
        cb=pg.locator('.sh-ch .pl-btn')
        if cb.count()!=1: errors.append(f'{name}: pas de « Je le planifie » sur le défi')
        else:
            cb.click(); pg.wait_for_timeout(300)
            pg.locator('.pl-when-free').fill('je pose mon sac secretmot'); pg.locator('.pl-act-free').fill('je mets mes baskets')
            s2=pg.locator('.pl-sentence').inner_text()
            if s2!='« Quand je pose mon sac secretmot, alors je mets mes baskets. »': errors.append(f'{name}: phrase libre {s2}')
            pg.locator('.pl-save').click(); pg.wait_for_timeout(200); pg.locator('.pl-ok').click()
        # le texte libre n'entre jamais dans un événement
        evs=pg.evaluate("() => localStorage.getItem('lagom-events')||''")
        if 'secretmot' in evs or 'baskets' in evs: errors.append(f'{name}: texte libre dans les événements')
        plan_ev=[e for e in json.loads(evs) if e['type']=='plan']
        if len(plan_ev)!=2: errors.append(f'{name}: {len(plan_ev)} événements plan')
        # Journée montre la tâche
        pg.get_by_role('button', name='Journée', exact=True).first.click(); pg.wait_for_timeout(400)
        day=pg.locator('main').inner_text()
        print(name, 'journée contient la tâche :', plans[0]['title'] in day or 'Demain' in day)
        # le lendemain : on recule la date des plans d'un jour
        pg.evaluate("() => { const d=new Date(Date.now()-864e5); const y=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); const t=JSON.parse(localStorage.getItem('lagom-tasks')).map(x=>x.plan?{...x,date:y}:x); localStorage.setItem('lagom-tasks', JSON.stringify(t)); }")
        pg.get_by_role('button', name='Maintenant', exact=True).first.click(); pg.wait_for_timeout(400)
        chk=pg.locator('.pl-check')
        if chk.count()!=1 or 'Tu l’as fait' not in chk.inner_text(): errors.append(f'{name}: pas de question le lendemain')
        else:
            chk.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/pl-{name}-check.png')
            pg.locator('.pl-yes').click(); pg.wait_for_timeout(300)
            if pg.locator('.pl-check').count()!=1: errors.append(f'{name}: le second plan n’est pas demandé')
            else: pg.locator('.pl-no').click(); pg.wait_for_timeout(300)
            if pg.locator('.pl-check').count(): errors.append(f'{name}: la question reste après réponse')
            tr=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')).filter(e=>e.type==='transfer')")
            if [e['kind'] for e in tr]!=['transfer','transfer'] or [e['out']['done'] for e in tr]!=[True, False]: errors.append(f'{name}: transfer {tr}')
            tasks=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-tasks'))")
            if len(tasks)!=3 or not any(t['id']=='old1' for t in tasks): errors.append(f'{name}: tâches après réponse {len(tasks)}')
            done=[t for t in tasks if t.get('plan',{}).get('did')]
            if len(done)!=1 or not done[0]['done'].get(done[0]['date']): errors.append(f'{name}: plan fait non coché')
        pg.reload(); pg.wait_for_timeout(500)
        if pg.locator('.pl-check').count(): errors.append(f'{name}: question reposée après rechargement')
        ctx.close()
    b.close()
print('errors', errors)

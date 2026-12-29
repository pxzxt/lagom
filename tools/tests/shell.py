import re
from playwright.sync_api import sync_playwright
errors=[]
def S(pg,n): pg.screenshot(path=f'/tmp/shots/sh-{n}.png', full_page=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.add_init_script("try{localStorage.getItem('lagom-stats')||localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        # an older install: English started, the training app was open
        pg.evaluate("""() => { localStorage.setItem('lagom-lang','t:muscu'); localStorage.setItem('lagom-progress-en-mirror', JSON.stringify({settings:{name:'Tyvan'}, introduced:['w1','w2'], cards:{w1:{due:0},w2:{due:9e15}}})); }""")
        pg.reload(); pg.wait_for_timeout(900); S(pg,f'{tag}-onb1')
        assert pg.locator('input').first.input_value()=='Tyvan', 'name prefilled'
        # premier lancement en 90 s (tâche 8) : prénom, un choix, mini-série de 3, puis « Tu viens de reprendre 3 minutes »
        pg.get_by_role('button', name='Continuer').click(); pg.wait_for_timeout(200)
        S(pg,f'{tag}-onb2'); pg.get_by_role('button', name='Bouger un peu', exact=True).click(); pg.wait_for_timeout(200)
        for k in range(3): pg.get_by_role('button', name='C’est fait').click(); pg.wait_for_timeout(150)
        S(pg,f'{tag}-onb3'); pg.get_by_role('button', name='Commencer').click(); pg.wait_for_timeout(600); print(tag,'landed', pg.locator('h1').first.inner_text())
        # le reste du profil arrive au fil des jours : on le règle ici comme avant pour la suite du test
        pg.evaluate("""() => { const p = JSON.parse(localStorage.getItem('lagom-profile')); Object.assign(p, { goals: ['culture','forme','langues'], likes: ['dehors'], material: ['elastiques','halteres','salle'], zones: ['epaule','nuque'], pending: [] }); localStorage.setItem('lagom-profile', JSON.stringify(p)); }""")
        pg.reload(); pg.wait_for_timeout(900); pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(300)
        S(pg,f'{tag}-now')
        n=pg.locator('.sh-card').count(); titles=[pg.locator('.sh-card-title').nth(i).inner_text() for i in range(n)]
        print(tag,'cards',n,titles)
        # pass one, see it replaced
        first=titles[0]; pg.locator('.sh-card').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(300)
        print(tag,'after skip', [pg.locator('.sh-card-title').nth(i).inner_text() for i in range(pg.locator('.sh-card').count())])
        # change context: transports, fatigué, 5 min
        pg.locator('.sh-ck-sum').click(); pg.wait_for_timeout(200)
        pg.get_by_role('group', name='Où es-tu').get_by_role('button', name='Transports').click()
        pg.get_by_role('group', name='Énergie').get_by_role('button', name='Fatigué').click()
        pg.get_by_role('group', name='Temps disponible').get_by_role('button', name='5 min', exact=True).click(); pg.wait_for_timeout(300)
        print(tag,'5min transports', [pg.locator('.sh-card').nth(i).inner_text().replace('\n',' | ') for i in range(pg.locator('.sh-card').count())])
        pg.get_by_role('group', name='Où es-tu').get_by_role('button', name='Maison').click()
        pg.get_by_role('group', name='Temps disponible').get_by_role('button', name='30 min', exact=True).click(); pg.wait_for_timeout(300)
        # do a no-screen activity -> timer
        off=pg.locator('.sh-card', has_text='sans écran').first
        if off.count():
            off.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(400); S(pg,f'{tag}-timer')
            pg.get_by_role('button', name='J’ai fini').click(); pg.wait_for_timeout(200)
        # Journée: add a timed task now+1h, and an untimed one
        pg.get_by_role('button', name='Journée', exact=True).click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='Ajouter', exact=False).first.click(); pg.wait_for_timeout(200)
        pg.locator('.sh-sheet input').first.fill('Réunion client')
        import datetime; t=(datetime.datetime.now()+datetime.timedelta(hours=1)).strftime('%H:00')
        pg.locator('.sh-sheet input[type=time]').fill(t); pg.wait_for_timeout(100)
        pg.locator('.sh-sheet select').first.select_option('90')
        pg.locator('.sh-sheet select').nth(1).select_option('weekdays')
        pg.get_by_role('button', name='Travail').click(); pg.get_by_role('button', name='Enregistrer').click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='Ajouter', exact=False).first.click(); pg.locator('.sh-sheet input').first.fill('Appeler le garage'); pg.get_by_role('button', name='Enregistrer').click(); pg.wait_for_timeout(300)
        print(tag,'slots', pg.locator('.sh-slot').count(), 'tasks', pg.locator('.sh-task').count())
        if pg.locator('.sh-slot').count():
            pg.locator('.sh-slot-head').first.click(); pg.wait_for_timeout(300); S(pg,f'{tag}-day-open')
            if pg.locator('.sh-idea').count(): pg.locator('.sh-idea').first.click(); pg.wait_for_timeout(300)
        pg.locator('.sh-task', has_text='Appeler le garage').locator('.sh-tick').click(); pg.wait_for_timeout(200)
        pg.locator('.sh-row-add input').fill('Guitare'); pg.locator('.sh-row-add select').select_option('20'); pg.locator('.sh-row-add').get_by_role('button', name='Ajouter').click(); pg.wait_for_timeout(200)
        S(pg,f'{tag}-day')
        pg.get_by_role('group', name='Vue').get_by_role('button', name='Mois').click(); pg.wait_for_timeout(200); S(pg,f'{tag}-month')
        pg.get_by_role('group', name='Vue').get_by_role('button', name='Semaine').click()
        # Maintenant again: shows next tasks + bilan
        pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(300); S(pg,f'{tag}-now2')
        print(tag, 'lead', pg.locator('.sh-lead').inner_text())
        # Apprendre: module inline then back
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300); S(pg,f'{tag}-learn')
        pg.locator('.sh-tile-uni[data-u=vie]').click(); pg.wait_for_timeout(300); S(pg,f'{tag}-uni'); pg.locator('.sh-tile', has_text='Networking').click(); pg.wait_for_timeout(800); S(pg,f'{tag}-know')
        pg.get_by_role('button', name=re.compile('Commencer|nouvelles')).first.click(); pg.wait_for_timeout(600)
        if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b
        btn=pg.get_by_role('button', name=re.compile("J'ai retenu|Voir la réponse")).first
        bb=btn.bounding_box(); print(tag,'session rail visible', pg.locator('.rail').is_visible(), 'button bottom', round(bb['y']+bb['height']), 'viewport', h)
        pg.screenshot(path=f'/tmp/shots/sh-{tag}-session.png')
        pg.locator('.sbar button, .session button[aria-label]').first.click(); pg.wait_for_timeout(400)
        if pg.get_by_role('button', name=re.compile('Arrêter')).count(): pg.get_by_role('button', name=re.compile('Arrêter')).first.click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='← Apprendre').click(); pg.wait_for_timeout(300)
        # Corps
        pg.get_by_role('button', name='Corps', exact=True).click(); pg.wait_for_timeout(1500); S(pg,f'{tag}-body')
        print(tag,'body', pg.locator('.bx').count())
        # Moi
        pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300); S(pg,f'{tag}-me')
        print(tag,'me', pg.locator('.sh-kpis').first.inner_text())
        # open a language from Apprendre, then back
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('.sh-tile-langs').click(); pg.wait_for_timeout(300); S(pg,f'{tag}-langs')
        pg.locator('.sh-tile', has_text='Svenska').click(); pg.wait_for_timeout(2500); S(pg,f'{tag}-lang')
        print(tag,'lang screen', pg.locator('.rail-back').count(), pg.locator('h1').first.inner_text()[:60])
        pg.locator('.rail-back').click(); pg.wait_for_timeout(1200)
        print(tag,'back tab', pg.locator('.sh-h1').first.inner_text())
        # a language round started from Maintenant returns to Maintenant
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')).map(e=>e.type).join(',')")
        print(tag,'events', ev[:200])
        ctx.close()
print('errors', errors)

import re, json
# 19 : parcours avec destination (Apprendre et Corps), au plus 2 suivis, progression lue dans les progrès existants,
# le moteur privilégie les activités du parcours suivi, rien dans lagom-events.
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        # profil suédois ; 80 mots de suédois déjà vus ; une séance avec une série de 6 pompes
        pg.evaluate("""() => {
          localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['langues'], langs:['sv'], material:[], zones:[], likes:[]}));
          const intro = Array.from({length:80}, (_, i) => 'w' + i);
          localStorage.setItem('lagom-progress-v1-mirror', JSON.stringify({v:1, cards:{}, introduced:intro, storiesRead:[], days:{}, settings:{}}));
          localStorage.setItem('lagom-training-mirror', JSON.stringify({log:[{date:'2026-12-20', prog:'sm10', day:'x', mins:10, ex:[{id:'pompes', sets:[{reps:6},{reps:5}]}]}], next:{}}));
        }""")
        ev0=pg.evaluate("() => localStorage.getItem('lagom-events')")
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(400)
        cards=pg.locator('.pc-card')
        ids=[cards.nth(i).get_attribute('data-pc') for i in range(cards.count())]
        print(tag,'apprendre',ids)
        if ids!=['sv-conv']: errors.append(f'{tag}: parcours mis en avant {ids}')
        meta=pg.locator('.pc-card[data-pc=sv-conv] .pc-meta').inner_text()
        print(tag,meta)
        if '80/150' not in meta: errors.append(f'{tag}: étape suédois {meta}')
        pg.locator('.pc-more').click(); pg.wait_for_timeout(200)
        ids=[cards.nth(i).get_attribute('data-pc') for i in range(cards.count())]
        if sorted(ids)!=['montagne','ru-story','sv-conv']: errors.append(f'{tag}: tous les parcours {ids}')
        pg.locator('.pc-card[data-pc=sv-conv] .pc-go').click(); pg.wait_for_timeout(150)
        pg.locator('.pc-card[data-pc=montagne] .pc-go').click(); pg.wait_for_timeout(150)
        pg.locator('.pc-card[data-pc=ru-story] .pc-go').click(); pg.wait_for_timeout(150)
        st=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-parcours')).active")
        if st!=['sv-conv','montagne']: errors.append(f'{tag}: suivis {st}')
        if pg.locator('.pc-full').count()!=1: errors.append(f'{tag}: pas de message « déjà 2 parcours »')
        if pg.locator('.pc-card.on').count()!=2: errors.append(f'{tag}: cartes suivies')
        pg.screenshot(path=f'/tmp/shots/parcours-{tag}-learn.png', full_page=True)
        # le moteur : avec suédois et montagne suivis, les activités servant un parcours portent leur parcours
        # Corps : la série de 6 pompes compte, la montagne apparaît aussi
        pg.get_by_role('button', name='Corps', exact=True).click(); pg.wait_for_timeout(600)
        ids=[cards.nth(i).get_attribute('data-pc') for i in range(cards.count())]
        print(tag,'corps',ids)
        if 'montagne' not in ids: errors.append(f'{tag}: montagne suivie absente de Corps')
        if pg.locator('.pc-more').count(): pg.locator('.pc-more').click(); pg.wait_for_timeout(200)
        pm=pg.locator('.pc-card[data-pc=pompes] .pc-meta').inner_text()
        print(tag,pm)
        if 'Une série de 8' not in pm or '6/8' not in pm: errors.append(f'{tag}: étape pompes {pm}')
        pg.screenshot(path=f'/tmp/shots/parcours-{tag}-body.png', full_page=True)
        # arrêter un parcours libère une place
        pg.locator('.pc-card[data-pc=montagne] .pc-stop').click(); pg.wait_for_timeout(150)
        pg.locator('.pc-card[data-pc=pompes] .pc-go').click(); pg.wait_for_timeout(150)
        st=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-parcours')).active")
        if st!=['sv-conv','pompes']: errors.append(f'{tag}: après arrêt {st}')
        # rien du parcours dans le journal d'événements (et donc rien vers les statistiques)
        evs=pg.evaluate("() => localStorage.getItem('lagom-events') || ''")
        if 'parcours' in evs or 'pompes' in evs: errors.append(f'{tag}: parcours dans lagom-events')
        # les progrès existants sont intacts
        n=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-progress-v1-mirror')).introduced.length")
        if n!=80: errors.append(f'{tag}: progrès suédois modifiés {n}')
        ctx.close()
    b.close()
print('errors',errors)

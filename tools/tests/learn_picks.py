import re, json
# A1 (fin) : « Lagom te propose » (2 ou 3 choix du moteur, chacun avec sa raison, lancement direct)
# et la Culture découpée en Histoire / Géographie / Sciences / Lettres et idées.
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['culture'], langs:['sv'], material:[], zones:[], likes:[]}))")
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(400)
        picks=pg.locator('.sh-lpick')
        n=picks.count(); txt=[picks.nth(i).inner_text().replace('\n',' | ') for i in range(n)]
        print(tag,'propose',txt)
        if 'Lagom te propose' not in pg.locator('body').inner_text(): errors.append(f'{tag}: titre absent')
        if n<2 or n>3: errors.append(f'{tag}: {n} propositions')
        for t in txt:
            if t.count('|')<1: errors.append(f'{tag}: raison absente ({t})')
        if len(set(txt))!=len(txt): errors.append(f'{tag}: proposition en double')
        pg.screenshot(path=f'/tmp/shots/picks-{tag}-home.png', full_page=True)
        # lancer une proposition : on quitte l'accueil d'Apprendre
        picks.first.click(); pg.wait_for_timeout(1200)
        if pg.locator('.sh-lpick').count(): errors.append(f'{tag}: la proposition ne lance rien')
        started=pg.evaluate("() => (JSON.parse(localStorage.getItem('lagom-events')||'[]')).filter(e => e.type==='start' && e.where==='learn').length")
        if started<1: errors.append(f'{tag}: événement start absent')
        pg.screenshot(path=f'/tmp/shots/picks-{tag}-launched.png')
        # culture en parties
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
        sub=pg.locator('.sh-tile-uni[data-u=culture] .sh-tile-m').inner_text()
        print(tag,'culture',sub)
        pg.locator('.sh-tile-uni[data-u=culture]').click(); pg.wait_for_timeout(300)
        parts=[pg.locator('.sh-tile-part .sh-tile-t').nth(i).inner_text() for i in range(pg.locator('.sh-tile-part').count())]
        if parts[:3]!=['Histoire','Géographie','Sciences']: errors.append(f'{tag}: parties {parts}')
        if pg.locator('.sh-grid .sh-tile').count()>6: errors.append(f'{tag}: plus de 6 choix dans Culture')
        pg.screenshot(path=f'/tmp/shots/picks-{tag}-culture.png', full_page=True)
        pg.locator('.sh-tile-part[data-p=geo]').click(); pg.wait_for_timeout(900)
        saved=pg.evaluate("() => localStorage.getItem('lagom-know-decks-culture')")
        if saved!='["geo"]': errors.append(f'{tag}: thèmes gardés {saved}')
        if pg.locator('.know-deck[aria-pressed=true]').count()!=1: errors.append(f'{tag}: Géographie non cochée dans le module')
        pg.locator('.km-learn').click(); pg.wait_for_timeout(600)
        kick=pg.locator('.know-kicker').first.inner_text() if pg.locator('.know-kicker').count() else ''
        print(tag,'série',kick)
        if 'géographie' not in kick.lower(): errors.append(f'{tag}: série hors Géographie ({kick})')
        ctx.close()
    b.close()
print('errors',errors)

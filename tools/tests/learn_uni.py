import re
# A1 : Apprendre en univers → parties. Au plus 6 choix visibles, chaque partie garde « Apprendre » et « Jouer », retour au bon univers.
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:['culture'], langs:['sv'], material:[], zones:[], likes:[]}))")
        pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
        tiles=pg.locator('.sh-grid').first.locator('.sh-tile')
        names=[tiles.nth(i).locator('.sh-tile-t').inner_text() for i in range(tiles.count())]
        print(tag,'univers',names)
        if len(names)>6: errors.append(f'{tag}: {len(names)} choix > 6')
        for need in ['Langues','Culture','Sports à apprendre','Vie']:
            if need not in names: errors.append(f'{tag}: univers {need} absent')
        pg.screenshot(path=f'/tmp/shots/uni-{tag}-home.png', full_page=True)
        unis=pg.evaluate("() => [...document.querySelectorAll('.sh-tile-uni')].map(e => e.dataset.u)")
        allmods=[]
        for u in unis:
            pg.locator(f'.sh-tile-uni[data-u={u}]').click(); pg.wait_for_timeout(300)
            if pg.locator('.km-learn').count():  # univers d'une seule partie : le module s'ouvre directement
                mods=[pg.locator('h1').first.inner_text()]
            else:
                mods=[pg.locator('.sh-grid .sh-tile-t').nth(i).inner_text() for i in range(pg.locator('.sh-grid .sh-tile-t').count())]
            print(tag,u,mods); allmods+=mods
            if not mods or len(mods)>6: errors.append(f'{tag}: {u} a {len(mods)} parties')
            if u=='culture': pg.screenshot(path=f'/tmp/shots/uni-{tag}-culture.png', full_page=True)
            pg.get_by_role('button', name='← Apprendre').click(); pg.wait_for_timeout(200)
        if len(allmods)!=len(set(allmods)): errors.append(f'{tag}: module en double')
        if len(allmods)<7: errors.append(f'{tag}: modules manquants {allmods}')
        # une partie : les deux grandes cartes, puis retour dans le même univers
        pg.locator('.sh-tile-uni[data-u=vie]').click(); pg.wait_for_timeout(300)
        pg.locator('.sh-tile', has_text='Pensée critique').click(); pg.wait_for_timeout(800)
        body=pg.locator('body').inner_text()
        if 'Jouer' not in body or 'nouvelles' not in body: errors.append(f'{tag}: cartes Apprendre / Jouer absentes')
        # thèmes à cocher : un seul thème choisi, gardé, et la série ne prend que lui
        d0=pg.locator('.know-deck').nth(1); title=d0.locator('span').first.inner_text().strip()
        d0.click(); pg.wait_for_timeout(200)
        if d0.get_attribute('aria-pressed')!='true': errors.append(f'{tag}: thème non coché')
        saved=pg.evaluate("() => localStorage.getItem('lagom-know-decks-pensee')")
        if not saved or saved=='[]': errors.append(f'{tag}: thème non gardé ({saved})')
        pg.screenshot(path=f'/tmp/shots/uni-{tag}-decks.png', full_page=True)
        pg.locator('.km-learn').click(); pg.wait_for_timeout(600)
        kick=pg.locator('.know-kicker').first.inner_text() if pg.locator('.know-kicker').count() else ''
        print(tag,'thème',title,'|',kick)
        if title.lower() not in kick.lower(): errors.append(f'{tag}: la série sort du thème ({kick} / {title})')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('.sh-tile-uni[data-u=vie]').click(); pg.wait_for_timeout(300)
        pg.locator('.sh-tile', has_text='Pensée critique').click(); pg.wait_for_timeout(800)
        if pg.locator('.know-deck[aria-pressed=true]').count()!=1: errors.append(f'{tag}: choix perdu après rechargement')
        pg.locator('.km-play').click(); pg.wait_for_timeout(500)
        chips=[pg.locator('.sh-chips .play-chip').nth(i).inner_text() for i in range(pg.locator('.sh-chips .play-chip').count())]
        print(tag,'jeu',chips)
        if chips and any(c not in ('Tout', title) for c in chips): errors.append(f'{tag}: jeu hors thème {chips}')
        if not pg.locator('body').inner_text().strip(): errors.append(f'{tag}: jeu vide')
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
        pg.locator('.sh-tile-uni[data-u=vie]').click(); pg.wait_for_timeout(300)
        pg.locator('.sh-tile', has_text='Pensée critique').click(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name=re.compile('← Apprendre')).first.click(); pg.wait_for_timeout(300)
        if pg.locator('h1').first.inner_text()!='Vie': errors.append(f'{tag}: retour hors de l’univers ({pg.locator("h1").first.inner_text()})')
        pg.get_by_role('button', name='← Apprendre').click(); pg.wait_for_timeout(200)
        pg.locator('.sh-tile-langs').click(); pg.wait_for_timeout(300)
        if pg.locator('.sh-tile', has_text='Svenska').count()!=1: errors.append(f'{tag}: langues')
        ctx.close()
    b.close()
print('errors', errors)

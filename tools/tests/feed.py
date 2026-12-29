import re, json
# 1c « 5 cartes » (contre-feed) : entrée en haut de Maintenant, exactement 5 cartes plein écran (mot, anecdote,
# mouvement 30 s, question, défi), accrochage scroll-snap, la 5e propose de poser le téléphone, pas de 6e carte,
# événements `feed` shown/result sans zone du corps, mouvement jamais sur une zone sensible, entrée cachée une fois fait.
# Captures iPad et téléphone.
from playwright.sync_api import sync_playwright
errors=[]
PROFILE = """(zones) => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, sleep:'23:00', wake:'07:00', goals:[], langs:['sv'], material:[], zones, likes:[]}))"""
# zones du profil -> mouvements interdits (même table que src/feed.jsx MOVES)
FORBID = {'genou': ['squat_pdc','chaise','jumping','chat_vache','etir_quad'], 'dos': ['squat_pdc','chat_vache'], 'epaule': ['jumping','cercles_ep','mains_dos'], 'nuque': ['cercles_ep','chin_tuck'], 'poignet': ['chat_vache']}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'phone':(390,844),'ipad':(1180,820)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block', has_touch=True); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate(PROFILE, []); pg.reload(); pg.wait_for_timeout(800)
        entry=pg.locator('.fd-entry')
        if entry.count()!=1: errors.append(f'{name}: entrée absente de Maintenant'); ctx.close(); continue
        # proposée en premier : avant les propositions du moment
        first=pg.evaluate("() => { const e=document.querySelector('.fd-entry'), c=document.querySelector('.sh-cards'); return !c || !!(e.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); }")
        if not first: errors.append(f'{name}: l’entrée n’est pas avant les propositions')
        pg.screenshot(path=f'/tmp/shots/fd-{name}-entry.png')
        entry.click(); pg.wait_for_timeout(1500)
        cards=pg.locator('.fd-card'); n=cards.count()
        kicks=[cards.nth(i).locator('.bt-kick').inner_text().lower() for i in range(n)]
        print(name, n, kicks)
        if n!=5: errors.append(f'{name}: {n} cartes au lieu de 5')
        snap=pg.evaluate("() => [getComputedStyle(document.querySelector('.fd')).scrollSnapType, getComputedStyle(document.querySelector('.fd-card')).scrollSnapAlign]")
        if 'y' not in snap[0] or 'mandatory' not in snap[0] or 'start' not in snap[1]: errors.append(f'{name}: pas d’accrochage plein écran {snap}')
        hgt=pg.evaluate("() => document.querySelector('.fd-card').getBoundingClientRect().height")
        if hgt < h-2: errors.append(f'{name}: carte pas plein écran ({hgt} < {h})')
        want=['mot', 'savais', '30 secondes', 'question', 'défi']
        for i,k in enumerate(want):
            if i<len(kicks) and k not in kicks[i]: errors.append(f'{name}: carte {i+1} « {kicks[i]} » au lieu de « {k} »')
        last=cards.nth(n-1).inner_text().lower()
        if 'pose ton téléphone' not in last: errors.append(f'{name}: la dernière carte ne propose pas de sortir')
        if 'glisse vers le haut' in last: errors.append(f'{name}: la dernière carte annonce une suite')
        pg.screenshot(path=f'/tmp/shots/fd-{name}-1.png')
        # 1 mot : révéler puis « Je savais »
        pg.locator('#fd-0 .fd-reveal').click(); pg.wait_for_timeout(200)
        pg.locator('#fd-0 .bt-r').first.click(); pg.wait_for_timeout(700)
        # 2 anecdote
        pg.locator('#fd-1 .bt-r').nth(1).click(); pg.wait_for_timeout(700)
        pg.screenshot(path=f'/tmp/shots/fd-{name}-2.png')
        # 3 mouvement : on lance le minuteur (le test avance l'horloge), puis on vérifie qu'il compte
        pg.locator('#fd-2 .fd-go').click(); pg.wait_for_timeout(1300)
        t=pg.locator('#fd-2 .fd-timer')
        if not t.count() or int(t.inner_text())>=30: errors.append(f'{name}: le minuteur ne tourne pas')
        pg.screenshot(path=f'/tmp/shots/fd-{name}-3.png')
        pg.wait_for_timeout(30000)
        if 'Bravo' not in pg.locator('#fd-2').inner_text(): errors.append(f'{name}: mouvement non validé après 30 s')
        # 4 question
        pg.locator('#fd-3 .bt-r').click(); pg.wait_for_timeout(800)
        # défilement réel jusqu'à la 5e carte
        pg.locator('#fd-4').scroll_into_view_if_needed(); pg.wait_for_timeout(900)
        pg.screenshot(path=f'/tmp/shots/fd-{name}-5.png')
        # glisser plus loin ne montre rien de plus
        pg.mouse.wheel(0, 3000); pg.wait_for_timeout(500)
        if pg.locator('.fd-card').count()!=5: errors.append(f'{name}: une 6e carte apparaît')
        pg.locator('#fd-4 .fd-bye').click(); pg.wait_for_timeout(500)
        if pg.locator('.fd').count(): errors.append(f'{name}: le fil ne se ferme pas')
        if pg.locator('.fd-entry').count(): errors.append(f'{name}: entrée encore là une fois fini')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type==='feed')")
        shown=[e for e in ev if e.get('kind')=='shown']; res=[e for e in ev if e.get('kind')=='result']
        print(name, 'shown', len(shown), 'result', len(res))
        if len({e['act']['id'] for e in shown})!=5: errors.append(f'{name}: {len(shown)} shown (attendu 5 cartes vues)')
        if len(res)!=5: errors.append(f'{name}: {len(res)} result au lieu de 5')
        for e in ev:
            s=json.dumps(e)
            for k in ('zone','zones','muscle','body'):
                if f'"{k}"' in s: errors.append(f'{name}: champ {k} dans un événement')
            if e.get('act',{}).get('dom')!='feed': errors.append(f'{name}: dom {e.get("act")}')
        pg.reload(); pg.wait_for_timeout(700)
        if pg.locator('.fd-entry').count(): errors.append(f'{name}: le fil est reproposé le même jour')
        # toutes les zones sensibles : le mouvement proposé est l'un des deux sans zone
        pg.evaluate("() => localStorage.removeItem('lagom-feed')")
        pg.evaluate(PROFILE, ['genou','epaule','nuque','dos','poignet']); pg.reload(); pg.wait_for_timeout(700)
        pg.locator('.fd-entry').click(); pg.wait_for_timeout(1200)
        mv=pg.locator('#fd-2 .bt-q').inner_text()
        print(name, 'mouvement avec toutes les zones :', mv)
        if mv not in ('Respiration ventrale lente', 'Étirement du mollet contre un mur'): errors.append(f'{name}: mouvement {mv} malgré les zones sensibles')
        ctx.close()
    # vérif hors navigateur du filtre des zones (lit la table de src/feed.jsx)
    src=open('src/feed.jsx').read()
    moves=dict(re.findall(r"\{ id: '(\w+)', avoid: \[([^\]]*)\] \}", src))
    for z,bad in FORBID.items():
        for m in bad:
            if z not in moves.get(m,''): errors.append(f'mouvement {m} pas exclu pour la zone {z}')
    if not [m for m,a in moves.items() if not a.strip()]: errors.append('aucun mouvement sans zone exclue')
    b.close()
print('errors', errors)

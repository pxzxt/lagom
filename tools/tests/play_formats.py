import re
# A5 : formats de jeu. Chaque format se choisit en haut du mode jeu, « Au hasard » par défaut ;
# vrai ou faux, plus ou moins, qui suis-je ? (indices, points 4 → 1), chronologie (ordre), série de 10 (résultat à la fin).
# Rien ne change dans l'apprentissage. Captures téléphone et iPad.
from playwright.sync_api import sync_playwright
errors=[]
NEXT=re.compile('Question suivante|Voir le résultat')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for mod,(w,h) in [('art',(390,844)),('culture',(1180,820)),('pensee',(390,844))]:
        pg=b.new_context(viewport={'width':w,'height':h}, service_workers='block').new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice')}catch(e){}"); pg.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{mod}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(400)
        pg.evaluate("m => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true})); localStorage.setItem('lagom-lang','k:'+m); }", mod); pg.reload(); pg.wait_for_timeout(1200)
        before=pg.evaluate("m => localStorage.getItem('lagom-know-'+m+'-mirror')", mod)
        pg.locator('.km-play').click(); pg.wait_for_timeout(400)
        fm=[x.strip() for x in pg.locator('.play-fmt').all_inner_texts()]; print(mod, fm)
        if pg.locator('.play-fmt[aria-pressed=true]').inner_text().strip()!='Au hasard': errors.append(f'{mod}: « Au hasard » pas par défaut')
        want={'art':['Vrai ou faux','Plus ou moins','Qui suis-je ?','Chronologie','Série de 10'],'culture':['Vrai ou faux','Plus ou moins','Chronologie'],'pensee':['Qui suis-je ?']}[mod]
        for f in want:
            if f not in fm: errors.append(f'{mod}: format {f} absent')
        if mod=='pensee' and ('Chronologie' in fm or 'Vrai ou faux' in fm): errors.append('pensee: format sans matière affiché')
        def answer(k=0):
            for _ in range(6):
                pg.locator('.stage button.choice:enabled').nth(k).click(); pg.wait_for_timeout(100)
                if pg.get_by_role('button', name=NEXT).count(): return
            errors.append(f'{mod}: pas de réponse possible')
        # au hasard : 6 manches
        kinds=[]
        for _ in range(6):
            kinds.append(pg.locator('.stage').get_attribute('data-fmt')); answer(); pg.get_by_role('button', name=NEXT).click(); pg.wait_for_timeout(100)
        print(mod, 'hasard', kinds)
        for f in want:
            if f=='Série de 10': continue
            pg.locator('.play-fmt', has_text=f).click(); pg.wait_for_timeout(200)
            st=pg.locator('.stage'); kind=st.get_attribute('data-fmt'); exp={'Vrai ou faux':'vf','Plus ou moins':'pm','Qui suis-je ?':'who','Chronologie':'chrono'}[f]
            if kind!=exp: errors.append(f'{mod}: {f} donne {kind}')
            if f=='Vrai ou faux' and pg.locator('.stage button.choice').all_inner_texts()!=['Vrai','Faux']: errors.append(f'{mod}: vrai/faux mal formé')
            if f=='Plus ou moins' and pg.locator('.stage button.choice').count()!=2: errors.append(f'{mod}: plus ou moins mal formé')
            if f=='Qui suis-je ?':
                if pg.locator('.play-clues li').count()!=1: errors.append(f'{mod}: plus d’un indice au départ')
                pg.get_by_role('button', name=re.compile('Un autre indice')).click(); pg.wait_for_timeout(100)
                if pg.locator('.play-clues li').count()!=2: errors.append(f'{mod}: indice 2 absent')
                txt=' '.join(pg.locator('.play-clues li').all_inner_texts()); right=None
                pg.screenshot(path=f'/tmp/shots/pf-{mod}-qui.png')
                # trouver la bonne réponse : cliquer chaque option jusqu'à « Oui ! » n'est pas possible (une seule chance) : on vérifie le masquage
                opts=pg.locator('.stage button.choice').all_inner_texts()
                answer(); note=pg.locator('.know-note').inner_text(); print(mod, 'qui', note[:80])
                if not re.search(r'Oui ! \+3 points|C’était', note): errors.append(f'{mod}: note qui suis-je {note[:60]}')
                name=re.sub(r'^C’était : (.*?)\..*$', r'\1', note.split('\n')[0]) if 'C’était' in note else opts[0]
                if len(name)>=4 and name.lower() in txt.lower(): errors.append(f'{mod}: le nom apparaît dans les indices ({name})')
            elif f=='Chronologie':
                n=pg.locator('.stage button.choice').count()
                if n<3: errors.append(f'{mod}: chronologie avec {n} dates')
                pg.screenshot(path=f'/tmp/shots/pf-{mod}-chrono.png')
                answer(); pg.screenshot(path=f'/tmp/shots/pf-{mod}-chrono-fin.png')
                if not re.search(r'\d', ' '.join(pg.locator('.play-rank').all_inner_texts())): errors.append(f'{mod}: années absentes après la chronologie')
            else:
                answer(); pg.screenshot(path=f'/tmp/shots/pf-{mod}-{exp}.png')
            pg.get_by_role('button', name=NEXT).click(); pg.wait_for_timeout(100)
        if 'Série de 10' in want:
            pg.locator('.play-fmt', has_text='Série de 10').click(); pg.wait_for_timeout(200)
            for k in range(10):
                answer(); btn=pg.get_by_role('button', name=NEXT)
                if k==9 and 'résultat' not in btn.inner_text(): errors.append(f'{mod}: pas de « Voir le résultat » à la 10e')
                btn.click(); pg.wait_for_timeout(100)
            big=pg.locator('.know-big')
            if not big.count() or 'sur 10' not in big.inner_text(): errors.append(f'{mod}: pas de résultat après 10 ({big.count()})')
            else: print(mod, 'série', big.inner_text()); pg.screenshot(path=f'/tmp/shots/pf-{mod}-serie.png')
        after=pg.evaluate("m => localStorage.getItem('lagom-know-'+m+'-mirror')", mod)
        if before!=after: errors.append(f'{mod}: l’apprentissage a changé')
        ev=pg.evaluate("JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type==='play').map(e=>e.fmt)")
        print(mod, 'events', len(ev), sorted(set(ev)))
    b.close()
print('errors', errors)

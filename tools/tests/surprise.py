import re, json
# 2 Fin en beauté : après une session de savoir (téléphone) et une séance de corps (iPad), le bloc commun de fin
# montre les minutes reprises et une surprise fermée, à ouvrir d'un geste ; jamais avant l'action ;
# l'événement `surprise` dit seulement la sorte et le domaine.
from playwright.sync_api import sync_playwright
errors=[]
def know_round(pg):
    pg.locator('.km-learn').first.click() if pg.locator('.km-learn').count() else pg.locator('button', has_text='Une autre série').first.click()
    pg.wait_for_timeout(400)
    for k in range(80):
        if pg.get_by_text('Bien joué.').count(): return True
        if pg.locator('.sp-gift').count(): errors.append('surprise visible pendant la session')
        if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
        if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
        elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(150); pg.get_by_role('button', name='Je savais').click()
        else:
            for t in range(9):
                pg.locator('.stage button.choice:not([disabled])').first.click(); pg.wait_for_timeout(120)
                if pg.get_by_role('button', name=re.compile('Continuer')).count(): break
            pg.get_by_role('button', name=re.compile('Continuer')).click()
        pg.wait_for_timeout(150)
    return False
def train_round(pg):
    pg.get_by_role('tab', name='Programmes').click(); pg.wait_for_timeout(200)
    pg.locator('button.tr-prog', has_text='corps entier').click(); pg.wait_for_timeout(300)
    pg.locator('.tr-day').first.get_by_role('button', name=re.compile('Commencer')).click(); pg.wait_for_timeout(300)
    for k in range(80):
        if pg.get_by_text('Bien joué.').count(): return True
        if pg.locator('.sp-gift').count(): errors.append('surprise visible pendant la séance')
        if pg.get_by_role('button', name=re.compile('Passer le repos|C’est reparti')).count(): pg.get_by_role('button', name=re.compile('Passer le repos|C’est reparti')).click()
        elif pg.get_by_role('button', name=re.compile('^Lancer')).count():
            pg.get_by_role('button', name=re.compile('^Lancer')).click(); pg.wait_for_timeout(300); pg.get_by_role('button', name=re.compile('Terminer maintenant|Série faite')).click()
        else: pg.wait_for_timeout(50); pg.get_by_role('button', name=re.compile('Série faite')).click()
        pg.wait_for_timeout(120)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag,where) in [(390,844,'phone','k:quotidien'),(1180,820,'ipad','t:muscu')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{tag}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(400)
        pg.evaluate("w => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true,langs:['sv']})); localStorage.setItem('lagom-lang', w); }", where); pg.reload(); pg.wait_for_timeout(1200)
        if pg.locator('.sp-gift').count(): errors.append(f'{tag}: surprise avant l’action')
        ok=know_round(pg) if where.startswith('k:') else train_round(pg)
        if not ok: errors.append(f'{tag}: fin non atteinte'); ctx.close(); continue
        pg.wait_for_timeout(600)
        sp=pg.locator('.sp')
        if sp.count()!=1: errors.append(f'{tag}: pas de bloc de fin'); ctx.close(); continue
        txt=sp.inner_text(); print(tag, txt.replace('\n',' | '))
        if 'reprises au scroll' not in txt: errors.append(f'{tag}: minutes reprises absentes')
        if pg.locator('.sp .gd[data-sit="fin"]').count()!=1 or 'tova' not in txt.lower(): errors.append(f'{tag}: le guide ne parle pas en fin de séance')  # tâche 15
        if pg.locator('.sp-gift').count()!=1: errors.append(f'{tag}: surprise fermée absente')
        sp.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/sp-{tag}-closed.png')
        pg.locator('.sp-gift').click(); pg.wait_for_timeout(300)
        o=pg.locator('.sp-open')
        if o.count()!=1 or len(o.inner_text())<10: errors.append(f'{tag}: surprise vide')
        else: print(tag, 'surprise', o.get_attribute('data-kind'), '·', o.inner_text().replace('\n',' | ')[:140])
        pg.screenshot(path=f'/tmp/shots/sp-{tag}-open.png')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type==='surprise')")
        if len(ev)!=1 or set(ev[0]['out'])!={'kind','opened'}: errors.append(f'{tag}: événement surprise {ev}')
        ctx.close()
    b.close()
print('errors', errors)

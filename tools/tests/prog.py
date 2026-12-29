import re
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':390,'height':844}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.evaluate("() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true,wake:'07:00',sleep:'23:59',goals:['culture'],material:[],zones:[],likes:[],langs:[]})); localStorage.setItem('lagom-checkin', JSON.stringify({place:'maison',energy:1,t:Date.now()})); }"); pg.reload(); pg.wait_for_timeout(800)
    c=pg.locator('.sh-card', has_text=re.compile('Découvrir|nouvelles cartes')).first
    title=c.locator('.sh-card-title').inner_text(); print('start', title)
    c.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(800)
    pg.locator('.km-learn').first.click(); pg.wait_for_timeout(500)  # carte « Apprendre » du module (7770c01)
    n=0
    for k in range(40):
        if n>=3: break
        if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
        if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click(); n+=1
        elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(100); pg.get_by_role('button', name='Je savais').click(); n+=1
        else:
            ch=pg.locator('.choice:not([disabled])'); 
            if ch.count(): ch.first.click(); pg.wait_for_timeout(200)
            if pg.get_by_role('button', name=re.compile('Suivant|Continuer')).count(): pg.get_by_role('button', name=re.compile('Suivant|Continuer')).first.click()
            n+=1
        pg.wait_for_timeout(200)
    # leave the session
    pg.locator('.session button').first.click(); pg.wait_for_timeout(400)
    if pg.get_by_role('button', name=re.compile('Arrêter')).count(): pg.get_by_role('button', name=re.compile('Arrêter')).first.click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Maintenant', exact=True).click(); pg.wait_for_timeout(500)
    cards=[pg.locator('.sh-card').nth(i).inner_text().replace('\n',' | ') for i in range(pg.locator('.sh-card').count())]
    print('\n'.join(cards))
    pg.screenshot(path='/tmp/shots/prog.png')
print('errors', errors)

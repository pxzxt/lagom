# Tâche 7b : écran « Ma ligue » dans Moi. Sans serveur : message « Les ligues ouvrent avec l'app iPhone », les 10 niveaux,
# aucun concurrent affiché ; quitter en un clic, revenir ; aucune requête réseau vers un serveur de ligue.
# usage : python3 tools/tests/league_ui.py   (serveur de prévisualisation sur :4173)
import re, json
from playwright.sync_api import sync_playwright
errors=[]; ok={}; reqs=[]
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s)}}catch(e){}" % prof)
        c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: reqs.append(r.url) if not r.url.startswith('http://localhost') and not r.url.startswith('data:') else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400)
        box=pg.locator('.lg')
        ok[tag+' message']=box.get_by_text('Les ligues ouvrent avec l’app iPhone.').count()==1
        ok[tag+' 10 levels']=box.locator('.lg-lv').count()==10
        ok[tag+' no competitor']=box.locator('.lg-rows li').count()==0
        box.scroll_into_view_if_needed(); box.screenshot(path=f'/tmp/shots/league-{tag}.png')
        box.get_by_role('button', name='Quitter les ligues').click(); pg.wait_for_timeout(200)
        ok[tag+' left in one click']=box.get_by_text('Tu as quitté les ligues').count()==1 and json.loads(pg.evaluate("localStorage.getItem('lagom-league')"))['out'] is True
        pg.reload(); pg.wait_for_timeout(1000); pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(300)
        ok[tag+' stays left']=pg.locator('.lg').get_by_text('Tu as quitté les ligues').count()==1
        pg.get_by_role('button', name='Revenir dans les ligues').click(); pg.wait_for_timeout(200)
        ok[tag+' rejoin']=pg.locator('.lg .lg-lv').count()==10
    ok['no league server request']=not any(re.search(r'league|ligue', u) for u in reqs)
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

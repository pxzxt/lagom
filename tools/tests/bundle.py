# Tâche 5c : plaisir couplé. Créer dans Moi, lancer sur Maintenant, minuteur, refermer ; rien de texte libre dans les événements.
# usage : python3 tools/tests/bundle.py   (serveur de prévisualisation sur :4173)
import re, json
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s)}}catch(e){}" % prof)
        c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        ok[tag+' nothing before']=pg.locator('.bd-start').count()==0
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(300)
        box=pg.locator('.bd-box'); box.scroll_into_view_if_needed()
        ok[tag+' add disabled when empty']=box.locator('.bd-add').is_disabled()
        box.locator('.chip', has_text='Ton podcast préféré').click(); box.locator('.chip', has_text='Vélo').click(); box.locator('.chip', has_text='15 min').click()
        box.locator('.bd-add').click(); pg.wait_for_timeout(200)
        box.locator('.bd-treat').fill('Mon carnet secret de Tyvan'); box.locator('.bd-add').click(); pg.wait_for_timeout(200)
        box.screenshot(path=f'/tmp/shots/bundle-moi-{tag}.png')
        st=json.loads(pg.evaluate("localStorage.getItem('lagom-bundles')"))
        ok[tag+' saved']=len(st['list'])==2 and st['list'][0]['act']=='velo' and st['list'][0]['min']==15 and st['list'][0]['treat']=='Ton podcast préféré'
        pg.locator('.nav-item', has_text='Maintenant').click(); pg.wait_for_timeout(300)
        ok[tag+' start buttons']=pg.locator('.bd-start').count()==2
        pg.locator('.bd-start').first.click(); pg.wait_for_timeout(1300)
        ok[tag+' timer']=pg.locator('.bd-on').count()==1 and re.match(r'1[45]:\d\d', pg.locator('.bd-clock').inner_text()) is not None
        pg.screenshot(path=f'/tmp/shots/bundle-now-{tag}.png')
        pg.evaluate("()=>{const v=JSON.parse(localStorage.getItem('lagom-bundles'));v.active.start-=16*60000;localStorage.setItem('lagom-bundles',JSON.stringify(v))}")
        pg.reload(); pg.wait_for_timeout(1200)
        ok[tag+' persists, time up']=pg.locator('.bd-clock', has_text='Temps écoulé').count()==1
        pg.get_by_role('button', name='Refermer').click(); pg.wait_for_timeout(200)
        ok[tag+' ended message']=pg.get_by_text('Plaisir refermé jusqu’à la prochaine fois').count()==1
        fine=pg.evaluate("localStorage.getItem('lagom-events-fine')") or '[]'; evs=pg.evaluate("localStorage.getItem('lagom-events')") or '[]'
        be=[e for e in json.loads(fine) if e.get('type')=='bundle']
        ok[tag+' local event']=len(be)==1 and be[0]['out']['done'] is True and be[0]['out']['min']==15
        ok[tag+' no free text in events']='podcast' not in fine and 'podcast' not in evs and 'Tyvan' not in evs and 'bundle' not in evs
        st=json.loads(pg.evaluate("localStorage.getItem('lagom-bundles')")); ok[tag+' counted']=st['list'][0]['times']==1 and st['active'] is None
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='Supprimer Mon carnet secret de Tyvan').click(); pg.wait_for_timeout(200)
        ok[tag+' delete']=len(json.loads(pg.evaluate("localStorage.getItem('lagom-bundles')"))['list'])==1
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

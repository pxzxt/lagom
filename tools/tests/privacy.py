# Tâche 14 : écrans « Confidentialité » et « Rejoindre les testeurs » dans Moi.
# usage : python3 tools/tests/privacy.py   (serveur de prévisualisation sur :4173)
# Vérifie : les deux écrans s'ouvrent depuis Moi, disent le bon niveau de statistiques, n'envoient rien,
# « Non, garder » ne touche à rien, « Oui, tout effacer » vide l'appareil mais garde le choix « Rien ».
import re, json
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['culture','forme','langues'],'likes':['dehors'],'material':[],'langs':['sv'],'age':'25-34','life':'salarie','vibe':'doux','zones':['epaule']}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s);localStorage.setItem('lagom-events',JSON.stringify([{v:1,t:Date.now(),type:'do',dom:'langue'}]))}}catch(e){}" % prof)
        out=[]
        c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: out.append(r.url) if not r.url.startswith(('http://localhost','data:','blob:')) else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400)
        ok[tag+' rangée Confidentialité']=pg.locator('#moi-confidentialite').count()==1
        ok[tag+' rangée testeurs']=pg.locator('#moi-testeurs').count()==1
        out.clear()
        pg.locator('#moi-confidentialite').click(); pg.wait_for_timeout(400)
        t=pg.locator('main').inner_text()
        ok[tag+' titre']=pg.locator('h1', has_text='Confidentialité').count()==1
        ok[tag+' 3 parties']=all(pg.locator(s).count()==1 for s in ['#pv-stocke','#pv-part','#pv-effacer'])
        ok[tag+' niveau Rien dit']='tu as choisi « Rien »' in t
        ok[tag+' profil compté']=re.search(r'Ton profil\s*\n?\s*prénom.*· (< 1 ko|\d+ ko)', t) is not None
        ok[tag+' pas de zone en clair']='epaule' not in t.lower()
        pg.screenshot(path=f'/tmp/shots/privacy-{tag}.png', full_page=True)
        pg.get_by_role('button', name='Tout effacer sur cet appareil').click(); pg.wait_for_timeout(200)
        ok[tag+' confirmation']=pg.get_by_role('alertdialog').count()==1
        pg.get_by_role('button', name='Non, garder').click(); pg.wait_for_timeout(200)
        ok[tag+' Non garde tout']=pg.evaluate("!!localStorage.getItem('lagom-profile') && !!localStorage.getItem('lagom-events')")
        pg.locator('.link-btn', has_text='← Moi').click(); pg.wait_for_timeout(300)
        pg.locator('#moi-testeurs').click(); pg.wait_for_timeout(300)
        ok[tag+' testeurs titre']=pg.locator('h1', has_text='Rejoindre les testeurs').count()==1
        ok[tag+' testeurs TestFlight expliqué']='TestFlight' in pg.locator('main').inner_text()
        ok[tag+' testeurs sans adresse = grisé']=pg.get_by_role('button', name='Écrire pour tester').is_disabled() and pg.locator('a[href^="mailto:"]').count()==0
        pg.screenshot(path=f'/tmp/shots/testers-{tag}.png', full_page=True)
        ok[tag+' aucun envoi']=not out
        if out: print(tag, 'requêtes', out[:5])
        # effacement réel
        pg.locator('.link-btn', has_text='← Moi').click(); pg.wait_for_timeout(300)
        pg.locator('#moi-confidentialite').click(); pg.wait_for_timeout(300)
        pg.evaluate("new Promise(ok=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>{r.result.close();ok()}})")
        pg.get_by_role('button', name='Tout effacer sur cet appareil').click(); pg.wait_for_timeout(200)
        pg.get_by_role('button', name='Oui, tout effacer').click(); pg.wait_for_timeout(2500)
        left=pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('lagom'))")
        ok[tag+' effacé (reste seulement le choix Rien et ce que Lagom recrée au démarrage)']=pg.evaluate("localStorage.getItem('lagom-stats')")=='no' and pg.evaluate("!localStorage.getItem('lagom-profile') && !localStorage.getItem('lagom-events')")
        ok[tag+' redémarre sur l’accueil']=pg.locator('.nav-item', has_text='Moi').count()==0 or 'Bienvenue' in pg.locator('body').inner_text() or pg.locator('input').count()>0
        print(tag, 'clés après effacement', left)
        c.close()
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

# Tâche 6 : bilan hebdomadaire partageable. Chiffres de la semaine, carte 1080×1920, partage (Web Share) ou
# téléchargement, entrée du dimanche soir sur Maintenant (refermable), rien d'écrit dans lagom-events.
# usage : python3 tools/tests/weekcard.py   (serveur de prévisualisation sur :4173)
import re, json, datetime
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}))
def ms(y,m,d,h=12): return int(datetime.datetime(y,m,d,h).timestamp()*1000)
# semaine du lundi 4 au dimanche 10 janvier 2027
evs=[{'type':'do','id':'a1','dom':'vie','min':20,'t':ms(2027,1,5)},{'type':'do','id':'a2','dom':'corps','min':30,'t':ms(2027,1,7)},
     {'type':'do','id':'old','dom':'vie','min':45,'t':ms(2027,1,1)},
     {'type':'session-end','id':'lang:sv','dom':'langue','out':{'done':True},'t':ms(2027,1,6)},
     {'type':'session-end','id':'know:vin','dom':'savoir','out':{'done':False},'t':ms(2027,1,6)}]
mirror={'introduced':[1,2,3],'cards':{},'days':{'2027-01-06':{'right':5,'total':6,'newWords':[1,2,3],'ms':300000},'2026-12-30':{'newWords':[9,8]}},'settings':{}}
seed=json.dumps({'lagom-events':json.dumps(evs),'lagom-progress-v1-mirror':json.dumps(mirror)})
def page(b, when, w=390, h=844, share=False):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block', accept_downloads=True)
    c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s);const s=%s;for(const k in s)localStorage.setItem(k,s[k])}}catch(e){}" % (prof, seed))
    if share: c.add_init_script("Object.defineProperty(Navigator.prototype,'canShare',{configurable:true,value:(d)=>!!(d&&d.files)});Object.defineProperty(Navigator.prototype,'share',{configurable:true,value:async(d)=>{window.__shared=d.files.map(f=>[f.name,f.type,f.size])}})")
    else: c.add_init_script("Object.defineProperty(Navigator.prototype,'canShare',{configurable:true,value:undefined});Object.defineProperty(Navigator.prototype,'share',{configurable:true,value:undefined})")
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time=when); pg.clock.resume()
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1400); return pg
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    sun=datetime.datetime(2027,1,10,19,0); tue=datetime.datetime(2027,1,5,14,0)
    pg=page(b, tue); ok['not on now on tuesday']=pg.locator('.wk-now').count()==0
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        pg=page(b, sun, w, h)
        ok[tag+' offered sunday evening']=pg.locator('.wk-now').count()==1
        note=pg.locator('.wk-now .sh-note').first.inner_text()
        ok[tag+' figures']=all(x in note for x in ['Semaine du 4 janv. au 10 janv.','50 min reprises','2 activités finies','3 mots appris','1 séance'])
        if not ok[tag+' figures']: print(note)
        pg.wait_for_selector('.wk-now .wk-prev img'); pg.wait_for_timeout(200)
        dim=pg.evaluate("()=>{const i=document.querySelector('.wk-now .wk-prev img');return [i.naturalWidth,i.naturalHeight]}")
        ok[tag+' card 1080x1920']=dim==[1080,1920]
        if tag=='phone':
            src=pg.evaluate("document.querySelector('.wk-now .wk-prev img').src")
            import base64; open('/tmp/shots/weekcard-full.png','wb').write(base64.b64decode(src.split(',')[1]))
        pg.locator('.wk-now').screenshot(path=f'/tmp/shots/weekcard-now-{tag}.png')
        before=pg.evaluate("localStorage.getItem('lagom-events')")
        with pg.expect_download() as dl: pg.get_by_role('button', name='Partager l’image').click()
        ok[tag+' download fallback']=dl.value.suggested_filename=='lagom-bilan-2027-01-04.png'
        pg.wait_for_timeout(300)
        ok[tag+' nothing logged']=pg.evaluate("localStorage.getItem('lagom-events')")==before
        pg.get_by_role('button', name='Plus tard').click(); pg.wait_for_timeout(200)
        ok[tag+' closed']=pg.locator('.wk-now').count()==0
        pg.reload(); pg.wait_for_timeout(1000); ok[tag+' stays closed this week']=pg.locator('.wk-now').count()==0
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400)
        ok[tag+' in Moi']=pg.locator('.wk').count()==1
        pg.get_by_role('button', name='Voir la carte à partager').click(); pg.wait_for_selector('.wk .wk-prev img')
        pg.locator('.wk').screenshot(path=f'/tmp/shots/weekcard-moi-{tag}.png')
    pg=page(b, sun, share=True)
    pg.get_by_role('button', name='Partager l’image').click(); pg.wait_for_function("!!window.__shared", timeout=8000); pg.wait_for_timeout(200)
    sh=pg.evaluate("window.__shared||null")
    ok['web share with png file']=bool(sh) and sh[0][0]=='lagom-bilan-2027-01-04.png' and sh[0][1]=='image/png' and sh[0][2]>10000
    ok['shared message']=pg.get_by_text('Bilan partagé.').count()==1
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

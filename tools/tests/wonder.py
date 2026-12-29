# Tâche 5d : marche d'émerveillement. Pas le mardi, oui le samedi ; minuteur ; photo gardée dans IndexedDB ; une fois par semaine.
# usage : python3 tools/tests/wonder.py   (serveur de prévisualisation sur :4173)
import re, json, datetime
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}))
def page(b, when, w=390, h=844):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
    c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s)}}catch(e){}" % prof)
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time=when); pg.clock.resume()
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200); return pg
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    tue=datetime.datetime(2027,1,5,14,0); sat=datetime.datetime(2027,1,9,14,0); nextsat=datetime.datetime(2027,1,16,14,0)
    pg=page(b, tue); ok['not on tuesday']=pg.locator('.wd-card').count()==0
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        pg=page(b, sat, w, h)
        ok[tag+' offered saturday']=pg.locator('.wd-card').count()==1
        pg.locator('.wd-card').screenshot(path=f'/tmp/shots/wonder-offer-{tag}.png')
        pg.get_by_role('button', name='J’y vais').click(); pg.wait_for_timeout(1300)
        ok[tag+' timer']=re.match(r'1[45]:\d\d', pg.locator('.wd-on .bd-clock').inner_text()) is not None
        pg.reload(); pg.wait_for_timeout(1200); ok[tag+' timer survives reload']=pg.locator('.wd-on').count()==1
        pg.locator('.wd-photo input').set_input_files('/tmp/shots/sky.jpg'); pg.wait_for_timeout(1500)
        ok[tag+' done with photo']=pg.locator('.wd-img').count()==1 and pg.get_by_text('Belle marche').count()==1
        pg.screenshot(path=f'/tmp/shots/wonder-done-{tag}.png')
        n=pg.evaluate("()=>new Promise(r=>{const q=indexedDB.open('keyval-store');q.onsuccess=()=>{const t=q.result.transaction('keyval').objectStore('keyval').get('lagom-wonder-photos');t.onsuccess=()=>r((t.result||[]).map(x=>[x.day,x.blob.size,x.blob.type]))}})")
        ok[tag+' photo in IndexedDB, reduced']=len(n)==1 and n[0][0]=='2027-01-09' and n[0][2]=='image/jpeg'
        fine=pg.evaluate("localStorage.getItem('lagom-events-fine')") or '[]'; evs=pg.evaluate("localStorage.getItem('lagom-events')") or '[]'
        we=[e for e in json.loads(fine) if e.get('type')=='wonder']
        ok[tag+' local event']=len(we)==1 and we[0]['out']['photo'] is True
        ok[tag+' nothing sent']='wonder' not in evs
        pg.get_by_role('button', name='Fermer').click(); pg.reload(); pg.wait_for_timeout(1000)
        ok[tag+' once a week']=pg.locator('.wd-card').count()==0
        if tag=='phone':
            st=pg.evaluate("localStorage.getItem('lagom-wonder')")
            pg2=page(b, nextsat); pg2.evaluate("v=>localStorage.setItem('lagom-wonder',v)", st); pg2.reload(); pg2.wait_for_timeout(1000)
            ok['again next week']=pg2.locator('.wd-card').count()==1
            pg2.get_by_role('button', name='Pas cette semaine').click(); pg2.wait_for_timeout(200)
            ok['skip hides']=pg2.locator('.wd-card').count()==0
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

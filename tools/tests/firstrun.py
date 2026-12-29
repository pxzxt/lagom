# Tâche 8 : premier lancement en 90 secondes (prénom → choix → mini-série de 3 → « Tu viens de reprendre 3 minutes »),
# chronométré avec des clics simulés ; puis une question de profil par jour sur Maintenant (pas le premier jour).
# usage : python3 tools/tests/firstrun.py   (serveur de prévisualisation sur :4173)
import re, json, time, datetime
from playwright.sync_api import sync_playwright
errors=[]; ok={}
def ctx(b, w, h, when):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
    c.add_init_script("try{localStorage.getItem('lagom-stats')||localStorage.setItem('lagom-stats','no');localStorage.getItem('lagom-account-later')||localStorage.setItem('lagom-account-later','twice')}catch(e){}")
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time=when); pg.clock.resume(); return pg
def run(pg, pick, tag):
    pg.goto('http://localhost:4173/'); pg.wait_for_selector('.sh-onb')
    t0=time.time()
    pg.locator('.sh-onb input').fill('Alex'); pg.get_by_role('button', name='Continuer').click()
    pg.get_by_role('button', name=pick, exact=True).click()
    for k in range(3):
        pg.wait_for_selector('.fr-card')
        if pg.locator('.fr-opts .chip').count(): pg.locator('.fr-opts .chip').first.click()
        if k==0: pg.screenshot(path=f'/tmp/shots/fr-series-{tag}.png')
        pg.locator('.fr-card .btn-primary').click()
    pg.get_by_text('Tu viens de reprendre 3 minutes.').wait_for(); pg.screenshot(path=f'/tmp/shots/fr-done-{tag}.png')
    pg.get_by_role('button', name='Commencer').click(); pg.wait_for_selector('.sh-cards', timeout=8000)
    return time.time()-t0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    day1=datetime.datetime(2027,1,5,10,0); day2=datetime.datetime(2027,1,6,10,0)
    for w,h,tag,pick in [(390,844,'phone','Des faits étonnants'),(1180,820,'ipad','Le suédois'),(390,844,'phone-corps','Bouger un peu')]:
        pg=ctx(b,w,h,day1)
        pg.goto('http://localhost:4173/'); pg.wait_for_selector('.sh-onb'); pg.screenshot(path=f'/tmp/shots/fr-start-{tag}.png')
        pg.get_by_role('button', name='Continuer').wait_for()
        ok[tag+' name required']=pg.get_by_role('button', name='Continuer').is_disabled()
        s=run(pg, pick, tag); print(tag, 'seconds', round(s,1))
        ok[tag+' under 90 s']=s<90
        prof=json.loads(pg.evaluate("localStorage.getItem('lagom-profile')"))
        ok[tag+' profile saved']=prof['done'] and prof['name']=='Alex' and prof['pending'][0]=='rhythm'
        if tag=='ipad': ok['language added']='sv' in prof['langs'] and 'langues' in prof['goals']
        ok[tag+' no question day 1']=pg.locator('.fr-nudge').count()==0
        if tag=='phone':
            st=pg.evaluate("JSON.stringify(Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])))")
            pg2=ctx(b,w,h,day2); pg2.goto('http://localhost:4173/'); pg2.evaluate("s=>{const o=JSON.parse(s);for(const k in o)localStorage.setItem(k,o[k])}", st); pg2.reload(); pg2.wait_for_timeout(1200)
            ok['question day 2']=pg2.locator('.fr-nudge').count()==1 and pg2.get_by_text('À quelle heure tu te lèves').count()==1
            pg2.locator('.fr-nudge').screenshot(path='/tmp/shots/fr-nudge-phone.png')
            pg2.locator('.fr-nudge input').first.fill('06:30'); pg2.locator('.fr-nudge').get_by_role('button', name='OK').click(); pg2.wait_for_timeout(200)
            pr=json.loads(pg2.evaluate("localStorage.getItem('lagom-profile')"))
            ok['answer saved, one a day']=pr['wake']=='06:30' and pr['pending'][0]=='goals' and pg2.locator('.fr-nudge').count()==0
            # zones : jamais dans un événement
            pr['pending']=['zones']; pr['nudged']='2027-01-01'; pg2.evaluate("v=>localStorage.setItem('lagom-profile',v)", json.dumps(pr)); pg2.reload(); pg2.wait_for_timeout(1000)
            pg2.locator('.fr-nudge').get_by_role('button', name='Épaule').click(); pg2.locator('.fr-nudge').get_by_role('button', name='OK').click(); pg2.wait_for_timeout(200)
            ev=pg2.evaluate("(localStorage.getItem('lagom-events')||'')+(localStorage.getItem('lagom-events-fine')||'')")
            ok['zones saved, not in events']=json.loads(pg2.evaluate("localStorage.getItem('lagom-profile')"))['zones']==['epaule'] and 'epaule' not in ev
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

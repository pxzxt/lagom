# Tâche 16 : Mode coucher (respiration ou histoire, puis écran noir) et Première minute du matin.
# usage : python3 tools/tests/sleepmode.py   (serveur de prévisualisation sur :4173)
# Le profil est réglé pour que l'heure actuelle tombe dans la fenêtre (coucher dans 10 min, lever il y a 10 min).
import re, json, time
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright
errors=[]; ok={}
now=datetime.now(); hm=lambda d: d.strftime('%H:%M')
def prof(**k):
    p={'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['culture','langues'],'likes':[],'material':[],'langs':['sv'],'age':'25-34','life':'salarie','vibe':'doux','zones':['genou','epaule','dos','nuque','poignet']}; p.update(k); return p
def evs(days):
    t=int(time.time()*1000); return [{'v':1,'t':t-d*864e5,'type':'do','dom':'savoir','id':'x'} for d in days]
def ctx(b, w, h, p, days):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
    c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-lang','sv');localStorage.setItem('lagom-profile',%s);localStorage.setItem('lagom-events',%s)}}catch(e){}" % (json.dumps(json.dumps(p)), json.dumps(json.dumps(evs(days)))))
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200); return c, pg
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    night=prof(sleep=hm(now+timedelta(minutes=10)), wake=hm(now+timedelta(hours=8)))
    # 1 seul jour d'usage : pas encore proposé
    c,pg=ctx(b,390,844,night,[0]); ok['1 jour : pas de Mode coucher']=pg.locator('.sm-entry').count()==0; c.close()
    # hors fenêtre : pas proposé
    c,pg=ctx(b,390,844,prof(sleep=hm(now+timedelta(hours=3)), wake=hm(now+timedelta(hours=10))),[0,1,2]); ok['hors fenêtre : rien']=pg.locator('.sm-entry').count()==0; c.close()
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c,pg=ctx(b,w,h,night,[0,1,2])
        e=pg.locator('.sm-entry', has_text='Mode coucher'); ok[tag+' 3 jours : Mode coucher proposé']=e.count()==1
        if not e.count(): c.close(); continue
        pg.screenshot(path=f'/tmp/shots/sleep-entry-{tag}.png')
        e.click(); pg.wait_for_timeout(300)
        ok[tag+' deux choix']=pg.locator('.sm-opt').count()==2
        pg.screenshot(path=f'/tmp/shots/sleep-pick-{tag}.png')
        pg.locator('.sm-opt', has_text='histoire').click(); pg.wait_for_timeout(800)
        lines=pg.locator('.sm-text p').count(); ok[tag+' histoire suédoise affichée']=lines>2 and pg.locator('.sm-title[lang="sv"]').count()==1
        ok[tag+' bouton lire à voix haute']=pg.get_by_role('button', name='Lire à voix haute').count()==1
        pg.screenshot(path=f'/tmp/shots/sleep-story-{tag}.png')
        pg.locator('.sm-x').click(); pg.wait_for_timeout(300)
        ok[tag+' fermer sans finir : toujours proposé']=pg.locator('.sm-entry', has_text='Mode coucher').count()==1
        pg.locator('.sm-entry', has_text='Mode coucher').click(); pg.wait_for_timeout(200)
        pg.locator('.sm-opt', has_text='Respirer').click(); pg.wait_for_timeout(1500)
        ok[tag+' respiration guidée']=pg.locator('.sm-circle').count()==1 and ('Inspire' in pg.locator('.sm-say').inner_text() or 'Expire' in pg.locator('.sm-say').inner_text())
        pg.screenshot(path=f'/tmp/shots/sleep-breath-{tag}.png')
        pg.get_by_role('button', name='J’ai fini').click(); pg.wait_for_timeout(300)
        ok[tag+' écran noir']=pg.locator('.sm-black', has_text='Pose ton téléphone').count()==1
        pg.screenshot(path=f'/tmp/shots/sleep-black-{tag}.png')
        pg.locator('.sm-black').click(); pg.wait_for_timeout(300)
        ok[tag+' fait ce soir : plus proposé']=pg.locator('.sm-entry', has_text='Mode coucher').count()==0
        last=pg.evaluate("JSON.parse(localStorage.getItem('lagom-events')).filter(e=>e.id==='sleepmode')")
        ok[tag+' événements open + do, sans humeur']=[e['type'] for e in last]==['open','open','do'] and not any('mood' in json.dumps(e) for e in last)
        c.close()
    # Première minute
    am=prof(wake=hm(now-timedelta(minutes=10)), sleep=hm(now+timedelta(hours=9)))
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c,pg=ctx(b,w,h,am,[0,1,2])
        e=pg.locator('.sm-entry', has_text='Première minute'); ok[tag+' Première minute proposée']=e.count()==1
        if not e.count(): c.close(); continue
        e.click(); pg.wait_for_timeout(700)
        st=pg.locator('.sm-steps li'); ok[tag+' 3 étapes']=st.count()==3
        ok[tag+' un mot suédois']=pg.locator('.sm-word[lang="sv"]').count()==1
        mv=st.nth(1).inner_text(); print(tag, mv.replace('\n',' | '))
        ok[tag+' mouvement sans zone à ménager']=bool(re.search(r'respir|mollet', mv, re.I))
        pg.screenshot(path=f'/tmp/shots/morning-{tag}.png')
        pg.get_by_role('button', name='C’est parti').click(); pg.wait_for_timeout(300)
        ok[tag+' fait ce matin : plus proposé']=pg.locator('.sm-entry', has_text='Première minute').count()==0
        c.close()
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

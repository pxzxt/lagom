# Tâche 18 : sensations de réussite. Animation de 600 ms au plus à la fin d'une mission (et de toute activité :
# bloc commun de fin) et quand la semaine est remplie (une fois par semaine) ; rien si « réduire les animations » ;
# sons coupés par défaut, activables dans Moi → Mon profil, et seulement sur une réussite.
# usage : python3 tools/tests/celebrate.py   (serveur de prévisualisation sur :4173)
import re, json, time
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['culture','forme','langues'],'likes':['dehors'],'material':[],'langs':['sv'],'age':'25-34','life':'salarie','vibe':'doux','country':'CH'}))
SPY="window.__notes=0;(function(){const A=window.AudioContext;if(!A)return;window.AudioContext=class extends A{createOscillator(){window.__notes++;return super.createOscillator()}}})();"
def ctx(b, w, h, extra='', motion='no-preference'):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block', reduced_motion=motion)
    c.add_init_script(SPY+"try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s);%s}}catch(e){}" % (prof, extra))
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200); return c, pg
def mission(pg):
    if pg.get_by_role('tab', name='Défi du jour').count(): pg.get_by_role('tab', name='Défi du jour').click(); pg.wait_for_timeout(300)
    pg.get_by_role('button', name='Mission accomplie').click(); pg.wait_for_timeout(150)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c,pg=ctx(b,w,h); mission(pg)
        ch=pg.locator('.ms-reward .ch-cheer'); ok[tag+' animation de mission']=ch.count()==1
        dur=pg.evaluate("Math.max(...[...document.querySelectorAll('.ch-cheer i')].map(e=>parseFloat(getComputedStyle(e).animationDuration)*1000))") if ch.count() else 9999
        ok[tag+' 600 ms au plus']=dur<=600; print(tag,'durée',dur,'ms')
        pg.locator('.sh-foryou').screenshot(path=f'/tmp/shots/cheer-{tag}.png')
        ok[tag+' sons coupés par défaut']=pg.evaluate('window.__notes')==0
        # réglage dans Moi
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(300); pg.locator('.sh-row', has_text='Mon profil').click(); pg.wait_for_timeout(300)
        ok[tag+' réglage Sons dans Moi']=pg.locator('#sons').count()==1 and pg.locator('#sons [aria-pressed="true"], #sons .on').first.inner_text().strip()=='Non'
        pg.locator('#sons').get_by_role('button', name='Oui').click(); pg.wait_for_timeout(300)
        ok[tag+' Oui : un son d’essai']=pg.evaluate('window.__notes')>0 and pg.evaluate("localStorage.getItem('lagom-sounds')")=='on'
        c.close()
    # sons activés : un son à la réussite, aucun au simple affichage
    c,pg=ctx(b,390,844,"localStorage.setItem('lagom-sounds','on');")
    ok['activés : aucun son sans réussite']=pg.evaluate('window.__notes')==0
    mission(pg); pg.wait_for_timeout(300); ok['activés : son à la mission']=pg.evaluate('window.__notes')>0; c.close()
    # réduire les animations : pas d'animation
    c,pg=ctx(b,390,844,'',motion='reduce'); mission(pg)
    ok['réduire les animations : rien de visible']=pg.locator('.ch-cheer').count()==0 or not pg.locator('.ch-cheer').first.is_visible(); c.close()
    # palier : semaine remplie, une seule fois
    now=int(time.time()*1000); ev=json.dumps(json.dumps([{'v':1,'t':now-i*60000,'type':'do','dom':'vie','id':f'v{i}','min':5} for i in range(10)]))
    c,pg=ctx(b,1180,820,"localStorage.setItem('lagom-events',%s);" % ev)
    ok['palier : animation semaine remplie']=pg.locator('.wk .ch-cheer.ch-palier').count()==1
    if pg.locator('.wk').count(): pg.locator('.wk').screenshot(path='/tmp/shots/cheer-week.png')
    pg.reload(); pg.wait_for_timeout(900); ok['palier : une seule fois']=pg.locator('.wk .ch-cheer').count()==0; c.close()
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

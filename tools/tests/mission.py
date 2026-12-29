# Tâche 17 : le défi du jour devient une mission : étapes cochables (gardées au rechargement), minuteur si utile,
# photo-souvenir gardée sur l'appareil, récompense (points + surprise) après « Mission accomplie ».
# usage : python3 tools/tests/mission.py   (serveur de prévisualisation sur :4173)
import re, json, os
from playwright.sync_api import sync_playwright
from PIL import Image
errors=[]; ok={}
os.makedirs('/tmp/shots', exist_ok=True); Image.new('RGB',(1600,1200),(180,140,90)).save('/tmp/shots/mission.jpg')
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['culture','forme','langues'],'likes':['dehors'],'material':[],'langs':['sv'],'age':'25-34','life':'salarie','vibe':'doux','country':'CH'}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s)}}catch(e){}" % prof)
        out=[]; c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: out.append(r.url) if not r.url.startswith(('http://localhost','data:','blob:')) else None)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        tab=pg.get_by_role('tab', name='Défi du jour')
        if tab.count(): tab.click(); pg.wait_for_timeout(300)
        ms=pg.locator('.ms'); ok[tag+' mission affichée']=ms.count()==1
        if not ms.count(): c.close(); continue
        n=pg.locator('.ms-steps li').count(); ok[tag+' 2 à 4 étapes']=2<=n<=4
        print(tag, pg.locator('.sh-challenge-t').inner_text(), '|', [pg.locator('.ms-steps li').nth(i).inner_text() for i in range(n)])
        ok[tag+' pas de {lang} visible']='{lang}' not in ms.inner_text()
        pg.locator('.ms-steps input').first.check(); pg.wait_for_timeout(100)
        ok[tag+' compteur']=f'1 sur {n}' in pg.locator('.ms-k').inner_text().lower()
        if pg.locator('.ms-timer').count():
            pg.locator('.ms-timer').click(); pg.wait_for_timeout(1300); ok[tag+' minuteur tourne']=pg.locator('.ms-timer-run').count()==1
        pg.locator('.ms input[type=file]').set_input_files('/tmp/shots/mission.jpg'); pg.wait_for_timeout(800)
        ok[tag+' photo affichée']=pg.locator('.ms-photo').count()==1
        pg.locator('.sh-ch').scroll_into_view_if_needed(); pg.locator('.sh-foryou').screenshot(path=f'/tmp/shots/mission-{tag}.png')
        pg.reload(); pg.wait_for_timeout(1200)
        if pg.get_by_role('tab', name='Défi du jour').count(): pg.get_by_role('tab', name='Défi du jour').click(); pg.wait_for_timeout(300)
        ok[tag+' étape gardée au rechargement']=pg.locator('.ms-steps input').first.is_checked()
        ok[tag+' photo gardée sur l’appareil']=pg.locator('.ms-photo').count()==1
        pg.get_by_role('button', name='Mission accomplie').click(); pg.wait_for_timeout(800)
        ok[tag+' récompense']=pg.locator('.ms-reward').count()==1 and 'points Lagom' in pg.locator('.ms-reward').inner_text() and pg.locator('.ms-reward .sp-gift').count()==1
        ev=pg.evaluate("JSON.parse(localStorage.getItem('lagom-events')).filter(e=>e.type==='challenge-done')")
        ok[tag+' événement challenge-done (points)']=len(ev)==1
        pg.locator('.sh-foryou').screenshot(path=f'/tmp/shots/mission-done-{tag}.png')
        ok[tag+' rien envoyé (photo comprise)']=not out
        if out: print(out[:4])
        c.close()
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

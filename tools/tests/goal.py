import re, json
# 3 Progrès offert + objectif proche : jauge de la semaine 2/10 dès le profil rempli (sans activité),
# +1 par activité finie (activité, défi, série finie, séance de corps), objectif < 10 actions toujours affiché,
# calculé sur les vraies données (mots d'une langue proches d'un palier). Captures iPad et téléphone.
from playwright.sync_api import sync_playwright
errors=[]
PROFILE = """() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, sleep:'23:00', wake:'07:00', goals:[], langs:['sv'], material:[], zones:[], likes:[]}))"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'phone':(390,844),'ipad':(1180,820)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate(PROFILE); pg.reload(); pg.wait_for_timeout(800)
        wk=pg.locator('.wk')
        if wk.count()!=1: errors.append(f'{name}: pas de jauge'); ctx.close(); continue
        t=wk.inner_text(); print(name, t.replace('\n',' | '))
        if '2 / 10' not in t: errors.append(f'{name}: jauge pas offerte à 2/10')
        if pg.locator('.wk-bar i.gift').count()!=2: errors.append(f'{name}: 2 pas offerts attendus')
        near=pg.locator('.wk-near')
        if near.count()!=1: errors.append(f'{name}: pas d’objectif proche')
        else:
            n=int(re.search(r'Plus que (\d+)', near.inner_text()).group(1))
            if not 0<n<10: errors.append(f'{name}: objectif à {n} actions')
        wk.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/wk-{name}-0.png')
        # activités de la semaine : 1 activité, 1 défi, 1 série de langue finie, 1 séance de corps, + bruit (passée, série arrêtée, la semaine d'avant)
        pg.evaluate("""() => { const now=Date.now(); const ev=[{type:'do',id:'v:air',dom:'vie',min:5,t:now-60e3},{type:'challenge-done',id:'c-merci',dom:'social',t:now-50e3},
          {type:'session-end',id:'lang:sv',dom:'langue',out:{done:true},t:now-40e3},{type:'session-end',id:'lang:sv',dom:'langue',out:{done:false},t:now-30e3},{type:'skip',id:'v:lire',t:now-20e3},{type:'do',id:'v:air',t:now-8*864e5}];
          localStorage.setItem('lagom-events', JSON.stringify(ev));
          const d=new Date(); const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
          localStorage.setItem('lagom-training-mirror', JSON.stringify({log:[{date:ds,prog:'sm10',day:'a',mins:10,ex:[]}],next:{}}));
          }""")
        pg.reload(); pg.wait_for_timeout(700)
        t=pg.locator('.wk').inner_text(); print(name, t.replace('\n',' | '))
        if '6 / 10' not in t: errors.append(f'{name}: jauge attendue 6/10 (2 offerts + 4 activités) : {t}')
        near=pg.locator('.wk-near').inner_text()
        # séance 1 -> palier 3 : « Plus que 2 séances » ; défi 1 -> palier 3 : 2 ; semaine : 4 -> le plus proche vaut 2
        if 'Plus que 2' not in near: errors.append(f'{name}: objectif le plus proche attendu à 2 : {near}')
        pg.screenshot(path=f'/tmp/shots/wk-{name}-1.png')
        # 49 mots connus en suédois (miroir lu par langStatus) : palier 50 à 1 mot, c'est lui le plus proche
        pg.evaluate("() => localStorage.setItem('lagom-progress-v1-mirror', JSON.stringify({introduced: Array.from({length:49},(_,i)=>i+1), cards:{}}))")
        pg.reload(); pg.wait_for_timeout(700)
        near=pg.locator('.wk-near').inner_text(); print(name, near)
        if near!='Plus que 1 mot pour connaître 50 mots en suédois.': errors.append(f'{name}: objectif langue {near}')
        pg.locator('.wk').scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/wk-{name}-2.png')
        ctx.close()
    b.close()
print('errors', errors)

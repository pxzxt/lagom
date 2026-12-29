import re, json
# A7 : Indice Lagom. Données connues → valeurs attendues : art (3 cartes : stable 1 + 0,6 + 0,3 = 1,9 sur 264 → 7),
# vin (réussite en chronologie 0,5 sur 219 → 2), russe (100 mots stables sur 2000 → 50) ; univers Culture = 2,4 / 1089 → 2 ;
# global = moyenne des 3 meilleurs (50, 2, 0) → 17 ; historique d'il y a 31 jours à 5 → « +12 en 30 jours ».
# Jamais présenté comme un QI. Ligne de l'indice à la fin du jeu. Captures téléphone et iPad.
from playwright.sync_api import sync_playwright
errors=[]
idx={m['id']:m['count'] for m in json.load(open('src/know-index.json'))}
exp_art=round(1000*1.9/idx['art']); exp_vin=round(1000*0.5/idx['vin']); exp_cult=round(1000*2.4/(idx['culture']+idx['art']+idx['vin'])); exp_g=round(50/3+exp_cult/3)
SEED="""(d) => { const C=(s,r)=>({due:Date.now()+9e9, stability:s, difficulty:5, state:2, reps:r, lapses:0});
 localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true,goals:[],langs:['ru'],material:[],zones:[],likes:[]}));
 localStorage.setItem('lagom-know-art-mirror', JSON.stringify({introduced:['a1','a2','a3'], cards:{a1:C(30,5),a2:C(8,3),a3:C(1,1)}}));
 const ids=[...Array(100).keys()].map(String); const cards={}; for(const i of ids) cards[i]=C(25,4);
 localStorage.setItem('lagom-progress-ru-mirror', JSON.stringify({introduced:ids, cards, settings:{name:'T'}}));
 localStorage.setItem('lagom-events', JSON.stringify([{type:'play', t:Date.now(), mod:'vin', card:'regions-48d729e2', ok:true, fmt:'chrono'}, {type:'play', t:Date.now(), mod:'vin', card:'myth-1', ok:true, fmt:'vf'}]));
 localStorage.setItem('lagom-index-hist', JSON.stringify({[d]:{g:5,m:{},u:{}}}));
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'phone':(390,844),'ipad':(1180,820)}.items():
        pg=b.new_context(viewport={'width':w,'height':h}, service_workers='block').new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice')}catch(e){}"); pg.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        d31=pg.evaluate("() => { const d=new Date(Date.now()-31*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }")
        pg.evaluate(SEED, d31); pg.reload(); pg.wait_for_timeout(900)
        pg.get_by_role('button', name='Moi', exact=True).first.click(); pg.wait_for_timeout(500)
        box=pg.locator('.lx')
        if not box.count(): errors.append(f'{name}: pas d’Indice Lagom dans Moi'); continue
        box.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/lx-{name}-moi.png')
        t=box.inner_text(); print(name, t.replace('\n',' | ')[:420])
        big=re.search(r'(\d+)\s*/ 1000', t)
        if not big or int(big.group(1))!=exp_g: errors.append(f'{name}: global {big and big.group(1)} au lieu de {exp_g}')
        if f'+{exp_g-5} en 30 jours' not in t: errors.append(f'{name}: progression absente')
        rows={r.get_attribute('data-u'): r.inner_text() for r in box.locator('.lx-row').all()}
        if not re.search(r'\n50\b|\b50\n', rows.get('langues','')) and '50' not in rows.get('langues','').split('\n')[1]: errors.append(f'{name}: langues {rows.get("langues")!r}')
        if '100 mots retenus' not in rows.get('langues',''): errors.append(f'{name}: phrase langues')
        if rows.get('culture','').split('\n')[1].strip()!=str(exp_cult): errors.append(f'{name}: culture {rows.get("culture")!r} (attendu {exp_cult})')
        if 'Art et artistes : tu en connais 1 %' not in rows.get('culture',''): errors.append(f'{name}: phrase art {rows.get("culture")!r}')
        if 'Pas encore commencé' not in rows.get('vie',''): errors.append(f'{name}: univers non commencé')
        if re.search(r'\bQI\b', t.replace('pas un QI','')): errors.append(f'{name}: « QI » employé')
        if 'intelligence' in t and 'ne mesure pas l’intelligence' not in t: errors.append(f'{name}: promesse sur l’intelligence')
        hist=pg.evaluate("() => Object.keys(JSON.parse(localStorage.getItem('lagom-index-hist')))")
        if len(hist)!=2: errors.append(f'{name}: historique {hist}')
        # fin de jeu : ligne de l'indice du module
        pg.evaluate("() => { localStorage.setItem('lagom-lang','k:vin'); }"); pg.reload(); pg.wait_for_timeout(1200)
        pg.locator('.km-play').click(); pg.wait_for_timeout(300)
        pg.locator('.play-fmt', has_text='Classique').click(); pg.wait_for_timeout(200)
        pg.locator('.stage button.choice').first.click(); pg.wait_for_timeout(100)
        pg.get_by_role('button', name='Arrêter le jeu').click(); pg.wait_for_timeout(300)
        line=pg.locator('.lx-line')
        if not line.count(): errors.append(f'{name}: pas de ligne d’indice en fin de jeu')
        else:
            lt=line.inner_text(); print(name, lt)
            if not re.search(r'Indice Lagom · Vin et spiritueux : \d+ / 1000', lt): errors.append(f'{name}: ligne {lt!r}')
            pg.screenshot(path=f'/tmp/shots/lx-{name}-fin.png')
    b.close()
print('expected', exp_g, exp_cult, exp_art, exp_vin)
print('errors', errors)

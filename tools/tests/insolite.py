import re, json
# A2 : module Insolite. Contrôle du contenu (≥110 cartes, 10 thèmes, une note par fait)
# puis ouverture au téléphone depuis Apprendre → Insolite et une question jouée.
from playwright.sync_api import sync_playwright
errors=[]
d=json.load(open('src/know-insolite.json')); idx=json.load(open('src/know-index.json'))
cards=d['cards']; ids=[c['id'] for c in cards]
if len(cards)<150: errors.append(f'{len(cards)} cartes < 150')
if len(set(ids))!=len(ids): errors.append('id en double')
if len(d['decks'])!=10: errors.append(f"{len(d['decks'])} thèmes")
if {c['deck'] for c in cards}!={x['id'] for x in d['decks']}: errors.append('thème vide ou inconnu')
for c in cards:
    if not c['id'].startswith(c['deck']+'-'): errors.append('id mal formé '+c['id'])
    if c['type']=='fact' and (len(c['wrong'])!=3 or c['a'] in c['wrong']): errors.append('mauvais choix '+c['q'])
    if re.search(r'\d\s?(€|euros?|CHF|francs)\b', json.dumps(c,ensure_ascii=False)): errors.append('prix '+c['id'])
if any(len(c.get('note',''))<20 for c in cards): errors.append('fait sans explication')
if not any(c['deck']=='mythes' for c in cards): errors.append('thème des mythes absent')
if not any(m['id']=='insolite' and m['count']==len(cards) for m in idx): errors.append('know-index.json pas à jour')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':390,'height':844}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
    pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:[], langs:[], material:[], zones:[], likes:[]}))")
    pg.reload(); pg.wait_for_timeout(800)
    pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
    pg.locator('.sh-tile-uni[data-u=insolite]').click(); pg.wait_for_timeout(300)
    pg.wait_for_timeout(900)  # univers d'une seule partie : le module s'ouvre directement
    if 'Insolite' not in pg.locator('h1').first.inner_text(): errors.append('module non ouvert')
    pg.screenshot(path='/tmp/shots/insolite-phone-home.png', full_page=True)
    pg.locator('.km-learn').click(); pg.wait_for_timeout(600)
    pg.screenshot(path='/tmp/shots/insolite-phone-card.png')
    for k in range(14):
        if pg.locator('.stage button.choice:not([disabled])').count():
            pg.screenshot(path='/tmp/shots/insolite-phone-q.png'); break
        if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
        if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
        elif pg.get_by_role('button', name=re.compile('Continuer')).count(): pg.get_by_role('button', name=re.compile('Continuer')).click()
        pg.wait_for_timeout(200)
    b.close()
print(len(cards),'cartes')
print('errors',errors)

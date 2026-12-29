import re, json
# A2 : module Vin et spiritueux. Contrôle du contenu (≥110 cartes, 10 thèmes, carte « cracher / ne pas conduire », pas de prix)
# puis ouverture au téléphone depuis Apprendre → Culture et une question jouée.
from playwright.sync_api import sync_playwright
errors=[]
d=json.load(open('src/know-vin.json')); idx=json.load(open('src/know-index.json'))
cards=d['cards']; ids=[c['id'] for c in cards]
if len(cards)<110: errors.append(f'{len(cards)} cartes < 110')
if len(set(ids))!=len(ids): errors.append('id en double')
if len(d['decks'])!=10: errors.append(f"{len(d['decks'])} thèmes")
if {c['deck'] for c in cards}!={x['id'] for x in d['decks']}: errors.append('thème vide ou inconnu')
for c in cards:
    if not c['id'].startswith(c['deck']+'-'): errors.append('id mal formé '+c['id'])
    if c['type']=='fact' and (len(c['wrong'])!=3 or c['a'] in c['wrong']): errors.append('mauvais choix '+c['q'])
    if re.search(r'\d\s?(€|euros?|CHF|francs)\b', json.dumps(c,ensure_ascii=False)): errors.append('prix '+c['id'])
if not any('volant' in json.dumps(c,ensure_ascii=False) for c in cards): errors.append('carte « ne pas conduire » absente')
if not any(m['id']=='vin' and m['count']==len(cards) for m in idx): errors.append('know-index.json pas à jour')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':390,'height':844}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
    pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:[], langs:[], material:[], zones:[], likes:[]}))")
    pg.reload(); pg.wait_for_timeout(800)
    pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
    pg.locator('.sh-tile-uni[data-u=culture]').click(); pg.wait_for_timeout(300)
    pg.locator('.sh-tile', has_text='Vin et spiritueux').click(); pg.wait_for_timeout(900)
    if 'Vin et spiritueux' not in pg.locator('h1').first.inner_text(): errors.append('module non ouvert')
    pg.screenshot(path='/tmp/shots/vin-phone-home.png', full_page=True)
    pg.locator('.km-learn').click(); pg.wait_for_timeout(600)
    pg.screenshot(path='/tmp/shots/vin-phone-card.png')
    for k in range(14):
        if pg.locator('.stage button.choice:not([disabled])').count():
            pg.screenshot(path='/tmp/shots/vin-phone-q.png'); break
        if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
        if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
        elif pg.get_by_role('button', name=re.compile('Continuer')).count(): pg.get_by_role('button', name=re.compile('Continuer')).click()
        pg.wait_for_timeout(200)
    b.close()
print(len(cards),'cartes')
print('errors',errors)

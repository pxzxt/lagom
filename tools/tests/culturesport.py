import re, json
# S1 (en partie) : module Culture du sport. Contenu (≥60 cartes, 6 thèmes, ids, 3 mauvaises réponses distinctes, index à jour)
# puis ouverture au téléphone depuis Apprendre → Sports à apprendre et une question jouée.
from playwright.sync_api import sync_playwright
errors=[]
d=json.load(open('src/know-culturesport.json')); idx=json.load(open('src/know-index.json'))
cards=d['cards']; ids=[c['id'] for c in cards]
if len(cards)<60: errors.append(f'{len(cards)} cartes < 60')
if len(set(ids))!=len(ids): errors.append('id en double')
if {c['deck'] for c in cards}!={x['id'] for x in d['decks']}: errors.append('thème vide ou inconnu')
for c in cards:
    if not c['id'].startswith(c['deck']+'-'): errors.append('id mal formé '+c['id'])
    if c['type']=='fact' and (len(c['wrong'])!=3 or len(set(c['wrong']+[c['a']]))!=4): errors.append('mauvais choix '+c['q'])
if not any(m['id']=='culturesport' and m['count']==len(cards) for m in idx): errors.append('know-index.json pas à jour')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':390,'height':844}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia|supabase'), lambda r: r.abort())
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
    pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:[], langs:[], material:[], zones:[], likes:[]}))")
    pg.reload(); pg.wait_for_timeout(800)
    pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
    t=pg.locator('.sh-tile-uni[data-u=sport]'); print('tuile', t.inner_text().replace('\n',' | '))
    t.click(); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/shots/cs-phone-sport.png', full_page=True)
    tile=pg.locator('.sh-tile', has_text='Culture du sport')
    if not tile.count(): errors.append('module absent de Sports à apprendre')
    else:
        tile.click(); pg.wait_for_timeout(900)
        pg.screenshot(path='/tmp/shots/cs-phone-home.png', full_page=True)
        pg.locator('.km-play').click(); pg.wait_for_timeout(300)
        pg.locator('.play-fmt', has_text='Classique').click(); pg.wait_for_timeout(200)
        pg.locator('.stage button.choice').first.click(); pg.wait_for_timeout(200)
        pg.screenshot(path='/tmp/shots/cs-phone-q.png')
        if not pg.locator('.know-note').count(): errors.append('pas de note après la réponse')
    b.close()
print(len(cards), 'cartes')
print('errors', errors)

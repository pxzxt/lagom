import re, json
# S1 (en partie) : module Escalade. Contenu (≥60 cartes, 6 thèmes, ids, 3 mauvaises réponses distinctes, index à jour)
# puis ouverture au téléphone depuis Apprendre → Sports à apprendre et une question jouée.
from playwright.sync_api import sync_playwright
errors=[]
d=json.load(open('src/know-plongee.json')); idx=json.load(open('src/know-index.json'))
cards=d['cards']; ids=[c['id'] for c in cards]
if len(cards)<60: errors.append(f'{len(cards)} cartes < 60')
if len(set(ids))!=len(ids): errors.append('id en double')
if {c['deck'] for c in cards}!={x['id'] for x in d['decks']}: errors.append('thème vide ou inconnu')
for c in cards:
    if not c['id'].startswith(c['deck']+'-'): errors.append('id mal formé '+c['id'])
    if c['type']=='fact' and (len(c['wrong'])!=3 or len(set(c['wrong']+[c['a']]))!=4): errors.append('mauvais choix '+c['q'])
sec=[c for c in cards if c['deck'] in ('securite',)]
if len(sec)<15 or not all(c.get('src','').split(',')[0] in ('Ministère de la Mer','DIRM Nord Atlantique-Manche Ouest','FFESSM') for c in sec): errors.append('cartes de sécurité sans source officielle')
if 'moniteur' not in d['blurb']: errors.append('mention moniteur absente')
if not any(m['id']=='plongee' and m['count']==len(cards) for m in idx): errors.append('know-index.json pas à jour')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':390,'height':844}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia|supabase'), lambda r: r.abort())
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
    pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, goals:[], langs:[], material:[], zones:[], likes:[]}))")
    pg.reload(); pg.wait_for_timeout(800)
    pg.get_by_role('button', name='Apprendre', exact=True).click(); pg.wait_for_timeout(300)
    t=pg.locator('.sh-tile-uni[data-u=mer]'); print('tuile', t.inner_text().replace('\n',' | '))
    t.click(); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/shots/plongee-phone-sport.png', full_page=True)
    tile=pg.locator('.sh-tile', has_text='Plongée sous-marine')
    if not tile.count(): errors.append('module absent de Sports à apprendre')
    else:
        tile.click(); pg.wait_for_timeout(900)
        pg.screenshot(path='/tmp/shots/plongee-phone-home.png', full_page=True)
        pg.locator('.km-play').click(); pg.wait_for_timeout(300)
        pg.locator('.play-fmt', has_text='Classique').click(); pg.wait_for_timeout(200)
        pg.locator('.stage button.choice').first.click(); pg.wait_for_timeout(200)
        pg.screenshot(path='/tmp/shots/plongee-phone-q.png')
        if not pg.locator('.know-note').count(): errors.append('pas de note après la réponse')
        srcnotes={(c.get('note') or c.get('ex') or c.get('tip')) for c in cards if c.get('src')}
        seen=0
        for i in range(20):
            if i: pg.get_by_role('button', name='Question suivante').click(); pg.wait_for_timeout(150); pg.locator('.stage button.choice').first.click(); pg.wait_for_timeout(150)
            note=pg.locator('.know-note').first.inner_text()
            has=pg.locator('.know-src').count()>0
            issec=any(n in note for n in srcnotes)
            if issec and not has: errors.append('source absente sur une carte de sécurité')
            if has and not issec: errors.append('source affichée sur une carte sans source')
            if issec and has:
                seen+=1
                if seen==1: pg.screenshot(path='/tmp/shots/plongee-phone-src.png')
        if not seen: errors.append('aucune carte de sécurité rencontrée en 20 questions')
        print('cartes de sécurité vues', seen)
    b.close()
print(len(cards), 'cartes')
print('errors', errors)

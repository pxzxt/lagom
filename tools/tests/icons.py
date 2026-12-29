# Tâche 13 : icônes au trait à la place des émojis dans les cartes, tuiles, programmes, défis, découvertes et chiffres de Moi.
# usage : python3 tools/tests/icons.py   (serveur de prévisualisation sur :4173)
import re, json
from playwright.sync_api import sync_playwright
errors=[]; ok={}
EMO=re.compile('[\U0001F300-\U0001FAFF\u2600-\u27BF]')
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['culture','forme','langues'],'likes':['dehors'],'material':[],'langs':['sv'],'age':'25-34','life':'salarie','vibe':'doux'}))
SEL='.sh-card-i, .sh-tile-e, .sh-emoji, .sh-emoji-s, .tr-prog-e, .sh-pill-i, .sh-kpis span, .sh-lpick-i'
def check(pg, tag, where):
    els=pg.locator(SEL); n=els.count(); emo=[els.nth(i).inner_text() for i in range(n) if EMO.search(els.nth(i).inner_text())]
    svg=sum(1 for i in range(n) if els.nth(i).locator('svg').count())
    ok[f'{tag} {where}: no emoji']=not emo; ok[f'{tag} {where}: svg icons']=n>0 and svg==n
    if emo or svg!=n: print(where, n, svg, emo[:5])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s)}}catch(e){}" % prof)
        c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1300)
        check(pg, tag, 'Maintenant'); pg.locator('.sh-cards').screenshot(path=f'/tmp/shots/icons-now-{tag}.png')
        if pg.locator('.sh-foryou').count(): pg.locator('.sh-foryou').screenshot(path=f'/tmp/shots/icons-foryou-{tag}.png')
        pg.locator('.nav-item', has_text='Apprendre').click(); pg.wait_for_timeout(500)
        check(pg, tag, 'Apprendre'); pg.screenshot(path=f'/tmp/shots/icons-learn-{tag}.png')
        pg.locator('.nav-item', has_text='Corps').click(); pg.wait_for_timeout(600)
        b2=pg.get_by_role('tab', name='Programmes')
        if b2.count(): b2.first.click(); pg.wait_for_timeout(400)
        if pg.locator('.tr-prog').count(): check(pg, tag, 'Corps'); pg.screenshot(path=f'/tmp/shots/icons-body-{tag}.png')
        else: ok[tag+' Corps: programmes visibles']=False
        pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400)
        check(pg, tag, 'Moi'); pg.locator('.sh-kpis').screenshot(path=f'/tmp/shots/icons-moi-{tag}.png')
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

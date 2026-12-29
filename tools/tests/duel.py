import re
# A6 : duel entre amis. Série de 10 → « Défier un ami » → lien #duel=<graine>-<module>-<score> (copié, pas de serveur) ;
# un autre navigateur (l'ami, profil neuf) ouvre le lien : mêmes 10 questions, mêmes choix, puis « Toi X, ton ami Y ».
from playwright.sync_api import sync_playwright
errors=[]
NEXT=re.compile('Question suivante|Voir le résultat')
def setup(b, w, h, mod=None, clip=False):
    ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block', permissions=['clipboard-read','clipboard-write'] if clip else [])
    pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice')}catch(e){}"); pg.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg.add_init_script("try{ delete Navigator.prototype.share }catch(e){}")  # pas de feuille de partage en test : copie
    pg.on('pageerror', lambda e: errors.append(str(e)))
    return ctx, pg
def play10(pg, pick):
    seen=[]
    for k in range(10):
        st=pg.locator('.stage'); seen.append((st.get_attribute('data-id'), tuple(pg.locator('.stage button.choice').all_inner_texts())))
        pg.locator('.stage button.choice').nth(pick(k)).click(); pg.wait_for_timeout(80)
        pg.get_by_role('button', name=NEXT).click(); pg.wait_for_timeout(80)
    return seen
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for mod,(w,h) in [('vin',(390,844)),('pensee',(1180,820))]:
        ctx,pg=setup(b,w,h,clip=True)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate("m => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true})); localStorage.setItem('lagom-lang','k:'+m); }", mod); pg.reload(); pg.wait_for_timeout(1200)
        pg.locator('.km-play').click(); pg.wait_for_timeout(300)
        pg.locator('.play-fmt', has_text='Série de 10').click(); pg.wait_for_timeout(200)
        if pg.locator('.sh-chips').count(): errors.append(f'{mod}: thèmes visibles en série')
        mine=play10(pg, lambda k: 0)
        res=pg.locator('.know-big').inner_text(); print(mod, 'moi', res)
        btn=pg.get_by_role('button', name='Défier un ami')
        if not btn.count(): errors.append(f'{mod}: pas de bouton « Défier un ami »'); continue
        btn.click(); pg.wait_for_timeout(400)
        pg.screenshot(path=f'/tmp/shots/duel-{mod}-share.png')
        url=pg.locator('.duel-url').input_value() if pg.locator('.duel-url').count() else ''
        clip=pg.evaluate("navigator.clipboard.readText()")
        print(mod, 'msg', pg.locator('.duel-msg').inner_text().split('\n')[0], '|', url)
        m=re.search(r'#duel=(\d+)-([a-z]+)-(\d+)$', url)
        if not m or m.group(2)!=mod or int(m.group(3))!=int(res.split()[0]): errors.append(f'{mod}: lien mal formé {url}')
        if url not in clip: errors.append(f'{mod}: lien absent du presse-papiers')
        if re.search(r'https?://(?!localhost)', url): errors.append(f'{mod}: lien vers un serveur externe {url}')
        ctx.close()
        # l'ami : profil neuf, ouvre le lien
        ctx2,f=setup(b,390,844)
        f.goto('http://localhost:4173/'); f.wait_for_timeout(300)
        f.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Ami',done:true}))")
        f.goto('about:blank'); f.goto(url); f.wait_for_timeout(1500)
        if '#duel' in f.url: errors.append(f'{mod}: le lien reste dans la barre d’adresse')
        head=f.locator('.sbar').inner_text() if f.locator('.sbar').count() else ''
        print(mod, 'ami', head.replace('\n',' '))
        if 'Duel' not in head: errors.append(f'{mod}: le duel ne s’ouvre pas ({head!r})'); ctx2.close(); continue
        if f.locator('.play-fmts').count(): errors.append(f'{mod}: formats visibles pendant le duel')
        f.screenshot(path=f'/tmp/shots/duel-{mod}-ami.png')
        theirs=play10(f, lambda k: 1)
        if [x[0] for x in mine]!=[x[0] for x in theirs]: errors.append(f'{mod}: questions différentes')
        if mine!=theirs: errors.append(f'{mod}: choix ou ordre différents')
        r=f.locator('.know-big').inner_text(); print(mod, 'fin', r)
        if not re.match(r'Toi \d+, ton ami \d+\.', r) or f'ton ami {m.group(3)}.' not in r: errors.append(f'{mod}: résultat {r!r}')
        if not f.get_by_role('button', name='Renvoyer le défi').count(): errors.append(f'{mod}: pas de « Renvoyer le défi »')
        f.screenshot(path=f'/tmp/shots/duel-{mod}-fin.png')
        f.get_by_role('button', name=re.compile('Encore')).click(); f.wait_for_timeout(200)
        if 'Duel' in f.locator('.sbar').inner_text(): errors.append(f'{mod}: le duel continue après « Encore »')
        ctx2.close()
    # lien invalide : rien ne casse
    ctx3,g=setup(b,390,844); g.goto('http://localhost:4173/'); g.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'X',done:true}))")
    g.goto('about:blank'); g.goto('http://localhost:4173/#duel=12-inconnu-5'); g.wait_for_timeout(1000)
    if not g.locator('.nav-item').count(): errors.append('lien invalide : l’app ne s’ouvre pas')
    ctx3.close(); b.close()
print('errors', errors)

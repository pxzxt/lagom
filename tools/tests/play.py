import re, sys
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for mod, vp in [('culture',(390,844)),('pensee',(1180,820)),('art',(390,844)),('finances',(390,844)),('networking',(1180,820)),('quotidien',(390,844))]:
        pg=b.new_context(viewport={'width':vp[0],'height':vp[1]}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice')}catch(e){}"); pg.route(re.compile(r'posthog|supabase'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(500)
        pg.evaluate("m => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true})); localStorage.setItem('lagom-lang','k:'+m); }", mod); pg.reload(); pg.wait_for_timeout(1200)
        before=pg.evaluate("m => localStorage.getItem('lagom-know-'+m+'-mirror')", mod)
        pg.locator('.km-play').click(); pg.wait_for_timeout(400)
        pg.screenshot(path=f'/tmp/shots/play-{mod}-q.png')
        for k in range(8):
            for _ in range(5):  # chronologie (A5) : plusieurs touches avant la réponse
                pg.locator('.stage button.choice:enabled').first.click(); pg.wait_for_timeout(120)
                if pg.get_by_role('button', name=re.compile('Question suivante')).count(): break
            if k==0: pg.screenshot(path=f'/tmp/shots/play-{mod}-a.png')
            pg.get_by_role('button', name=re.compile('Question suivante')).click(); pg.wait_for_timeout(120)
        if mod=='pensee':
            chips=pg.locator('.sh-chips .chip'); print('chips', chips.count()); chips.nth(1).click(); pg.wait_for_timeout(200)
        pg.get_by_role('button', name='Arrêter le jeu').click(); pg.wait_for_timeout(300)
        print(mod, 'end', pg.locator('.know-big').inner_text()); pg.screenshot(path=f'/tmp/shots/play-{mod}-end.png')
        after=pg.evaluate("m => localStorage.getItem('lagom-know-'+m+'-mirror')", mod)
        ev=pg.evaluate("JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type&&e.type.startsWith('play')).length")
        print(mod, 'learning state unchanged', before==after, 'play events', ev)
    print('errors', errors); b.close()

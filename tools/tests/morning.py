from playwright.sync_api import sync_playwright
import re
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    for hh in ['08:00','14:30','21:30']:
        pg=b.new_context(viewport={'width':390,'height':844}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.clock.install(time=f'2026-12-29T{hh}:00'); pg.goto('http://localhost:4173/')
        pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,goals:['forme'],langs:[],likes:[],material:['elastique'],zones:['epaule','nuque'],age:'25-34',life:'independant',vibe:'audace'})); localStorage.setItem('lagom-checkin', JSON.stringify({place: 'bureau', energy:2, t: Date.now()})); }""")
        pg.reload(); pg.wait_for_timeout(800)
        print(hh, [pg.locator('.sh-card-title').nth(i).inner_text() for i in range(pg.locator('.sh-card').count())])
        if hh=='08:00':
            pg.get_by_role('button', name='Corps', exact=True).click(); pg.wait_for_timeout(800)
            pg.get_by_role('tab', name='Programmes').click(); pg.wait_for_timeout(300)
            pg.locator('button.tr-prog', has_text='Matin').click(); pg.wait_for_timeout(300)
            pg.locator('.tr-day').first.get_by_role('button', name=re.compile('Commencer')).click(); pg.wait_for_timeout(800)
            for _ in range(3):
                t=pg.locator('h1').first.inner_text(); print('ex', t)
                if 'ange' in t.lower(): pg.screenshot(path='/tmp/shots/ange.png', full_page=True); break
                pg.get_by_role('button', name=re.compile('Plus tard')).click(); pg.wait_for_timeout(500)
        pg.close()
print('errors', errors)

import re, json
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(400)
        pg.evaluate("() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'T',done:true})); localStorage.setItem('lagom-lang','t:muscu'); }"); pg.reload(); pg.wait_for_timeout(1200)
        pg.screenshot(path=f'/tmp/shots/tr-{tag}-home.png')
        if tag=='phone': 
            pg.get_by_role('tab', name='Exercices').click(); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/shots/tr-phone-lib.png'); pg.locator('.mg-card').first.click(); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/shots/tr-phone-grp.png'); pg.locator('.tr-ex').first.click(); pg.wait_for_timeout(2500); pg.screenshot(path='/tmp/shots/tr-phone-exo.png', full_page=True); pg.evaluate("() => localStorage.setItem('lagom-lang','t:muscu')"); pg.reload(); pg.wait_for_timeout(1200)
            pg.get_by_role('tab', name='Programmes').click()
        pg.get_by_role('tab', name='Programmes').click(); pg.wait_for_timeout(200)
        # full-body A: run it completely
        pg.locator('button.tr-prog', has_text='corps entier').click(); pg.wait_for_timeout(300)
        pg.screenshot(path=f'/tmp/shots/tr-{tag}-prog.png', full_page=True)
        for rnd in range(2):
            pg.locator('.tr-day').first.get_by_role('button', name=re.compile('Commencer')).click(); pg.wait_for_timeout(300)
            shots=0
            for k in range(80):
                if pg.get_by_text('Bien joué.').count(): break
                if pg.get_by_role('button', name=re.compile('Passer le repos|C’est reparti')).count():
                    if shots==1: pg.screenshot(path=f'/tmp/shots/tr-{tag}-rest.png')
                    pg.get_by_role('button', name=re.compile('Passer le repos|C’est reparti')).click()
                elif pg.get_by_role('button', name=re.compile('^Lancer')).count():
                    pg.get_by_role('button', name=re.compile('^Lancer')).click(); pg.wait_for_timeout(300); pg.get_by_role('button', name=re.compile('Terminer maintenant|Série faite')).click()
                else:
                    if shots<3 and rnd==1: pg.screenshot(path=f'/tmp/shots/tr-{tag}-set{shots}.png')
                    shots+=1
                    if pg.locator('.tr-step').count()==2 and rnd==0:
                        pg.locator('.tr-step').first.get_by_role('button', name=re.compile('plus')).click()
                        # reach top of range so progression triggers next time
                        for t in range(3): pg.locator('.tr-step').nth(1).get_by_role('button', name=re.compile('plus')).click()
                    pg.wait_for_timeout(400 if shots<4 else 50); pg.get_by_role('button', name=re.compile('Série faite')).click()
                pg.wait_for_timeout(120)
            pg.screenshot(path=f'/tmp/shots/tr-{tag}-done{rnd}.png')
            pg.get_by_role('button', name=re.compile('Retour')).click(); pg.wait_for_timeout(300)
            # same day again (A) for progression: program screen shows B next; click A explicitly
        st=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-training-mirror'))")
        print(tag, 'sessions', len(st['log']), 'next', st['next'], 'first ex', st['log'][0]['ex'][2])
        ctx.close()
    print('errors', errors); b.close()

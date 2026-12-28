import re
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':1180,'height':820}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time='2026-12-28T14:00:00'); pg.goto('http://localhost:4173/')
    pg.evaluate("""() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,langs:['sv'],wake:'07:00',sleep:'23:00',goals:['langues'],material:[],zones:[],likes:[],age:'25-34',life:'independant',vibe:'ambitieux',country:'FR'}))"""); pg.reload(); pg.wait_for_timeout(900)
    q=pg.locator('.sh-learnq'); print('q:', q.inner_text().replace('\n',' | ') if q.count() else 'none')
    pg.screenshot(path='/tmp/shots/learnq.png')
    q.locator('.chip', has_text='Je stresse').click(); pg.wait_for_timeout(400)
    print('after answer, card count', pg.locator('.sh-learnq').count(), pg.evaluate("JSON.parse(localStorage.getItem('lagom-profile')).frein"))
    print('cards:', [c.replace('\n',' / ')[:60] for c in pg.locator('.sh-card').all_inner_texts()])
    # 3-minute round: needs due words; seed by starting quick5 directly
    pg.evaluate("() => { sessionStorage.setItem('lagom-autostart','quick5'); localStorage.setItem('lagom-view','lang'); localStorage.setItem('lagom-lang','sv'); }"); pg.reload(); pg.wait_for_timeout(2500)
    print('quick5 session:', pg.locator('.sbar').inner_text().replace('\n',' ') if pg.locator('.sbar').count() else 'no session', '|', pg.locator('main, .stage').first.inner_text()[:80].replace('\n',' '))
print('errors', errors)

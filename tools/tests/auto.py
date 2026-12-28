import re
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':1180,'height':820}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time='2026-12-28T14:00:00'); pg.goto('http://localhost:4173/'); pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,langs:['sv'],wake:'07:00',sleep:'23:00',goals:['langues'],material:[],zones:[],likes:[]})); }"""); pg.reload(); pg.wait_for_timeout(800)
    c=pg.locator('.sh-card', has_text='suédois').first
    print('card', c.inner_text().replace('\n',' | '))
    c.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(3000)
    print('ss', pg.evaluate("() => [sessionStorage.getItem('lagom-return'), localStorage.getItem('lagom-view')]"))
    print('in session', pg.locator('.session').count(), pg.locator('.sbar').count())
    pg.screenshot(path='/tmp/shots/sh-auto.png')
    # leave the round
    pg.locator('.sbar button').first.click(); pg.wait_for_timeout(1500); print('after close', pg.locator('h1').first.inner_text(), pg.evaluate("() => location.href"))
    if pg.get_by_role('button', name=re.compile(r'^(Leave|Quit|Stop|End)', re.I)).count(): pg.get_by_role('button', name=re.compile(r'^(Leave|Quit|Stop|End)', re.I)).first.click(); pg.wait_for_timeout(1500)
    print('tab', pg.evaluate("() => [sessionStorage.getItem('lagom-tab'), localStorage.getItem('lagom-view'), location.href]")); pg.screenshot(path='/tmp/shots/auto-exit.png')
    print('after exit h1', pg.locator('h1').first.inner_text())
print('errors', errors)

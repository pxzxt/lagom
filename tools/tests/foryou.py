import re
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx=b.new_context(viewport={'width':390,'height':844}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.add_init_script("try{localStorage.getItem('lagom-stats')||localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
    pg.evaluate("""() => { localStorage.clear(); localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,goals:['social','forme','langues'],langs:['it','ru'],likes:[],material:[],zones:[]}));
      localStorage.setItem('lagom-events', JSON.stringify([{type:'open',id:'lang:ru',t:Date.now()-1e6},{type:'open',id:'know:finances',t:Date.now()-2e6},{type:'open',id:'lang:it',t:Date.now()-3e6},{type:'open',id:'know:montagne',t:Date.now()-4e6}])); }""")
    pg.reload(); pg.wait_for_timeout(900)
    pg.get_by_role('tab', name='Défi du jour').click(); pg.wait_for_timeout(200)
    for a in ['25–34 ans','Indépendant','Sors-moi de ma zone']:
        print('Q', pg.locator('.sh-ask-q').inner_text()); pg.get_by_role('button', name=a, exact=True).click(); pg.wait_for_timeout(200)
    # 4e question (pays, ajoutée après ce test) : la première réponse proposée
    if pg.locator('.sh-ask-q').count(): print('Q', pg.locator('.sh-ask-q').inner_text()); pg.locator('.sh-ask-opts .chip').first.click(); pg.wait_for_timeout(200)
    print('CH', pg.locator('.sh-challenge-t').inner_text())
    pg.get_by_role('button', name='Pourquoi ?').click()
    pg.locator('.sh-foryou').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/shots/fy1.png')
    pg.get_by_role('button', name='Pas pour moi').click(); pg.wait_for_timeout(200); print('CH2', pg.locator('.sh-challenge-t').inner_text())
    pg.get_by_role('tab', name='Découverte').click(); pg.wait_for_timeout(200)
    pg.mouse.wheel(0,300); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/shots/fy2.png')
    pg.screenshot(path='/tmp/shots/fy-full.png', full_page=True)
    print('errors', errors)

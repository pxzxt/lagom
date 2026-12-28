import re,sys
from playwright.sync_api import sync_playwright
errors=[]
code=sys.argv[1]; FR={'sv':'suédois','ru':'russe','it':'italien','es':'espagnol','zh':'chinois','fr':'français'}[code]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=b.new_context(viewport={'width':1180,'height':820}, service_workers='block').new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort()); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time='2026-12-28T14:00:00'); pg.goto('http://localhost:4173/')
    pg.evaluate("""(c) => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,langs:[c],wake:'07:00',sleep:'23:00',goals:['langues'],material:[],zones:[],likes:[]})); }""", code); pg.reload(); pg.wait_for_timeout(800)
    c=pg.locator('.sh-card', has_text=FR).first
    c.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(2500)
    for i in range(6):
        t=pg.locator('.session, .stage, main').first.inner_text()
        print('---',i, t.replace('\n',' | ')[:300])
        pg.screenshot(path=f'/tmp/shots/fr-{code}-{i}.png')
        btn=pg.get_by_role('button', name=re.compile(r'^(Continuer|Suivant|J’ai compris|Compris|C’est parti|Je connais|OK)', re.I))
        if btn.count(): btn.first.click()
        else:
            o=pg.locator('.opt, .choice, button.option')
            if o.count(): o.first.click(); pg.wait_for_timeout(400); 
            if pg.get_by_role('button', name=re.compile('Continuer|Suivant')).count(): pg.get_by_role('button', name=re.compile('Continuer|Suivant')).first.click()
        pg.wait_for_timeout(700)
print('errors', errors)

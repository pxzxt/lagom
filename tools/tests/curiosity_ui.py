# Tâche 5b : dans un module de savoir, une carte « fait » sur deux demande de deviner avant de révéler.
# usage : python3 tools/tests/curiosity_ui.py [module]   (serveur de prévisualisation sur :4173)
import re, json, sys
from playwright.sync_api import sync_playwright
mod=sys.argv[1] if len(sys.argv)>1 else 'culture'; errors=[]; ok={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(1180,820,'ipad'),(390,844,'phone')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',JSON.stringify({name:'T',done:true}));localStorage.setItem('lagom-lang','k:%s')}}catch(e){}" % mod)
        c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        pg.locator('.km-learn').first.click(); pg.wait_for_timeout(300)
        guessed=plain=0; shot=False
        for k in range(80):
            if pg.get_by_text('Bien joué.').count(): break
            if pg.locator('.know-guess-k').count():
                if not shot: pg.screenshot(path=f'/tmp/shots/curio-guess-{tag}.png')
                pg.locator('.stage button.choice').nth(1).click(); pg.wait_for_timeout(150); guessed+=1
                if not pg.locator('.know-guess-r').count(): errors.append('no reveal line')
                if not pg.locator('.know-answer').count(): errors.append('no answer after guess')
                if not shot: pg.screenshot(path=f'/tmp/shots/curio-reveal-{tag}.png'); shot=True
                pg.get_by_role('button', name="J'ai retenu").click()
            elif pg.get_by_role('button', name="J'ai retenu").count():
                if pg.locator('.know-answer').count(): plain+=1
                pg.get_by_role('button', name="J'ai retenu").click()
            elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(120); pg.get_by_role('button', name='Je savais').click()
            else:
                for t in range(9):
                    pg.locator('.stage button.choice:not([disabled])').first.click(); pg.wait_for_timeout(100)
                    if pg.get_by_role('button', name=re.compile('Continuer')).count(): break
                pg.get_by_role('button', name=re.compile('Continuer')).click()
            pg.wait_for_timeout(120)
        fine=json.loads(pg.evaluate("localStorage.getItem('lagom-events-fine')") or '[]')
        evs=json.loads(pg.evaluate("localStorage.getItem('lagom-events')") or '[]')
        cur=[e for e in fine if e.get('type')=='curio']
        print(tag, 'guess screens', guessed, 'plain fact cards', plain, 'curio events', len(cur), {e['out']['cond'] for e in cur})
        ok[tag+' both conditions']=guessed>0 and plain>0
        ok[tag+' one curio per fact']=len(cur)==guessed+plain
        ok[tag+' nothing sent']=not any(e.get('type')=='curio' for e in evs)
        ok[tag+' session ended']=pg.get_by_text('Bien joué.').count()==1
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

# Tâche 4 : arrêt proposé après 30 min, nouveau départ, série en pause, anniversaire dans le profil
import re, json, datetime
from playwright.sync_api import sync_playwright
errors=[]
def ctx_page(b, events, profile, extra=''):
    c=b.new_context(viewport={'width':390,'height':844}, service_workers='block')
    c.add_init_script("try{localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s);localStorage.setItem('lagom-events',%s);%s}catch(e){}" % (json.dumps(json.dumps(profile)), json.dumps(json.dumps(events)), extra))
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200); return pg
now=datetime.datetime.now(); t=lambda days, h=12: int((now.replace(hour=h, minute=0, second=0)-datetime.timedelta(days=days)).timestamp()*1000)
prof={'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=ctx_page(b,[{'t':t(0,9),'type':'do','dom':'savoir','min':20},{'t':t(0,10),'type':'do','dom':'langue','min':15}],prof)
    print('stop shown', pg.locator('.sh-stop').count()==1); pg.screenshot(path='/tmp/shots/rhythm-stop.png')
    pg.locator('button', has_text='Je m’arrête là').click(); pg.wait_for_timeout(200); print('stop closed', pg.locator('.sh-stop').count()==0)
    pg=ctx_page(b,[{'t':t(2),'type':'do','dom':'savoir','min':5},{'t':t(3),'type':'do','dom':'savoir','min':5}],prof)
    print('pause line', pg.locator('.sh-rh-pause').count()==1 or pg.locator('.sh-rhythm').count()==1)
    today=now.strftime('%m-%d')
    pg=ctx_page(b,[],{**prof,'birthday':today})
    print('birthday message', pg.locator('text=Joyeux anniversaire').count()==1); pg.screenshot(path='/tmp/shots/rhythm-anniv.png')
    pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(300); pg.locator('button', has_text='Mon profil').click(); pg.wait_for_timeout(300)
    pg.locator('input[type=date]').fill('2000-03-14'); pg.wait_for_timeout(200)
    print('birthday saved', json.loads(pg.evaluate("localStorage.getItem('lagom-profile')")).get('birthday')=='03-14')
    print('errors', errors); b.close()

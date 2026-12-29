# Aller-retour export / import des progrès (tâche 9)
import re, json
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True, service_workers='block')
    ctx.add_init_script("try{localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice')}catch(e){}")
    ctx.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(400)
    pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Test',done:true,country:'CH',wake:'07:00',sleep:'23:00',goals:['calme'],material:[]}));
      localStorage.setItem('lagom-know-art-mirror', JSON.stringify({x:[1,2,3]})); localStorage.setItem('lagom-events', JSON.stringify([{t:1,type:'do'}])); }""")
    pg.reload(); pg.wait_for_timeout(900)
    before=pg.evaluate("() => Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('lagom')&&!['lagom-device','lagom-stats-sent','lagom-stats-snap','lagom-account'].includes(k)).map(k=>[k,localStorage.getItem(k)]))")
    pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400); pg.locator('button', has_text='Mon profil').click(); pg.wait_for_timeout(300)
    pg.locator('button', has_text='Exporter mes progrès').scroll_into_view_if_needed()
    with pg.expect_download() as dl: pg.locator('button', has_text='Exporter mes progrès').click()
    path=dl.value.path(); data=json.load(open(path)); print('file', dl.value.suggested_filename, 'keys', data['keys'], 'format', data['format'])
    pg.evaluate("() => { Object.keys(localStorage).filter(k=>k.startsWith('lagom')).forEach(k=>localStorage.removeItem(k)); localStorage.setItem('lagom-profile', JSON.stringify({name:'Autre',done:true,wake:'07:00',sleep:'23:00',goals:[],material:[]})); localStorage.setItem('lagom-stats','no'); localStorage.setItem('lagom-account-later','twice'); }")
    pg.reload(); pg.wait_for_timeout(800); pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400); pg.locator('button', has_text='Mon profil').click(); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/shots/backup-before-import.png')
    print('inputs', pg.evaluate("document.querySelectorAll('input[type=file]').length"), pg.evaluate("[...document.querySelectorAll('.sh-box label')].map(l=>l.outerHTML.slice(0,160))"))
    pg.locator('input[type=file]').set_input_files(path); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/shots/backup-confirm.png', full_page=False)
    pg.locator('button', has_text='Remplacer par cette sauvegarde').click(); pg.wait_for_timeout(2500)
    after=pg.evaluate("() => Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('lagom')&&!['lagom-device','lagom-stats-sent','lagom-stats-snap','lagom-account'].includes(k)).map(k=>[k,localStorage.getItem(k)]))")
    def same(k):
        if k=='lagom-events':
            a=json.loads(before.get(k) or '[]'); c=json.loads(after.get(k) or '[]'); return c[:len(a)]==a   # l'app ajoute ses événements d'ouverture après le redémarrage
        return before.get(k)==after.get(k)
    diff=[k for k in set(before)|set(after) if not same(k) and k not in ('lagom-stats-opens','lagom-mood','lagom-last-open')]
    print('roundtrip identical', not diff, diff[:5])
    pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(300); pg.locator('button', has_text='Mon profil').click(); pg.wait_for_timeout(300)
    pg.locator('input[type=file]').set_input_files({'name':'x.json','mimeType':'application/json','buffer':b'{"nope":1}'}); pg.wait_for_timeout(300)
    print('bad file message', pg.locator('text=n’est pas une sauvegarde').count()>0)
    print('errors', errors); b.close()

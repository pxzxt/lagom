# Tâche 5 : apprendre puis faire. Fin de session de savoir → défi réel ; le lendemain, « Tu l'as fait ? » sur Maintenant.
# usage : python3 tools/tests/transfer.py   (serveur de prévisualisation sur :4173)
import re, json, datetime
from playwright.sync_api import sync_playwright
errors=[]; ok={}
INIT="try{if(!sessionStorage.getItem('t-init')){sessionStorage.setItem('t-init','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');%s}}catch(e){}"
def page(b, extra, w=390, h=844):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); c.add_init_script(INIT % extra)
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); return pg
def run_session(pg):
    for k in range(80):
        if pg.get_by_text('Bien joué.').count(): return True
        if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
        if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
        elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(120); pg.get_by_role('button', name='Je savais').click()
        else:
            for t in range(9):
                pg.locator('.stage button.choice:not([disabled])').first.click(); pg.wait_for_timeout(100)
                if pg.get_by_role('button', name=re.compile('Continuer')).count(): break
            pg.get_by_role('button', name=re.compile('Continuer')).click()
        pg.wait_for_timeout(120)
    return False
d=datetime.date.today(); iso=lambda n: (d-datetime.timedelta(days=n)).isoformat()
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    # 1. contenu : au moins 40 cartes concept avec un défi, dans les 4 modules
    n={}
    for m in ['networking','quotidien','pensee','finances']:
        j=json.load(open(f'src/know-{m}.json')); n[m]=sum(1 for c in j['cards'] if c.get('type')=='concept' and c.get('do'))
    ok['content >= 40']=sum(n.values())>=40 and all(v>0 for v in n.values()); print('do per module', n)
    # 2. fin de session → proposition (iPad)
    for mod in ['networking','pensee']:
        pg=page(b, "localStorage.setItem('lagom-profile',%s);localStorage.setItem('lagom-lang','k:%s');" % (prof, mod), 1180, 820)
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        found=False
        for rnd in range(3):
            (pg.locator('.km-learn').first if rnd==0 and pg.locator('.km-learn').count() else pg.locator('button', has_text='Une autre série').first).click(); pg.wait_for_timeout(300)
            if not run_session(pg): errors.append('session did not end'); break
            if pg.locator('.know-do').count(): found=True; break
        ok['offer '+mod]=found
        if found:
            pg.screenshot(path=f'/tmp/shots/transfer-offer-{mod}.png')
            pg.get_by_role('button', name='Je relève le défi').click(); pg.wait_for_timeout(200)
            st=json.loads(pg.evaluate("localStorage.getItem('lagom-do')"))
            ok['pending saved '+mod]=bool(st.get('pending')) and st['pending']['day']==d.isoformat() and st['pending']['do']
            ok['note shown '+mod]=pg.get_by_text('Demain, je te demanderai').count()==1
    # 3. le jour même : pas de question ; le lendemain : la question ; trop vieux : rien
    pend=lambda day: json.dumps(json.dumps({'pending':{'mod':'networking','card':'liens-9daa0883','name':'Liens faibles','do':"Envoie aujourd'hui un message à une ancienne connaissance.",'day':day}}))
    for label, day, want in [('same day', iso(0), 0), ('next day', iso(1), 1), ('too old', iso(5), 0)]:
        pg=page(b, "localStorage.setItem('lagom-profile',%s);localStorage.setItem('lagom-do',%s);" % (prof, pend(day)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        ok['ask '+label]=pg.locator('.sh-do').count()==want
        if label=='next day':
            pg.screenshot(path='/tmp/shots/transfer-ask-phone.png')
            pg.get_by_role('button', name='Oui, c’est fait').click(); pg.wait_for_timeout(200)
            fine=json.loads(pg.evaluate("localStorage.getItem('lagom-events-fine')") or '[]')
            evs=json.loads(pg.evaluate("localStorage.getItem('lagom-events')") or '[]')
            tr=[e for e in fine if e.get('type')=='transfer']
            ok['transfer event local']=len(tr)==1 and tr[0]['out']['done'] is True and tr[0]['act']['id']=='do:networking:liens-9daa0883'
            ok['nothing in lagom-events (sent to stats)']=not any('transfer' in str(e.get('type')) for e in evs)
            ok['closed after answer']=pg.locator('.sh-do').count()==0
            pg.reload(); pg.wait_for_timeout(800); ok['not asked again']=pg.locator('.sh-do').count()==0
    # iPad, question du lendemain
    pg=page(b, "localStorage.setItem('lagom-profile',%s);localStorage.setItem('lagom-do',%s);" % (prof, pend(iso(1))), 1180, 820)
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200); pg.screenshot(path='/tmp/shots/transfer-ask-ipad.png')
    pg.get_by_role('button', name='Pas encore').click(); pg.wait_for_timeout(200)
    fine=json.loads(pg.evaluate("localStorage.getItem('lagom-events-fine')") or '[]')
    ok['pas encore logged']=any(e.get('type')=='transfer' and e['out']['done'] is False for e in fine)
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

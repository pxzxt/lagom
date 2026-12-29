# Tâche 7 : points Lagom (plafond 60 par jour, remise à zéro le lundi), lien « Défier un ami » (pseudo + points dans l'URL),
# ajout au cercle depuis le lien, classement, défi partagé avec jauge entamée, désactivable, aucun envoi ni événement de plus.
# usage : python3 tools/tests/circle.py   (serveur de prévisualisation sur :4173)
import re, json, datetime, base64
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'Tyvan','done':True,'wake':'07:00','sleep':'23:00','goals':['calme'],'material':[]}))
def ms(y,m,d,h=12): return int(datetime.datetime(y,m,d,h).timestamp()*1000)
# semaine du lundi 4 au dimanche 10 janvier 2027
evs=[{'type':'do','id':'a1','dom':'vie','min':90,'t':ms(2027,1,5)},{'type':'challenge-done','id':'c-dormant','dom':'social','t':ms(2027,1,5,13)},
     {'type':'do','id':'a2','dom':'corps','min':20,'t':ms(2027,1,6)},{'type':'do','id':'old','dom':'vie','min':45,'t':ms(2027,1,1)}]
mirror={'introduced':[1,2],'cards':{'1':{'stability':8,'last_review':ms(2027,1,7,9)},'2':{'stability':3,'last_review':ms(2027,1,7,9)}},'days':{'2027-01-07':{'ms':600000}},'settings':{}}
seed=json.dumps({'lagom-events':json.dumps(evs),'lagom-progress-v1-mirror':json.dumps(mirror)})
def code(o): return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
def page(b, when, url='http://localhost:4173/', w=390, h=844, seeded=True):
    c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
    c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s);const s=%s;if(%s)for(const k in s)localStorage.setItem(k,s[k])}}catch(e){}" % (prof, seed, 'true' if seeded else 'false'))
    c.add_init_script("Object.defineProperty(Navigator.prototype,'share',{configurable:true,value:async(d)=>{window.__shared=(window.__shared||[]).concat([d])}})")
    c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
    pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.clock.install(time=when); pg.clock.resume()
    pg.goto(url); pg.wait_for_timeout(1300); return pg
def moi(pg): pg.locator('.nav-item', has_text='Moi').click(); pg.wait_for_timeout(400)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    thu=datetime.datetime(2027,1,7,20,0); nextmon=datetime.datetime(2027,1,11,10,0)
    # 1. mes points et mon lien
    pg=page(b, thu); moi(pg)
    ok['points capped (60+25+11=96)']=pg.locator('.cc-pts strong').inner_text()=='96'
    inp=pg.locator('.cc input[placeholder]')
    ok['pseudo empty by default (no real name)']=inp.input_value()==''
    ok['share disabled without pseudo']=pg.get_by_role('button', name='Défier un ami').is_disabled()
    inp.fill('Lynx'); before=pg.evaluate("localStorage.getItem('lagom-events')"); pg.get_by_role('button', name='Défier un ami').click(); pg.wait_for_timeout(400)
    sh=pg.evaluate("window.__shared"); url=sh[0]['url']
    m=re.search(r'#ami=([A-Za-z0-9_-]+)$', url); dec=json.loads(base64.urlsafe_b64decode(m.group(1)+'==')) if m else {}
    ok['link has pseudo + points only']=dec.get('p')=='Lynx' and dec.get('x')==96 and dec.get('w')=='2027-01-04' and 'Tyvan' not in url
    ok['button becomes update']=pg.get_by_role('button', name='Mettre à jour mes points').count()==1
    pg.locator('.cc').screenshot(path='/tmp/shots/circle-moi-phone.png')
    ok['nothing logged by sharing']=pg.evaluate("localStorage.getItem('lagom-events')")==before and 'Lynx' not in before
    # 2. l'ami ouvre le lien
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        fr=page(b, thu, url, w, h, seeded=False)
        ok[tag+' hash removed']='#ami' not in fr.url
        ok[tag+' invitation shown']=fr.get_by_text('a 96 points Lagom cette semaine').count()==1
        fr.locator('.cc-inv').screenshot(path=f'/tmp/shots/circle-inv-{tag}.png')
        fr.get_by_role('button', name='Ajouter à mon cercle').click(); fr.wait_for_timeout(300)
        st=json.loads(fr.evaluate("localStorage.getItem('lagom-circle')"))
        ok[tag+' friend stored locally']=st['friends'][0]['p']=='Lynx' and st['friends'][0]['x']==96
        fr.get_by_role('button', name='Fermer').click(); fr.wait_for_timeout(200)
        rows=fr.locator('.cc-now li').all_inner_texts()
        ok[tag+' circle on now, ranked']=len(rows)==2 and 'Lynx' in rows[0] and 'Toi' in rows[1]
        fr.locator('.cc-now').screenshot(path=f'/tmp/shots/circle-now-{tag}.png')
        moi(fr); ok[tag+' ranking in Moi']=fr.locator('.cc-rank li').count()==2
        fr.screenshot(path=f'/tmp/shots/circle-moi-{tag}.png', full_page=False)
    # 3. défi partagé : jauge entamée
    cu='http://localhost:4173/#ami='+code({'v':1,'p':'Lynx','x':40,'w':'2027-01-04','c':'c-conseil'})
    g=page(b, thu, cu, seeded=False)
    ok['challenge text']=g.get_by_text('Lynx te défie : Demande conseil').count()==1
    ok['gauge starts at 1/3']=g.locator('.cc-gauge').get_attribute('aria-valuenow')=='1'
    g.locator('.cc-inv').screenshot(path='/tmp/shots/circle-defi-phone.png')
    g.get_by_role('button', name='J’accepte').click(); g.get_by_role('button', name='C’est fait').click(); g.wait_for_timeout(200)
    ok['gauge full + challenge done']=g.locator('.cc-gauge').get_attribute('aria-valuenow')=='3' and 'c-conseil' in (g.evaluate("localStorage.getItem('lagom-events')") or '')
    # 4. lien invalide : rien
    bad=page(b, thu, 'http://localhost:4173/#ami=AAAAAAAAAAAA', seeded=False)
    ok['bad link ignored']=bad.locator('.cc-inv').count()==0
    # 5. désactiver
    fr2=page(b, thu, url, seeded=False); fr2.get_by_role('button', name='Ajouter à mon cercle').click(); fr2.get_by_role('button', name='Fermer').click()
    moi(fr2); fr2.locator('.cc-toggle input').uncheck(); fr2.wait_for_timeout(200)
    ok['off hides ranking']=fr2.locator('.cc-rank').count()==0
    fr2.locator('.nav-item', has_text='Maintenant').click(); fr2.wait_for_timeout(300)
    ok['off hides circle on now']=fr2.locator('.cc-now').count()==0
    # 6. lundi suivant : remise à zéro, ami de la semaine passée hors classement
    st=pg.evaluate("localStorage.getItem('lagom-circle')")
    nm=page(b, nextmon); nm.evaluate("v=>localStorage.setItem('lagom-circle',v)", json.dumps({**json.loads(st),'friends':[{'p':'Lynx','x':96,'w':'2027-01-04','at':'2027-01-07'}]})); moi(nm); nm.reload(); nm.wait_for_timeout(1000); moi(nm)
    ok['monday reset']=nm.locator('.cc-pts strong').inner_text()=='0'
    ok['last week friend not ranked']=nm.locator('.cc-rank li').count()==1 and nm.get_by_text('Pas encore de nouvelles cette semaine').count()==1
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

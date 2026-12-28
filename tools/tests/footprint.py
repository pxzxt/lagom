# Tâche 1f : « Ton empreinte d'apprentissage » dans Moi, calculée à partir de données de test (dans ce test seulement).
import re, json
from playwright.sync_api import sync_playwright
errors=[]; fails=[]
def check(ok, msg):
    print(('OK  ' if ok else 'FAIL'), msg)
    if not ok: fails.append(msg)
SEED = r"""() => {
  const t = Date.now(), ev = [], fine = [];
  const A = (part, ok, extra={}) => fine.push({v:1, t: t-1000*fine.length, type:'answer', kind:'result', ctx:{part}, act:{id:'lang:sv:hej', dom:'langue'}, out:{ok, ms:900, ...extra}});
  for (let i=0;i<12;i++) A('matin', i<11);
  for (let i=0;i<12;i++) A('soir', i<6, i<3 ? {} : {});
  for (let i=0;i<6;i++) A('soir', false, {err:'confusion', with:'han'});
  for (let i=0;i<6;i++) A('matin', i<3, {conf:'sur'});
  for (const w of ['long','long','envie','long']) ev.push({v:1,t,type:'skip-why',kind:'choice',out:{choice:'skip',why:w}});
  for (const [p,o,d] of [[3,10,false],[5,10,false],[10,10,true]]) ev.push({v:1,t,type:'session-end',kind:'session_end',out:{done:d,pos:p,of:o}});
  ev.push({v:1,t,type:'more',kind:'choice',act:{id:'know:pensee:c12'},out:{choice:'more'}});
  for (const d of ['savoir','savoir','langue']) ev.push({v:1,t,type:'do',kind:'result',dom:d,act:{id:'x',dom:d},out:{done:true}});
  const cards = {}; for (let i=0;i<12;i++) cards['w'+i] = {stability: i<6 ? 9 : 2, reps: i<6 ? 4 : 2, lapses: i%4===0 ? 1 : 0, due: 0};
  localStorage.setItem('lagom-events', JSON.stringify(ev)); localStorage.setItem('lagom-events-fine', JSON.stringify(fine));
  localStorage.setItem('lagom-progress-v1-mirror', JSON.stringify({introduced:Object.keys(cards), cards, settings:{}}));
}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.evaluate("() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,langs:['sv'],wake:'07:00',sleep:'23:00',goals:[],material:[],zones:[],likes:[]}))")
        pg.reload(); pg.wait_for_timeout(600); pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300)
        check(pg.locator('#empreinte').count()==0, f'{tag} pas d’empreinte sans aucune donnée')
        pg.evaluate(SEED); pg.reload(); pg.wait_for_timeout(600); pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300)
        fp=pg.locator('#empreinte'); check(fp.count()==1, f'{tag} empreinte affichée')
        txt=fp.inner_text().replace('\n',' '); print(tag, txt[:900])
        check('Le matin' in txt and '%' in txt, f'{tag} meilleures heures : le matin')
        check('hej ↔ han (6)' in txt, f'{tag} confusion hej ↔ han')
        check('raison 50 %' in txt or 'raison 50' in txt, f'{tag} confiance « sûr » 50 %')
        check('trop long, puis pas envie' in txt and '40 %' in txt, f'{tag} freins : trop long, abandon vers 40 % (médiane de 30 et 50)')
        check('4 révisions' in txt, f'{tag} vitesse : 4 révisions')
        check('Savoir' in txt and 'Pensée critique' in txt, f'{tag} ce qui attire (titre du module)')
        check('Suédois' in txt and '5,5 jours' in txt, f'{tag} noms et nombres en français')
        fp.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/fp-{tag}.png')
        ctx.close()
    b.close()
print('fails', fails)
print('errors', errors)

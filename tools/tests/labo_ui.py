import re, json
# 1e Labo dans Moi : 3 expériences, lancement en un geste, semaine en cours affichée, puis 14 jours simulés
# (début reculé de 15 jours + réponses injectées) -> verdict avec taille d'échantillon, moment gagnant gardé pour le moteur,
# « pas assez de données » quand c'est le cas. Captures iPad et téléphone.
from playwright.sync_api import sync_playwright
errors=[]
PROFILE = """() => localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan', done:true, sleep:'23:00', wake:'07:00', goals:[], langs:['sv'], material:[], zones:[], likes:[]}))"""
SIM = """() => { const D=864e5, s=Date.now()-15*D; const st=new Date(s); st.setHours(6,0,0,0); const start=st.getTime();
  const l=JSON.parse(localStorage.getItem('lagom-labo')); const r=l['rev-time']; r.start=start; r.order=['matin','soir'];
  l['sport-time']={start, order:['matin','soir']}; localStorage.setItem('lagom-labo', JSON.stringify(l));
  const ev=JSON.parse(localStorage.getItem('lagom-events-fine')||'[]');
  for(let d=0; d<14; d++) for(let i=0;i<6;i++){ const m=d<7; ev.push({v:1,type:'answer',kind:'result',t:start+d*D+(m?2:14)*3600e3+i*60e3,dom:'langue',out:{ok:m? i<5 : i<3}}); }
  localStorage.setItem('lagom-events-fine', JSON.stringify(ev)); }"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for name,(w,h) in {'phone':(390,844),'ipad':(1180,820)}.items():
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block'); pg=ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog|wikimedia'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        pg.evaluate(PROFILE); pg.reload(); pg.wait_for_timeout(700)
        pg.get_by_role('button', name='Moi', exact=True).first.click(); pg.wait_for_timeout(500)
        lb=pg.locator('.lb')
        if lb.count()!=1: errors.append(f'{name}: pas de Labo dans Moi'); ctx.close(); continue
        if lb.locator('.lb-exp').count()!=3: errors.append(f'{name}: {lb.locator(".lb-exp").count()} expériences')
        lb.locator('[data-exp="rev-time"] .lb-start').click(); pg.wait_for_timeout(300)
        e=lb.locator('[data-exp="rev-time"]')
        if e.get_attribute('data-state')!='running' or 'Semaine 1 sur 2' not in e.inner_text(): errors.append(f'{name}: pas de semaine en cours')
        e.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/lb-{name}-run.png')
        run=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-labo'))['rev-time']")
        if sorted(run['order'])!=['matin','soir']: errors.append(f'{name}: ordre {run}')
        pg.evaluate(SIM); pg.reload(); pg.wait_for_timeout(600)
        pg.get_by_role('button', name='Moi', exact=True).first.click(); pg.wait_for_timeout(500)
        e=pg.locator('[data-exp="rev-time"]'); t=e.inner_text()
        print(name, t.replace('\n',' | ')[:300])
        if e.get_attribute('data-state')!='win' or 'le matin' not in t.split('marche mieux')[0] or '42 réponses' not in t: errors.append(f'{name}: verdict rev-time')
        s=pg.locator('[data-exp="sport-time"]')
        if s.get_attribute('data-state')!='few' or 'Pas assez de données' not in s.inner_text(): errors.append(f'{name}: sport-time devrait dire pas assez de données')
        lab=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-labo'))")
        if lab['rev-time'].get('pref')!='matin' or lab['sport-time'].get('pref'): errors.append(f'{name}: préférence moteur {lab}')
        e.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/lb-{name}-win.png')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type==='labo')")
        if len([x for x in ev if x['out']['choice']=='result'])!=2: errors.append(f'{name}: événements résultat {len(ev)}')
        pg.reload(); pg.wait_for_timeout(500); pg.get_by_role('button', name='Moi', exact=True).first.click(); pg.wait_for_timeout(400)
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events')||'[]').filter(e=>e.type==='labo' && e.out.choice==='result')")
        if len(ev)!=2: errors.append(f'{name}: résultat compté deux fois ({len(ev)})')
        ctx.close()
    b.close()
print('errors', errors)

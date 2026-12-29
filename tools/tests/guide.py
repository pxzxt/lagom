# Tâche 15 : Tova parle au-dessus des propositions de Maintenant, jamais deux fois de suite la même réplique.
# usage : python3 tools/tests/guide.py   (serveur de prévisualisation sur :4173) ; la fin de séance est vérifiée par surprise.py
import re, json
from playwright.sync_api import sync_playwright
errors=[]; ok={}
prof=json.dumps(json.dumps({'name':'T','done':True,'wake':'07:00','sleep':'23:00','goals':['culture','forme','langues'],'likes':['dehors'],'material':[],'langs':['sv'],'age':'25-34','life':'salarie','vibe':'doux'}))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h,tag in [(390,844,'phone'),(1180,820,'ipad')]:
        c=b.new_context(viewport={'width':w,'height':h}, service_workers='block')
        c.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');localStorage.setItem('lagom-stats','no');localStorage.setItem('lagom-account-later','twice');localStorage.setItem('lagom-profile',%s)}}catch(e){}" % prof)
        c.route(re.compile(r'posthog|supabase|wikimedia'), lambda r: r.abort())
        pg=c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://localhost:4173/'); pg.wait_for_timeout(1200)
        lines=[]
        for i in range(4):
            g=pg.locator('.gd').first
            ok[f'{tag} bulle {i}']=g.count()==1 and 'tova' in g.inner_text().lower()
            if g.count(): lines.append(g.locator('.gd-bubble span').inner_text())
            if i==0:
                pg.locator('.gd').first.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/guide-now-{tag}.png')
                ok[f'{tag} bulle avant les cartes']=pg.evaluate("() => { const g=document.querySelector('.gd'), c=document.querySelector('.sh-cards'); return !!(g&&c&&(g.compareDocumentPosition(c)&Node.DOCUMENT_POSITION_FOLLOWING)); }")
            pg.reload(); pg.wait_for_timeout(900)
        print(tag, lines)
        ok[f'{tag} jamais deux fois de suite']=all(lines[i]!=lines[i+1] for i in range(len(lines)-1))
        mini=pg.locator('.gd-mini')
        print(tag, 'nouveautés avec Tova :', mini.count(), '/ cartes nouvelles :', pg.locator('.sh-card .sh-new').count())
        ok[f'{tag} Tova à côté de chaque nouveauté']=mini.count()==pg.locator('.sh-card .sh-new').count()
        c.close()
    for k,v in ok.items(): print(k, v)
    if not all(ok.values()): errors.append('failed: '+', '.join(k for k,v in ok.items() if not v))
    print('errors', errors); b.close()

# Tâche 1 : journal d'événements v1, « Mes données », ressenti, raison de passer, infos en or (savoirs et langues).
import re, json
from playwright.sync_api import sync_playwright
errors=[]; fails=[]
def check(ok, msg):
    print(('OK  ' if ok else 'FAIL'), msg)
    if not ok: fails.append(msg)
KINDS={'urge','shown','choice','result','transfer','feeling','session_end'}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for (w,h,tag) in [(1180,820,'pad'),(390,844,'phone')]:
        ctx=b.new_context(viewport={'width':w,'height':h}, service_workers='block', accept_downloads=True); pg=ctx.new_page(); pg.add_init_script("try{localStorage.setItem('lagom-stats','no')}catch(e){}"); pg.route(re.compile(r'posthog'), lambda r: r.abort())
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.clock.install(time='2026-12-28T14:00:00'); pg.goto('http://localhost:4173/'); pg.wait_for_timeout(300)
        # un ancien événement (format d'avant) doit rester lisible et compté
        pg.evaluate("""() => { localStorage.setItem('lagom-profile', JSON.stringify({name:'Tyvan',done:true,langs:['sv'],wake:'07:00',sleep:'23:00',goals:['langues','culture'],material:[],zones:['epaule'],likes:[]}));
          localStorage.setItem('lagom-events', JSON.stringify([{t: Date.now()-864e5, type:'do', id:'old', dom:'corps', min:12}])); }""")
        pg.reload(); pg.wait_for_timeout(900)
        # Passer : la 1re fois, la raison est proposée
        pg.locator('.sh-card').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(200)
        check(pg.locator('.jr-why').count()==1, f'{tag} raison de passer proposée')
        pg.screenshot(path=f'/tmp/shots/jr-{tag}-why.png')
        pg.locator('.jr-why').get_by_role('button', name='Trop long').click(); pg.wait_for_timeout(150)
        check(pg.locator('.jr-why').count()==0, f'{tag} raison fermée après un geste')
        pg.locator('.sh-card').first.get_by_role('button', name='Passer').click(); pg.wait_for_timeout(150)
        check(pg.locator('.jr-why').count()==0, f'{tag} pas de question au 2e passer (1 sur 3)')
        # une activité sans écran finie -> ressenti
        pg.locator('.sh-ck-sum').click(); pg.get_by_role('group', name='Temps disponible').get_by_role('button', name='30 min', exact=True).click(); pg.wait_for_timeout(200)
        off=pg.locator('.sh-card', has_text='sans écran').first
        check(off.count()==1, f'{tag} une activité sans écran')
        off.get_by_role('button', name='Faire').click(); pg.wait_for_timeout(300)
        pg.get_by_role('button', name='J’ai fini').click(); pg.wait_for_timeout(300)
        check(pg.locator('.jr-feel').count()==1, f'{tag} ressenti proposé après une activité finie')
        pg.screenshot(path=f'/tmp/shots/jr-{tag}-feel.png')
        pg.get_by_role('button', name='4 sur 5 : Content').click(); pg.wait_for_timeout(1200)
        pg.reload(); pg.wait_for_timeout(700)
        check(pg.locator('.jr-feel').count()==0, f'{tag} une seule fois par jour')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events'))")
        check(ev[0].get('type')=='do' and ev[0].get('id')=='old', f'{tag} ancien événement gardé')
        new=[e for e in ev if e.get('v')==1]
        check(len(new)>=5 and all(e['kind'] in KINDS and e.get('device') and e['ctx'].get('part') for e in new), f'{tag} schéma v1 ({len(new)} événements)')
        check(len({e['device'] for e in new})==1, f'{tag} un seul identifiant d’appareil')
        fe=[e for e in ev if e['type']=='feeling']
        check(len(fe)==1 and fe[0]['feeling']==4 and fe[0]['kind']=='feeling', f'{tag} ressenti enregistré 4/5')
        sw=[e for e in ev if e['type']=='skip-why']
        check(len(sw)==1 and sw[0]['out']['why']=='long', f'{tag} raison « trop long » enregistrée')
        sh=[e for e in ev if e['type']=='show']
        check(sh and all(e['act'].get('rank') for e in sh) and sh[0]['ctx'].get('free_min'), f'{tag} rang, raison et temps libre des propositions')
        # savoirs : temps de réponse, erreurs, confiance, abandon
        pg.evaluate("() => localStorage.setItem('lagom-lang','k:pensee')"); pg.reload(); pg.wait_for_timeout(1200)
        pg.locator('button', has_text=re.compile('Commencer|nouvelles')).first.click(); pg.wait_for_timeout(400)
        sawconf=False
        for k in range(14):
            if pg.locator('.jr-conf').count() and not sawconf:
                sawconf=True; pg.locator('.jr-conf').get_by_role('button', name='Hésitant').click(); pg.screenshot(path=f'/tmp/shots/jr-{tag}-conf.png')
            if pg.locator('.know-guess-k').count(): pg.get_by_role('button', name='Je ne sais pas, montre-moi').click(); pg.wait_for_timeout(150)  # tâche 5b : deviner d'abord
            if pg.get_by_role('button', name="J'ai retenu").count(): pg.get_by_role('button', name="J'ai retenu").click()
            elif pg.get_by_role('button', name='Voir la réponse').count(): pg.get_by_role('button', name='Voir la réponse').click(); pg.wait_for_timeout(100); pg.get_by_role('button', name='Je savais').click()
            else:
                for t in range(9):
                    pg.locator('.stage button.choice:not([disabled])').last.click(); pg.wait_for_timeout(100)
                    if pg.get_by_role('button', name=re.compile('Continuer')).count(): break
                pg.get_by_role('button', name=re.compile('Continuer')).click()
            pg.wait_for_timeout(120)
        pg.get_by_role('button', name='Arrêter').first.click(); pg.wait_for_timeout(300)
        fine=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events-fine') || '[]')")
        check(len(fine)>=3 and all(isinstance(e['out'].get('ms'),int) for e in fine), f'{tag} {len(fine)} réponses avec temps de réponse')
        check(any(e['out'].get('err') for e in fine) or all(e['out']['ok'] for e in fine), f'{tag} type d’erreur noté quand faux')
        check(sawconf and any(e['out'].get('conf')=='hesite' for e in fine), f'{tag} confiance « hésitant » enregistrée')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events'))")
        se=[e for e in ev if e['type']=='session-end']
        check(se and se[-1]['out']['done'] is False and se[-1]['out']['pos']>=1 and se[-1]['out']['of']>=se[-1]['out']['pos'], f'{tag} abandon : exercice {se[-1]["out"]["pos"] if se else "?"} sur {se[-1]["out"]["of"] if se else "?"}')
        allj=json.dumps(ev)+json.dumps(fine)
        check('epaule' not in allj and '"zone' not in allj, f'{tag} aucune zone du corps dans le journal')
        # Moi > Mes données
        pg.goto('http://localhost:4173/'); pg.evaluate("() => localStorage.removeItem('lagom-lang')"); pg.reload(); pg.wait_for_timeout(800)
        pg.get_by_role('button', name='Moi', exact=True).click(); pg.wait_for_timeout(300)
        box=pg.locator('#mes-donnees')
        check(box.count()==1, f'{tag} section Mes données')
        ev=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events'))"); fine=pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events-fine') || '[]')")
        n=len(ev)+len(fine)
        check(str(n) in box.inner_text(), f'{tag} nombre d’événements affiché ({n})')
        box.get_by_role('button', name='Voir les 20 derniers').click(); pg.wait_for_timeout(200)
        check(box.locator('.jr-list li').count()==20, f'{tag} 20 derniers affichés')
        box.scroll_into_view_if_needed(); pg.screenshot(path=f'/tmp/shots/jr-{tag}-data.png')
        with pg.expect_download() as dl: box.get_by_role('button', name='Exporter en JSON').click()
        data=json.load(open(dl.value.path()))
        check(data['format']=='events-v1' and len(data['events'])==n, f'{tag} export JSON complet ({len(data["events"])})')
        box.get_by_role('button', name='Tout effacer').click(); pg.wait_for_timeout(150)
        box.get_by_role('button', name='Annuler').click(); pg.wait_for_timeout(100)
        check(len(pg.evaluate("() => JSON.parse(localStorage.getItem('lagom-events'))"))==len(ev), f'{tag} Annuler ne touche à rien')
        box.get_by_role('button', name='Tout effacer').click(); pg.wait_for_timeout(150)
        pg.screenshot(path=f'/tmp/shots/jr-{tag}-confirm.png')
        box.get_by_role('button', name='Oui, tout effacer').click(); pg.wait_for_timeout(200)
        left=pg.evaluate("() => [localStorage.getItem('lagom-events'), localStorage.getItem('lagom-events-fine'), !!localStorage.getItem('lagom-profile'), !!localStorage.getItem('lagom-know-pensee-mirror')]")
        check(left[0] is None and left[1] is None and left[2] and left[3], f'{tag} journal effacé, profil et savoirs gardés')
        ctx.close()
    b.close()
print('fails', fails)
print('errors', errors)

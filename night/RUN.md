# Lagom — travail de nuit : mode d'emploi d'une session

Tu es une session de travail autonome sur Lagom (app web Preact + Vite, PWA hors ligne, dépôt `pxzxt/lagom`, en ligne sur https://pxzxt.github.io/lagom/). Le fondateur, Tyvan, dort. Tu avances au maximum, sans rien casser.

## Règles

- Lis `night/BACKLOG.md`. Prends la **première tâche `[ ]`** (non commencée). Si une tâche est marquée `[~]` avec une heure de début de moins de 50 minutes, une autre session travaille dessus : prends la suivante.
- Avant de coder, marque ta tâche `[~] (début HH:MM)`, commit et push tout de suite (c'est le verrou).
- **Enchaîne les tâches** pendant toute la session (jusqu'à environ 55 minutes après ton démarrage) : dès qu'une tâche est finie et poussée, prends la suivante. Ne t'arrête pas après une seule.
- **Ne perds pas de temps :** `npm ci` une seule fois ; le serveur de prévisualisation reste lancé (relance juste `npx vite build`, 1 seconde) ; pas d'exploration inutile du code, va directement aux fichiers cités dans la tâche ; ne relis pas des fichiers entiers quand `grep -n` suffit ; pas d'attente de déploiement après chaque tâche (voir Publier).
- Interface en français, tutoiement, ton de mentor bienveillant, pas de jargon. Style visuel existant (fond pierre, papier, rouge brique, sauge, Schibsted Grotesk + Newsreader).
- Ne jamais perdre les progrès des utilisateurs (localStorage / IndexedDB) : toute migration garde les anciennes clés.
- Lignes rouges : aucune donnée envoyée sur un serveur ; aucune donnée de corps hors de l'appareil ; pas de fil infini, pas de série qui punit, pas de notification culpabilisante ; les classements sont optionnels, sous pseudo, entre amis ou par ligue de niveau, avec des points plafonnés à 60 minutes par jour ; aucun faux concurrent ; aucun chiffre de santé, finances ou sécurité sans source officielle vérifiée (cherche et cite-la dans le code en commentaire).
- Décisions techniques réversibles : prends-les seul. Si une tâche demande une décision du fondateur, note la question dans `night/QUESTIONS.md` et passe à la suivante.

## Principe directeur

Il y a énormément de choses à faire dans Lagom et tout reste accessible, mais c'est l'algorithme qui propose petit à petit du nouveau selon le temps libre, les envies, l'humeur, l'énergie et ce que la personne fait (tâche 0, `src/reveal.js`). Rien n'est verrouillé : chaque fonctionnalité que tu ajoutes est disponible, et le moteur décide quand la mettre en avant.

## Démarrer

```
npm ci
mkdir -p /tmp/shots
npx vite build && (setsid nohup npx vite preview --port 4173 >/tmp/prev.log 2>&1 &) && sleep 3
```

Le build CI ne reconstruit que le suédois (`node content/build-content.mjs data/sv_50k.txt`) ; les autres JSON de langue sont commités. Les modules de savoir sont dans `src/know-*.json`, le moteur dans `src/life.js`, l'écran principal dans `src/shell.jsx`, les défis dans `src/challenges.js`, le pays dans `src/country.js`.

## Tester (obligatoire avant chaque push)

Depuis la racine du dépôt (Chrome : `/usr/bin/google-chrome`, Playwright Python installé) :

```
python3 tools/tests/shell.py      # doit finir par errors []
python3 tools/tests/auto.py       # doit finir par errors []
python3 tools/tests/know.py quotidien
python3 tools/tests/learnq.py
node tools/tests/country.mjs
```

Pendant une tâche, lance seulement le test de ce que tu touches + `shell.py` (rapides). Ajoute un petit test Playwright pour ce que tu construis (dans `tools/tests/`), regarde une capture iPad (1180×820) et une téléphone (390×844), corrige ce qui est laid ou cassé. La suite complète une seule fois, avant le dernier push de la session.

## Publier

Après chaque tâche, en un seul commit : le code, la tâche passée à `[x]` dans `night/BACKLOG.md` avec « Fait : … · Vérifié : … », et une entrée datée dans `night/JOURNAL.md` (ce qui a été réellement exécuté, tests passés, ce qui reste).

```
git add -A && git commit -m "<tâche> : <résumé>" && git pull --rebase -q && git push -q
```

Ne pas attendre le déploiement après chaque tâche. Une seule fois, en fin de session : `gh run list -L 3` ; si le dernier run a échoué, `gh run view <id> --log-failed | tail -40`, répare, repousse.

## Fin de session

Écris à Tyvan un message court en français : la tâche faite, ce qui a été vérifié (avec les preuves), le lien du site, et la prochaine tâche. N'écris jamais « terminé » ou « testé » sans l'avoir fait.

## Statistiques anonymes (ajouté par Tyvan, 29/12 00:25)
- `src/telemetry.js` envoie à PostHog (Europe), seulement avec accord, les nouveaux éléments de `lagom-events`. Ne pas le supprimer.
- Garder dans chaque événement un champ `t` (horodatage en ms) et un champ `type`. Mettre les infos utiles à plat ou dans `ctx` / `act` / `out` : la liste blanche lit ces endroits.
- Ne jamais mettre de zone du corps, douleur ou argent dans un événement.
- `src/account.js` : compte Lagom (Supabase Europe, code par email). Inactif tant que `EMAIL_READY` est à false. Ne pas le supprimer ni le réactiver sans Tyvan.

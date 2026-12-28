# Journal de nuit

Chaque session ajoute une entrée : heure, tâche, ce qui a été réellement exécuté, tests passés, run de déploiement, ce qui reste.

## 28/12/2026 23:45 — préparation
- Backlog de 14 tâches créé, mode d'emploi `night/RUN.md`, tests copiés dans `tools/tests/`.
- Sessions de nuit programmées toutes les heures de 00:15 à 06:15 (heure de Paris).

## 29/12/2026 00:17 → 00:40 — tâche 1b (moteur v2)
- Tâche 1 verrouillée par une autre session (00:10) : pris la 1b.
- Écrit `src/engine2/index.js` (fonctions pures), branché dans `suggest()` de `src/life.js` derrière `profile.engine = 'v2'` ; v1 inchangée et toujours par défaut (`ENGINE_DEFAULT = 'v1'`).
- Interface : humeur facultative en un geste dans le réglage rapide de Maintenant ; raison et badge « Nouveau pour toi » sur les cartes v2 ; Moi → Mon profil → « Les propositions » (Classique / Qui apprend de toi) avec « Ce que Lagom a compris de toi ».
- Humeur gardée dans `lagom-mood` (local), jamais dans `lagom-events` : vérifié par `tools/tests/engine2ui.py`.
- Simulation exécutée : `node tools/sim/simulate.mjs 200 30 --write` → v1 52,8 % / v2 64,1 % d'acceptation (+21,4 %), ressenti 4,17 / 4,24, domaines 3,27 / 3,21, regret 0,164 / 0,060. Critère « domaines ≥ v1 » non rempli → v2 pas par défaut. Grille de réglages notée dans `night/MOTEUR-V2-RESULTATS.md`.
- Un passage de simulation a été faussé par un `git stash` pendant la compilation (v2 = v1) : refait, résultat identique au premier.
- Tests exécutés : `node tools/tests/engine2.mjs` errors [] ; `python3 tools/tests/engine2ui.py` errors [] ; `python3 tools/tests/shell.py` errors [].
- Reste : ligne « Pour toi en ce moment » dans Apprendre et Corps ; question à Tyvan (v2 par défaut ? `mood` dans la liste blanche de telemetry.js).
- 00:4x : après fusion avec 558cd9a (statistiques à deux niveaux, autre session), `shell.py` échouait : la bannière « Statistiques anonymes » bloque les clics. Échec reproduit sur 558cd9a seul (sans le moteur v2), donc il ne vient pas de la 1b. Correctif dans les tests seulement : chaque test Playwright répond « non » aux statistiques (`lagom-stats = no`) avant d'ouvrir l'app, ce qui évite aussi tout envoi pendant les tests. L'app n'est pas modifiée.
- Constaté pendant les tests : sans réglage, l'app tente d'envoyer à eu.i.posthog.com (connexion bloquée par le bac à sable). Question ajoutée dans QUESTIONS.md (contraire aux lignes rouges de RUN.md).
- Suite complète exécutée sur le code fusionné : shell.py, auto.py, know.py quotidien, learnq.py, engine2ui.py : errors [] ; country.mjs et engine2.mjs : errors [].

# Journal de nuit

Chaque session ajoute une entrée : heure, tâche, ce qui a été réellement exécuté, tests passés, run de déploiement, ce qui reste.

## 28/12/2026 23:45 — préparation
- Backlog de 14 tâches créé, mode d'emploi `night/RUN.md`, tests copiés dans `tools/tests/`.
- Sessions de nuit programmées toutes les heures de 00:15 à 06:15 (heure de Paris).

## 29/12/2026 01:12 → 01:26 — tâche 1b2, fin (rappel, micro-randomisation, règle des 85 %)
- Pris la 1b2 (première `[ ]`, aucun verrou actif) ; verrou poussé à 01:12 (1062e81).
- Fait : `peakReminder()` et `mrtSummary()` (`src/life.js`), affichés dans Moi → Mon profil → Les propositions ; `mrtRows`, `mrtWeight`, `levelFor` (`src/engine2/level2.js`) ; variante tirée dans `suggestV2` (v3 seulement, 10 %, clé locale `lagom-mrt-p` pour les tests), notée dans `act.mrt` ; `langLevel()` + `reviewType` dans `src/engine.js` ; `wrongCount()` dans `src/knowledge.jsx` ; `hourModel` trie par date (mes données de test étaient dans l'ordre inverse et cassaient les pics : bug de robustesse corrigé).
- Exécuté : build OK ; `node tools/tests/level2b.mjs` errors [] ; `node tools/tests/lang85.mjs` (nouveau, compile engine.js avec rolldown, vraie série de suédois) errors [] ; `python3 tools/tests/level2b_ui.py` (nouveau) errors [] après correction de deux assertions du test (ordre des données, questions à choix fixes) ; suite complète : shell, auto, know quotidien, learnq, engine2ui, journal, journal_lang, footprint errors [] ; country, engine2, engine3, atlas exit 0.
- Note données : la variante `court:a|b` est dans `act`, donc envoyée par `telemetry.js` seulement au niveau « Oui, le détail » (le niveau de base ne lit que dom, min, done). Rien de corps ni d'humeur.
- Reste : ajuster le volume des séances de corps selon l'effort ressenti (pas encore de mesure d'effort ressenti). Prochaine tâche : 1b3.
- Fusion avec ba7dc04 (mode jeu des savoirs) et 9793b20 (verrou 1b3, autre session) : conflits BACKLOG et import de knowledge.jsx résolus en gardant les deux. Retestés après fusion : shell, know quotidien, level2b_ui, learnq, auto, engine2ui errors [] ; level2b, lang85, engine3, engine2, country exit 0.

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


## 29/12/2026 00:10 → 00:24 — tâche 1 : journal d'événements v1 + « Mes données »
- Fait : schéma v1 dans `track()` (compatible : `type` historique et champs à plat gardés), `trackAnswer()` → `lagom-events-fine`, `session-end` (abandon n/N), raison de « Passer » (1 sur 3), ressenti 1–5 (1 fois par jour), confiance (1 question sur 5), mot confondu / biais choisi / étape mal placée, « Tu veux en savoir plus ? », section Moi > Mes données (voir, exporter JSON, tout effacer avec confirmation). Nouveau fichier `src/journal.jsx`. « Got it » → « J’ai compris ».
- Exécuté : `npm ci`, `npx vite build` OK ; `tools/tests/journal.py` (nouveau, iPad + téléphone) fails [] errors [] ; `tools/tests/journal_lang.py` (nouveau) fails [] errors [] ; shell.py, auto.py, know.py quotidien, learnq.py : errors [] ; country.mjs : exit 0, sortie identique à la version d'avant. Captures regardées (ressenti, raison de passer, confiance, Mes données au téléphone) ; liste des 20 derniers rendue lisible après une première capture trop technique.
- Note : `tools/tests/full.py` ne contient que des fonctions (pas de test exécutable) ; seule son expression régulière « Got it » a été élargie.
- Fusion : une autre session a poussé `src/telemetry.js` (PostHog, inactif sans clé) pendant la tâche ; conflits BACKLOG/styles résolus en gardant les deux ; `deviceId()` stocke maintenant l’identifiant brut comme `telemetry.js`. Retestés après fusion : journal.py, journal_lang.py, shell.py, auto.py, know.py quotidien, learnq.py (errors []), country.mjs exit 0. Question ajoutée dans QUESTIONS.md.
- Après fusion du commit e9d3b87 (clé PostHog posée par une autre session) : le bandeau d'accord interceptait les clics, shell.py échouait déjà sur e9d3b87 seul (vérifié en le lançant sur ce commit). Correction côté tests uniquement : chaque test de `tools/tests/` pose `lagom-stats = no` avant le chargement et coupe toute requête PostHog (aucun test n'envoie rien). Relancés : shell, auto, journal, journal_lang, learnq, know quotidien, body, morning, prog, train : errors [] ; country.mjs exit 0. `foryou.py` échoue (attend `.sh-challenge-t`) : il échouait déjà sur 1bc0557, avant cette nuit ; non lié, laissé tel quel.
- Reste : l'événement `transfer` et `urge` sont prévus dans le schéma mais seront émis par les tâches 1d/5 (plans, défis réels) et l'interception.
- 00:40 → 00:50, deuxième fusion : la 1b (moteur v2) et 558cd9a (statistiques « minimum anonyme par défaut ») sont arrivées. Conflits BACKLOG/JOURNAL/QUESTIONS résolus en gardant tout. Le minimum part désormais **sans accord** : signalé en tête de QUESTIONS.md, code laissé tel quel (RUN.md : « ne pas le supprimer »). Textes de Moi rendus exacts (« Rien n’est envoyé » seulement si « Rien » est choisi). `engine2ui.py` protégé comme les autres tests. `__pycache__` retiré du dépôt et ignoré. Relancés sur le code fusionné : shell, auto, journal, journal_lang, engine2ui, learnq, know quotidien : errors [] ; country.mjs exit 0 ; engine2.mjs errors [].

## 29/12/2026 00:45 → 00:53 — tâche 1f : empreinte d'apprentissage + Atlas
- Choix : la première tâche libre était la 1b3, mais elle doit être comparée à la 1b2, en cours dans une autre session sur les mêmes fichiers (moteur, simulation) : prise de la 1f à la place, qui s'appuie sur les données de la tâche 1.
- Fait : `src/footprint.js`, section « Ton empreinte d'apprentissage » dans Moi, `src/atlas.js` (tranches, seuil 50, rien n'est envoyé), `night/ATLAS-SCHEMA.md`.
- Exécuté : build OK ; `tools/tests/footprint.py` (nouveau) fails [] errors [] ; `tools/tests/atlas.mjs` (nouveau) errors [] ; shell, journal, auto, learnq, know quotidien : errors [] ; country.mjs exit 0. Première capture : « Swedish », « pensee » et « 5.5 » corrigés en « Suédois », « Pensée critique », « 5,5 ».
- Reste : l'empreinte ne lit pas encore les cartes de l'app Corps (volontairement : rien du corps ici).

- Fin de session (00:56) : suite complète relancée sur le code final (shell, auto, journal, journal_lang, footprint, engine2ui, learnq, know quotidien : errors [] ; country.mjs exit 0 ; engine2.mjs, atlas.mjs : errors []). Déploiement : `gh run list` → run 52412042848 « success » (contient 1 et 1f) ; run 52410832374 « success » pour la tâche 1. Le site lui-même n'est pas joignable depuis la machine de nuit (réseau filtré) : seule preuve = le run vert. Prochaine tâche libre : 1b3 (après la 1b2, en cours ailleurs), sinon 1c0. À lire au réveil : les 3 questions sur les envois vers des serveurs dans QUESTIONS.md.

## 29/12/2026 00:40 → 00:58 — tâche 1b2 (moteur niveau supérieur), en partie
- Écrit `src/engine2/level2.js` et le moteur `v3` (v2 + enchaînements, satiété, valeur à long terme, démarrage à froid), en essai dans Moi ; « Ce que Lagom a compris de toi » montre aussi les heures où tu ouvres Lagom.
- Simulation étendue (pics d'envie et lassitude cachés) : `node tools/sim/simulate.mjs 200 30 --v3 --write` exécuté deux fois : avec long terme 0,5, v3 = v2 aux pics (non validée) ; après la grille (60 utilisateurs, 8 réglages), long terme 1,2 : v3 67,93 % contre 67,68 % aux pics, ressenti 4,212 contre 4,209 (validée de justesse, sans doute dans le bruit). v1 reste par défaut.
- Tests exécutés : `node tools/tests/engine3.mjs` errors [] ; `node tools/tests/engine2.mjs` errors [] ; `python3 tools/tests/engine2ui.py` errors [] (iPad + téléphone, choix v3 et 3 cartes) ; `shell.py` errors [] (voir plus bas).
- Reste (tâche laissée `[ ]` avec la note « En partie ») : rappel unique au calendrier, micro-randomisation branchée dans Maintenant, règle des 85 % branchée dans les séances.
- 00:58 suite complète avant le dernier push : shell.py, auto.py, know.py quotidien, learnq.py, engine2ui.py errors [] ; engine2.mjs, engine3.mjs errors [] ; country.mjs exit 0.
- 01:0x après fusion avec les tâches 1, 1f et le compte Supabase (autres sessions), retesté sur le code fusionné : shell.py, auto.py, engine2ui.py, journal.py, footprint.py, know.py quotidien, learnq.py errors [] ; engine2.mjs, engine3.mjs errors [] ; country.mjs exit 0.
- 01:09 fin de session 1b/1b2 : déploiement vérifié via l'API GitHub : run 52409414845 (1b, e9b16b7) success, run 52412693892 (1b2, e671586) success (étape « Install the voices » anormalement longue, environ 12 min au lieu de 25 s, puis réussie). Page en ligne non ouverte : pxzxt.github.io n'est pas joignable depuis la machine de la session. Prochaine tâche : finir la 1b2 (rappel unique, micro-randomisation dans Maintenant, règle des 85 % dans les séances), puis 1b3.

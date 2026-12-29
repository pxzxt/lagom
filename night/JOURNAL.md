# Journal de nuit

Chaque session ajoute une entrée : heure, tâche, ce qui a été réellement exécuté, tests passés, run de déploiement, ce qui reste.

## 28/12/2026 23:45 — préparation
- Backlog de 14 tâches créé, mode d'emploi `night/RUN.md`, tests copiés dans `tools/tests/`.
- Sessions de nuit programmées toutes les heures de 00:15 à 06:15 (heure de Paris).

## 29/12/2026 01:55 — fin de session (1b2 finie, 1c0 faite)
- Déploiement : `gh api repos/pxzxt/lagom/actions/runs` → run 52420203093 (a4803d1, contient 1b2 et 1c0) **success**. Le site lui-même n'est pas joignable depuis la machine de nuit : seule preuve = le run vert.
- Retesté après le commit A1 16593ef (autre session) : shell, know quotidien, level2b_ui, catalog_ui, journal, prog, engine2ui errors [] ; catalog.mjs errors [].
- Pas de nouvelle tâche prise à 01:53 : A1 est verrouillée ailleurs, A2/A3 (modules Vin, Insolite) sont trop longues pour les 10 minutes restantes, et je n'ai pas voulu laisser un verrou sur une tâche à moitié faite.
- Prochaine tâche libre : A2 (module Vin et spiritueux), sauf si une autre session l'a prise.

## 29/12/2026 01:25 → 01:34 — tâche 1c0 : un catalogue énorme
- 1b3 verrouillée par une autre session (01:16) : pris la 1c0, verrou poussé à 01:25 (1b400b5).
- Fait : `src/activities.js` (189 activités en 4 lots, métadonnées complètes, premier pas + astuce), branché dans `catalog()` de `src/life.js` ; humeur lue par v1 et v2/v3 (`priorHumeur` dans `src/engine2/index.js`) ; écran du minuteur (`Active` dans `src/shell.jsx`) avec premier pas et astuce ; filtres matériel et zone épaule.
- Exécuté : build OK ; `node tools/tests/catalog.mjs` (nouveau) errors [] : total 304 ; `python3 tools/tests/catalog_ui.py` (nouveau) errors [] après correction du test (il relançait toujours la même ancienne activité sans astuce) ; suite complète : shell, auto, know quotidien, learnq, engine2ui, journal, journal_lang, footprint, level2b_ui, catalog_ui errors [] ; country, engine2, engine3, atlas, level2b, lang85, catalog exit 0.
- Non refait : la simulation 200 × 30 j (`tools/sim/simulate.mjs`) avec le nouveau catalogue ; les chiffres de `night/MOTEUR-V2-RESULTATS.md` datent d'avant ce catalogue.
- Reste possible : relire les astuces avec Tyvan (écrites cette nuit, aucune ne cite de chiffre de santé) ; ajouter des icônes par tag (tâche 13).
- Fusion avec 7770c01 (module Art, cartes Apprendre / Jouer, nouvelles tâches A1–S1, autre session) : conflit BACKLOG résolu en gardant tout. Après fusion, shell.py échouait (bouton « Commencer » du module disparu) ; échec reproduit sur 7770c01 seul dans un dossier à part, donc pas lié à la 1c0. Correction dans les tests seulement : shell.py, journal.py, prog.py et level2b_ui.py cliquent la carte `.km-learn`. Relancés après fusion : shell, auto, know quotidien, learnq, engine2ui, catalog_ui, level2b_ui, journal, journal_lang, footprint, prog errors [] ; country, catalog, engine3, level2b, lang85 exit 0.
- 01:46, deuxième fusion avec 8a3138e, 0f6b8bc (1b3, moteur v4) et fb10ac2 (verrou A1), autres sessions : shell.py et journal.py avaient reçu la même correction ailleurs, version distante gardée. Retestés sur le code fusionné : shell, auto, know quotidien, learnq, engine2ui, journal, journal_lang, footprint, level2b_ui, catalog_ui, prog, engine4ui errors [] ; country, engine2, engine3, engine4, atlas, level2b, lang85, catalog exit 0.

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

## 29/12/2026 01:15 → 01:40 — tâche 1b3 (bandit contextuel bayésien)
- 1b2 verrouillée à 01:12 par une autre session : prise de la 1b3, dans un fichier à part (`src/engine2/bandit.js`) pour ne pas toucher aux fichiers de la 1b2. L'outil add_repo n'existait pas dans cette session ; le dépôt était déjà cloné dans le dossier de travail (remote pxzxt/lagom), passé sur `main` à jour.
- Fait : bandit (régression bayésienne par domaine, Thompson, oubli 0,98/jour, a priori par profil type), moteur `v4` = v3 + bandit dans `suggest()`, choix « Qui teste ce qui marche pour toi (en essai) » dans Moi, mode `--v4` de la simulation.
- Exécuté : `node tools/tests/engine4.mjs` (nouveau, cas calculé à la main) errors [] ; contrôle κ = 0 → v4 = v3 exactement (40 utilisateurs) ; grille sur 40 puis 200 utilisateurs ; `node tools/sim/simulate.mjs 400 30 --v4 --write` (389 s) : v4 64,05 % d'acceptation contre 63,92 (v3) et 63,75 (v2), ressenti 4,189 contre 4,195 et 4,199, pics 67,80 contre 67,94 et 67,35, regret le plus bas. Pas de gagnant net : v1 reste par défaut, v4 en essai.
- Tests exécutés : `tools/tests/engine4ui.py` (nouveau, iPad + téléphone) errors [] ; shell.py, auto.py, know.py quotidien, learnq.py, engine2ui.py : errors [] ; engine2.mjs, engine3.mjs : errors [] ; country.mjs exit 0. Captures regardées (Moi au téléphone, Maintenant sur iPad).
- Reste : la série en cours dans les caractéristiques du bandit ; la micro-randomisation (1b2) donnera la mesure causale qui manque ; la mise en commun entre utilisateurs demande un serveur et ton accord.
- 01:40 fusion avec 78fc91f (1b2 finie), 1b400b5 (verrou 1c0) et 7770c01 (module Art, cartes Apprendre / Jouer), autres sessions : conflits `src/life.js` (la v4 garde la micro-randomisation de la 1b2, graine distincte pour le bandit) et BACKLOG (1b2 et 1b3 en `[x]`) résolus en gardant tout. Après fusion, `shell.py` et `journal.py` échouaient : le bouton « Commencer » d'un module est devenu la carte « Apprendre · N nouvelles » (7770c01). Échec reproduit sur 7770c01 seul (copie à part, sans la 1b3). Correction côté tests uniquement (« Commencer|nouvelles »), l'app n'est pas modifiée. Relancés sur le code fusionné : shell, auto, know quotidien, learnq, journal, journal_lang, footprint, engine2ui, engine4ui : errors [] ; engine2.mjs, engine3.mjs, engine4.mjs, atlas.mjs : errors [] ; country.mjs exit 0.

## 29/12/2026 01:45 → — tâche A1 (Apprendre en univers), en partie
- Fait : `UNIVERSES` et `universesOf()` dans `src/shell.jsx` : l'accueil d'Apprendre montre les univers (au plus 6 choix), chaque univers ses parties (modules), chaque module garde ses cartes « Apprendre » et « Jouer ». « Ce que Lagom a compris » affiche aussi la micro-randomisation pour la v4.
- Exécuté : build OK ; `tools/tests/learn_uni.py` (nouveau, iPad + téléphone) errors [] ; `shell.py` (mis à jour : passe par l'univers « Vie » pour ouvrir Networking) errors []. Captures regardées : icône de « Vie » corrigée (elle prenait celle des finances), sous-titre de Culture corrigé (il annonçait le vin, pas encore là).
- 01:50 → 01:55 : thèmes à cocher dans chaque module (`src/knowledge.jsx`, `src/play.jsx`, styles) : sélection gardée dans `lagom-know-decks-<module>` (nouvelle clé, les progrès existants ne sont pas touchés) ; série et jeu limités aux thèmes cochés ; repli sur tout si un thème n'a pas de question jouable. Première capture : rien à corriger (le kicker est en majuscules par le CSS, le test compare maintenant sans la casse).
- Suite complète sur le code fusionné : shell, auto, learn_uni, play, know quotidien, learnq, journal, journal_lang, footprint, engine2ui, engine4ui : errors [] ; engine2/3/4.mjs, atlas.mjs : errors [] ; country.mjs exit 0. A1 repassée en `[ ]` (note « En partie ») pour qu'une autre session la finisse.
- Constaté pendant les tests : le module Art (autre session) charge ses images depuis commons.wikimedia.org (connexions refusées par le bac à sable). Ce n'est pas un envoi de données de l'utilisateur, mais l'app n'est plus entièrement hors ligne pour ces images : question ajoutée dans QUESTIONS.md.
- 01:57 fin de session 1b3/A1 : déploiement vérifié via `gh run list` et l'API GitHub : run 52420826536 « success » sur 63e4e02, qui contient 8a3138e (1b3) et c527c56 (A1, thèmes à cocher) ; run 52419845192 « success » (A1, univers). Les runs annulés l'ont été par un push plus récent. Page en ligne non ouverte : pxzxt.github.io n'est pas joignable depuis la machine de la session. Contrôle après la dernière fusion (1c0) : shell, learn_uni, engine4ui errors [], engine4.mjs errors []. Prochaine tâche : finir A1 (Culture en Histoire / Géographie / Sciences, « Lagom te propose »), puis A2.

## 29/12/2026 02:15 → 02:22 — tâche A1 (fin : Culture en parties, « Lagom te propose »)
- Dépôt déjà cloné dans le dossier de travail (remote pxzxt/lagom, l'outil add_repo n'existe pas dans cette session) ; passé sur `main` à jour. A1 verrouillée à 02:18 (d2efc89).
- Fait : `CULTURE_PARTS` dans `src/shell.jsx` (Histoire, Géographie, Sciences, Lettres et idées, en plus d'Art) ; toucher une partie enregistre ses thèmes via `saveDecks` (exporté de `src/knowledge.jsx`) puis ouvre le module ; « Lagom te propose » (`learnPicks`, `LearnPicks`) en haut d'Apprendre, tiré de `suggest()`.
- Exécuté : `npm ci`, `npx vite build` OK ; `tools/tests/learn_picks.py` (nouveau) errors [] ; learn_uni.py, shell.py, auto.py, play.py errors []. Captures regardées : accueil au téléphone (3 propositions lisibles), Culture sur iPad (5 parties) : rien à corriger.
- Reste : rien pour A1. Les images de l'Art demandent toujours commons.wikimedia.org (refusé ici), voir QUESTIONS.md.

## 29/12/2026 02:23 → 02:28 — tâche A2 (module Vin et spiritueux)
- Fait : `src/know-vin.json` (135 cartes, 10 thèmes), entrée dans `know-index.json`, `KNOW_GOAL` complété pour vin et art. Faits choisis seulement parmi ceux que je connais avec certitude (dates d'UNESCO, règles d'appellation, âges légaux de cognac, scotch et bourbon, ADN des cépages) ; aucun prix, aucune note de critique.
- Exécuté : build OK ; `tools/tests/vin.py` (nouveau) errors [] ; `know.py vin` errors [] ; learn_uni.py (Culture = 6 parties : Histoire, Géographie, Sciences, Lettres et idées, Art, Vin), learn_picks.py, shell.py, play.py errors []. Captures : présentation du module (iPad), carte et question au téléphone ; corrigé : deux-points rejeté en début de ligne (espaces insécables).
- Reste : l'univers Culture est à 6 parties, la limite d'A1 : un futur module de culture devra se ranger dans une partie existante.

## 29/12/2026 02:29 → 02:36 — tâche A3 (module Insolite)
- Fait : `src/know-insolite.json` (154 faits, 10 thèmes, dont les mythes formulés en question avec la vraie réponse) et son entrée dans `know-index.json`. Retirés avant publication les détails dont je n'étais pas sûr (population de la Papouasie, « record toujours valable en 2026 » pour Bolt). Un univers d'une seule partie ouvre maintenant directement son module (`src/shell.jsx`).
- Exécuté : build OK ; `tools/tests/insolite.py` (nouveau) errors [] ; `know.py insolite` errors [] ; learn_uni.py (mis à jour pour l'ouverture directe), learn_picks.py, vin.py, shell.py errors [].
- Vu en passant, pas corrigé : Maintenant affiche « 5 minutes de anglais » (élision manquante, `src/life.js`).

## 29/12/2026 02:37 → 02:54 — tâche C1 (beaucoup plus de questions), en partie
- Fait : culture 338 → 554, art 151 → 191, pensée critique 128 → 170, par lots avec `tools/add_cards.py` (rendu indépendant du chemin du clone, aide `D()` ajoutée). Rien sur la santé, l'argent ou la sécurité ; une note de cas sur le rhume réécrite pour ne pas donner de durée. Une faute (« Qui a été les premiers… ») corrigée et l'id recalculé.
- Exécuté : `know.py culture`, `know.py art`, `know.py pensee`, `play.py`, `learnq.py` errors [] après chaque lot.
- Suite complète avant le dernier push (02:49–02:54) : shell, auto, learnq, learn_uni, learn_picks, vin, insolite, play, engine2ui, engine4ui : errors [] ; journal, journal_lang, footprint : fails [] errors [] ; know.py quotidien et culture : errors [] ; country.mjs exit 0 ; engine2/3/4.mjs et atlas.mjs : errors [].
- Reste : C1 repassée en `[ ]` avec la note « En partie » ; prochain lot : culture (+46 pour 600), art (+59 pour 250) ; finances, quotidien et networking demandent des sources officielles.
- 02:56 fin de session A1/A2/A3/C1 : déploiement vérifié avec l'API GitHub : run 52428847585 « success » sur 205d87e (dernier commit, contient tout) ; run 52427926253 « success » sur a3a5d8b ; les runs « cancelled » (b086a38, 30362d8, 7263614, 21724ad) ont été remplacés par un push plus récent. Page en ligne non ouverte : pxzxt.github.io n'est pas joignable depuis la machine de la session. Prochaine tâche libre : A4 « Dormir moins bête » (C1 reste ouverte en partie).

## 29/12/2026 03:15 → 03:55 — tâche C1 (beaucoup plus de questions), en partie
- Dépôt déjà cloné (l'outil add_repo n'existe pas dans cette session) ; passé sur `main` à jour (48 commits de retard rattrapés). C1 verrouillée à 03:17 (dd629ca).
- Fait, par lots avec `tools/add_cards.py` : art 191 → 264 (ef74b6e), culture 554 → 606 (7452a26), networking 89 → 200 (76e9982, b9c6428), quotidien 98 → 200 (3fa3985, 7586c9b), finances 103 → 200 (a100d05, d73654d), pensée 170 → 200. Objectifs atteints : culture ≥ 600, art ≥ 250, et ces quatre modules ≥ 200.
- Règles tenues : rien sur la santé, la cuisine ou les premiers secours ; aucun prix, taux, plafond ou montant officiel. Finances et quotidien : définitions, savoir-faire et cas fictifs. Seules règles légales citées, dont je suis sûr : CO art. 257e, LP (commandement de payer, opposition), QR-facture (automne 2022), nLPD (1er septembre 2023), astérisque de l'annuaire. Retirés avant publication : une anecdote non vérifiée (Armstrong et Dvořák), une règle sur le passage des câbles électriques, une note trop affirmative sur les krachs.
- Exécuté après chaque lot : build OK ; `know.py <module>` errors [] ; script de contrôle (3 mauvaises réponses distinctes, ids uniques, chaque cas renvoie à une notion existante) ; `play.py`, `shell.py`, `learnq.py` errors []. Capture téléphone 390×844 d'une question Networking : rien à corriger.
- Suite complète sur a100d05 (03:39–03:44) : shell, auto, learnq, learn_uni, learn_picks, vin, insolite, play, engine2ui, engine4ui : errors [] ; journal, journal_lang, footprint : fails [] errors [] ; know.py quotidien errors [] ; country.mjs exit 0 ; engine2/3/4.mjs et atlas.mjs errors []. Après les derniers lots : shell, play, learnq, know (finances, quotidien, pensee), country.mjs : verts.
- 03:56–03:58 : insolite 154 → 200 (46 faits ; retirés avant publication : deux cartes en double avec Culture, une note inexacte sur le premier couteau suisse). `insolite.py`, `know.py insolite`, `shell.py`, `play.py` errors [].
- Reste : C1 repassée en `[ ]` : seul le module vin (135) est encore sous 200.
- 04:01 fin de session C1 : déploiement vérifié avec `gh run list` et l'API GitHub : run 52437315850 « Publish Lagom » « success » sur c18d073 (dernier commit de code, contient tout) ; les runs de chaque lot (52434528036, 52435699175, 52436218863, 52436645464) sont aussi « success ». Page en ligne non ouverte : pxzxt.github.io n'est pas joignable depuis la machine de la session. Prochaine tâche : C1 (module vin 135 → 200), puis A4 « Dormir moins bête ».

## 29/12/2026 04:15 → 04:21 — tâche C1 (dernier lot : vin)
- Dépôt déjà cloné (l'outil add_repo n'existe pas dans cette session) ; HEAD détaché remis sur `main` à jour. C1 verrouillée à 04:15 (f287ed7).
- Fait avec `tools/add_cards.py` : vin 135 → 219 (+84 faits, notions et dates : régions de France, vins du monde, cépages, dégustation, service, bulles, fabrication, histoire, spiritueux, Suisse). Pas de cas (le module n'en a pas). Rien sur la santé, aucun prix, aucune règle de sécurité. Note sur l'amigne adoucie avant publication (« la plus grande partie » au lieu de « presque toute »).
- Exécuté : build OK ; script de contrôle (ids uniques, 3 mauvaises réponses distinctes) ; `know.py vin`, `vin.py`, `play.py`, `shell.py`, `learnq.py` : errors []. Capture téléphone de l'accueil du module vin regardée.
- C1 passée à `[x]` : tous les modules ≥ 200, culture ≥ 600, art ≥ 250. Prochaine tâche : A4 « Dormir moins bête ».

## 29/12/2026 04:21 → 04:28 — tâche A4 (« Dormir moins bête »)
- Verrou à 04:21 (343e07b).
- Fait : `src/bedtime.jsx` (rituel, banque de 20 énigmes, entrée et réponse du lendemain), branché dans `src/shell.jsx` (Maintenant et Apprendre), styles à la fin de `src/styles.css`. Choix pris seul (réversible) : pas encore de module de sport, donc la 4e carte est une révision due d'un savoir, sinon une carte de montagne ; la fenêtre reste ouverte jusqu'à 2 h après l'heure de coucher. Événement `react` : id de la carte + réaction, contexte à null ; ni humeur, ni corps, ni argent.
- Exécuté : build OK ; `tools/tests/bedtime.py` (nouveau, téléphone et iPad) errors [] ; captures des cartes, de « Bonne nuit » et de la réponse du lendemain regardées : rien à corriger. Suite complète avant push : shell, auto, know quotidien, learnq, play, bedtime errors [] ; country.mjs exit 0.
- Reste : A5 « Formats de jeu » est la prochaine tâche libre.

## 29/12/2026 04:28 → 04:34 — tâche A5 (formats de jeu)
- Verrou à 04:28 (69c4f94).
- Fait : `src/play.jsx` réécrit autour d'une « manche » par format (classique, vrai ou faux, plus ou moins, qui suis-je ?, chronologie, série de 10, au hasard par défaut) ; styles à la fin de `src/styles.css`. Choix pris seul : « Plus ou moins » ne compare que des dates ; 11 idées reçues (fausses, expliquées) ajoutées au vrai ou faux de Culture et Insolite, dont un chiffre adouci avant publication (foudre sur l'Empire State Building : « une vingtaine de fois par an »).
- Exécuté : build OK ; `play_formats.py` (nouveau) errors [] ; `play.py` adapté à la chronologie, errors [] ; `shell.py`, `learnq.py` errors []. Captures téléphone de Qui suis-je ?, Chronologie (avant, après) et Vrai ou faux regardées ; indices réalignés à gauche.
- Reste : A6 « Duel entre amis » est la prochaine tâche libre.

## 29/12/2026 04:34 → 04:41 — tâche A6 (duel entre amis)
- Verrou à 04:34.
- Fait : hasard à graine dans `src/play.jsx` (série de 10 reproductible, `buildSerie`, `parseDuel`, `takeDuel`, partage), lecture du lien `#duel=…` dans `src/main.jsx`, ouverture directe du duel dans `src/knowledge.jsx`. Choix pris seul : la série porte sur tout le module (le lien ne contient pas les thèmes cochés, comme demandé par le format du lien). Événements ajoutés : `duel_share` (module) et `duel_end` (module, score, score de l'ami) ; aucune donnée de corps ni d'argent.
- Exécuté : build OK ; `duel.py` (nouveau) errors [] ; suite complète avant push : shell, auto, know quotidien, learnq, play, play_formats, bedtime, duel errors [] ; country.mjs exit 0. Captures du partage, du duel chez l'ami et du résultat regardées.
- Reste : A7 « Indice Lagom » est la prochaine tâche libre.

## 29/12/2026 04:38 → 04:49 — tâche A7 (Indice Lagom)
- Verrou à 04:38.
- Fait : `src/lindex.js` (calcul et historique local), `src/lindexui.jsx` (encadré dans Moi, ligne de fin de série), branchés dans `src/shell.jsx`, `src/knowledge.jsx` (écran de fin d'une série de savoir) et `src/play.jsx` (fin du jeu). Un point d'historique par jour est pris à l'ouverture de l'app et d'un module, pour le « +N aujourd'hui ». Rien n'est envoyé (aucun nouvel événement).
- Choix pris seul (réversibles) : barème des cartes, 2000 mots = 1000 pour une langue, global = moyenne des 3 meilleurs univers. Le nom « QI » n'apparaît que dans la phrase « Ce n'est pas un QI ».
- Corrigé avant publication grâce au test : la progression prenait le point d'aujourd'hui au lieu de celui d'il y a 30 jours ; « 0 % » affiché alors qu'une carte était sue (maintenant « moins de 1 % »).
- Exécuté : build OK ; `lindex.py` (nouveau) errors [] ; suite complète avant push : shell, auto, know quotidien, know vin, learnq, play, play_formats, duel, bedtime, lindex, journal, footprint errors [] ; country.mjs exit 0.
- Reste : « mieux que X % des joueurs » (Atlas) et le partage dans le bilan (tâche 6, note ajoutée). Prochaine tâche libre : S1 « Sports à apprendre ».

## 29/12/2026 04:47 → 04:59 — tâche S1 (sports à apprendre), en partie
- Verrou à 04:47.
- Fait : module `src/know-culturesport.json` (72 cartes : 16 JO dont 4 dates, 14 règles, 12 records, 10 histoires dont 3 dates, 10 notions de vocabulaire, 6 sport suisse) ; entrée dans `know-index.json` ; icône et objectif dans `src/shell.jsx` et `src/life.js` ; univers Sports complété (`culturesport`, `surf`). Deux notes corrigées avant publication : Saint-Moritz n'est plus « l'une des trois seules » villes à deux Jeux d'hiver (Cortina 2026), Coupe de l'America « plus ancien trophée du sport international encore disputé ».
- Test réparé : `learn_uni.py` lisait toutes les puces du mode jeu ; depuis A5 il y a aussi des puces de format, il ne lit plus que celles des thèmes (même vérification). Cette régression de test venait de ma tâche A5 : je ne l'avais pas lancé à ce moment-là.
- Exécuté : build OK ; `culturesport.py` (nouveau), `know.py culturesport` errors [] ; suite complète avant push : shell, auto, know quotidien, learnq, play, learn_uni, learn_picks, play_formats, lindex, bedtime, duel, vin, insolite, engine2ui, engine4ui, journal_lang errors [] ; engine2/3/4.mjs, atlas.mjs, catalog.mjs errors [] ; country.mjs exit 0.
- Reste : S1 repassée en `[ ]` : modules techniques à faire avec sources officielles.
- 05:01 fin de session (04:15 → 05:01 : C1 faite, A4, A5, A6, A7 faites, S1 en partie) : déploiement vérifié avec `gh run list` / `gh run view` : run 52445210176 « Publish Lagom » « success » sur 8338469 (dernier commit de code, contient tout) ; les runs des verrous (52440271691 sur A4, 52441254844, 52442003512, 52442919814, 52443933921) sont « success » et contiennent chacun la tâche précédente ; les runs « cancelled » ont été remplacés par un push plus récent. Page en ligne non ouverte : pxzxt.github.io n'est pas joignable depuis la machine de la session. Pas de message à Tyvan (avant 06:00, rien de bloquant). Prochaine tâche : S1 (modules techniques, avec sources officielles), puis 1c « Le contre-feed ».

## 29/12/2026 05:15 → 05:27 — tâche S1 (sports techniques) : escalade
- Dépôt déjà cloné (add_repo absent de cette session) ; HEAD détaché remis sur `main` à jour. Verrou S1 à 05:17 (79103da).
- Sources lues (agent de lecture web) : FFME « Règles de sécurité escalade 2025 » (PDF, lu aux deux tiers mot à mot), fiche FFME « nœud de huit » (lue en entier), lettre prévention FFME sept. 2025. Seules les règles lues mot à mot ont servi ; sports.gouv.fr illisible depuis la session, non utilisé.
- Fait : `src/know-escalade.json` (69 cartes : sécurité 25, matériel 11, technique 10, vocabulaire 13, cotations et histoires 10), entrée dans `know-index.json`, icône, badge et objectif ; champ `src` affiché sous la réponse avec « Ne remplace pas une formation avec un moniteur » (`src/knowledge.jsx`, `src/play.jsx`, style `.know-src`). Aucun chiffre de santé.
- Exécuté : build OK ; `escalade.py` (nouveau) errors [] (8 cartes de sécurité rencontrées sur 20, source présente à chaque fois) ; `know.py escalade`, `shell.py`, `learn_uni.py`, `play.py`, `play_formats.py`, `duel.py`, `lindex.py` errors []. Captures téléphone (univers Sports, question avec source) et iPad (accueil du module) regardées.
- Reste dans S1 : skirando, plongée, voile, parapente, surf.

## 29/12/2026 05:27 → 05:33 — tâche S1 (suite) : ski de randonnée
- Sources lues en entier (agent de lecture web) : FFME « Recommandations de sécurité et de pratique en ski-alpinisme et ski de randonnée » (2024), FFME lettre sécurité hivernale (nov. 2025), Suva « Mieux évaluer le risque d'avalanche », BPA brève hors-pistes (mars 2026). Images (échelle de risque) non lues, donc le sens des niveaux 1, 2, 4, 5 n'est pas utilisé.
- Fait : `src/know-skirando.json` (63 cartes : avalanches 17, préparer sa sortie 11, matériel 8, technique 9, vocabulaire 12, courses et histoires 6), entrée d'index, icône, badge, objectif. Espace insécable avant « ? » dans les questions des deux nouveaux modules.
- Test corrigé : `escalade.py` signalait à tort une source sur une notion de sécurité (le test ne regardait que les faits) ; il reconnaît maintenant faits et notions. Code inchangé.
- Exécuté : build OK ; `skirando.py` (nouveau) errors [] (12 cartes de sécurité vues sur 20) ; `escalade.py` deux fois, `know.py skirando`, `shell.py`, `learn_uni.py` errors []. Capture téléphone d'une question avec source regardée.
- Plongée mise de côté : les documents FFESSM et du Code du sport lus ne donnent ni vitesse de remontée, ni délai avant l'avion, ni procédure d'alerte, et le flyer de la préfecture de l'Hérault est illisible depuis la session. Je ne l'invente pas.
- Reste dans S1 : plongée, voile, parapente, surf.

## 29/12/2026 05:35 → 05:40 — tâche S1 (suite) : voile
- Sources : ministère de la Mer, « Guide des loisirs nautiques en mer » (éd. 2024, lu en entier) ; RIPAM (texte SHOM, règles 1 à 25 d lues mot à mot) ; recommandations FFVoile aux écoles (1998, peu utilisable) ; fiche « équipement de sécurité » de la préfecture de Gironde illisible (erreur serveur), donc pas de liste du matériel obligatoire par distance.
- Fait : `src/know-voile.json` (67 cartes : sécurité 16, priorités 11, vent et allures 11, manœuvres 10, vocabulaire 13, courses et histoires 6), index, icône, badge, objectif.
- Exécuté : build OK ; `voile.py` (nouveau) errors [] (10 cartes sourcées vues sur 20) ; `know.py voile`, `shell.py` errors []. Capture téléphone de l'univers Sports (5 modules) regardée.
- Reste dans S1 : plongée (sources insuffisantes), parapente, surf.

## 29/12/2026 05:38 → 05:41 — tâche S1 (suite) : parapente
- Sources : FSVL « Règles d'évitement pour le vol libre » (lue en entier ; règles du droit suisse et européen), FSVL commentaire de la fiche de contrôle de formation (2018, la moitié lue mot à mot, seule cette partie utilisée : contrôle en 5 points, ligne d'interruption, secours), FFVL dépliant « Secours vol libre » (2016, lu en entier), fiche coactivité CNFAS 2025 (finesse, visibilité). Aucun chiffre de vent limite (absent des sources), aucun nom de brevet.
- Fait : `src/know-parapente.json` (61 cartes : évitement 10, avant de décoller 10, secours 10, aérologie 10, vocabulaire 16, histoires 5), index, icône, badge, objectif.
- Exécuté : build OK ; `parapente.py` (nouveau) errors [] (9 cartes sourcées vues sur 20) ; `know.py parapente`, `shell.py` errors [].
- Reste dans S1 : plongée (sources insuffisantes), surf.

## 29/12/2026 05:43 → 05:46 — tâche S1 (suite) : surf
- Sources : ministère de la Mer, « Guide des loisirs nautiques en mer » (pages baignade, glisse, urgences) ; guide Surf Prévention (2008, lu en entier) utilisé seulement pour les règles de priorité et deux conseils de chute ; aucun de ses chiffres d'accidents repris. Fiche du Gers sans intérêt (consignes COVID). Page mer.gouv.fr HTML illisible.
- Fait : `src/know-surf.json` (61 cartes : priorités 8, courants et sécurité 13, lire les vagues 10, technique 7, vocabulaire 15, histoires 8), index, icône, badge, objectif. Couleurs des drapeaux de plage non utilisées (images non lues dans le guide).
- Exécuté : build OK ; `surf.py` (nouveau) errors [] ; `know.py surf`, `shell.py` errors [].
- Reste dans S1 : plongée.

## 29/12/2026 05:46 → 05:59 — tâche S1 (fin) : plongée, univers « Sports de mer », suite complète
- Sources plongée (deuxième recherche) : ministère de la Mer « Loisirs sous-marins » (mars 2025, lu en entier), DIRM Nord Atlantique-Manche Ouest « Plongée sous-marine » (2024, lu en entier), FFESSM manuel niveau 1 (déc. 2025), FFESSM remontées anormales (oct. 2024). Affiche de la préfecture du Var illisible ; instruction SGMer trop abîmée à l'extraction, non utilisée.
- Fait : `src/know-plongee.json` (60 cartes : sécurité 18, palanquée et signes 7, matériel 10, vocabulaire 10, vie sous l'eau 8, histoires 7). Rien sur le délai avant l'avion, la vitesse de remontée conseillée ou les signes d'accident : absents des sources lues.
- Régression trouvée par la suite complète et réparée dans le code : `learn_uni.py` refusait « Sports à apprendre » à 8 parties (règle d'A1 : 6 au plus). Choix pris seul (réversible) : nouvel univers « Sports de mer » (🌊 voile, surf, plongée) ; « Sports à apprendre » garde 5 parties avec un nouveau sous-titre. Tests voile, surf, plongée mis à jour (univers `mer`).
- Exécuté : build OK ; suite complète : shell, auto, know quotidien, learnq, play, play_formats, learn_uni, learn_picks, lindex, bedtime, duel, culturesport, escalade, skirando, voile, parapente, surf, plongee, footprint, journal errors [] ; catalog, atlas, engine2, engine3, engine4 .mjs errors [] ; country.mjs exit 0. Capture téléphone de l'accueil d'Apprendre (6 univers) regardée.
- S1 passée à `[x]`. Prochaine tâche libre : 1c « Le contre-feed ».
- 06:01 fin de session (05:15 → 06:01 : S1 faite en entier : escalade, ski de randonnée, voile, parapente, surf, plongée, univers « Sports de mer »). Déploiement vérifié avec `gh api …/actions/runs` : run 52452905461 « Publish Lagom » « success » sur 57af60b (dernier commit, contient tout) ; les runs de chaque commit de la nuit (3bd0acf, 26b86b3, a3d3dfb, c98c251, a54f361) sont aussi « success ». Page en ligne non ouverte depuis la session (pxzxt.github.io non joignable d'ici). Message de récapitulatif envoyé à Tyvan (après 06:00). Prochaine tâche : 1c « Le contre-feed ».

## 29/12/2026 06:15 → 06:21 — tâche 1c (le contre-feed « 5 cartes »)
- Dépôt déjà cloné (add_repo absent de cette session) ; HEAD détaché remis sur `main` à jour. Verrou 1c à 06:16 (f1d713d).
- Fait : `src/feed.jsx` : un mot à revoir (langue du profil, dû sinon déjà vu), une anecdote (`langFact` un jour sur deux, sinon `trainingFact`), un mouvement de 30 s avec minuteur (10 exercices sans matériel de `training-data.js`, chacun avec les zones du profil qui l'excluent ; respiration et mollet restent pour tout le monde), une question de réflexion (15, rien à écrire), le défi du jour (`dailyChallenge`) qui finit par « Pose ton téléphone et fais-le ». Exactement 5 cartes, scroll-snap plein écran (styles de « Dormir moins bête », fond sauge), pas de rechargement : une fois fini, l'entrée disparaît jusqu'au lendemain (`lagom-feed`). Entrée « 5 cartes » en haut de Maintenant.
- Choix pris seuls (réversibles) : pas d'ouverture automatique en plein écran à l'arrivée (une entrée en tête de Maintenant) ; « Je savais / À revoir » du mot n'écrit pas dans la répétition espacée de la langue (pour ne rien abîmer) ; événements `feed` avec dom `feed` (au niveau statistique « base », seul ce domaine pourrait partir ; aucune zone, aucun texte).
- Exécuté : build OK ; `feed.py` (nouveau) errors [] ; `shell.py`, `auto.py`, `bedtime.py` errors []. Captures téléphone (entrée, mouvement) et iPad (5e carte) regardées.
- Reste : ouverture depuis l'interception (app native).

## 29/12/2026 06:22 → 06:30 — tâche 1d (plans « Quand… alors je… »)
- Verrou à 06:22 (95bde46).
- Référence vérifiée avant de l'écrire (recherche web) : Gollwitzer et Sheeran (2006), « Implementation intentions and goal achievement: A meta-analysis of effects and processes », Advances in Experimental Social Psychology 38, 69–119 (page des publications de l'université de Constance). Aucun chiffre d'effet affiché dans l'app.
- Fait : `src/plan.jsx` (feuille, tâche dans Journée avec `plan`, export .ics, question du lendemain avec `transfer` ; un « Oui » coche aussi la tâche). Bouton « Je le planifie » sur chaque proposition de Maintenant et sur le défi du jour. Le texte libre reste dans la tâche, jamais dans un événement (vérifié par le test).
- Protection ajoutée : « Reporter à demain » du bilan du soir relit les tâches avant d'écrire (avant, il gardait une copie ancienne et aurait pu effacer un plan ajouté entre-temps).
- Test réparé : `foryou.py` était cassé avant cette tâche (aussi sur `main` sans mes changements, vérifié) : il ne répondait pas à la 4e question de profil (le pays, ajoutée après lui). Il y répond maintenant ; code inchangé.
- Exécuté : build OK ; `plan.py` (nouveau), `shell.py`, `auto.py`, `feed.py`, `foryou.py` errors []. Captures téléphone (feuille) et iPad (question du lendemain) regardées.
- Remarque : pendant `foryou.py` (qui ne coupe pas les statistiques), la machine a tenté d'appeler eu.i.posthog.com : c'est le comportement « envoi par défaut » déjà signalé dans QUESTIONS.md.

## 29/12/2026 06:30 → 06:33 — tâche 1e (le Labo Lagom)
- Verrou à 06:30 (f40b503).
- Fait : `src/labo.js` (pur, sans import de life.js, testable sous Node), `src/labo.jsx` (encadré dans Moi), bonus dans le moteur classique (`src/life.js`, une ligne + import). Tout dans `lagom-labo`, sur l'appareil ; événements `labo` (start, stop, result avec l'état), sans texte ni zone.
- Choix pris seuls (réversibles) : mesure de la révision = taux de bonnes réponses aux heures de la condition (le « retenu à J7 » demanderait de suivre chaque carte, à faire plus tard) ; seuils : 30 réponses, 5 jours ou 3 ressentis par semaine ; écarts minimaux 5 points, 0,5 activité par jour, 0,5 de ressenti ; texte « une piste, pas une certitude ». Les moteurs v2 à v4 (en essai) ne lisent pas encore le Labo.
- Exécuté : build OK ; `labo.mjs` (nouveau) et `labo_ui.py` (nouveau) errors [] ; shell, auto, engine2ui, engine4ui errors [] ; engine2/3/4.mjs, catalog.mjs errors []. Captures téléphone (expérience en cours, verdict) regardées.

## 29/12/2026 06:34 → 06:38 — tâche 2 (surprise après l'effort, fin en beauté)
- Verrou à 06:34 (5e0e0db).
- Fait : `src/surprise.jsx`, branché sur les trois écrans de fin existants (langue, savoir, corps) sans les remplacer : leurs textes et boutons ne changent pas (les tests qui attendent « Bien joué. » passent).
- Choix pris seuls (réversibles) : la surprise est fermée et s'ouvre d'un geste (l'imprévu fait partie de la récompense) ; à la fin d'une série de langue, qui montre déjà un « Le savais-tu ? », la surprise est un mot rare ou une découverte ; une séance de moins d'une minute affiche « 1 min » (même arrondi que la langue). Les fins du mode jeu ne sont pas touchées (pas demandé).
- Exécuté : build OK ; `surprise.py` (nouveau) errors [] ; `know.py quotidien`, `train.py`, `learnq.py`, `shell.py`, `level2b_ui.py` errors []. Captures téléphone (savoir, mot rare ouvert) et iPad (corps) regardées.

## 29/12/2026 06:39 → 06:44 — tâche 3 (progrès offert + objectif proche)
- Verrou à 06:39 (885ccf0).
- Référence vérifiée (recherche web, IDEAS/RePEc et OUP) : Nunes et Drèze (2006), « The Endowed Progress Effect », Journal of Consumer Research 32(4), 504–512.
- Fait : `src/goal.jsx` et l'encadré « Ta semaine » sous les propositions de Maintenant. Les objectifs sont des paliers calculés sur les données de l'appareil (aucun chiffre inventé).
- Choix pris seuls (réversibles) : semaine de 10 pas avec 2 offerts (le rapport de l'étude) ; la semaine commence le lundi ; paliers 10, 25, 50, 75, 100, 150… pour les mots et cartes, 1, 3, 5, 10… pour séances et défis ; pas de « bilan épaule » (il n'existe pas encore).
- Exécuté : build OK ; `goal.py` (nouveau), `shell.py`, `auto.py`, `plan.py` errors []. Captures téléphone regardées.

## 29/12/2026 06:45 → 07:03 — vérification globale et fin de session (06:15 → 07:03)
- Tâche 4 non commencée (pas de verrou posé) : elle modifie le calcul de la série (`streak`), utilisé à plusieurs endroits ; pas assez de temps pour la faire proprement avant la vérification complète.
- `npm ci` exit 0 ; `npx vite build` exit 0. La commande de RUN.md `node content/build-content.mjs data/sv_50k.txt` échoue (elle cherche `data/data/sv_50k.txt_50k.txt`) : le CI lance `node content/build-content.mjs sv`. Pas lancée en local pour ne pas réécrire les JSON commités ; RUN.md est à corriger (je n'y ai pas touché).
- Suite complète, lancée sur la version finale : 44 scripts Python et 9 scripts Node. errors [] pour : auto, bedtime, body, catalog_ui, culturesport, duel, engine2ui, engine4ui, escalade, feed, footprint, foryou, goal, insolite, journal, journal_lang, know (quotidien), labo_ui, learn_picks, learn_uni, learnq, level2b_ui, lindex, morning, parapente, plan, play, play_formats, plongee, prog, shell, skirando, surf, surprise, train, vin, voile ; atlas, catalog, engine2, engine3, engine4, labo, lang85, level2b .mjs errors [] ; country.mjs exit 0.
- Deux scripts ne passent pas, déjà avant cette session : `full.py` cherche des textes anglais (« Got it », « Which picture matches ») qui n'existent plus dans l'interface (test obsolète) ; `frsess.py sv` bloque sur un bouton introuvable dès la 2e étape. Vérifié en construisant la version d'avant la session (25b127c) dans un dossier à part : même blocage. Non réparés (ce sont des scripts d'exploration sans liste d'erreurs).
- Déploiement vérifié avec `gh api …/actions/runs` : run 52458859614 « Publish Lagom » « success » sur 8991552 (dernier commit de code, contient 1c, 1d, 1e, 2 et 3) ; les runs des verrous 52455070552, 52455855819, 52456856726, 52457409298, 52458471560 sont « success » ; les runs « cancelled » ont été remplacés par le push suivant. Page en ligne non ouverte depuis la session (pxzxt.github.io non joignable d'ici).
- Prochaine tâche libre : 4 « Nouveau départ, série bienveillante, arrêt proposé ».

## 29/12/2026 10:58 → 11:10 — tâche 9 (export / import complet), faite dans la conversation avec Tyvan
- Fait : `src/backup.js` (fichier JSON versionné `lagom-backup` v1 avec toutes les clés `lagom…`, sauf compte, numéro d'appareil et état des statistiques ; import qui vérifie le format et la version, garde une copie de l'état précédent dans sessionStorage, puis redémarre) ; encadré « Tes données » dans Moi › Mon profil (Exporter mes progrès / Importer une sauvegarde, confirmation avant de remplacer). Sur iPhone, l'export passe par la feuille de partage.
- Exécuté : build OK ; `tools/tests/backup.py` (nouveau) : export 7 éléments, aller-retour identique (les événements d'ouverture ajoutés après le redémarrage sont tolérés), mauvais fichier refusé avec message, errors [] ; `shell.py`, `auto.py` errors [].
- Aussi ce matin : moteur v2 par défaut, humeur bloquée dans les statistiques (voir QUESTIONS.md, « Réponses »).

## 29/12/2026 11:32 → 11:50 — tâche 4 (nouveau départ, série bienveillante, arrêt proposé), faite dans la conversation avec Tyvan
- Fait : `streakInfo()` dans `src/life.js` (un jour manqué pardonné par semaine lundi → dimanche, aujourd'hui pas encore fait ne casse rien, `paused` quand hier est manqué mais la série tient) ; `streak()` garde la même signature. `src/rhythm.jsx` en tête de Maintenant : après 30 minutes cumulées, « Tu peux t'arrêter là » avec ce qui a été fait (Je m'arrête là / Encore un peu, une fois par jour) ; nouveau départ le lundi, le 1er du mois et l'anniversaire, seulement s'il n'y a encore rien de fait aujourd'hui ; ligne « série en pause, pas perdue ». Champ facultatif « Ton anniversaire » (jour et mois) dans Mon profil.
- Exécuté : build OK ; `tools/tests/streak.mjs` (nouveau, `npx vite-node`) 6 cas justes ; `tools/tests/rhythm.py` (nouveau) errors [] ; shell, auto, goal, surprise errors []. Capture téléphone regardée.

## 29/12/2026 12:36 → 12:50 — correctif déploiement (trouvé en préparant la tâche 5)
- Constat : la CI (`.github/workflows/pages.yml`) lançait `node tools/build-knowledge.mjs`, qui réécrivait les modules de savoir depuis `content/knowledge/*.txt`, plus anciens que les JSON commités. Preuve, log du run 52502132831 : « OK [networking]: 28 cards », « OK [finances]: 59 », « OK [quotidien]: 28 », « OK [pensee]: 128 » (les JSON commités en ont 200), culture 275 au lieu de 606, et un `know-index.json` réduit à 6 modules (art, vin, insolite, culturesport, escalade, skirando, voile, parapente, surf, plongée absents en ligne). Le module montagne perdait aussi les numéros d'urgence par pays (`{antipoison}`, `{samu}`) au profit des numéros français.
- Vérifié avant de retirer : toutes les cartes produites par les .txt existent déjà (mêmes identifiants) dans les JSON commités : aucune carte, donc aucun progrès, ne disparaît.
- Fait : étape retirée de la CI (commentaire laissé) ; `build-knowledge.mjs` n'écrase plus un JSON existant sans `--force`.
- Exécuté : build OK, `know.py quotidien` errors [], `shell.py` errors [].

## 29/12/2026 12:36 → 12:45 — tâche 5 (apprendre puis faire)
- Fait : champ `do` sur 56 cartes concept (14 par module : networking, quotidien, pensée, finances), défis concrets faisables dans la journée, sans chiffre de santé, d'argent ou de sécurité (`tools/add-do.py`, relançable, ne touche qu'à `do`). `src/transfer.js` : choix du défi parmi les cartes de la session (pas un défi déjà pris), acceptation (`lagom-do`), question du lendemain (pas le jour même, effacée sans bruit après 3 jours), réponse Oui / Pas encore sans relance. Fin de session de savoir : encadré « À essayer d'ici demain ». Maintenant (`rhythm.jsx`) : « Ton défi · … Tu l'as fait ? ».
- Choix : l'événement `transfer` (et `transfer_offer`) va dans `lagom-events-fine`, pas dans `lagom-events`, parce que tout ce qui entre dans `lagom-events` part vers PostHog au niveau « minimum » par défaut ; règle de la session : aucun nouvel envoi. Il reste visible dans l'export des données et pour le moteur. Si Tyvan veut l'avoir dans les statistiques, il suffit de l'écrire avec `track()`.
- Exécuté : build OK ; `tools/tests/transfer.py` (nouveau) errors [] ; shell, auto, rhythm, backup, know networking, learnq errors [] ; country.mjs exit 0. Captures iPad (fin de session) et téléphone (question du lendemain) regardées.
- Reste : mesurer le taux de « Oui » par module quand il y aura des données (l'Atlas peut lire `type: 'transfer'` dans `lagom-events-fine`).

## 29/12/2026 12:46 → 12:55 — tâche 5b (la question avant la réponse)
- Fait : écran « devine d'abord » pour les nouvelles cartes « fait » de tous les savoirs (`Guess` dans `knowledge.jsx`), micro-randomisation stable 50/50 par appareil et par carte (`src/curiosity.js`), événement `curio` local avec la condition (et si la personne a deviné juste), mesure `curioRetention()` de la rétention à J7 par condition. Source citée en commentaire : Gruber, Gelman et Ranganath, Neuron 2014.
- Choix : tout dans `lagom-events-fine` (pas envoyé). Les anecdotes du fil ne sont pas des questions : non converties (à réécrire en question/réponse si Tyvan le veut). Le résultat de la mesure n'est pas encore affiché (pourrait aller dans le Labo quand il y aura assez de réponses à J7).
- Tests mis à jour : know, insolite, vin, journal, surprise, prog, level2b_ui, transfer et shell cliquent « Je ne sais pas, montre-moi » quand l'écran apparaît (le tirage dépend de l'identifiant d'appareil, différent à chaque contexte de test).
- Exécuté : build OK ; `curiosity.mjs` (nouveau, `npx vite-node`) errors [] ; `curiosity_ui.py` (nouveau) errors [] ; know quotidien, culture, insolite, networking ; shell, auto, transfer, insolite, vin, journal, surprise, prog, level2b_ui, learnq, play errors [] ; country.mjs exit 0. Captures iPad (révélation) et téléphone (question) regardées.

## 29/12/2026 12:58 → 13:00 — tâche 5c (plaisir couplé)
- Fait : `src/bundle.jsx` (création dans Moi, départ et minuteur sur Maintenant, état dans `lagom-bundles`, inclus automatiquement dans l'export des progrès). Le moteur ne propose pas encore ces couples d'office (à brancher dans `src/reveal.js` / `life.js` si utile).
- Choix : aucun envoi ; le plaisir est un texte libre, il reste dans `lagom-bundles` et n'entre dans aucun événement ; l'événement `bundle` (activité, minutes, fini) va dans `lagom-events-fine`.
- Exécuté : build OK ; `tools/tests/bundle.py` (nouveau) errors [] ; shell, auto, backup, rhythm, transfer, goal, surprise errors []. Captures téléphone (Moi, minuteur) regardées.

## 29/12/2026 13:01 → 13:05 — tâche 5d (marche d'émerveillement)
- Fait : `src/wonder.jsx` branché sous le plaisir couplé sur Maintenant. Photo réduite et gardée dans IndexedDB, jamais envoyée ; événement local `wonder` (fini, minutes, photo oui/non).
- Exécuté : build OK ; `tools/tests/wonder.py` (nouveau, horloge Playwright simulée) errors [] ; shell, auto, rhythm, bundle, transfer, backup errors []. Captures regardées.
- Reste : galerie « Tes émerveillements » dans Moi (`wonderPhotos()` est prêt) ; ajouter les photos à l'export des progrès (aujourd'hui seulement les clés localStorage) ; laisser le moteur la proposer (activité du catalogue) plutôt qu'une règle de jours fixe.

## 29/12/2026 13:34 — fin de session (correctif CI, 5, 5b, 5c, 5d)
- Suite complète lancée une fois en fin de session : 52 scripts avec errors [] (tous les .py de tools/tests sauf know.py, lancé à part sur quotidien, culture, insolite et networking, et full.py / frsess.py, obsolètes, voir l'entrée du 29/12 matin), plus atlas, catalog, curiosity, engine2/3/4, labo, lang85, level2b, streak .mjs errors [] et country.mjs exit 0.
- Déploiement : run 52516852176 « Publish Lagom » success sur e431e84 (5d, contient tout le reste) ; le log ne lance plus build-knowledge et le module networking déployé pèse 78 ko (200 cartes). Les runs « cancelled » ont été remplacés par le push suivant.
- Prochaine tâche libre : 6 « Bilan hebdomadaire partageable ».

## 29/12/2026 13:36 → 13:42 — tâche 6 (bilan hebdomadaire partageable)
- Fait : `src/weekcard.jsx` (calcul de la semaine, carte canvas 1080×1920, partage Web Share ou téléchargement PNG), branché dans Moi et le dimanche soir sur Maintenant ; `progress()` de `lindex.js` accepte une durée (7 jours pour la carte, 30 par défaut, inchangé ailleurs).
- Choix : pas d'événement `share` (tout ce qui entre dans `lagom-events` peut partir au niveau « minimum ») ; « jours actifs » à la place d'une série à 0 ; minutes = activités finies (même calcul que « au lieu de scroller » dans Moi).
- Exécuté : build OK ; `tools/tests/weekcard.py` (nouveau) errors [] ; shell, auto, lindex errors []. Captures regardées : /tmp/shots/weekcard-full.png, weekcard-now-phone, weekcard-moi-ipad.
- Reste : le moteur pourrait proposer le bilan comme activité ; sur iPhone le partage dépend de Safari (repli téléchargement testé).

## 29/12/2026 13:42 → 13:49 — tâche 7 (points Lagom + cercle d'amis sans serveur)
- Fait : `src/circle.jsx` (points plafonnés à 60 par jour, lien #ami, cercle et classement, défi partagé avec jauge entamée), branché dans `main.jsx` (lecture du lien), Maintenant (`CircleNow`), Moi (`CircleBox`) et le défi du jour (`ShareChallenge`).
- Choix : le plafond s'applique au total du jour (pas seulement aux minutes) pour qu'aucun bonus ne récompense l'excès ; pas d'événement de partage ni d'ajout d'ami (aucun nouvel envoi) ; l'ami n'est ajouté qu'après un clic ; la ligue de niveau (7b) reste à faire.
- Exécuté : build OK ; `tools/tests/circle.py` (nouveau) errors [] ; shell, auto, weekcard, duel, surprise errors []. Captures : circle-moi-phone/ipad, circle-inv-*, circle-now-*, circle-defi-phone.
- Reste : mettre les points sur la carte du bilan (6) si Tyvan le veut ; le lien ne prouve rien (un ami peut modifier ses points à la main), acceptable entre amis.

## 29/12/2026 13:49 → 13:52 — tâche 7b (ligues prêtes pour le serveur)
- Fait : `src/league.js` (logique), `src/league.jsx` (« Ma ligue » dans Moi, sans concurrent), `night/LIGUES-SERVEUR.md` (API, UE, consentement, bien-être).
- Choix : aucun appel réseau ; les données de test ne vivent que dans `tools/tests/league.mjs` ; la vue avec classement (`LeagueView`) n'apparaît que si `LEAGUE_SERVER` est défini.
- Exécuté : build OK ; `league.mjs` errors [] ; `league_ui.py` errors [] ; shell errors [].
- Reste : décision de Tyvan sur l'envoi vers un serveur (voir LIGUES-SERVEUR.md).

## 29/12/2026 13:52 → 13:56 — tâche 8 (premier lancement en 90 secondes)
- Fait : `src/firstrun.jsx` (nouvel accueil + `ProfileNudge`), ancien `Onboarding` retiré de `shell.jsx` ; `tools/tests/shell.py` suit le nouveau parcours puis règle le profil comme avant pour la suite du test.
- Choix : les 3 mots par langue sont écrits à la main (salut, merci, s'il te plaît ; « fika » en suédois) pour ne pas charger tout le contenu de la langue ; les questions de savoir viennent des JSON existants (contenu déjà vérifié) ; aucun « do » écrit pour les 3 minutes (pas de nouvel envoi), donc Moi ne les compte pas.
- Exécuté : build OK ; `firstrun.py` (nouveau) errors [] (2,1 s machine, 9 clics) ; shell, auto errors [].
- Reste : faire passer les 3 cartes de savoir dans la mémoire du module (aujourd'hui elles ne sont pas enregistrées comme vues).

## 29/12/2026 13:56 → 13:59 — tâche 10 (contenu en JSON neutre)
- Fait : `tools/export-native.mjs` + `tools/native-content-README.md` → `native/content/` (37 fichiers, 7,5 Mo, commités).
- Choix : les JSON déjà en JSON (savoirs, langues, carte des muscles) sont copiés tels quels ; le reste est regroupé par thème avec un en-tête `lagom-content-v1`. Le dossier `native/` n'entre pas dans le build web.
- Exécuté : export OK ; `native.mjs` (nouveau) errors [] ; build OK ; country.mjs exit 0 ; shell errors [].
- Reste : relancer l'export quand le contenu change (pas automatique dans la CI).

## 29/12/2026 13:59 → 14:00 — tâche 11 (cas de référence du moteur)
- Fait : `tools/engine-golden.mjs` → `native/engine-golden.json` (50 cas, 265 ko).
- Choix : les entrées contiennent le localStorage complet (profil, événements, humeur) pour que le moteur Swift puisse rejouer exactement ; fuseau Europe/Zurich (les heures locales comptent dans le moteur).
- Exécuté : génération OK ; `--check` 0 différence, exit 0.
- Reste : régénérer le fichier à chaque changement voulu du moteur (sinon `--check` signale la différence, c'est son rôle).

- Correction (14:01) : les heures des verrous 7, 7b, 8, 10 et 11 (« début HH:MM » dans les messages de commit) étaient estimées et en avance de 1 à 2 minutes ; les plages ci-dessus sont celles des commits (`git log`).

## 29/12/2026 14:01 → 14:02 — tâche 12 (paquet Swift → spécification)
- Essayé : `curl -sI https://download.swift.org/...` → 403 du proxy (hôte non autorisé) ; `apt-cache search ^swift` → seulement OpenStack Swift. Pas de compilateur, donc pas de paquet.
- Fait : `native/ENGINE-SPEC.md` (ce que `LagomEngine` doit reproduire, et comment le tester sur `native/engine-golden.json`).
- Reste : le portage lui-même (Xcode sur le Mac de Tyvan) ; pour isoler les écarts, ajouter aux références la liste des candidats après filtres.

## 29/12/2026 14:03 → 14:18 — tâche 13 (illustrations cohérentes)
- Fait : `src/icons.jsx` et remplacement des émojis dans shell.jsx, training.jsx, bedtime.jsx, feed.jsx (le `CH_ICON` de challenges.js reste dans les données, l'écran ne l'affiche plus).
- Choix : dessins originaux très simples ; une icône « étincelle » par défaut pour les activités sans motif reconnu.
- Exécuté : build OK ; `icons.py` (nouveau) errors [] ; shell, auto, train (≈ 3 min, à lancer avec un délai long), body, learn_picks, feed, bedtime errors [].
- Reste : quelques activités tombent sur l'icône par défaut (ex. « Le nœud de cabestan ») : on peut enrichir `lifeIc()` par tag.

## 29/12/2026 14:26 — fin de session (6, 7, 7b, 8, 10, 11, 12, 13)
- Suite complète lancée une fois en fin de session (14:18 → 14:26) : 47 scripts .py de tools/tests (tous sauf know.py, full.py et frsess.py) avec errors [] ; know.py sur quotidien, culture, insolite et networking errors [] ; .mjs atlas, catalog, curiosity, engine2/3/4, labo, lang85, level2b, league, native, streak (avec vite-node) errors [] ; country.mjs exit 0 ; `engine-golden.mjs --check` 0 différence.
- Note pour les prochaines sessions : `wonder.py` a besoin de `/tmp/shots/sky.jpg` (image d'essai hors dépôt) ; elle se crée avec `python3 -c "from PIL import Image; Image.new('RGB',(1600,1200),(120,170,220)).save('/tmp/shots/sky.jpg')"`. `train.py` prend environ 3 minutes.
- Prochaine tâche libre : 14 « Confidentialité et testeurs ».

## 29/12/2026 14:36 → 14:40 — tâche 14 (confidentialité et testeurs)
- Fait : `src/privacy.jsx` (écrans Confidentialité et Rejoindre les testeurs, branchés dans Moi sous « Mes données »), styles `.pv-*`, test `tools/tests/privacy.py`, brouillon `night/politique-confidentialite.md`.
- Choix : l'écran dit exactement ce que fait le code (le niveau « minimum » envoie qu'une activité « corps » a eu lieu et sa durée, jamais la zone : écrit tel quel). L'effacement complet est un geste de la personne, avec export proposé d'abord et confirmation ; il garde le choix « Rien » des statistiques pour ne pas réactiver l'envoi par défaut. Adresse de contact vide (`TODO_EMAIL`) : bouton grisé plutôt qu'un lien cassé. Aucun envoi ajouté, telemetry.js et account.js non touchés.
- Exécuté : build OK ; privacy.py errors [] (téléphone et iPad) ; shell.py errors [].
- Reste : Tyvan doit renseigner `TESTERS_EMAIL` dans `src/privacy.jsx` ; faire relire la politique ; si les images de l'Art sont copiées dans l'app, retirer la ligne Wikimedia de l'écran.

## 29/12/2026 14:40 → 14:46 — tâche 15 (le guide, Tova)
- Fait : `src/guide.js` (80 répliques), `src/guide.jsx` (dessin et bulle), branchement dans shell.jsx (Maintenant, nouveautés) et surprise.jsx (fins de séance), styles `.gd-*`, tests `guide.mjs` et `guide.py`, contrôle ajouté à `surprise.py`.
- Choix : nom court et scandinave (Tova) ; personnage original (galet + pousse, rien d'une mascotte connue). Les répliques ne citent pas de nombre de cartes (la liste varie). Pas de son, pas d'animation (tâche 18).
- Correction : la tâche 14 a duré de 14:36 à 14:40 (heures corrigées dans BACKLOG et JOURNAL ; le message du verrou disait 14:38 par erreur).
- Exécuté : build OK ; guide.mjs, guide.py, surprise.py, shell.py errors [].
- Reste : Tova pourrait aussi parler dans le « Mode coucher » et la « Première minute » (tâche 16).

## 29/12/2026 14:46 → 14:53 — tâche 16 (mode coucher et première minute)
- Fait : `src/sleepmode.jsx` (SleepEntry, SleepMode, MorningEntry, Morning), styles `.sm-*`, test `tools/tests/sleepmode.py`.
- Choix : « déverrouillage progressif » = au moins 3 jours d'usage différents dans le journal local (pas de module reveal.js existant). La lecture à voix haute utilise la langue en cours (`savedLang()`), comme le reste de l'app. Pas de chiffre de santé : la respiration est décrite comme un rythme lent, sans promesse.
- Exécuté : build OK ; sleepmode.py, shell.py, bedtime.py, feed.py errors [].
- Reste : la synthèse vocale n'est pas testable sans voix dans Chrome sans écran (le bouton est vérifié, pas le son) ; Tova pourrait dire une phrase dans ces deux écrans.

## 29/12/2026 14:53 → 14:58 — tâche 17 (missions)
- Fait : `src/missions.js` (étapes des 43 défis), `src/mission.jsx` (étapes, minuteur, photo, récompense), branchement dans le défi du jour (shell.jsx), styles `.ms-*`, test `tools/tests/mission.py`.
- Constat : après un défi relevé, `dailyChallenge()` l'exclut aussitôt (30 jours) et en montre un autre ; l'ancien message « Relevé… » ne s'affichait donc presque jamais. La récompense est gardée en mémoire et s'affiche au-dessus de la mission suivante. Pas touché à la logique de choix des défis.
- Exécuté : build OK ; mission.py, foryou.py, plan.py, goal.py, shell.py errors [].
- Reste : les défis envoyés par un ami (circle.jsx) n'ont pas encore les étapes ; les photos-souvenirs ne sont pas encore dans l'export (comme les photos de la marche d'émerveillement, IndexedDB).

## 29/12/2026 14:58 → 15:02 — tâche 18 (sensations de réussite)
- Fait : `src/celebrate.jsx`, branché dans surprise.jsx (fin de toute activité) et goal.jsx (palier de la semaine), réglage `SoundsBox` dans Moi → Mon profil, styles `.ch-*`, test `tools/tests/celebrate.py`.
- Choix : sons coupés par défaut (la consigne dit « coupés si le téléphone est en silencieux quand c'est détectable » ; sur le web ça ne l'est pas, donc on ne sonne pas sans accord). Pas de fichier audio : notes synthétisées, rien à télécharger.
- Exécuté : build OK ; celebrate.py, goal.py, surprise.py, shell.py errors [].
- Reste : les fins d'activités du catalogue (minuteur « J'ai fini » sur Maintenant) n'ont pas l'écran de fin commun, donc pas d'animation ; à brancher si on veut.

## 29/12/2026 15:25 — fin de session de jour (14, 15, 16, 17, 18)
- Suite complète lancée une fois en fin de session (15:03 → 15:24) : 52 scripts .py de tools/tests (tous sauf know.py, full.py et frsess.py, dont les nouveaux privacy, guide, sleepmode, mission, celebrate) avec errors [] ; know.py sur quotidien, culture, insolite et networking errors [] ; 13 .mjs (dont guide.mjs, nouveau) errors [] ; country.mjs exit 0 ; `engine-golden.mjs --check` exit 0.
- Déploiement : run GitHub Actions 52536705766 (commit a52afcb, tâche 18) : build success, deploy success. Le site n'est pas joignable depuis la machine de la session (proxy), donc pas de capture du site en ligne.
- Note : l'outil add_repo n'existait pas dans cette session ; le dépôt était déjà cloné et accessible.
- Pas commencé la tâche 19 (parcours avec destination) : trop gros pour les 20 minutes restantes. Prochaine tâche libre : 19.

## 29/12/2026 15:36 → 15:43 — tâche 19 (parcours avec destination)
- Dépôt déjà cloné dans le dossier de travail (l'outil add_repo n'existait pas dans cette session) ; `origin/main` avait été réécrit (forced update) : la branche locale a été remise exactement sur `origin/main` (0 commit d'écart vérifié) avant de commencer.
- Fait : `src/parcours.js` + `src/parcours.jsx`, branchés dans Apprendre (`src/shell.jsx`) et Corps (`src/training.jsx`, onglet Carte du corps), moteur dans `src/life.js`, styles `.pc-*`, `parcours` ajouté à la liste « Tes progrès » de la page Confidentialité (la sauvegarde exporte déjà toutes les clés `lagom*`).
- Parcours : « Tenir une conversation simple en suédois » (500 mots + 3 histoires), « Lire une histoire en russe », « 10 pompes propres » (meilleure série notée dans une séance), « Épaule stable » (12 séances épaule ou réveil des épaules), « Prêt pour la haute montagne » (toutes les cartes Alpinisme + 10 séances, avec « Ne remplace pas une formation avec un guide »). Aucun chiffre de santé : seulement des répétitions et des séances notées par la personne.
- Choix : aucun événement « parcours » dans lagom-events (pour ne rien ajouter à ce qui peut partir dans les statistiques) ; sans parcours suivi, le moteur est strictement inchangé (cas de référence identiques).
- Exécuté : build OK ; parcours.py (nouveau, iPad + téléphone) errors [] ; parcours.mjs (nouveau, `npx vite-node`) errors [] ; engine-golden.mjs --check 0 différence ; shell, learn_picks, learn_uni, privacy, body, backup errors []. Captures regardées : cartes étirées à la hauteur de la voisine sur iPad → corrigé (align-items: start).
- Reste : pas d'animation de fin quand une ligne d'arrivée est franchie (le texte « Ligne d'arrivée franchie » s'affiche) ; les parcours ne sont pas encore montrés sur Maintenant.

## 29/12/2026 15:54 — fin de session de jour (19) : backlog entièrement fait
- Suite complète lancée une fois en fin de session (15:44 → 15:54) : 53 scripts .py de tools/tests (tous sauf know.py, full.py, frsess.py, dont parcours.py) errors [] — wonder.py a d'abord échoué faute de la photo de test `/tmp/shots/sky.jpg` (fichier hors dépôt, absent de cette machine) : photo générée, relancé, errors [] ; know.py quotidien, culture, insolite, networking errors [] ; .mjs errors [] (curiosity, streak et parcours via `npx vite-node`, comme indiqué dans leur en-tête) ; country.mjs exit 0 ; engine-golden.mjs --check 0 différence.
- Plus aucune tâche `[ ]` dans night/BACKLOG.md : rien de nouveau créé, conformément à la consigne. Les sessions suivantes n'ont rien à prendre tant que Tyvan n'a pas ajouté de tâches.
- Constaté pendant les tests (déjà connu) : quelques tentatives de connexion vers eu.i.posthog.com, refusées par le bac à sable ; pas touché à telemetry.js.

## 29/12/2026 16:38 → 16:44 — tâche 20 (images de l'Art dans la page publique)
- Contexte : backlog vide au démarrage (16:35). L'outil add_repo n'existait pas dans cette session ; dépôt déjà cloné, `origin/main` à nouveau réécrit (forced update, pas par cette session) : branche locale remise sur `origin/main` (bb3bff9), 0 commit d'écart, avant de commencer. Tâche 20 créée à partir de la réponse de Tyvan sur les images de l'Art (QUESTIONS.md).
- Essayé : télécharger une image depuis upload.wikimedia.org → 403 du proxy. Repli prévu par Tyvan appliqué : la page publique `public/confidentialite.html` parle maintenant de Wikimedia (l'écran Confidentialité de l'app et le brouillon de politique le disaient déjà). Ajout aussi de « Ton humeur » dans « Ce qui ne part jamais ».
- Exécuté : build OK ; page ouverte dans Chrome sans écran (390×844 et 1180×820), textes présents, aucune erreur ; capture téléphone regardée ; shell.py, privacy.py errors [].
- Reste : copier les images dans `public/art/` depuis une machine qui a accès à Wikimedia (vérifier la licence de chaque image), puis retirer la mention.

## 29/12/2026 17:01 — fin de session de jour (20) : vérification globale
- `npm ci` (une fois, au démarrage, exit 0) ; `npx vite build` OK.
- Suite complète lancée une fois en fin de session (16:45 → 17:00) : 53 scripts .py de tools/tests (tous sauf know.py, full.py, frsess.py) errors [] ; know.py quotidien, culture, insolite, networking errors [] ; 14 .mjs errors [] (streak.mjs relancé avec `npx vite-node` : lancé avec `node`, il échoue sur l'import JSON, c'est attendu) ; country.mjs exit 0 ; `engine-golden.mjs --check` 50 cas, 0 différence. Photo de test `/tmp/shots/sky.jpg` générée avant (wonder.py).
- Déploiement : run GitHub Actions 52554472611 « Publish Lagom » success sur 8806501 (tâche 20) ; le run du verrou (52554144178) « cancelled », remplacé par le push suivant. Site en ligne non ouvert (pas joignable d'ici).
- Constaté (déjà connu) : connexions refusées par le bac à sable vers eu.i.posthog.com et commons.wikimedia.org pendant les tests ; pas touché à telemetry.js ni account.js.
- Note : l'horloge de la machine de session avance de façon irrégulière ; les heures ci-dessus sont celles de `date`.
- Plus aucune tâche `[ ]` dans night/BACKLOG.md.

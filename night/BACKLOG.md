# Backlog de nuit — Lagom (28 → 29 décembre 2026)

Ordre = priorité. Chaque tâche est faisable dans l'app web actuelle (le passage en app iPhone native demande Xcode et le compte Apple de Tyvan : pas cette nuit). Les tâches 10 à 12 préparent l'app native.

Légende : `[ ]` à faire · `[~] (début HH:MM)` en cours · `[x]` fait

## Fidélité et attraction (basées sur les études, voir la stratégie data)

- [ ] **1. Journal d'événements v1 + « Mes données »** — Remplacer/compléter `track()` par le schéma v1 : `{v:1, device (aléatoire), t, type: urge|shown|choice|result|transfer|feeling|session_end, ctx:{part,place,energy,free_min}, act:{id,dom,rank,reason}, out:{choice,done,min,score}, feeling}`. Garder la compatibilité avec `lagom-events`. Jamais de zone du corps dans ces événements. Dans Moi : section « Mes données » (nombre d'événements, voir les 20 derniers, exporter en JSON, tout effacer avec confirmation). Ajouter le « ressenti » : une fois par jour, après une activité finie, « Content d'avoir fait ça ? » de 1 à 5 en un geste.
- [ ] **2. Surprise après l'effort + fin en beauté** — Après chaque activité finie (série de langue, session de savoir, séance de corps), un écran de fin commun : réussite, minutes reprises sur le scroll, et une récompense imprévue tirée au hasard (un « Le savais-tu ? » de `src/anecdotes.js` ou `src/langfacts.js`, une découverte, ou un mot rare). Jamais avant l'action, jamais en fil.
- [ ] **3. Progrès offert + objectif proche** — Sur Maintenant, une jauge de la semaine déjà entamée le jour 1 par les réponses du profil et la première activité (Nunes et Drèze 2006). Toujours un objectif à moins de 10 actions affiché (« Plus que 6 mots pour lire ta première histoire », « 2 séances avant ton bilan épaule »), calculé à partir des vraies données.
- [ ] **4. Nouveau départ, série bienveillante, arrêt proposé** — Le lundi, le 1er du mois et l'anniversaire (demander la date en option dans le profil) : message « nouvelle semaine, nouvelle série » (Dai, Milkman et Riis 2014). Série : un jour de grâce automatique par semaine, la série se met en pause au lieu de tomber à zéro. Après 30 minutes cumulées dans la journée, Lagom propose lui-même de s'arrêter et montre ce qui a été gagné.
- [ ] **5. Boucle apprendre puis faire** — Ajouter un champ `do` (micro-défi réel) à au moins 40 cartes `concept` des modules networking, quotidien, pensée et finances. Après une session de savoir, proposer le défi lié ; le lendemain, sur Maintenant, demander « Tu l'as fait ? » (événement `transfer`). Défis précis, faisables en un jour, vérifiables.
- [ ] **6. Bilan hebdomadaire partageable** — Dans Moi et le dimanche soir sur Maintenant : une carte verticale 1080×1920 dessinée en canvas (minutes reprises, activités, mots appris, séances, série), style Lagom, téléchargeable et partageable avec la Web Share API (repli : téléchargement PNG). Aucune donnée de corps sur la carte.
- [ ] **7. Défi à deux sans serveur** — Bouton « Défier un ami » sur le défi du jour : lien `https://pxzxt.github.io/lagom/#d=<id-du-défi>&from=<prénom>`. À l'ouverture, Lagom affiche le défi reçu (« Tyvan te défie : … »), avec une jauge déjà entamée pour l'invité. Rien n'est envoyé nulle part.
- [ ] **8. Premier lancement en 90 secondes** — Refaire l'onboarding : prénom, une question (« Qu'est-ce qui te ferait plaisir d'apprendre ? »), une mini-série de 3 minutes, puis l'écran « Tu viens de reprendre 3 minutes ». Le reste du profil (lever/coucher, objectifs, matériel, zones) passe dans les questions au fil des jours ou dans Moi. Chronométrer avec Playwright : moins de 90 s de clics simulés.

## Préparer l'app iPhone native

- [ ] **9. Export / import complet des progrès** — Dans Moi : « Exporter toutes mes données » (toutes les langues, savoirs, profil, agenda, événements) en un fichier JSON versionné, et l'import correspondant. Servira à migrer vers l'app native. Tester l'aller-retour.
- [ ] **10. Contenu en JSON neutre** — Script `tools/export-native.mjs` qui écrit `native/content/` : grammaires (`src/grammar*.js`), corps (`src/training-data.js`, `src/musclemap.json`), défis, découvertes, faits (`anecdotes.js`, `langfacts.js`), pays, savoirs et langues. Un fichier `native/content/README.md` décrit chaque schéma.
- [ ] **11. Cas de référence du moteur** — Script qui exécute `suggest()`, `dailyChallenge()` et `dailyDiscovery()` de `src/life.js` sur 50 situations variées (heure, lieu, énergie, temps libre, profil, historique) et écrit `native/engine-golden.json` (entrées + sorties). Sert à vérifier le futur moteur Swift.
- [ ] **12. Paquet Swift `LagomEngine`** — Si un compilateur Swift s'installe sur la machine (essayer, sinon écrire `native/ENGINE-SPEC.md` à la place) : paquet Swift qui porte `suggest()` et FSRS, avec des tests qui comparent ses sorties à `native/engine-golden.json`.

## Finition

- [ ] **13. Illustrations cohérentes** — Remplacer les émojis des cartes, tuiles et programmes par un jeu d'icônes SVG au trait, même épaisseur, couleurs Lagom (fichier `src/icons.jsx`). Vérifier sur captures iPad et téléphone.
- [ ] **14. Confidentialité et testeurs** — Écran « Confidentialité » dans Moi (ce qui est stocké, où, comment tout effacer, en langage simple) + brouillon `night/politique-confidentialite.md` à faire relire par un juriste. Un écran « Rejoindre les testeurs » qui explique l'essai à venir de l'app iPhone (sans collecte : un lien mailto vers une adresse que Tyvan renseignera — mettre un emplacement `TODO_EMAIL`).

## Questions pour Tyvan

Voir `night/QUESTIONS.md`.

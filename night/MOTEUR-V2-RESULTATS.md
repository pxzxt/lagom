# Moteur v2 : résultats de la simulation (tâche 1b, 29.12.2026)

Commande : `node tools/sim/simulate.mjs 200 30 --write` (résultat brut : `tools/sim/last-result.json`).
Les deux moteurs sont **le vrai code** : `suggest()` de `src/life.js` compilé pour Node (rolldown), avec un faux localStorage et une horloge simulée. La v1 tourne avec `profile.engine` vide, la v2 avec `profile.engine = 'v2'`.

## Utilisateurs simulés

200 personnes, 30 jours, 3 à 8 ouvertures par jour (30 % groupées sur un moment préféré caché). Chaque personne a des préférences cachées : affinité par domaine, par activité, par domaine × moment, par humeur × domaine, une sensibilité partielle aux idées reçues sur l'humeur (stressé → s'apaiser, etc.), et une lassitude d'écran après 30 minutes. Ses objectifs du profil suivent ses vraies affinités (les deux plus fortes). Elle regarde les 3 cartes (attention 1 / 0,85 / 0,7) et en accepte une avec la probabilité `sigmoïde(utilité − 2,5)` ; elle finit dans 85 % des cas ; elle donne un ressenti bruité de 1 à 5 (enregistré 6 fois sur 10). Seuil 2,5 : un premier essai à 1,5 donnait 72 % d'acceptation pour la v1, irréaliste pour une app qu'on ouvre souvent sans rien faire.

Limites : l'avancement réel des langues et des savoirs n'est pas simulé (pas de révisions dues qui s'accumulent) ; les préférences cachées sont un modèle, pas des personnes.

## Résultats (200 utilisateurs × 30 jours, réglages retenus)

| | v1 | v2 | critère |
| --- | --- | --- | --- |
| Acceptation | 52,8 % | 64,1 % | **+21,4 %** (≥ +20 % : oui) |
| Acceptation, 7 derniers jours | 53,3 % | 66,9 % | (la v2 apprend) |
| Ressenti moyen | 4,17 | 4,24 | ≥ v1 : oui |
| Domaines différents essayés | 3,27 | 3,21 | ≥ v1 : **non** |
| Activités différentes faites | 15,4 | 12,8 | |
| Regret (écart avec la meilleure activité possible) | 0,164 | 0,060 | divisé par 2,7 |

**Décision : la v2 n'est pas activée par défaut**, parce que le troisième critère (au moins autant de domaines essayés) n'est pas rempli, de peu. `ENGINE_DEFAULT` reste `'v1'`. La v2 est branchée et utilisable dans Moi → Mon profil → « Les propositions » → « Qui apprend de toi (en essai) ».

## Ce qui a été essayé (recherche sur grille, 30 utilisateurs, même graine)

1. Spécification telle quelle (α 4, répétition 0,8, remplissage 0,3, w_humeur 0,8) : +11,5 %, domaines 2,97 contre 3,4.
2. Place 2 obligatoirement dans un autre domaine + Thompson sur Beta(1 + faits, 1 + montrés non choisis) quand tout a été vu 3 fois : +13,6 %, domaines 3,2.
3. Grille α ∈ {2, 4} × répétition ∈ {0,2 ; 0,8} × remplissage ∈ {0 ; 0,3} × w_humeur ∈ {0,8 ; 1,6} : meilleur α 4, répétition 0,2, remplissage 0, w_humeur 1,6 : +19,4 %, domaines 3,07.
4. Bonus d'exploration pour un domaine pas pratiqué depuis 7 jours (×1,6 / ×2,5 / ×4) : +18,5 % / +17,3 % / +16,7 %, domaines 3,17 / 3,23 / 3,27. Retenu ×2,5.
5. Place 3 forcée dans un troisième domaine (`TUNE.thirdDom`) : domaines 3,37 contre 3,4 mais gain réduit à +15–16 %. Non retenu (réglage laissé à 0).

Le compromis est net : plus la v2 diversifie, moins elle fait accepter. À trancher par Tyvan (voir `night/QUESTIONS.md`).

## Spécification : ce qui est fait, ce qui reste

Fait (dans `src/engine2/index.js`, testé par `tools/tests/engine2.mjs`) : lissage hiérarchique activité → domaine → global (α 4) ; oubli de demi-vie 21 jours ; P(faire) par moment, lieu, énergie et humeur (rapports plafonnés entre 0,5 et 2) ; P(finir) ; P(content | humeur) qui remplace progressivement l'a priori par humeur ; P(transfert) ; valeur (objectif, révisions dues, transfert, séance commencée, humeur) ; score de la section 5 ; 3 places (meilleure, autre domaine, exploration de Thompson) ; au plus une vraie nouveauté par jour avec la carte « Nouveau pour toi » ; au moins une proposition hors écran ; après 30 minutes dans la journée, seulement hors écran ou clôture ; raisons affichées ; « Ce que Lagom a compris de toi » dans Moi ; humeur en un geste dans le réglage rapide.

L'humeur n'est **jamais** écrite dans `lagom-events` : elle a sa propre clé locale `lagom-mood`, reliée aux événements sur l'appareil au moment du calcul (§9).

Reste : ligne « Pour toi en ce moment » en haut d'Apprendre et de Corps ; `w_séance` ne lit pas encore les séances planifiées dans Journée (seulement les activités commencées) ; le champ `do`/transfert n'existera qu'avec la tâche 5.

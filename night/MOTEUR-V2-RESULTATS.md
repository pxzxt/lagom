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

# Niveau supérieur (tâche 1b2, 29.12.2026) : v3 = v2 + `src/engine2/level2.js`

Commande : `node tools/sim/simulate.mjs 200 30 --v3 --write` (brut : `tools/sim/last-result-v3.json`). Même simulation, avec en plus **deux pics d'envie à heures fixes cachés** par personne (35 % des ouvertures, envie un peu plus forte) et une **lassitude cachée** par domaine dans la journée.

| | v2 | v3 | critère |
| --- | --- | --- | --- |
| Acceptation aux pics | 67,68 % | 67,93 % | > v2 : oui (+0,24 pt) |
| Ressenti, 7 derniers jours | 4,209 | 4,212 | ≥ v2 : oui |
| Acceptation globale | 63,72 % | 63,85 % | |
| Domaines différents | 3,21 | 3,25 | |
| Regret | 0,0640 | 0,0640 | |

**Lecture honnête :** la v3 bat la v2 sur les deux critères, mais de très peu, probablement dans le bruit de la simulation. Elle n'est donc pas imposée : elle est disponible en essai (Moi → Mon profil → « Qui apprend aussi tes habitudes »), et la v1 reste par défaut. Les pics ne changent pas le classement : dans la spécification, ils servent au rappel unique, que la simulation ne modélise pas encore.

Grille (60 utilisateurs) sur satiété ∈ {1, 2} × long terme ∈ {0,5 ; 1,2} × enchaînements ∈ {0,6 ; 1,5} : les 8 réglages donnent +0,3 à +0,8 point aux pics ; retenu satiété 1, long terme 1,2, enchaînements 0,6. Un premier passage à 200 avec long terme 0,5 donnait v3 = v2 aux pics (67,66 % contre 67,68 %), donc v3 non validée avec ce réglage.

Fait dans `level2.js` (testé par `tools/tests/engine3.mjs`) : modèle horaire des ouvertures (noyau gaussien d'une heure, oubli), 2 pics et heure du rappel 10 minutes avant ; tirage de micro-randomisation à 10 % et effet estimé avec un intervalle à 95 % ; règle des 85 % (`difficulty()`) ; enchaînements appris ; valeur à long terme (« revenir le lendemain avec plaisir ») ; démarrage à froid par 8 profils types, remplacé après 10 événements ; satiété apprise sur le ressenti.

Pas encore branché : le rappel unique (export au calendrier à l'heure de `cravingPeaks().reminder`) ; la micro-randomisation dans Maintenant (tirer la variante, la noter dans l'événement, ajuster les poids) ; la règle des 85 % dans les séances de langue et de savoir.

# Bandit contextuel bayésien (tâche 1b3, 29.12.2026) : v4 = v3 + `src/engine2/bandit.js`

Méthode (night/MOTEUR-V2.md §11, comme HeartSteps V2 : Liao et al. 2020, Tomkins et al. 2021) : pour chaque domaine, régression linéaire bayésienne gaussienne de la récompense `0,5 × fait + 0,3 × fini + 0,2 × (ressenti − 3)/2 + 0,3 × retour le lendemain`, sur 16 caractéristiques du contexte (heure en sin/cos, week-end, lieu, énergie, humeur, temps libre en log, minutes du jour, heures depuis ce domaine, jours d'usage) ; a priori donné par le profil type (§10.6) ; oubli 0,98 par jour ; à chaque décision, un tirage de Thompson θ̃ par domaine, et le score interne (v3) de chaque activité est multiplié par `exp(κ · (θ̃ᵀf − moyenne))`. Tout est calculé sur l'appareil. Pas encore : la série en cours dans les caractéristiques, la mise en commun entre utilisateurs (« IntelligentPooling », demande un serveur et un accord).

Testé contre un cas calculé à la main (`node tools/tests/engine4.mjs` : moyenne a posteriori [0,8 ; 0,6], covariance des tirages [[0,4 ; −0,2], [−0,2 ; 0,6]], résolution 16 × 16, récompense 1,3 sur un cas complet, apprentissage « sport le matin au bureau / langue le soir »). Contrôle de branchement : avec κ = 0, la v4 donne exactement les chiffres de la v3 (40 utilisateurs : 63,80 % et 3,3 domaines).

Simulation : `node tools/sim/simulate.mjs 400 30 --v4 --write` (brut : `tools/sim/last-result-v4.json`). Dans ce mode, les propositions montrées portent leur contexte (lieu, énergie, temps libre, humeur), comme dans l'app ; les trois moteurs tournent sur les mêmes utilisateurs, donc les chiffres v2/v3 diffèrent un peu des tableaux plus haut.

| 400 utilisateurs × 30 jours | v2 | v3 | v4 |
| --- | --- | --- | --- |
| Acceptation | 63,75 % | 63,92 % | **64,05 %** |
| Acceptation, 7 derniers jours | 66,42 % | 66,47 % | **66,64 %** |
| Ressenti moyen | **4,199** | 4,195 | 4,189 |
| Ressenti, 7 derniers jours | **4,221** | 4,208 | 4,209 |
| Acceptation aux pics | 67,35 % | **67,94 %** | 67,80 % |
| Domaines différents | 3,29 | 3,31 | **3,32** |
| Regret | 0,0632 | 0,0627 | **0,0622** |

Grille (40 puis 200 utilisateurs) : κ ∈ {0 ; 0,5 ; 1 ; 1,5 ; 2 ; 3}, exploration ∈ {0,3 ; 0,5 ; 0,7 ; 1}, σ² ∈ {0,25 ; 0,5}, oubli ∈ {0,98 ; 0,99}. κ 3 et exploration 1 (premier essai, 40 utilisateurs) : acceptation 62,8 % contre 63,8 % pour la v3, trop d'exploration. Retenu κ 0,5 et exploration 0,3 (200 utilisateurs : 64,13 %), puis revalidé sur 400 utilisateurs (dont 200 jamais vus pendant la grille) : tableau ci-dessus.

**Lecture honnête :** aucun des trois moteurs ne gagne partout, et les écarts (0,1 à 0,6 point) sont de l'ordre du bruit de la simulation. Le bandit fait accepter un peu plus, essayer un peu plus de domaines et a le plus petit regret, mais le ressenti est légèrement plus bas. Raison probable : la v2 apprend déjà par domaine le moment, le lieu, l'énergie et l'humeur (lissage hiérarchique) ; le bandit apprend en grande partie la même chose, sous une autre forme. Son intérêt réel viendra avec la micro-randomisation (mesurer l'effet causal d'une proposition) et la mise en commun des lois a priori entre utilisateurs, qui demande un serveur. **Décision :** rien n'est imposé ; la v1 reste par défaut (question ouverte à Tyvan) ; la v4 est disponible en essai dans Moi → Mon profil → « Qui teste ce qui marche pour toi (en essai) ».

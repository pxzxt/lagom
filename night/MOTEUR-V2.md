# Moteur de propositions v2 — spécification

Le moteur actuel (`suggest()` dans `src/life.js`) additionne des bonus fixés à la main. Il marche, mais il n'apprend presque rien, ne sait pas explorer, ignore l'humeur et ne mesure jamais si une proposition a fait du bien. La v2 garde ses filtres de sécurité et remplace le reste par un moteur qui apprend, explore et se vérifie sur simulation avant d'être branché.

Tout tourne sur l'appareil, sans serveur. Code dans `src/engine2/` (fonctions pures, testables sous Node), branché dans `suggest()` derrière un réglage (`profile.engine = 'v2'`, activé par défaut seulement si la simulation de l'étape 8 est meilleure).

## 1. Contexte

`ctx = { t, dow, part (matin|midi|aprem|soir|nuit), free_min, place, energy (1-3), mood (calme|stresse|joyeux|ennuye|triste|motive|null), minutes_today, last_activity {id, dom, t}, goals, parcours actifs, zones, matériel, langues }`

## 2. Candidats (filtres durs, inchangés)

Durée ≤ temps libre ; lieu compatible ; énergie demandée ≤ énergie ; zones sensibles exclues ; matériel disponible ; pas déjà fait aujourd'hui ; pas refusé « pas pour moi » ; après 30 minutes dans la journée, seulement des activités hors écran ou de clôture.

## 3. Ce que le moteur apprend (événements de la tâche 1 + `lagom-events` existants)

Chaque statistique est **hiérarchique** : on estime au niveau activité, en se rapprochant du niveau domaine puis du niveau global quand il y a peu de données (lissage bayésien) :

`p_activité = (succès + α · p_domaine) / (essais + α)` avec α = 4 ; `p_domaine` lissé de même vers `p_global`.

Toutes les comptes sont **pondérés par l'ancienneté** : poids `0.5^(âge_jours / 21)` (les goûts évoluent ; demi-vie 21 jours).

| Quantité | Événements | Découpage par contexte |
| --- | --- | --- |
| `P(faire)` | `shown` → `choice` = do | moment × lieu × énergie × humeur (chaque facteur estimé séparément puis combiné en multipliant les rapports à la moyenne, plafonnés entre 0.5 et 2) |
| `P(finir)` | `result.done` | aucun |
| `P(content)` | `feeling` (1-5 → 0-1), prior 0.7 | humeur : on apprend **ce qui fait du bien quand tu es stressé, triste, ennuyé** |
| `P(retenu)` | FSRS (rétention prévue des cartes de l'activité) | aucun |
| `P(transfert)` | `transfer.done` | aucun |

## 4. Valeur d'une activité

`V = w_but · (activité sert un objectif ou un parcours actif) + w_dû · urgence FSRS (cartes en retard, normalisée) + w_transfert · P(transfert) + w_séance · (séance du jour prévue) + w_humeur · prior_humeur(activité)`

`prior_humeur` : table de départ (stressé → respirer, s'étirer, marcher, routine soir ; triste → appeler quelqu'un, sortir, rien d'exigeant ; ennuyé → nouveauté, défi, découverte ; motivé → séance, nouveaux mots, mission ; calme → apprentissage profond, lecture ; joyeux → social, créatif), **remplacée progressivement** par `P(content | humeur)` appris.

Poids de départ : `w_but 1.0, w_dû 1.2, w_transfert 0.6, w_séance 1.0, w_humeur 0.8`.

## 5. Score

`score = P(faire|ctx) × P(finir) × V × (0.5 + P(content|humeur)) − 0.6 × fatigue − 0.8 × répétition`

- `fatigue` = minutes déjà faites aujourd'hui / 60 si l'activité est à l'écran.
- `répétition` = somme sur les activités du même domaine faites dans les 3 dernières heures de `exp(−Δh / 1.5)`.
- Ajustement à la durée : bonus `0.3 × min(1, durée / temps_libre)` (bien remplir le temps libre sans le dépasser).

## 6. Sélection des 3 propositions

1. **Place 1 — la meilleure** : plus haut score.
2. **Place 2 — la meilleure d'un autre domaine** (diversité : pénalité de similarité de 50 % pour même domaine, 25 % pour même tag).
3. **Place 3 — l'exploration** : tirage de Thompson parmi les activités peu essayées (moins de 3 propositions) compatibles avec le contexte : on tire `θ ~ Beta(1 + faits, 1 + passés)` × `prior_humeur` × similarité avec ce qui a été adopté (tags communs), et on prend le plus grand. Au plus **une** vraie nouveauté (jamais montrée) **mise en avant par jour** avec la carte « Nouveau pour toi » ; les autres jours, la place 3 explore parmi les activités déjà vues mais peu essayées.
4. Au moins une proposition hors écran quand il en existe une compatible.

## 7. Explication

Chaque proposition affiche la raison du plus gros facteur de son score : « 8 mots à revoir », « ça t'a fait du bien la dernière fois que tu étais stressé », « tu le fais souvent le soir », « nouveau pour toi : proche de ce que tu aimes ». Dans Moi, « Ce que Lagom a compris de toi » liste les 3 activités au meilleur `P(faire)`, les moments où tu es le plus actif, et ce qui te fait du bien selon l'humeur.

## 8. Vérification avant de brancher (obligatoire)

Écrire `tools/sim/simulate.mjs` : 200 utilisateurs synthétiques, chacun avec des préférences cachées (affinités par domaine et par moment, sensibilité à l'humeur, fatigue), simulés sur 30 jours (3 à 8 ouvertures par jour, contextes tirés au hasard). L'utilisateur accepte une proposition avec la probabilité de ses préférences cachées et donne un ressenti bruité.

Comparer **v1** (`suggest()` actuel) et **v2** sur : taux d'acceptation, ressenti moyen, nombre de domaines différents essayés, regret (écart avec la meilleure activité possible selon les préférences cachées). **Brancher la v2 par défaut seulement si** : acceptation ≥ v1 + 20 % (relatif), ressenti ≥ v1, au moins autant de domaines essayés. Écrire les résultats dans `night/MOTEUR-V2-RESULTATS.md`. Sinon, ajuster les poids (recherche simple sur grille), relancer, et noter ce qui a été essayé.

## 9. Garde-fous

Les filtres de l'étape 2 sont absolus. L'humeur et les données de corps ne quittent jamais l'appareil et ne sont jamais agrégées. Le moteur ne cherche jamais à augmenter le temps passé dans l'app : il n'optimise que l'acceptation, la complétion, le ressenti et le bénéfice.

## 10. Niveau supérieur (tâche 1b2, après que la v2 a battu la v1 en simulation)

Lagom devient une **intervention adaptative « juste à temps »** (cadre JITAI de la recherche en santé mobile : moments de décision, variables de contexte, options, règles de décision, résultat immédiat et résultat à long terme).

1. **Prédire le moment de l'envie.** Modèle horaire sur l'appareil : comptes d'ouvertures et d'envies par heure × jour de semaine, lissés (noyau gaussien de 1 h) et oubliés progressivement. On connaît ainsi les 2 pics de vulnérabilité de la journée. Le seul rappel du jour (option, exporté au calendrier tant que l'app n'est pas native) est placé 10 minutes avant le pic, avec la proposition déjà prête.
2. **Micro-randomisation sur soi.** À 10 % des moments de décision, le moteur tire au hasard entre deux variantes (ex. : raison affichée ou non, activité courte ou longue, nouveauté ou habitude) et mesure l'effet réel sur « fait » et « content ». Les effets estimés (différence de moyennes pondérée, avec intervalle) ajustent les poids du score pour cette personne. C'est la méthode des essais micro-randomisés (HeartSteps) appliquée en continu, localement.
3. **Règle des 85 %.** Pour les langues et les savoirs, viser environ 85 % de réussite récente : au-dessus de 92 % sur les 20 derniers exercices, passer à des formats plus difficiles (rappel écrit, phrase à construire, moins d'indices) ; sous 75 %, revenir à des choix multiples et des indices. Pour le corps, ajuster volume et difficulté selon l'effort ressenti déclaré.
4. **Enchaînements.** Modèle de transition `P(domaine suivant | dernier domaine, écart en minutes)` : si après la salle tu lis souvent, Lagom propose la lecture juste après. Les enchaînements adoptés deviennent des routines proposées en un geste.
5. **Valeur à long terme.** Ajouter au score un terme « fait revenir avec plaisir » : pour chaque type d'activité, la probabilité de revenir le lendemain avec un ressenti ≥ 4 après l'avoir faite. Le moteur préfère ce qui construit l'habitude, pas ce qui plaît une seule fois.
6. **Démarrage à froid.** 8 profils types (définis à partir des réponses du profil : objectifs, âge, situation, rythme, humeur fréquente) donnent les valeurs de départ des probabilités, remplacées par les données réelles dès 10 événements.
7. **Satiété.** Chaque domaine a une courbe de lassitude dans la journée (rendement décroissant après 2 activités du même domaine), apprise sur le ressenti.

Validation : la même simulation que l'étape 8, avec en plus des envies à heures fixes cachées et une lassitude cachée ; le niveau supérieur doit battre la v2 sur l'acceptation au moment des pics et sur le ressenti à 30 jours.

## 11. État de l'art (tâche 1b3) : bandit contextuel bayésien

Le moteur des meilleures applications de santé mobile publiées (HeartSteps V2) choisit ses actions par **échantillonnage de Thompson contextuel linéaire**, fondé sur une **régression linéaire bayésienne gaussienne** de la récompense, initialisée avec une loi a priori tirée de données pilotes, et déployé séparément pour chaque utilisateur (Liao et al., 2020 ; Tomkins et al., 2021).

Pour Lagom :

- **Actions** : les domaines (langue, savoir, corps, calme, social, créatif, découverte, organisation) puis l'activité au sein du domaine (score de la section 5).
- **Caractéristiques du contexte `f(s)`** : moment (encodage cyclique sin/cos de l'heure), jour de semaine/week-end, lieu (one-hot), énergie, humeur (one-hot), temps libre (log), minutes déjà faites aujourd'hui, heures depuis la dernière activité de ce domaine, série en cours, nombre de jours d'usage.
- **Récompense** : `0.5 × fait + 0.3 × fini + 0.2 × (ressenti − 3)/2`, plus `0.3 ×` retour le lendemain (attribué avec un décalage).
- **Modèle** : pour chaque domaine `d`, `r ~ N(θ_dᵀ f(s), σ²)`, a priori `θ_d ~ N(μ₀, Σ₀)` donné par le profil type de la section 10.6 ; mise à jour exacte (formules de la régression bayésienne) à chaque récompense ; à chaque décision, tirer `θ̃_d` et choisir selon `θ̃_dᵀ f(s)` × score interne de l'activité.
- **Oubli** : facteur d'oubli 0,98 par jour sur la précision (les goûts évoluent).
- **Plus tard, avec serveur et accord** : mise en commun des lois a priori entre utilisateurs (« IntelligentPooling »), seulement des paramètres agrégés, jamais d'événements.

Implémentation en JavaScript pur (matrices 16×16 au plus), testée contre un cas calculé à la main, puis comparée en simulation à la v2 et au niveau supérieur. On garde le meilleur.

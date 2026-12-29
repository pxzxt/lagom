# Spécification du moteur Lagom pour le portage Swift (`LagomEngine`)

Tâche 12, 29.12.2026. Aucun compilateur Swift n'a pu être installé sur la machine de travail (download.swift.org est bloqué par le réseau, et le paquet `swift` d'Ubuntu est OpenStack Swift, pas le langage). Ce document remplace donc le paquet : il décrit ce que `LagomEngine` doit faire pour donner **exactement** les mêmes sorties que le web, vérifiables sur `native/engine-golden.json` (tâche 11).

Sources de vérité, dans l'ordre : le code (`src/life.js`, `src/engine2/index.js`, `src/engine2/level2.js`, `src/engine2/bandit.js`, `src/engine.js`), puis `night/MOTEUR-V2.md`. En cas de doute, le code gagne.

## 1. Ce que le paquet expose

```swift
public struct Context { let now: Date; let hour: Int; let place: String; let energy: Int; let avail: Int; let mood: String?; let exclude: [String]; let count: Int }
public protocol Store { func string(_ key: String) -> String? }        // même clés que le localStorage web
public func suggest(profile: Profile, context: Context, store: Store, catalog: [Activity]) -> [Suggestion]   // §3–§6
public func dailyChallenge(profile: Profile, now: Date, store: Store, shift: Int = 0) -> Challenge?         // §7
public func dailyDiscovery(profile: Profile, now: Date, store: Store, shift: Int = 0) -> Discovery?         // §7
public enum FSRS { static func next(_ card: Card?, now: Date, rating: Rating) -> Card }                     // §8
```

Tout est local et pur : aucune entrée réseau, aucune sortie réseau. L'humeur n'est lue que dans la clé locale `lagom-mood`, jamais écrite dans un événement.

## 2. Primitives qui doivent être identiques au bit près

- **hash(s)** (FNV-1a 32 bits, sur les unités UTF-16 de la chaîne, comme `charCodeAt`) : `h = 2166136261 ; pour chaque unité c : h = (h XOR c) × 16777619 mod 2³² ; retour h / 2³²` (réel dans [0, 1)). Attention : `for (const c of s)` en JS parcourt les points de code, puis `charCodeAt(0)` prend la première unité UTF-16 : pour un caractère hors BMP, seule l'unité haute compte.
- **rng(seed)** (xorshift32) : `s = seed (32 bits non signé) ou 1 si 0 ; à chaque appel : s ^= s << 13 ; s ^= s >> 17 (logique) ; s ^= s << 5 ; tout en UInt32 ; retour s / 2³²`.
- **beta(a, b, r)** : deux tirages gamma de Marsaglia-Tsang (Box-Muller pour la normale, `u1 = r() || 1e-12`), `x / (x + y)`. L'ordre exact des appels à `r()` compte (voir `gamma` dans `src/engine2/index.js`).
- **today()** : date locale `AAAA-MM-JJ` dans le fuseau de l'appareil. Les cas de référence sont calculés en `Europe/Zurich`.
- **partOf(h)** (v2) : `h < 5 nuit · < 11 matin · < 14 midi · < 18 aprem · < 21 soir · sinon nuit`. (v1 n'a pas la nuit avant 5 h : `h < 11 matin`.)
- Nombres : doubles IEEE 754 partout (comme JS). Ne pas utiliser `Float`.

## 3. Le catalogue et les filtres durs (communs à v1 → v4)

Le catalogue (`catalog(profile)` dans `src/life.js`) assemble : activités hors écran (`native/content/activities.json`), révisions et nouveautés de langues et de savoirs (d'après les copies `*-mirror`), programmes du corps, histoires, liste perso (`lagom-perso`) et découvertes acceptées. Chaque activité : `{ id, title, dom: langue|savoir|corps|vie|perso, min, energy 1–3, places[], screen, goal?, like?, tag?, moods?, due?, dueN?, evening?, morning?, daytime?, zone?, action }`.

Filtres durs, dans cet ordre (v2 → v4, `suggestV2`) : exclue par l'appelant ; déjà **faite** aujourd'hui (`do` depuis minuit) ; refusée (`challenge-no` ou `not-for-me`) ; `min > avail` ; lieu non compatible ; `energy` de l'activité > énergie déclarée ; après 30 minutes faites aujourd'hui, plus d'activité sur écran sauf `evening`. v1 applique : exclue, faite aujourd'hui, durée, lieu, énergie (pas le refus ni la règle des 30 minutes).

## 4. Moteur v1 (`suggest` quand `profile.engine == 'v1'`)

Score additif par activité, départ 1 (voir `suggest` dans `src/life.js`, liste complète des termes) : objectif → domaine +1,2 ; `goal` coché +0,8 ; `like` +0,8 ; liste perso +1 ; humeur dans `moods` +0,5 ; commencé aujourd'hui +2,5 ; `due` ajouté tel quel ; zone à ménager +0,8 ; moment frais pour langue/savoir +0,7 ou +0,9 ; biais du Labo ; frein (fatigue, stress, ennui/idées) ; miettes ; après-midi/soir corps énergique +0,9 ; règles de nuit, soir, matin, journée ; énergie 1 ou 3 assortie ; remplissage `0,6 × min(1, min / max(5, avail))` ; `−0,45 × passés + 0,15 × min(faits, 4)` sur 14 jours ; habitudes par domaine et moment ; goûts par tag (borné −1…+1,5). Puis sélection : les meilleurs, au moins une hors écran si `count ≥ 3`.

## 5. Moteur v2 (défaut, `ENGINE_DEFAULT = 'v2'`)

Entrées : candidats filtrés, événements des 120 derniers jours enrichis de l'humeur (`withMood` : l'humeur déclarée dans les 3 h qui précèdent un événement lui est associée en mémoire, jamais écrite), contexte `{ t, part, place, energy, mood, free_min, minutes_today, goals }`.

**Graine** : `seed = floor(hash(today + hour + place + energy + (mood ?? '') + exclude.join(',')) × 2³²)` (`join()` sans argument en JS = virgule) ; `random = rng(seed)`. (Concaténation de chaînes JS : `hour` et `energy` en texte décimal.)

**Apprentissage** (`learn`) : événements normalisés (`normalize`), poids `0,5^(âge en jours / 21)`. Un « essai » de P(faire) = une proposition montrée, au plus une par heure et par activité ; succès = choisie (`start`). P(finir) sur `do`/`stop`, P(content) sur `feeling` (1–5 → 0–1), P(transfert) sur `transfer`. Lissage hiérarchique `smooth(c, parent, α=4) = (s + α·parent) / (n + α)` global → domaine → activité (α = 2 et a priori 0,3 / 0,8 / 0,7 / 0,3 au niveau global).

**Score** (`scoreOne`) : `V = 0,4 + 1,0·but + 1,2·du + 0,6·transfert·(do ? 1 : 0,3) + 1,0·séance + 1,6·humeur` ; `score = P(faire) × P(finir) × V × (0,5 + (mood ? hum : P(content))) − 0,6 × fatigue − 0,2 × répétition + 0 × remplissage`, avec `fatigue = minutes_today / 60` pour les activités sur écran, `répétition = Σ exp(−Δh / 1,5)` sur les activités du même domaine faites il y a moins de 3 h, et `hum` mélange l'a priori par humeur (`MOOD_PRIOR`, ou 0,75 / 0,4 si le catalogue déclare `moods`) et l'appris, poids appris `n / (n + 3)`. Réglages : `TUNE` dans `src/engine2/index.js`.

**Sélection** (`rank`) : 1) la meilleure ; 2) la meilleure d'un **autre domaine**, score × 0,75 si elle partage un tag avec la première (sinon tout × 0,5) ; 3) exploration de Thompson parmi les activités montrées moins de 3 fois (au plus une vraie nouveauté par jour), valeur `beta(1 + faits, 1 + échecs) × (domaine déjà proposé ? 0,7 : 1) × (domaine non pratiqué depuis 7 jours ? 2,5 : 1) × (0,5 + a priori humeur) × (1 + 0,3 × tags adoptés)` ; puis compléter ; enfin au moins une proposition hors écran si possible (remplace la case « other »). Les tirages `beta` consomment `random` dans l'ordre du `pool`, qui suit l'ordre des scores décroissants (tri stable sur l'ordre du catalogue à égalité).

**Raison affichée** (`explain`) : le plus gros facteur parmi « N mots à revoir », « Tu l'as commencé : finis-le », humeur, moment habituel, objectif, raison du niveau supérieur. Les textes exacts sont dans le code et dans les cas de référence (`why`).

## 6. Moteurs v3 et v4

- **v3** = v2 + `adjust` de `src/engine2/level2.js` (`learn2`, `adjust`, `TUNE2 = { chain 0,6, lt 1,2, cold 1, sat 1 }`) : enchaînements entre domaines, satiété du jour, valeur à long terme, démarrage à froid, niveau de difficulté (règle des 85 %). Le score devient `score × mul + add`. Micro-randomisation : `arm = mrtDraw(rng(seed XOR 0x5bd1e995), p = lagom-mrt-p ou 0,1)` ; si un bras est tiré, chaque proposition reçoit `mrt = 'court:' + arm`.
- **v4** = v3 + bandit contextuel bayésien (`src/engine2/bandit.js`, `TUNE4`) : régression bayésienne par domaine sur les variables `FEATURES` (heure en sinus/cosinus, week-end, lieu, énergie, humeur…), oubli 0,98, tirage de Thompson avec `rng(seed XOR 0x2545f491)`, Cholesky pour la postérieure ; multiplicateur par domaine appliqué après `adjust`.

Ces deux niveaux demandent un portage ligne à ligne (≈ 330 lignes JS) : les cas `engine: v3` et `v4` des références le vérifient.

## 7. Défi du jour et découverte du jour

- `dailyChallenge` : pool = défis non refusés, non relevés depuis 30 jours, compatibles avec la situation, l'âge et la langue ; poids `1 + 1,5 (objectif) + 1,2 (fait pour sa situation) + social + calme/stress + goût borné [−2, 3] × 0,6 + écart de niveau (0 → +1,5 ; 1 → +0,2 ; sinon −2)`, minimum 0,05 ; tri par `w + hash(id + today)` ; parmi les 6 premiers, l'indice `(floor(hash('défi' + today) × 3) + shift) mod taille` (taille = nombre de défis retenus, au plus 6). Le texte remplace `{lang}` par le nom français de la première langue apprise hors français.
- `dailyDiscovery` : pool = découvertes jamais vues ni refusées ; `explore = hash('explore' + today) < (doux 0,15 · ambitieux 0,3 · audace 0,5)` ; score `(explore ? −0,5 × goût : goût) + 1,5 × hash(id + today)` ; on prend l'indice `min(shift, n − 1)`.

## 8. Mémoire espacée (FSRS)

`src/engine.js` utilise `ts-fsrs` 5.x avec `request_retention 0,9`, `enable_fuzz true`, `enable_short_term false`, `maximum_interval 365` et les poids par défaut de la bibliothèque. Une carte stockée : `{ due (ms), stability, difficulty, elapsed_days, scheduled_days, reps, lapses, state (0 nouveau · 1 apprentissage · 2 révision · 3 réapprentissage), last_review (ms) }`. Le portage Swift doit reprendre FSRS-5 (bibliothèque officielle open-spaced-repetition pour Swift si sa version de l'algorithme est la même, sinon port de ts-fsrs) avec ces paramètres. Le **fuzz** est aléatoire : les tests comparent les intervalles sans fuzz, ou avec la même graine. Seuils de Lagom par-dessus FSRS : « solide » si stabilité ≥ 21 jours, « tient une semaine » si ≥ 7 (`strength`, `cardValue` de `src/lindex.js`, points du cercle).

## 9. Tests du paquet

1. Pour chaque cas de `native/engine-golden.json` : charger `input.storage` dans un `Store` en mémoire, figer l'horloge à `input.nowMs` (fuseau `Europe/Zurich`), appeler `suggest` avec `place, energy, avail, hour, mood` et comparer **dans l'ordre** `id`, `dom`, `min`, `why` ; puis `dailyChallenge` (`id`, `text`) et `dailyDiscovery` (`id`, `explore`).
2. Primitives : `hash`, `rng`, `beta` comparés à des valeurs générées par le JS (à ajouter dans les références si besoin).
3. FSRS : séquences de notes sans fuzz comparées à ts-fsrs.

Le catalogue doit être construit à partir de `native/content/` (tâche 10) et du `Store`, comme `catalog()` le fait : c'est la partie la plus longue du portage. Pour isoler les erreurs, une extension utile des références serait d'y ajouter la liste des candidats après les filtres durs (à faire dans `tools/engine-golden.mjs` si le portage commence).

## 10. Lignes rouges à garder dans le port

Rien n'est envoyé ; l'humeur reste dans sa clé locale ; aucune zone du corps dans un événement ; pas de notification culpabilisante ; propositions limitées à `count` (pas de fil infini) ; après 30 minutes d'écran dans la journée, on ne propose plus que du hors-écran ou des clôtures du soir.

# Ligues Lagom : ce qu'il faudra côté serveur (brouillon, tâche 7b, 29.12.2026)

La logique est déjà écrite et testée dans `src/league.js` (`makeGroups`, `rankGroup`, `endOfWeek`, `viewModel`, `capWeek`) et dans `tools/tests/league.mjs`. Le serveur n'a qu'à la reprendre telle quelle (même code en Node, ou portage). Tant que `LEAGUE_SERVER` vaut `null`, l'app n'affiche aucun concurrent : « Les ligues ouvrent avec l'app iPhone ».

**À décider par Tyvan avant de brancher quoi que ce soit** : c'est un nouvel envoi de données vers un serveur. Aujourd'hui `night/RUN.md` l'interdit. Rien n'est branché.

## Principe

- On envoie **seulement** : un pseudo et les points de la semaine. Pas d'activités détaillées, pas de domaines, pas de durées, pas d'heure, pas de zones du corps, pas d'humeur, pas de ressenti, pas d'argent.
- Participation **optionnelle** et **consentement explicite** : un écran « Rejoindre les ligues » qui dit exactement ce qui part (pseudo + un nombre par semaine), bouton « Oui, je rejoins » ; rien ne part avant. « Quitter les ligues » en un clic supprime le compte de ligue côté serveur.
- Hébergement **dans l'UE** (par exemple Supabase région Francfort ou un petit serveur chez un hébergeur européen). Pas de traceurs tiers.

## API minimale (3 appels + 1)

| Appel | Corps | Réponse | Notes |
|---|---|---|---|
| `POST /league/join` | `{ pseudo }` | `{ id, token }` | `id` aléatoire (pas l'identifiant d'appareil des statistiques), `token` secret gardé sur l'appareil. Pseudo : 3–20 caractères, filtré (liste de mots interdits), unique. |
| `PUT /league/points` | `{ week: "AAAA-MM-JJ" (lundi), perDay: [7 nombres] }` + `Authorization: Bearer token` | `{ points }` | Le serveur recalcule avec `capWeek` : 60 par jour au plus, 420 par semaine. Au plus un envoi toutes les 15 minutes. |
| `GET /league/me` | `Authorization` | `{ level, rows: [{pseudo, points, rank, zone}], up, down }` | Seulement les pseudos et points du groupe de 30. |
| `POST /league/report` | `{ pseudo, reason }` + `Authorization` | `204` | Signalement d'un pseudo (insultant, nom réel d'un tiers…). Au bout de 3 signalements, le pseudo est masqué en « Membre » en attendant une revue manuelle. |
| `DELETE /league/me` | `Authorization` | `204` | « Quitter les ligues » : suppression immédiate. |

Chaque lundi à 04:00 (heure de Zurich), une tâche du serveur exécute `endOfWeek(groups)`, puis `makeGroups(players)` pour la nouvelle semaine.

## Règles de bien-être (déjà codées dans `src/league.js`)

- Plafond de 60 points par jour, recalculé côté serveur (le client ne fait pas foi).
- Aucune notification « tu vas être rétrogradé », ni push ni e-mail (`NOTIFY_DEMOTION = false`). Pas de compte à rebours de fin de semaine.
- La phrase de l'écran ne parle jamais de descente ; la descente touche au plus les 5 derniers et 0 point ne fait jamais monter.
- Aucun faux concurrent, jamais : un groupe peut être petit (zones réduites, voir `zones()`).
- Un clic pour quitter.

## Données conservées

- `id`, `pseudo`, `level`, points des 4 dernières semaines (pour `recent`, la moyenne qui forme des groupes de niveau proche). Rien d'autre.
- Suppression automatique après 90 jours sans envoi.
- À ajouter dans `night/politique-confidentialite.md` (tâche 14) si les ligues sont activées.

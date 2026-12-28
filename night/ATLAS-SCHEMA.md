# Atlas Lagom — format agrégé (v1)

But : un jour, apprendre de **toutes** les personnes à la fois (« le matin, on retient mieux les mots ? », « à quel moment on lâche une séance ? ») sans jamais rien savoir d'une personne en particulier. **Aujourd'hui, rien n'est envoyé** : `src/atlas.js` calcule seulement l'enregistrement ci-dessous sur l'appareil. Ce document prépare le futur serveur.

## Enregistrement produit sur l'appareil (`atlasRecord()`), une fois par semaine

| Champ | Valeurs | Source |
|---|---|---|
| `v` | `1` | version du format |
| `week` | `2026-W52` | semaine ISO (pas de date ni d'heure) |
| `answers` | `<20`, `20-99`, `100-499`, `500+` | nombre de réponses, en tranche |
| `speed.langue`, `speed.savoir` | `<3`, `3-4`, `5-7`, `8+` | révisions avant qu'une carte tienne 7 jours (≥ 5 cartes stables) |
| `memory.days` | `<2`, `2-6`, `7-29`, `30+` | stabilité FSRS médiane des cartes |
| `memory.lapses` | 0, 10, … 100 | % de cartes déjà oubliées une fois, par tranche de 10 |
| `hours.<moment>` | 0, 10, … 100 | réussite par moment (matin, midi, aprem, soir, nuit), ≥ 8 réponses |
| `confidence.<sur\|hesite\|hasard>` | 0, 10, … 100 | réussite selon la confiance déclarée, ≥ 5 réponses |
| `brakes.<raison>` | `true` | raisons de « Passer » déjà données (présence, sans compte) |
| `quit_at` | 0, 20, 40, 60, 80 | position médiane d'abandon d'une séance, en % du chemin |
| `confusions` | `1-4`, `5-19`, `20+` | nombre de confusions (jamais les mots eux-mêmes) |
| `interests` | `langue`, `savoir`, `vie`, `perso` | domaines les plus finis |

## Ce qui n'y est jamais

- Aucun identifiant (ni appareil, ni pseudo, ni prénom), aucune adresse IP conservée côté serveur.
- Aucune donnée de corps (domaine `corps`, zones, douleurs), aucune humeur, aucune finance.
- Aucun texte libre, aucun mot appris ou confondu, aucun identifiant d'activité.
- Aucune valeur exacte : uniquement des tranches.

## Règles du futur serveur

1. **Consentement explicite** et séparé (« Participer à l'Atlas »), désactivé par défaut, retirable en un geste.
2. **Seuil de 50 personnes par case** (`ATLAS_K` dans `src/atlas.js`) : une case (ex. « semaine W52 × hours.matin = 70 ») n'est publiée ou utilisée que si au moins 50 enregistrements distincts la remplissent. En dessous, elle est fusionnée avec la tranche voisine ou supprimée.
3. Pas de jointure possible entre semaines : chaque enregistrement arrive sans identifiant, les semaines ne peuvent pas être reliées entre elles.
4. Hébergement dans l'UE ; conservation limitée (proposition : 24 mois) ; publication des agrégats seulement.
5. À faire relire par un juriste avec la politique de confidentialité (tâche 14).

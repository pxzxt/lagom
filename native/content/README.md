# Contenu Lagom en JSON neutre (pour l'app native)

Généré par `npx vite-node tools/export-native.mjs` (tâche 10) à partir de `src/`. Ne pas modifier à la main : corriger dans `src/` puis relancer. Tous les textes sont en français, tutoiement. Chaque fichier JSON (sauf les copies directes) commence par `app: "lagom"`, `format: "lagom-content-v1"`, `exported` (date AAAA-MM-JJ). `manifest.json` liste tous les fichiers.

Aucune donnée d'utilisateur ici : seulement le contenu livré avec l'app.

## Langues — `languages/`

- `index.json` : `languages[]` = `{ code, fr (nom en français), native, bcp (code de voix), flag [couleurs], band (niveau visé ou null), from (langue de départ, null = français), file }`.
- `<code>.json` (copie de `src/content*.json`) :
  - `words[]` : `{ id (entier, rang), lemma, en (traduction en français malgré le nom), kind (nature), unit, forms[] (formes fléchies), ex[] (phrases d'exemple), count (fréquence) }`. Une phrase = `{ segs[] }`, un segment = `{ t (texte), kind: "word" | "sep", w? (id du mot), target? (mot étudié), pale? (mot pas encore vu), name? (prénom) }`.
  - `units[]` : `{ title, words[] (ids) }`, dans l'ordre d'apprentissage.
  - `stories[]` : `{ id, title, after (unité à partir de laquelle l'histoire s'ouvre), paras[] (phrases à segments), question { q, options[], answer (index) }, wordCount, paleCount }`.
  - `dialogues[]` : `{ id, title, setting, partner, after, lines[] { who: "you" | "them", name, segs[] } }`.
  - `freqTotal` : total des occurrences du corpus.

## Grammaire — `grammar.json`

`byLang.<code>[]` = `{ id, at (lemme qui déclenche la note), tag, title, rule, ex[] (exemples), tip }`.

## Savoirs — `knowledge/`

- `index.json` (copie de `know-index.json`) : `[{ id, title, blurb, count }]`.
- `<module>.json` : `{ id, title, blurb, tipLabel?, decks[] { id, title }, cards[] }`. Chaque carte a `id`, `deck`, `type` et, selon le type :
  - `fact` : `q`, `a`, `wrong[]` (mauvaises réponses), `note` ;
  - `concept` : `name`, `def`, `ex`, `tip`, `do?` (petit défi concret, tâche 5), `credit?` ;
  - `steps` : `name`, `steps[]` (dans l'ordre), `note` ;
  - `case` : `text` (situation), `answer`, `note` ;
  - `date` : `event`, `year`, `note` (chronologies).
  - Champs communs possibles : `src` (source), `svg` (nom d'un dessin dans `public/know/<svg>.svg`), `img` (adresse d'une image, aujourd'hui sur Wikimedia).
  - `cc[]` : la carte ne vaut que pour ces pays ; `notcc[]` : pas pour ces pays. Les jetons `{urgence}`, `{pompiers}`, `{samu}`, `{antipoison}`, `{site}` se remplacent avec `country.json` (voir `localizeModule` dans `src/country.js`).

## Corps — `body/`

- `exercises.json` : `exercises.<id>` = `{ name, place, muscles, kind, load (avec charge ou non), how[] (étapes), cues[] (points d'attention), alt[] (ids des variantes) }` ; `targets.<id>` = `{ p[] (muscles principaux), s[] (secondaires) }`.
- `programs.json` : `programs[]` = `{ id, title, place, blurb, note, days[] { id, title, items[] { ex (id), sets, reps? [min, max], secs?, rest? (secondes) } } }` ; `principles[]` = `[titre, explication]` ; `zones.<id>` = `{ name, groups[], relief[] (ids d'exercices qui soulagent), prog (programme conseillé) }`.
- `musclemap.json` : silhouettes `front[]` / `back[]`, chaque muscle = `{ m (id), p[] (tracés SVG) }`.

Les zones et l'état du corps d'une personne ne quittent jamais l'appareil : ce contenu sert seulement à choisir les exercices.

## Défis — `challenges.json`

`challenges[]` = `{ id, d (domaine), l (niveau 1 à 3), t (texte), why (pourquoi, avec la source) }` ; `icons.<domaine>` ; `profileQuestions[]` et `learnQuestions[]` = `{ k (clé du profil), q, opts[] [valeur, libellé] }` ; `ages`, `lives`, `vibes` = listes `[valeur, libellé]`.

## Découvertes — `discover.json`

`items[]` = `{ id, tag, title, hook, step (premier pas), min }` ; `tagLabels`, `likeToTag`, `goalToTag` : correspondances pour le moteur.

## Activités hors écran — `activities.json`

`activities[]` = `{ id, title, why (premier pas), tip (astuce pendant le minuteur), min, dom, energy (1 fatigué · 2 normal · 3 en forme), places[], moods[], tag, tags[], screen (false), social ("solo" | "deux" | "groupe"), gear[] }`.

## Faits — `facts.json`

`muscleFacts.<muscle>[]`, `exerciseFacts.<exercice>[]`, `trainingFacts[]`, `zoneMuscles.<zone>` (muscle associé), `languageFacts.<code>[]` (« Le savais-tu ? » sur chaque langue).

## Pays — `country.json`

`countries[]` = `[code, nom]` ; `byCountry.<code>` = `{ urgence, pompiers, samu, antipoison, site }` (sources citées dans `src/country.js`) ; `any` = valeurs générales sans pays ; `currency.<code>` ; `moneyModules[]` (modules où « € » devient la monnaie du pays).

# Politique de confidentialité de Lagom — BROUILLON à faire relire par un juriste

> Brouillon écrit par une session de travail (tâche 14, 29.12.2026). **Ce n'est pas un avis juridique.** Les passages marqués **[À VÉRIFIER]** sont des questions pour le juriste. Les `TODO_EMAIL` sont à remplacer par l'adresse de contact de Tyvan. Ce texte décrit l'app telle qu'elle est dans le code au 29.12.2026 (voir `src/telemetry.js`, `src/account.js`, `src/privacy.jsx`).

Mise à jour : 29 décembre 2026

## 1. Qui est responsable

Lagom est édité par Tyvan [À VÉRIFIER : nom complet, forme juridique, adresse postale, pays]. Contact pour toute question sur tes données : `TODO_EMAIL`.

## 2. L'essentiel en trois phrases

- Presque tout ce que tu fais dans Lagom reste sur ton appareil : ton prénom, ton profil, tes progrès, ton agenda, ton journal d'activités, ton humeur, tes photos et tout ce qui concerne ton corps.
- Lagom envoie des statistiques d'usage anonymes, liées à un numéro tiré au hasard, jamais à ton nom. Tu choisis le niveau (le minimum, le détail ou rien) dans Moi.
- Tu peux tout effacer de ton appareil en un geste : Moi → Confidentialité → Tout effacer.

## 3. Ce qui reste sur ton appareil

Ces données sont stockées dans la mémoire de ton navigateur (localStorage, IndexedDB, cache) sur ton appareil. Lagom (l'éditeur) n'y a pas accès.

| Données | Exemples | Utilité |
|---|---|---|
| Profil | prénom, heures de lever et de coucher, objectifs, goûts, matériel, pays, anniversaire (jour et mois, facultatif) | adapter les propositions |
| Progrès | mots appris, cartes de savoir, séances, Indice Lagom | reprendre où tu en es |
| Agenda | tâches, plans « Quand… alors je… », rappels | ta journée |
| Journal d'activités | propositions vues, choix, réponses, temps de réponse, ressentis | mieux te proposer (calcul sur l'appareil) |
| Humeur | humeur déclarée | moteur de propositions, sur l'appareil uniquement |
| Corps | zones à ménager, douleurs, séances | adapter les exercices |
| Photos | photos des « marches d'émerveillement », réduites à 1200 px | souvenir personnel |

Tu peux exporter toutes ces données dans un fichier (Moi → Mon profil → Tes données) et tout effacer (Moi → Confidentialité).

## 4. Ce qui est envoyé, à qui et pourquoi

### 4.1 Statistiques d'usage (PostHog, Union européenne)

Prestataire : PostHog, serveurs dans l'Union européenne (Francfort). L'adresse IP est demandée comme non conservée (`$ip: null` dans les envois) [À VÉRIFIER : configuration effective du projet PostHog et contrat de sous-traitance (DPA) signé].

| Niveau | Ce qui part |
|---|---|
| **Le minimum** (réglage actuel par défaut, sans accord préalable) | nombre d'ouvertures, onglets vus et temps passé, activités commencées, finies ou passées (type d'activité, par ex. « langue » ou « corps », et durée), type d'écran (téléphone ou tablette), version de l'app, numéro aléatoire |
| **Le détail** (seulement si tu dis oui) | en plus : temps de réponse, erreurs, raisons de passer, ressenti après une activité, réponses au profil (pays, tranche d'âge, objectifs, moments préférés), boutons touchés, heure et jour d'usage, fuseau horaire, langue et taille d'écran, volume de progrès par langue |
| **Rien** | aucun envoi |

Ne part jamais, à aucun niveau : prénom, email, numéro de téléphone, texte tapé, zones du corps, douleurs, montants d'argent, humeur.

Finalité : comprendre ce qui aide vraiment et améliorer les propositions. Pas de vente, pas de publicité, pas de profilage publicitaire.

Base légale : **[À VÉRIFIER — point important]**. Le niveau « minimum » est aujourd'hui envoyé **sans accord préalable**, en s'appuyant sur l'exemption « mesure d'audience ». Questions pour le juriste :
1. L'exemption de consentement pour la mesure d'audience (lignes directrices CNIL ; art. 82 de la loi Informatique et Libertés) s'applique-t-elle à des événements par activité (type d'activité et durée), et le type « corps » pose-t-il un problème de donnée de santé (art. 9 RGPD) ?
2. Faut-il passer à « rien sans oui » (consentement préalable) pour l'Union européenne ? Et pour la Suisse (nLPD) ?
3. Le numéro aléatoire stocké sur l'appareil est-il un « traceur » au sens de la directive ePrivacy ?

Durée de conservation : 13 mois au plus [À VÉRIFIER : réglage de rétention réellement configuré chez PostHog].

### 4.2 Images du module Art (Wikimedia Commons)

Les images d'œuvres d'art sont chargées depuis commons.wikimedia.org. Aucune donnée sur toi n'est envoyée, mais Wikimedia reçoit, comme tout site, l'adresse IP de ta connexion et les informations techniques de ton navigateur. Politique de Wikimedia : https://foundation.wikimedia.org/wiki/Policy:Privacy_policy [À VÉRIFIER, ou copier les images dans l'app pour supprimer cet échange — décision de Tyvan du 29.12 : à faire si possible].

### 4.3 Compte Lagom (inactif aujourd'hui)

Le code prévoit un compte (code reçu par email, sauvegarde des progrès chez Supabase, serveurs en Union européenne). **Il est désactivé** : aucune donnée n'est envoyée à Supabase tant que Tyvan ne l'a pas activé. À compléter avant activation : données envoyées (email, sauvegarde des progrès), base légale (contrat), durée de conservation, sous-traitant et DPA, suppression du compte [À VÉRIFIER].

### 4.4 Testeurs de l'app iPhone

L'écran « Rejoindre les testeurs » ouvre simplement ton application d'emails vers `TODO_EMAIL`. Lagom ne reçoit ton adresse que si tu envoies l'email. Elle sert uniquement à t'inviter à l'essai (TestFlight, Apple) et sera effacée à la fin de l'essai [À VÉRIFIER : durée ; TestFlight transmet aussi des données à Apple, renvoyer vers la politique d'Apple].

## 5. Tes droits

Tu peux à tout moment :
- changer de niveau de statistiques (Moi → Mon profil → Statistiques anonymes) ;
- exporter tes données (Moi → Mon profil → Tes données) ;
- effacer toutes les données de ton appareil (Moi → Confidentialité → Tout effacer) ;
- demander l'accès ou l'effacement des statistiques déjà envoyées : écris à `TODO_EMAIL` en donnant ton numéro anonyme (affiché dans Moi → Confidentialité). Sans ce numéro, on ne peut pas retrouver tes statistiques, puisqu'elles ne sont liées à aucun nom.

Tu peux aussi saisir l'autorité de protection des données : la CNIL en France, le PFPDT en Suisse [À VÉRIFIER : pays visés, autorité compétente selon le lieu d'établissement de l'éditeur].

## 6. Mineurs

[À VÉRIFIER : âge minimum d'utilisation ; en France, l'âge du consentement numérique est fixé à 15 ans (art. 45 de la loi Informatique et Libertés) — à confirmer par le juriste et à décider par Tyvan.]

## 7. Sécurité

Les données locales sont protégées par le système de ton appareil (verrouillage, chiffrement de l'appareil). Les envois se font en HTTPS. [À VÉRIFIER : mesures à décrire côté PostHog et Supabase.]

## 8. Changements

Si cette politique change, la date en haut change et l'app le signale dans Moi.

---

### Notes pour Tyvan (à ne pas publier)
- La page publique actuelle `public/confidentialite.html` ne parle que des statistiques ; ce brouillon la complète (Wikimedia, compte, testeurs, effacement).
- Le point le plus sensible est 4.1 (minimum envoyé par défaut) : déjà signalé dans `night/QUESTIONS.md`.
- L'écran Confidentialité de l'app (`src/privacy.jsx`) dit ce que fait le code aujourd'hui ; s'il change (compte activé, images copiées), il faut le mettre à jour en même temps.

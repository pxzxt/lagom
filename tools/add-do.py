# Tâche 5 : ajoute un micro-défi réel (champ `do`) à des cartes `concept` des savoirs.
# Un défi : précis, faisable en un jour, vérifiable par la personne (« oui, je l'ai fait »).
# Aucun chiffre de santé, d'argent ou de sécurité. Relançable : ne change que le champ `do`.
# usage : python3 tools/add-do.py
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
DO = {
 'networking': {
  'liens-9daa0883': "Envoie aujourd'hui un message à une ancienne connaissance que tu n'as pas contactée depuis plus d'un an.",
  'conversation-d5a199e2': "Dans ta prochaine conversation, pose au moins deux questions de relance (« Et ensuite ? », « Comment tu as fait ? »).",
  'conversation-9278b5bd': "Écris aujourd'hui à quelqu'un que tu as rencontré récemment pour lui dire que tu as aimé l'échange.",
  'conversation-3c1e6c51': "Aujourd'hui, répète à voix haute le prénom de la prochaine personne qu'on te présente, puis note-le.",
  'contacter-59ca8011': "Envoie aujourd'hui un « Je pensais à toi, comment tu vas ? » à quelqu'un, sans rien lui demander.",
  'contacter-9d32fa86': "Écris aujourd'hui trois phrases de remerciement à une personne qui t'a aidé, et envoie-les.",
  'reseau-633f6ea3': "Repère deux personnes qui gagneraient à se connaître et demande à l'une d'elles si elle est d'accord pour être présentée.",
  'reseau-f170403c': "Note aujourd'hui dix personnes que tu veux garder dans ta vie, avec la date de votre dernier échange.",
  'conversation-x1': "Pose aujourd'hui à quelqu'un une question qui va plus loin que « ça va ? », par exemple « Qu'est-ce qui t'a plu cette semaine ? ».",
  'conversation-x3': "Fais aujourd'hui un compliment précis à quelqu'un sur une chose qu'il a faite.",
  'reseau-b4e35b7c': "Écris ta présentation en deux phrases, puis dis-la une fois à voix haute.",
  'contacter-61bec896': "Félicite aujourd'hui quelqu'un pour une nouvelle (projet, poste, réussite) que tu as vue passer.",
  'liens-71fc2782': "Mets dans ton agenda un rendez-vous régulier avec une personne qui compte (appel, café, marche).",
  'reseau-aca644cf': "Dis à quelqu'un qui t'a donné un conseil ce que tu en as fait.",
 },
 'quotidien': {
  'urgences-any-01': "Enregistre aujourd'hui le numéro d'urgence de ton pays et le centre antipoison dans les favoris de ton téléphone.",
  'urgences-56421404': "Repère aujourd'hui chez toi le compteur électrique et le robinet d'arrivée d'eau.",
  'orga-2aa11e39': "Aujourd'hui, fais tout de suite trois petites choses qui prennent moins de deux minutes, au lieu de les noter.",
  'orga-bc8f6e95': "Demain matin, écris tes trois priorités du jour avant d'ouvrir tes messages.",
  'orga-ddea6b66': "Bloque dans ton agenda un créneau pour une tâche que tu repousses, et respecte-le.",
  'admin-05': "Crée aujourd'hui un seul endroit « à traiter » (bac, dossier ou pochette) et mets-y les papiers qui traînent.",
  'parole-03': "La prochaine fois qu'on te demande quelque chose qui ne te va pas, réponds « Non, merci » sans inventer d'excuse.",
  'orga-aea180bd': "Prends une tâche floue de ta liste et réécris-la en une action précise qui commence par un verbe.",
  'orga-ef54ced6': "Demain, commence ta journée par la tâche que tu as le moins envie de faire.",
  'admin-c2ea1ea5': "Remplace aujourd'hui le mot de passe d'un compte important par une phrase de passe longue et unique.",
  'admin-cf4c1bae': "Fais aujourd'hui une copie de tes photos ou documents importants sur un deuxième support.",
  'orga-2a02fc43': "Ce soir, note en une minute ce qui reste à faire demain, puis ferme ta liste.",
  'parole-8defda9f': "Remercie aujourd'hui quelqu'un en nommant précisément ce qu'il a fait pour toi.",
  'maison-a445c38a': "Choisis une place fixe pour tes clés (ou ton portefeuille) et range-les là ce soir.",
 },
 'pensee': {
  'biais-3b935f22': "Sur un sujet qui te tient à cœur, lis aujourd'hui un article sérieux qui défend l'avis contraire.",
  'biais-5cfe0c5e': "Note aujourd'hui une prévision (un match, la météo de demain, une réunion) avant de connaître le résultat, puis vérifie.",
  'biais-16a65984': "La prochaine fois que quelqu'un t'agace, trouve deux circonstances qui pourraient expliquer son comportement.",
  'biais-8e42941c': "Choisis un abonnement ou une habitude et demande-toi : si je partais de zéro, je le choisirais encore ?",
  'sophismes-979678ff': "Dans ta prochaine discussion, reformule l'argument de l'autre et demande-lui si c'est bien ça, avant de répondre.",
  'sophismes-fa227e84': "Devant un choix « soit A, soit B » aujourd'hui, cherche et note une troisième option.",
  'chiffres-34fd5074': "Trouve aujourd'hui un titre d'article avec un pourcentage et cherche le « combien sur combien » derrière.",
  'chiffres-b8afe0d5': "Regarde les axes du prochain graphique que tu vois passer : commencent-ils à zéro ?",
  'outils-0f91116f': "Pour une décision en cours, imagine qu'elle a échoué dans un an et écris trois raisons possibles.",
  'outils-181a879b': "Prends un petit problème de ta journée et demande-toi « pourquoi ? » cinq fois de suite, par écrit.",
  'outils-3ebcb36f': "Avant ton prochain achat ou ta prochaine sortie, nomme la meilleure autre façon d'utiliser ce temps ou cet argent.",
  'biais-329ff47c': "Explique aujourd'hui une chose que tu connais bien à quelqu'un qui n'y connaît rien, et demande-lui ce qu'il a compris.",
  'sophismes-aa99816e': "Avant de partager un article aujourd'hui, ouvre-le en entier et cherche sa source.",
  'biais-ba16ad12': "Pour une décision que tu repousses, écris quelle information te ferait changer d'avis ; si aucune, décide aujourd'hui.",
 },
 'finances': {
  'bases-7aeba4cd': "Note aujourd'hui chacune de tes dépenses, même les plus petites, jusqu'au soir.",
  'bases-61bfbcdf': "Regarde dans ton appli bancaire comment programmer un virement automatique vers ton épargne le jour de ta paie.",
  'bases-8797fe67': "Fais aujourd'hui la liste de tes dépenses fixes du mois (loyer, assurances, abonnements).",
  'bases-2c47b108': "Parcours ton dernier relevé de compte et surligne chaque prélèvement : en reconnais-tu un qui ne sert plus ?",
  'credit-b2d19691': "Pour un crédit ou un leasing que tu as ou envisages, calcule le coût total (toutes les mensualités additionnées).",
  'placements-d83e7c36': "Retrouve aujourd'hui les frais annuels d'un compte ou d'un placement que tu as.",
  'pieges-3d165d87': "Enregistre dans tes contacts le numéro officiel de ta banque, copié depuis ta carte ou son site.",
  'pieges-df903f73': "Pour le prochain achat non prévu qui te tente, attends demain avant de décider.",
  'pieges-0c91de16': "Vérifie aujourd'hui si tu as un essai gratuit en cours et note sa date de fin dans ton agenda.",
  'bases-e02d1a95': "À tes prochaines courses, compare le prix au kilo de deux formats du même produit.",
  'bases-812b93af': "Retrouve une de tes polices d'assurance et note ce qu'elle couvre et sa franchise.",
  'pieges-fbd251b0': "Mets un rappel annuel dans ton agenda pour comparer tes contrats (assurance, téléphone, énergie).",
  'pieges-003c1931': "Avant ton prochain achat en ligne, relis le panier et décoche toute case ajoutée par défaut.",
  'bases-0b8dc9f2': "Pour un objet que tu veux acheter, estime son coût total sur toute sa durée de vie (entretien, consommables).",
 },
}
n = 0
for mod, m in DO.items():
    p = os.path.join(HERE, '..', 'src', f'know-{mod}.json')
    d = json.load(open(p, encoding='utf-8'))
    by = {c['id']: c for c in d['cards']}
    for cid, txt in m.items():
        c = by[cid]
        assert c['type'] == 'concept', cid
        c['do'] = txt; n += 1
    with open(p, 'w', encoding='utf-8') as f: f.write(json.dumps(d, ensure_ascii=False, indent=0))
print('do:', n)

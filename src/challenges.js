import { COUNTRIES } from './country.js';
// Défis de la vraie vie. Chaque défi a un niveau (1 facile, 2 engageant, 3 sort de la zone de confort),
// et peut viser une situation (études, salarié, indépendant) ou une tranche d'âge.
// « why » : une ligne qui dit pourquoi ça vaut le coup (étude ou astuce concrète).
export const CH_ICON = { social: '🤝', orga: '🗂️', forme: '🏃', culture: '📚', langues: '🗣️', calme: '🌿', skills: '🛠️', argent: '💶', travail: '💼', etudes: '🎓' };

export const CHALLENGES = [
  // rencontres
  { id: 'c-conseil', d: 'social', l: 2, t: 'Demande conseil à quelqu’un que tu admires sur une décision que tu dois prendre.', why: 'Demander conseil fait paraître plus compétent, pas moins (Brooks et al., Harvard, 2015).' },
  { id: 'c-dormant', d: 'social', l: 2, t: 'Recontacte quelqu’un perdu de vue depuis plus de deux ans, avec un souvenir précis en commun.', why: 'Les liens « dormants » apportent des idées plus neuves que tes proches et se réveillent vite (Levin, 2011).' },
  { id: 'c-compliment', d: 'social', l: 1, t: 'Fais un compliment précis sur un choix de quelqu’un, pas sur son apparence.', why: 'On sous-estime nettement le plaisir que fait un compliment (Zhao & Epley, 2021).' },
  { id: 'c-merci', d: 'social', l: 1, t: 'Envoie un message de remerciement à quelqu’un qui a compté, en disant ce que ça a changé pour toi.', why: 'L’autre est bien plus touché qu’on ne l’imagine (Kumar & Epley, 2018).' },
  { id: 'c-cafe', d: 'social', l: 3, t: 'Propose un café à quelqu’un de ton domaine que tu ne connais pas, avec une question précise à lui poser.', why: 'Une demande précise et courte obtient beaucoup plus de oui qu’un « on se voit ? ».' },
  { id: 'c-diner', d: 'social', l: 3, t: 'Organise un apéro où chacun amène une personne que les autres ne connaissent pas.', why: 'La plupart des opportunités passent par des liens faibles (étude LinkedIn, Science, 2022).' },
  { id: 'c-parler5', d: 'social', l: 2, t: 'En réunion, en cours ou en groupe, prends la parole dans les cinq premières minutes.', why: 'Plus tu attends, plus l’appréhension monte : parler tôt casse la boucle.' },
  { id: 'c-presenter', d: 'social', l: 2, t: 'Présente l’une à l’autre deux personnes qui gagneraient à se connaître, en expliquant pourquoi en une phrase.', why: 'Celui qui relie les gens devient celui qu’on recontacte.' },
  // organisation
  { id: 'c-10min', d: 'orga', l: 1, t: 'Prends la tâche que tu redoutes le plus et fais-en seulement les dix premières minutes.', why: 'Une tâche commencée reste en tête et devient plus facile à reprendre (effet Zeigarnik).' },
  { id: 'c-veille', d: 'orga', l: 1, t: 'Ce soir, prépare ton sac, tes affaires et la première tâche de demain.', why: 'Moins de décisions le matin, c’est plus d’énergie pour ce qui compte.' },
  { id: 'c-anti', d: 'orga', l: 3, t: 'Écris tes « anti-objectifs » : cinq choses que tu refuses que ta vie devienne.', why: 'Savoir ce qu’on fuit aide autant que savoir ce qu’on vise, et c’est plus concret.' },
  { id: 'c-notifs', d: 'orga', l: 2, t: 'Coupe toutes les notifications sauf les appels et les messages de vraies personnes.', why: 'Chaque interruption coûte plusieurs minutes de reconcentration.' },
  { id: 'c-semaine', d: 'orga', l: 2, t: 'Dimanche soir, place tes trois grandes priorités de la semaine dans ton agenda, avant tout le reste.', why: 'Ce qui a une heure dans l’agenda se fait ; le reste se repousse.' },
  // argent
  { id: 'c-abos', d: 'argent', l: 1, t: 'Parcours ton relevé bancaire du mois et résilie un abonnement que tu n’utilises plus.', why: 'Les petits prélèvements oubliés pèsent souvent des centaines d’euros par an.' },
  { id: 'c-horaire', d: 'argent', l: 2, t: 'Calcule ce que tu gagnes vraiment par heure (trajets compris) et regarde ton dernier achat à travers ce chiffre.', why: '« Ça m’a coûté 6 heures de travail » freine mieux qu’un prix.', life: ['salarie', 'independant'] },
  { id: 'c-negocier', d: 'argent', l: 3, t: 'Négocie une chose aujourd’hui : un prix, un délai, une remise. Demande poliment, une seule fois.', why: 'La plupart des gens ne demandent jamais. Le pire qui arrive, c’est un non.' },
  { id: 'c-tarif', d: 'travail', l: 3, t: 'Monte de 10 % le prix de ton prochain devis et tiens-le sans te justifier.', why: 'Les indépendants sous-facturent presque tous ; peu de clients partent pour 10 %.', life: ['independant'] },
  // travail et études
  { id: 'c-manager', d: 'travail', l: 2, t: 'Demande à ton responsable : « Qu’est-ce qui ferait la plus grosse différence dans mon travail ce mois-ci ? »', why: 'Tu découvres ce qui compte vraiment pour lui, et tu montres que tu vises l’impact.', life: ['salarie'] },
  { id: 'c-relance', d: 'travail', l: 2, t: 'Relance un client ou un contact silencieux avec une idée concrète pour lui, pas un « je reviens vers vous ».', why: 'Apporter quelque chose rouvre la porte ; relancer à vide la ferme.', life: ['independant', 'salarie'] },
  { id: 'c-rappel', d: 'etudes', l: 2, t: 'Avant ton prochain cours, écris de mémoire tout ce que tu sais du précédent, en deux minutes.', why: 'Se tester retient beaucoup mieux que relire (Karpicke & Roediger, 2008).', life: ['etudes'] },
  { id: 'c-prof', d: 'etudes', l: 3, t: 'Va voir un enseignant après le cours avec une vraie question, pas sur l’examen.', why: 'Les profs se souviennent des curieux, et ouvrent des portes (stages, recommandations).', life: ['etudes'] },
  // forme
  { id: 'c-marche', d: 'forme', l: 1, t: 'Marche dix minutes juste après ton plus gros repas.', why: 'Même quelques minutes de marche après manger réduisent le pic de sucre dans le sang (Buffey, 2022).' },
  { id: 'c-sol', d: 'forme', l: 2, t: 'Assieds-toi par terre puis relève-toi sans les mains ni les genoux. Note-toi sur 10.', why: 'Ce test assis-debout est lié à l’espérance de vie (Araújo, 2012). Refais-le dans un mois.' },
  { id: 'c-lumiere', d: 'forme', l: 1, t: 'Passe dix minutes dehors dans l’heure qui suit ton réveil.', why: 'La lumière du matin recale ton horloge interne : tu t’endors plus facilement le soir.' },
  { id: 'c-escalier', d: 'forme', l: 2, t: 'Aujourd’hui, tous les escaliers à pied, deux marches à la fois quand tu peux.', why: 'De courtes montées intenses améliorent le cardio presque autant qu’une séance.' },
  { id: 'c-tel-salle', d: 'forme', l: 2, t: 'Fais ta prochaine séance avec le téléphone au vestiaire.', why: 'Tes repos restent courts et ta concentration sur le muscle reste entière.' },
  { id: 'c-equilibre', d: 'forme', l: 1, t: 'Tiens 30 secondes sur un pied pendant que tu te brosses les dents, puis l’autre.', why: 'L’équilibre se perd vite si on ne l’entraîne pas, et se regagne aussi vite.', age: ['35-49', '50+'] },
  // culture
  { id: 'c-oeuvre', d: 'culture', l: 2, t: 'Regarde une seule œuvre dix minutes sans rien d’autre, et note dix détails.', why: 'À Harvard, Jennifer Roberts fait regarder une œuvre trois heures : on voit ce qu’on ne voyait pas.' },
  { id: 'c-contre', d: 'culture', l: 3, t: 'Écris une opinion forte que tu as, puis défends le point de vue opposé du mieux possible.', why: 'Savoir formuler la meilleure version de l’autre camp, c’est le vrai test d’une opinion.' },
  { id: 'c-etymo', d: 'culture', l: 1, t: 'Cherche d’où viennent trois mots que tu as dits aujourd’hui.', why: '« Salaire » vient du sel ; chaque mot cache une petite histoire.' },
  { id: 'c-album', d: 'culture', l: 1, t: 'Écoute un album en entier, dans l’ordre, sans rien faire d’autre.', why: 'Un album est pensé comme un tout ; on l’entend rarement comme ça.' },
  { id: 'c-expliquer', d: 'culture', l: 2, t: 'Explique à quelqu’un, sans notes, un sujet que tu crois comprendre.', why: 'On surestime ce qu’on sait jusqu’au moment de l’expliquer (Rozenblit & Keil, 2002).' },
  // langues
  { id: 'c-penser', d: 'langues', l: 2, t: 'Pendant un trajet, décris dans ta tête tout ce que tu vois en {lang}.', why: 'Ça révèle tout de suite les mots qui te manquent : note-les.', lang: true },
  { id: 'c-enreg', d: 'langues', l: 3, t: 'Enregistre-toi une minute en {lang}, réécoute et repère trois erreurs.', why: 'On ne s’entend pas en parlant ; à la réécoute, les erreurs sautent aux oreilles.', lang: true },
  { id: 'c-serie', d: 'langues', l: 1, t: 'Regarde un épisode en {lang} avec les sous-titres dans la même langue.', why: 'Lire ce qu’on entend relie l’écrit au son.', lang: true },
  // calme
  { id: 'c-ennui', d: 'calme', l: 2, t: 'Ennuie-toi volontairement quinze minutes : pas d’écran, pas de musique.', why: 'L’ennui pousse l’esprit à vagabonder, et c’est là que naissent les idées (Mann & Cadman, 2014).' },
  { id: 'c-vider', d: 'calme', l: 1, t: 'Avant de dormir, écris pendant cinq minutes tout ce que tu dois faire demain.', why: 'Écrire sa liste du lendemain aide à s’endormir plus vite (Scullin, 2018).' },
  { id: 'c-reseaux', d: 'calme', l: 3, t: 'Une journée sans réseaux sociaux. Compte combien de fois ta main cherche le téléphone.', why: 'Le chiffre surprend presque tout le monde, et c’est lui qui change les habitudes.' },
  { id: 'c-matin', d: 'calme', l: 2, t: 'Pas de téléphone pendant la première heure après le réveil.', why: 'Commencer par les autres (messages, infos), c’est leur donner ta matinée.' },
  // savoir-faire
  { id: 'c-couteau', d: 'skills', l: 1, t: 'Aiguise un couteau sur le dessous d’une tasse en céramique (l’anneau non émaillé).', why: 'Ça marche comme une pierre fine : dix passages de chaque côté, lame à 15–20°.' },
  { id: 'c-secours', d: 'skills', l: 2, t: 'Apprends la position latérale de sécurité et repère le défibrillateur le plus proche de chez toi.', why: 'En cas d’arrêt cardiaque, chaque minute sans massage fait chuter les chances de survie.' },
  { id: 'c-reparer', d: 'skills', l: 3, t: 'Répare toi-même une chose pour laquelle tu aurais payé quelqu’un : joint, chambre à air, ampoule de phare.', why: 'Une vidéo, un outil, vingt minutes : et la prochaine fois, c’est cinq.' },
  { id: 'c-noeud', d: 'skills', l: 1, t: 'Apprends le nœud de chaise : il ne glisse pas et se défait toujours, même après avoir tiré fort.', why: 'Le nœud le plus utile qui soit : bateau, bricolage, déménagement.' },
];

export const AGES = [['18-24', '18–24 ans'], ['25-34', '25–34 ans'], ['35-49', '35–49 ans'], ['50+', '50 ans et +']];
export const LIVES = [['etudes', 'Études'], ['salarie', 'Salarié'], ['independant', 'Indépendant'], ['autre', 'Autre']];
export const VIBES = [['doux', 'Petits pas'], ['ambitieux', 'Ça doit piquer un peu'], ['audace', 'Sors-moi de ma zone']];
export const PROFILE_QS = [
  { k: 'age', q: 'Ton âge, pour viser juste ?', opts: AGES },
  { k: 'life', q: 'Tu es plutôt…', opts: LIVES },
  { k: 'vibe', q: 'Tes défis, tu les veux comment ?', opts: VIBES },
  { k: 'country', q: 'Tu vis où ? Pour les bons numéros d’urgence, les papiers et la monnaie.', opts: COUNTRIES },
];

// Questions posées une par jour, après les premières : Lagom apprend la personne petit à petit.
export const LEARN_QS = [
  { k: 'frein', q: 'Quand tu prends ton téléphone pour scroller, c’est surtout parce que…', opts: [['fatigue', 'Je suis fatigué'], ['ennui', 'Je m’ennuie'], ['idees', 'Je ne sais pas quoi faire'], ['stress', 'Je stresse']] },
  { k: 'moment', q: 'Ta tête est la plus fraîche pour apprendre…', opts: [['matin', 'Le matin'], ['midi', 'En journée'], ['soir', 'Le soir']] },
  { k: 'duree', q: 'En semaine, ton temps libre ressemble à…', opts: [['miettes', 'Des miettes de 5 minutes'], ['soirees', 'Mes soirées'], ['weekend', 'Surtout le week-end']] },
  { k: 'curio', q: 'Ce qui t’attire le plus en ce moment ?', opts: [['nature', 'La nature'], ['creatif', 'Créer'], ['science', 'Comprendre le monde'], ['musique', 'La musique'], ['cuisine', 'Cuisiner'], ['jeux', 'Les jeux de tête']] },
  { k: 'social', q: 'Pour progresser, tu préfères…', opts: [['seul', 'Seul'], ['duo', 'À deux'], ['groupe', 'En groupe']] },
];

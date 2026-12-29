// Tâche 17 : chaque défi devient une mission. 2 à 4 étapes cochables, un minuteur quand c'est utile (minutes),
// une photo-souvenir optionnelle (gardée sur l'appareil, IndexedDB, jamais envoyée) et une récompense
// (points Lagom de la semaine via l'événement `challenge-done`, plus une surprise de src/surprise.jsx).
// Les défis restent le contenu (src/challenges.js) ; ce fichier ajoute seulement les étapes.
// Aucune étape ne donne de consigne médicale : pour les gestes de secours, on renvoie à un organisme officiel.
export const MISSIONS = {
  'c-conseil': { steps: ['Choisis la décision et la personne que tu admires', 'Écris ta question en une phrase précise', 'Envoie-la ou pose-la de vive voix', 'Remercie, même si tu ne suis pas le conseil'] },
  'c-dormant': { steps: ['Pense à quelqu’un perdu de vue depuis plus de deux ans', 'Retrouve un souvenir précis que vous avez en commun', 'Envoie un message qui commence par ce souvenir'] },
  'c-compliment': { steps: ['Repère un choix de quelqu’un qui t’a plu (une idée, un geste, un travail)', 'Dis-lui ce qui t’a plu, précisément, en une phrase'] },
  'c-merci': { steps: ['Choisis quelqu’un qui a compté pour toi', 'Écris ce que ça a changé, concrètement', 'Envoie le message, sans attendre de réponse'], timer: 5 },
  'c-cafe': { steps: ['Trouve quelqu’un de ton domaine que tu ne connais pas', 'Prépare une question précise à lui poser', 'Propose un café de 20 minutes, avec ta question dans le message'] },
  'c-diner': { steps: ['Choisis une date et un lieu', 'Invite trois à cinq personnes', 'Demande à chacun d’amener une personne que les autres ne connaissent pas', 'Présente les gens entre eux en arrivant'] },
  'c-parler5': { steps: ['Prépare une question ou une remarque avant de commencer', 'Prends la parole dans les cinq premières minutes'] },
  'c-presenter': { steps: ['Pense à deux personnes qui gagneraient à se connaître', 'Écris en une phrase pourquoi', 'Envoie un message à trois, ou présente-les en vrai'] },
  'c-10min': { steps: ['Choisis la tâche que tu redoutes le plus', 'Lance le minuteur et fais seulement les dix premières minutes', 'Note où tu t’es arrêté, pour reprendre facilement'], timer: 10 },
  'c-veille': { steps: ['Prépare ton sac', 'Sors tes affaires pour demain', 'Écris la première tâche de demain sur un papier bien visible'] },
  'c-anti': { steps: ['Prends une feuille et lance le minuteur', 'Écris cinq choses que tu refuses que ta vie devienne', 'Entoure celle qui te fait le plus réagir'], timer: 10 },
  'c-notifs': { steps: ['Ouvre les réglages des notifications', 'Coupe tout sauf les appels et les messages de vraies personnes', 'Garde ce réglage une journée entière'] },
  'c-semaine': { steps: ['Écris tes trois grandes priorités de la semaine', 'Donne à chacune un créneau dans ton agenda', 'Place le reste seulement après'] },
  'c-abos': { steps: ['Ouvre ton relevé bancaire du mois', 'Liste les prélèvements réguliers', 'Résilie celui que tu n’utilises plus'], timer: 15 },
  'c-horaire': { steps: ['Additionne tes heures de travail et de trajet d’une semaine', 'Divise ce que tu gagnes par ces heures', 'Regarde ton dernier achat : combien d’heures de travail ?'] },
  'c-negocier': { steps: ['Choisis une chose à négocier aujourd’hui : un prix, un délai, une remise', 'Prépare une phrase polie et précise', 'Demande une seule fois, puis tais-toi et écoute'] },
  'c-tarif': { steps: ['Calcule ton prochain devis avec 10 % de plus', 'Envoie-le sans phrase d’excuse', 'Si on discute, réponds par la valeur de ton travail, pas par une remise'] },
  'c-manager': { steps: ['Demande un court moment à ton responsable', 'Pose la question : « Qu’est-ce qui ferait la plus grosse différence dans mon travail ce mois-ci ? »', 'Note la réponse et choisis une première action'] },
  'c-relance': { steps: ['Choisis un client ou un contact silencieux', 'Trouve une idée concrète qui l’aiderait', 'Envoie-la en trois phrases au plus'] },
  'c-rappel': { steps: ['Prends une feuille, sans tes notes', 'Écris tout ce que tu sais du cours précédent pendant deux minutes', 'Compare avec tes notes et entoure ce qui manquait'], timer: 2 },
  'c-prof': { steps: ['Prépare une vraie question sur le cours, pas sur l’examen', 'Va voir l’enseignant juste après le cours'] },
  'c-marche': { steps: ['Repère ton plus gros repas de la journée', 'Juste après, marche dix minutes'], timer: 10 },
  'c-sol': { steps: ['Assieds-toi par terre, sur un sol dégagé', 'Relève-toi sans t’aider des mains ni des genoux', 'Note-toi sur 10 et écris la date pour refaire le test dans un mois'] },
  'c-lumiere': { steps: ['Dans l’heure après ton réveil, sors dehors', 'Reste dix minutes, sans regarder ton téléphone'], timer: 10 },
  'c-escalier': { steps: ['Ce matin, décide : aujourd’hui, pas d’ascenseur', 'Prends tous les escaliers à pied, deux marches à la fois quand tu peux, en tenant la rampe si besoin'] },
  'c-tel-salle': { steps: ['Prépare ta séance à l’avance (sur papier si besoin)', 'Laisse ton téléphone au vestiaire', 'Fais toute ta séance sans lui'] },
  'c-equilibre': { steps: ['Pendant le brossage des dents, tiens 30 secondes sur le pied droit', 'Puis 30 secondes sur le pied gauche, près d’un appui'], timer: 1 },
  'c-oeuvre': { steps: ['Choisis une seule œuvre (en vrai, dans un livre ou à l’écran)', 'Regarde-la dix minutes sans rien d’autre', 'Note dix détails que tu n’avais pas vus au début'], timer: 10 },
  'c-contre': { steps: ['Écris une opinion forte que tu as', 'Écris les trois meilleurs arguments du point de vue opposé', 'Note ce que tu as appris en le faisant'], timer: 15 },
  'c-etymo': { steps: ['Note trois mots que tu as dits aujourd’hui', 'Cherche leur origine dans un dictionnaire étymologique', 'Raconte la plus surprenante à quelqu’un'] },
  'c-album': { steps: ['Choisis un album et mets ton téléphone en mode avion', 'Écoute-le en entier, dans l’ordre, sans rien faire d’autre'] },
  'c-expliquer': { steps: ['Choisis un sujet que tu crois comprendre', 'Explique-le à quelqu’un, sans notes', 'Note les endroits où tu as bloqué : c’est ce qu’il te reste à apprendre'] },
  'c-penser': { steps: ['Pendant ton prochain trajet, regarde autour de toi', 'Décris dans ta tête tout ce que tu vois en {lang}', 'Note trois mots qui t’ont manqué, et cherche-les en arrivant'] },
  'c-enreg': { steps: ['Enregistre-toi une minute en {lang} sur un sujet simple', 'Réécoute l’enregistrement', 'Écris trois erreurs que tu entends'], timer: 1 },
  'c-serie': { steps: ['Choisis un épisode en {lang}', 'Mets les sous-titres dans la même langue', 'Regarde-le en entier'] },
  'c-ennui': { steps: ['Pose ton téléphone dans une autre pièce', 'Ennuie-toi quinze minutes : pas d’écran, pas de musique', 'Note une idée qui t’est venue'], timer: 15 },
  'c-vider': { steps: ['Avant de dormir, prends une feuille', 'Écris pendant cinq minutes tout ce que tu dois faire demain'], timer: 5 },
  'c-reseaux': { steps: ['Ce matin, déconnecte-toi des réseaux sociaux ou range leurs apps', 'Toute la journée, compte les fois où ta main cherche le téléphone', 'Le soir, note le total'] },
  'c-matin': { steps: ['La veille, pose ton téléphone loin du lit', 'Pendant la première heure après le réveil, ne le touche pas'] },
  'c-couteau': { steps: ['Retourne une tasse en céramique : l’anneau du dessous n’est pas émaillé', 'Passe la lame dessus, en biais, une dizaine de fois de chaque côté, lame dirigée loin de toi', 'Essuie la lame et teste sur une feuille de papier'] },
  'c-secours': { steps: ['Regarde la vidéo de la position latérale de sécurité d’un organisme officiel (Croix-Rouge ou secourisme de ton pays)', 'Entraîne-toi une fois sur un proche volontaire', 'Repère le défibrillateur le plus proche de chez toi (carte officielle ou appli de ton pays)', 'Note le numéro d’urgence de ton pays dans ton téléphone'] },
  'c-reparer': { steps: ['Choisis la réparation : joint, chambre à air, ampoule de phare…', 'Regarde un tutoriel et réunis le matériel', 'Répare, en coupant l’eau ou l’électricité si besoin'] },
  'c-noeud': { steps: ['Prends une corde ou un lacet', 'Suis un schéma du nœud de chaise, lentement', 'Refais-le trois fois sans regarder'] },
};

// Étapes de repli si un défi n'a pas (encore) d'étapes : la mission existe pour tous les défis.
const FALLBACK = ['Choisis le moment où tu le fais aujourd’hui', 'Fais-le', 'Note en un mot comment ça s’est passé'];
export function missionOf(id, langFr = '') {
  const m = MISSIONS[id] || { steps: FALLBACK };
  return { steps: m.steps.map((s) => s.replace('{lang}', langFr)), timer: m.timer || 0 };
}

// État local de la mission du jour : étapes cochées, par jour et par défi (clé `lagom-mission`).
const KEY = 'lagom-mission';
const rd = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
export function missionState(id, day) { const s = rd(); return s.day === day && s.id === id ? s : { id, day, done: [] }; }
export function saveMissionState(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

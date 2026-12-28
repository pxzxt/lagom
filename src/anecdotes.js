// « Le savais-tu ? » : anatomy and training facts shown during sets, rests, exercise pages and on the body map.
// Facts chosen for being solid (anatomy textbooks, well-replicated training research); studies are named when cited.
import { TARGET } from './training-data.js';

export const MUSCLE_FACTS = {
  gluteal: [
    'Le grand fessier est le muscle le plus volumineux du corps humain : c’est lui qui te redresse quand tu montes un escalier ou te relèves d’une chaise.',
    'Le moyen fessier, sur le côté de la hanche, empêche ton bassin de basculer à chaque pas : quand il est faible, la hanche opposée s’affaisse en marchant.',
  ],
  quadriceps: [
    'Le quadriceps a quatre chefs, d’où son nom. Un seul, le droit fémoral, croise aussi la hanche : c’est pour ça qu’il s’étire mieux bassin basculé en arrière.',
    'Le plus long muscle du corps passe juste à côté du quadriceps : le sartorius, ou « muscle du tailleur », qui sert à s’asseoir en tailleur.',
  ],
  hamstring: [
    'Les ischio-jambiers tirent leur nom de l’ischion, l’os sur lequel tu es assis : ils s’y attachent tous les trois.',
    'Les ischio-jambiers travaillent surtout en freinant : en sprint, ils retiennent la jambe qui part en avant, d’où leurs déchirures fréquentes.',
  ],
  calves: [
    'Gastrocnémien vient du grec « ventre de la jambe ». Il croise le genou, le soléaire en dessous non : genou plié, c’est surtout le soléaire qui travaille.',
    'On surnomme le mollet le « deuxième cœur » : en se contractant, il pousse le sang des jambes vers le haut, grâce aux valvules des veines.',
  ],
  'left-soleus': [], 'right-soleus': [],
  chest: [
    'Le grand pectoral a deux parties : la portion haute (claviculaire) travaille davantage quand on pousse vers le haut, d’où le développé incliné.',
    'Sous le grand pectoral se cache le petit pectoral : trop raide, il tire l’épaule vers l’avant et arrondit le haut du dos.',
  ],
  triceps: [
    'Le triceps représente la plus grande partie du volume du bras, bien plus que le biceps : pour des bras plus épais, c’est lui qu’il faut travailler.',
    'Un des trois chefs du triceps, le long chef, s’attache à l’omoplate : il travaille davantage bras levés au-dessus de la tête.',
  ],
  biceps: [
    'Le biceps ne fait pas que plier le coude : c’est aussi le plus puissant muscle pour tourner la paume vers le haut, comme pour visser.',
    'Biceps veut dire « deux têtes » : l’une d’elles passe par-dessus l’épaule, dans une gouttière de l’os du bras.',
  ],
  'front-deltoids': [
    'Le deltoïde doit son nom à la lettre grecque delta, Δ, à cause de sa forme triangulaire.',
    'L’épaule est l’articulation la plus mobile du corps, et donc la moins stable : ce sont surtout les muscles autour qui la tiennent.',
  ],
  'back-deltoids': [
    'L’arrière de l’épaule est souvent le parent pauvre de l’entraînement : on pousse beaucoup plus qu’on ne tire, ce qui fait rouler les épaules vers l’avant.',
    'La coiffe des rotateurs compte quatre petits muscles : sus-épineux, sous-épineux, petit rond et sous-scapulaire. Ils recentrent la tête de l’humérus à chaque mouvement.',
  ],
  trapezius: [
    'Le trapèze doit son nom à sa forme : les deux côtés réunis dessinent un losange, du crâne au milieu du dos.',
    'Le haut du trapèze ne sert pas qu’à hausser les épaules : il fait tourner l’omoplate vers le haut quand tu lèves le bras au-dessus de la tête.',
    'Une tête pèse autour de 5 kg. Penchée vers un écran, elle exerce une charge bien plus lourde sur la nuque : selon une modélisation (Hansraj, 2014), jusqu’à 27 kg à 60°.',
  ],
  'upper-back': [
    'Grand dorsal vient du latin latissimus dorsi, « le plus large du dos » : c’est le muscle des nageurs et des grimpeurs.',
    'Les rhomboïdes, entre les omoplates, les rapprochent l’une de l’autre : ce sont eux qu’on sent quand on « serre les omoplates » en rowing.',
  ],
  'lower-back': [
    'Les érecteurs du rachis courent sur toute la longueur de la colonne, en trois colonnes de chaque côté : ils travaillent dès que tu te penches en avant.',
    'Le chercheur Stuart McGill, spécialiste du dos, conseille des gainages courts et répétés, autour de 10 secondes, plutôt qu’une longue planche qui s’effondre.',
  ],
  abs: [
    'Le grand droit de l’abdomen est coupé par des bandes de tendon : ce sont elles qui dessinent les « tablettes ». Elles sont là chez tout le monde, cachées ou non.',
    'Le muscle le plus profond du ventre, le transverse, entoure la taille comme une ceinture : il se contracte juste avant que tu bouges un bras ou une jambe.',
  ],
  obliques: [
    'Les fibres de l’oblique externe vont dans le même sens que tes doigts quand tu mets les mains dans les poches de devant.',
    'Les obliques font tourner et pencher le buste, mais surtout l’empêchent de tourner : c’est leur rôle principal quand tu portes une charge d’un seul côté.',
  ],
  forearm: [
    'L’avant-bras compte une vingtaine de muscles : la plupart des mouvements des doigts sont commandés par des muscles situés dans l’avant-bras, reliés par de longs tendons.',
    'La force de préhension est l’un des meilleurs marqueurs de santé générale étudiés : elle est associée à la longévité dans de grandes études de population.',
  ],
  adductor: ['Les adducteurs rapprochent les jambes, mais ils aident aussi à se relever d’un squat profond.'],
};

export const EX_FACTS = {
  pompes: ['Dans une pompe classique, tes mains portent environ deux tiers de ton poids, d’après des mesures sur plateforme de force. Mains surélevées sur un banc, c’est beaucoup moins : une bonne façon de progresser.'],
  planche: ['Plus long n’est pas mieux : une planche parfaite de 20 secondes vaut mieux qu’une planche d’une minute où le bas du dos se creuse.'],
  rdl: ['Le soulevé de terre roumain doit son nom à un haltérophile roumain, Nicu Vlad, qui faisait ce mouvement en 1990 dans une salle de San Francisco : personne ne savait comment l’appeler.'],
  fente: ['On attribue le nom de fente « bulgare » aux haltérophiles bulgares qui l’utilisaient beaucoup. Une jambe à la fois, elle corrige les déséquilibres entre les deux côtés.'],
  pont: ['Le hip thrust, cousin du pont fessier sur un banc, a été popularisé dans les années 2000 par le chercheur et coach Bret Contreras, surnommé « The Glute Guy ».'],
  facepull: ['On pousse souvent bien plus qu’on ne tire. Le face pull rééquilibre en travaillant l’arrière des épaules et les muscles qui tournent le bras vers l’extérieur.'],
  pushplus: ['Le dentelé antérieur, que travaille la pompe « plus », est surnommé « le muscle du boxeur » : il projette l’omoplate en avant quand on frappe. Faible, il laisse l’omoplate se décoller.'],
  wallslide: ['Lever le bras au-dessus de la tête demande que l’omoplate tourne vers le haut. Le bas du trapèze et le dentelé, que travaille ce mouvement, en sont les moteurs.'],
  ange_mur: ['L’ange au mur fait travailler le trapèze inférieur, le muscle qui tire l’omoplate vers le bas. Chez les gens qui ont les épaules « remontées », il est souvent endormi pendant que le trapèze supérieur fait tout le travail.', 'Si ton bas du dos décolle du mur quand tu lèves les bras, ce n’est pas l’épaule qui bloque : c’est le haut du dos qui manque de mobilité.'],
  ecartes_elast: ['Pour garder une épaule saine, beaucoup de kinés conseillent environ deux tirages pour une poussée : on fait presque tous trop de pectoraux et pas assez d’arrière d’épaule.'],
  serre_omo: ['Les rhomboïdes, entre les omoplates, sont étirés toute la journée quand on est penché sur un écran. La douleur « entre les omoplates » vient souvent d’un muscle trop faible, pas trop court.'],
  mains_dos: ['Le petit pectoral, sous le grand, tire l’épaule vers l’avant quand il est raide. C’est lui qu’on vise en ouvrant la poitrine.'],
  respi_ventre: ['Le diaphragme fait environ 20 000 respirations par jour. Quand il travaille mal, les muscles du cou et les trapèzes prennent le relais à chaque inspiration.'],
  chin_tuck: ['Rentrer le menton réveille les fléchisseurs profonds du cou, de petits muscles collés aux vertèbres qui s’endorment quand la tête part en avant devant l’écran.'],
  shrug: ['Dans une étude danoise sur des employées aux tâches répétitives souffrant du trapèze (Andersen et al., 2008), dix semaines de renforcement ciblé, haussements d’épaules compris, ont réduit la douleur d’environ 80 %, bien plus que du vélo.'],
  squat_pdc: ['Se relever du sol sans les mains est un geste que beaucoup perdent avec l’âge : le squat est l’exercice qui l’entretient le plus directement.'],
  jumping: ['Les sauts répétés envoient de petits chocs aux os : c’est un des stimuli qui les aident à rester denses.'],
  ytw: ['Y, T, W : chaque lettre change l’angle du bras et donc la partie du trapèze et de l’épaule qui travaille le plus.'],
  re_elast: ['Le sous-épineux et le petit rond, qui font tourner le bras vers l’extérieur, sont parmi les muscles de la coiffe les plus sollicités pour stabiliser une épaule opérée.'],
  thoracique: ['Le haut du dos est fait pour tourner : chaque vertèbre thoracique permet quelques degrés de rotation. Quand il se raidit, ce sont le bas du dos et le cou qui compensent.'],
  ext_thor: ['Rester penché sur un écran arrondit le haut du dos. S’ouvrir quelques minutes sur un rouleau fait l’inverse, sans effort.'],
  etir_trap: ['Étirer longtemps juste avant un effort de force peut faire baisser un peu la force du muscle étiré. Les étirements longs se placent plutôt après la séance ou le soir.'],
  etir_ischio: ['La souplesse progresse surtout parce que le système nerveux tolère mieux l’étirement, plus que parce que le muscle s’allonge vraiment.'],
  tractions: ['Les tractions sont l’un des rares exercices où tu soulèves tout ton poids avec le haut du corps : une machine d’assistance ou un élastique permet d’y arriver progressivement.'],
  presse: ['Sur la presse, la position des pieds change les muscles : plus haut sur la plateforme, plus de fessiers et d’ischio-jambiers ; plus bas, plus de quadriceps.'],
};

export const TRAINING_FACTS = [
  'Les premières semaines, tu gagnes de la force surtout parce que ton cerveau apprend à recruter tes muscles, avant même qu’ils grossissent.',
  'On est plus fort en freinant une charge qu’en la soulevant : descendre lentement est une façon simple de rendre un exercice plus dur.',
  'Le muscle se construit pendant la récupération, pas pendant la séance : le sommeil fait partie de l’entraînement.',
  'S’arrêter une à trois répétitions avant l’échec donne des gains proches de l’échec total, avec beaucoup moins de fatigue.',
  'Le repos entre les séries compte : pour la force et le volume, deux à trois minutes entre les séries lourdes donnent souvent de meilleurs résultats qu’une minute.',
];

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0); };
export function factsFor(exId) {
  const t = TARGET[exId] || { p: [], s: [] };
  return [...(EX_FACTS[exId] || []), ...t.p.flatMap((m) => MUSCLE_FACTS[m] || [])];
}
// one fact, stable for a given key so it does not flicker between renders
export function factFor(exId, salt = '') {
  const list = factsFor(exId);
  const all = list.length ? list : TRAINING_FACTS;
  return all[hash(exId + salt) % all.length];
}
export function trainingFact(salt = '') { return TRAINING_FACTS[hash('t' + salt) % TRAINING_FACTS.length]; }
export const ZONE_MUSCLES = { trapezius: 'trapezius', upper_back: 'upper-back', lats: 'upper-back', lower_back: 'lower-back', deltoids: 'front-deltoids', deltoids_back: 'back-deltoids', pectoralis: 'chest', biceps: 'biceps', triceps: 'triceps', forearms: 'forearm', forearms_back: 'forearm', rectus_abdominis: 'abs', obliques: 'obliques', quadriceps: 'quadriceps', hamstrings: 'hamstring', glutes: 'gluteal', calves: 'calves', calves_back: 'calves' };
export function zoneFact(zoneId) { const l = MUSCLE_FACTS[ZONE_MUSCLES[zoneId]] || []; return l.length ? l[hash(zoneId + new Date().toDateString()) % l.length] : null; }

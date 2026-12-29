// Tâche 15 : le guide de Lagom. Tova, un petit galet au trait (personnage original, dessiné pour Lagom :
// une pierre ronde, deux points pour les yeux, un trait pour le sourire, une pousse sur la tête).
// Ton : exigeant, drôle, bienveillant, tutoiement. Jamais culpabilisant : pas de reproche, pas de « tu aurais dû »,
// pas de comparaison avec les autres, pas de série qui punit. Jamais deux fois de suite la même réplique
// dans une même situation (la dernière est gardée sur l'appareil, clé `lagom-guide-last`).
export const GUIDE_NAME = 'Tova';

export const LINES = {
  // au-dessus des propositions, en journée
  propose: [
    'J’ai trié pour toi. La première est la plus maline, les autres ne sont pas mal non plus.',
    'Des idées, zéro obligation. Mais je parie sur la première.',
    'Ton pouce voulait scroller. On lui trouve mieux ?',
    'Petit, faisable, maintenant. C’est comme ça qu’on avance.',
    'Je ne te demande pas une heure. Je te demande de commencer.',
    'Choisis celle qui te fait le moins soupirer. C’est déjà une victoire.',
    'Le cerveau aime finir ce qu’il commence. Donne-lui un début.',
    'Si aucune ne te plaît, passe : j’apprends de tes « non » aussi.',
    'Pas besoin d’être motivé pour commencer. La motivation arrive en route.',
    'Une minute de vrai vaut mieux qu’une heure de « plus tard ».',
    'J’ai choisi selon ton temps et ton énergie. Dis-moi si je me trompe.',
    'Tu as un peu de temps devant toi. Fais-en quelque chose dont tu seras fier ce soir.',
    'Je suis un caillou, mais je sais reconnaître une bonne idée. Regarde la première.',
    'Rien d’héroïque ici. Juste un pas de plus que tout à l’heure.',
    'Je te connais un peu mieux chaque jour. Celles-ci, je les ai pensées pour toi.',
    'Prends celle qui tient dans ton temps. Les grandes, on les garde pour un autre jour.',
    'Exigeant, moi ? Juste un peu. Allez, une seule.',
    'Le plus dur, c’est le bouton « Faire ». Après, ça roule.',
    'Tu peux aussi passer. Je ne boude pas, je prends note.',
    'Tes futurs toi te remercient d’avance. Enfin, je crois. Je leur demanderai.',
  ],
  // le matin (avant 10 h)
  matin: [
    'Bonjour. Une petite chose maintenant, et ta journée part du bon pied.',
    'Le matin, ton cerveau est tout neuf. Profites-en avant les emails.',
    'Café, eau ou rien : peu importe. Une activité, et on est lancés.',
    'Les premières minutes de la journée valent double. Je ne l’ai pas inventé, enfin pas tout.',
    'Avant de regarder ce que font les autres, fais un truc pour toi.',
    'Réveillé ? Moi je suis un caillou, je suis toujours réveillé. On y va ?',
    'Le monde peut attendre cinq minutes. Ton cerveau, lui, a faim.',
    'Commencer tôt, c’est se donner de l’avance, pas de la pression.',
  ],
  // le soir (après 21 h)
  soir: [
    'La journée se termine. Un petit truc doux pour finir, ou du repos : les deux sont bien.',
    'Le soir, on choisit léger. Ton sommeil fera le reste du travail.',
    'Ce que tu apprends avant de dormir, ton cerveau le range pendant la nuit.',
    'Pas de grand projet à cette heure-ci. Juste de quoi finir sur une bonne note.',
    'Si tu es fatigué, va dormir. C’est aussi une excellente décision.',
    'Une page, un mot, une respiration. Puis on pose le téléphone.',
    'Bonsoir. Tu as fait ta journée ; ce qui vient maintenant, c’est du bonus.',
    'Doucement. Le soir n’est pas fait pour battre des records.',
  ],
  // à côté d'une proposition « Nouveau pour toi »
  nouveau: [
    'Celle-là, tu ne l’as jamais essayée. Curieux ?',
    'Nouveau pour toi. Le pire qui puisse arriver, c’est que tu n’aimes pas.',
    'Je glisse une nouveauté. On ne sait jamais, tu pourrais adorer.',
    'Je teste une idée sur toi. Dis-moi franchement ce que tu en penses.',
    'Un peu d’inconnu dans ta journée. Juste ce qu’il faut.',
    'Tu as fait le tour de tes habitudes ? Voilà un nouveau coin à explorer.',
    'Pas encore essayé. C’est souvent comme ça que commencent les bonnes histoires.',
    'Nouveauté du jour. Je l’ai choisie petite, pour que ce soit facile de dire oui.',
    'Je mise sur ta curiosité. Elle a très bon goût.',
    'Tu ne sauras pas si tu aimes sans essayer une fois.',
    'Un truc neuf, cinq minutes, aucun risque. Marché conclu ?',
    'Ton cerveau adore la nouveauté. Fais-lui plaisir.',
    'Je t’ouvre une porte. Tu peux la refermer si la pièce ne te plaît pas.',
    'Nouveau ne veut pas dire difficile. Celle-là est faite pour débuter.',
    'Un détour par ici ? Les meilleures trouvailles se font en chemin.',
    'Rien n’est verrouillé : je te montre juste ce que tu n’as pas encore vu.',
  ],
  // fin d'une activité (série, savoir, séance)
  fin: [
    'Fait. Tu vois, ce n’était pas si terrible.',
    'Bien joué. Tu viens de choisir mieux que ton pouce.',
    'Voilà. Une chose faite, et tu peux en être fier.',
    'Je note. Et je suis impressionné, pour un caillou.',
    'C’est exactement comme ça qu’on progresse : une fois, puis encore une fois.',
    'Bravo. Ton futur toi vient de prendre de l’avance.',
    'Fini ! Le plus dur, c’était de commencer, et tu l’as fait.',
    'Pas parfait ? Pas grave. Fait, c’est mieux que parfait.',
    'Tu as tenu jusqu’au bout. Ça compte plus que le score.',
    'Je ne fais pas de compliments au hasard. Celui-là, tu le mérites.',
    'Ton cerveau vient de faire du sport. Il dit merci, je traduis.',
    'Une de faite. On s’arrête là ou on enchaîne ? Les deux sont de bons choix.',
    'Tu sais ce qui est rare ? Faire ce qu’on avait dit. Tu viens de le faire.',
    'Les erreurs, c’est le moment où on apprend vraiment. Bonne séance.',
    'Encore une brique posée. Le mur avance, même si on ne le voit pas encore.',
    'Joli. Je savais que tu en étais capable, mais c’est bien de le voir.',
    'Respire, savoure. Tu viens de reprendre du temps pour toi.',
    'Ce que tu viens de faire, personne ne peut te l’enlever.',
    'Tu as été plus fort que l’envie de faire autre chose. Respect.',
    'Excellent travail. Maintenant, va boire un verre d’eau. Ordre du caillou.',
    'Un petit pas pour toi, un grand pas pour… toi aussi, en fait.',
    'À la prochaine. Quand tu veux, je suis là.',
    'Bien. Même un mauvais jour, faire un peu, c’est gagner.',
    'Séance terminée. Ton cerveau range tout ça pendant que tu fais autre chose.',
    'Si c’était difficile, c’était utile. Si c’était facile, je monterai un peu le niveau.',
    'Fini. Pose le téléphone deux minutes, tu l’as bien gagné.',
    'Je suis fier de toi. Et je ne suis pas du genre à le dire souvent.',
    'Mission accomplie. Je te laisse savourer, je reste dans ma poche.',
  ],
};

const KEY = 'lagom-guide-last';
const readLast = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };

// Une réplique pour cette situation, jamais la même que la dernière fois (pour cette situation).
export function say(sit, rnd = Math.random) {
  const list = LINES[sit] || LINES.propose;
  const last = readLast();
  let i = Math.floor(rnd() * list.length);
  if (list.length > 1 && i === last[sit]) i = (i + 1 + Math.floor(rnd() * (list.length - 1))) % list.length;
  try { localStorage.setItem(KEY, JSON.stringify({ ...last, [sit]: i })); } catch (e) {}
  return list[i];
}

// Situation des propositions selon l'heure.
export const proposeSit = (h = new Date().getHours()) => (h >= 5 && h < 10 ? 'matin' : h >= 21 || h < 5 ? 'soir' : 'propose');

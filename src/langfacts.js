// « Le savais-tu ? » sur chaque langue : ce qui la rend unique, en une phrase.
const F = {
  sv: [
    '« Lagom » se traduit mal : « juste ce qu’il faut, ni trop ni trop peu ». C’est presque une philosophie en Suède.',
    'Le suédois a un accent de hauteur : « anden » (le canard) et « anden » (l’esprit) ne se distinguent que par la mélodie.',
    'Dans les années 1960–70, la « du-reformen » a fait disparaître le vouvoiement : on tutoie presque tout le monde, même son médecin.',
    'Å, Ä et Ö sont des lettres à part entière, rangées après le Z : dans un dictionnaire, cherche-les à la fin.',
    'Un Suédois et un Norvégien se comprennent en grande partie, chacun parlant sa propre langue.',
    '« Fika » est à la fois un nom et un verbe : la pause café avec quelque chose à grignoter, souvent deux fois par jour au travail.',
    'L’article défini se colle à la fin du mot : « hus » (une maison), « huset » (la maison).',
  ],
  ru: [
    'Le russe n’a pas d’article : « дом » veut dire à la fois « une maison » et « la maison ».',
    'Au présent, le verbe « être » disparaît : « Я студент », c’est « Je (suis) étudiant ».',
    'L’accent tonique peut changer de place dans un même mot : рука́ (la main), ру́ки (les mains).',
    '« Спасибо » vient de « спаси Бог » : « que Dieu (te) sauve ».',
    'Un « о » sans accent se prononce presque « a » : молоко́ se dit « malako ».',
    'Le « ё » est souvent écrit « е » dans les livres : seul le contexte dit comment prononcer. C’est pour ça que Lagom marque les accents.',
    'Les verbes vont par paires : писа́ть (écrire, en cours) et написа́ть (avoir fini d’écrire).',
  ],
  it: [
    'L’italien standard vient du florentin de Dante, Pétrarque et Boccace.',
    'Les consonnes doubles changent le sens : « pala » (pelle) et « palla » (balle), « caro » (cher) et « carro » (char).',
    '« Ciao » vient du vénitien « s-ciavo » : « (je suis votre) serviteur ».',
    '« Magari » n’a pas d’équivalent exact : « peut-être », « si seulement », « j’aimerais bien », selon le ton.',
    'On omet souvent le sujet : « Parlo italiano » suffit, la terminaison dit déjà qui parle.',
    'L’italien se prononce presque comme il s’écrit : ce que tu sais lire, tu sais le dire.',
  ],
  es: [
    'Le « ñ » vient d’un petit « n » que les copistes écrivaient au-dessus d’un autre « n » pour gagner de la place.',
    'Le « ¿ » à l’envers a été adopté par la Real Academia au XVIIIe siècle : on sait dès le début qu’on pose une question.',
    '« Ojalá » vient de l’arabe « si Dieu le veut ». L’espagnol garde des milliers de mots arabes, comme « aceite » (huile) ou « almohada » (oreiller).',
    'L’espagnol est la deuxième langue au monde par le nombre de locuteurs natifs, après le mandarin.',
    'Deux verbes « être » : ser pour ce qu’on est, estar pour l’état du moment. « Es aburrido » (il est ennuyeux), « está aburrido » (il s’ennuie).',
    'En Espagne, « z » et « c » devant e/i se disent comme le « th » anglais ; en Amérique latine, comme un « s ».',
  ],
  zh: [
    'Quatre tons plus un ton neutre : mā (mère), má (chanvre), mǎ (cheval), mà (gronder).',
    'Environ un millier de caractères suffit pour lire la grande majorité d’un texte courant.',
    'Les caractères simplifiés datent des années 1950–60 ; Taïwan et Hong Kong gardent les traditionnels.',
    'Pas de conjugaison : 我去, 你去, 他去 (wǒ qù, nǐ qù, tā qù), le verbe ne change jamais.',
    'Deux troisièmes tons de suite : le premier devient un deuxième ton. 你好 se dit « ní hǎo ».',
    'Beaucoup de caractères mêlent un élément de sens et un élément de son : 妈 (mā, mère) = 女 (femme) + 马 (mǎ).',
  ],
  en: [
    'Après 1066, le français a régné trois siècles à la cour d’Angleterre : d’où « pork » (porc) pour la viande, mais « pig » pour l’animal.',
    '« ough » se prononce d’au moins six façons : though, through, tough, cough, bough, thought.',
    'Faux amis à surveiller : « actually » = en fait, « eventually » = finalement, « library » = bibliothèque.',
    'L’anglais n’a pas d’académie : aucun organisme officiel ne fixe la langue, les dictionnaires suivent l’usage.',
    'Ce qui sonne natif, c’est surtout l’accent de phrase : on appuie sur les mots importants et on avale les petits.',
  ],
};
export function langFact(code, salt = '') {
  const l = F[code]; if (!l) return null;
  const d = new Date(); const k = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  let h = k; for (const c of salt) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return l[h % l.length];
}
// pour l'export vers l'app native (tâche 10, tools/export-native.mjs)
export const LANG_FACTS = F;

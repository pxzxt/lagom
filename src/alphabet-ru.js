// Learn to read Cyrillic before the first word: five short parts, from the letters that look
// and sound like English to the ones that look familiar but sound different, then the new shapes.
// Each part: meet the letters (sound + a word), then recognise them, then read real words.
export const ALPHABET = [
  {
    id: 'a1', title: 'Five letters you already know',
    intro: 'These look and sound almost like English.',
    letters: [
      ['А', 'а', 'a as in “father”', 'ма́ма', 'mum'],
      ['К', 'к', 'k as in “kit”', 'кот', 'cat'],
      ['М', 'м', 'm as in “man”', 'ма́ма', 'mum'],
      ['О', 'о', 'o as in “more” (sounds like a when not stressed)', 'кот', 'cat'],
      ['Т', 'т', 't as in “top”', 'там', 'there'],
    ],
    read: [['мама', 'mum'], ['кот', 'cat'], ['там', 'there'], ['атом', 'atom'], ['кома', 'coma']],
  },
  {
    id: 'a2', title: 'False friends',
    intro: 'They look like English letters — but sound different. The trickiest part, and it’s short.',
    letters: [
      ['В', 'в', 'v as in “van” — not b!', 'вода́', 'water'],
      ['Е', 'е', 'ye as in “yes”', 'нет', 'no'],
      ['Н', 'н', 'n as in “no” — not h!', 'нет', 'no'],
      ['Р', 'р', 'r, rolled — not p!', 'метро́', 'metro'],
      ['С', 'с', 's as in “sun” — not k!', 'суп', 'soup'],
      ['У', 'у', 'oo as in “boot” — not y!', 'суп', 'soup'],
      ['Х', 'х', 'kh, like the ch in Scottish “loch”', 'хлеб', 'bread'],
    ],
    read: [['метро', 'metro'], ['нет', 'no'], ['сок', 'juice'], ['ресторан', 'restaurant'], ['сахар', 'sugar'], ['торт', 'cake'], ['вето', 'veto']],
  },
  {
    id: 'a3', title: 'New shapes',
    intro: 'Letters that don’t exist in English, but stand for familiar sounds.',
    letters: [
      ['Б', 'б', 'b as in “bank”', 'банк', 'bank'],
      ['Г', 'г', 'g as in “go”', 'го́род', 'city'],
      ['Д', 'д', 'd as in “door”', 'дом', 'house'],
      ['З', 'з', 'z as in “zoo”', 'зоопа́рк', 'zoo'],
      ['И', 'и', 'ee as in “see”', 'такси́', 'taxi'],
      ['Й', 'й', 'y as in “boy”', 'чай', 'tea'],
      ['Л', 'л', 'l as in “lamp”', 'ла́мпа', 'lamp'],
      ['П', 'п', 'p as in “park”', 'парк', 'park'],
      ['Ф', 'ф', 'f as in “photo”', 'фо́то', 'photo'],
    ],
    read: [['банк', 'bank'], ['парк', 'park'], ['такси', 'taxi'], ['лампа', 'lamp'], ['фото', 'photo'], ['футбол', 'football'], ['доктор', 'doctor'], ['Москва', 'Moscow'], ['кино', 'cinema']],
  },
  {
    id: 'a4', title: 'Sounds English writes with two letters',
    intro: 'Russian has one letter for sh, ch, ts, zh, ya, yu…',
    letters: [
      ['Ж', 'ж', 'zh, like the s in “pleasure”', 'журна́л', 'magazine'],
      ['Ц', 'ц', 'ts as in “cats”', 'центр', 'centre'],
      ['Ч', 'ч', 'ch as in “chair”', 'чай', 'tea'],
      ['Ш', 'ш', 'sh as in “shop”', 'шокола́д', 'chocolate'],
      ['Щ', 'щ', 'a long, soft sh (as in “fresh sheets”)', 'борщ', 'borscht'],
      ['Ы', 'ы', 'a deep i — say “ee” with your tongue pulled back', 'ты', 'you'],
      ['Э', 'э', 'e as in “bet”', 'э́то', 'this is'],
      ['Ю', 'ю', 'yu as in “you”', 'меню́', 'menu'],
      ['Я', 'я', 'ya as in “yard”', 'я', 'I'],
      ['Ё', 'ё', 'yo as in “yoghurt” — always stressed', 'ещё', 'more'],
    ],
    read: [['чай', 'tea'], ['шоколад', 'chocolate'], ['центр', 'centre'], ['журнал', 'magazine'], ['борщ', 'borscht'], ['пицца', 'pizza'], ['меню', 'menu'], ['это', 'this is'], ['хоккей', 'hockey']],
  },
  {
    id: 'a5', title: 'Two silent signs, and reading',
    intro: 'Two letters with no sound of their own. Then you can read any Russian word.',
    letters: [
      ['Ь', 'ь', 'soft sign: makes the consonant before it soft (a hint of y)', 'день', 'day'],
      ['Ъ', 'ъ', 'hard sign: a tiny break before ye, yo, yu, ya (rare)', 'подъе́зд', 'entrance'],
    ],
    read: [['день', 'day'], ['соль', 'salt'], ['учитель', 'teacher'], ['подъезд', 'entrance'], ['спасибо', 'thank you'], ['привет', 'hi'], ['телефон', 'phone'], ['университет', 'university']],
  },
];

// stress for the reading words (shown as an accent, like everywhere in Lagom)
export const READ_STRESS = { мама: 1, атом: 0, кома: 1, метро: 4, ресторан: 6, сахар: 1, вето: 1, такси: 4, лампа: 1, фото: 1, футбол: 4, доктор: 1, москва: 5, кино: 3, шоколад: 5, журнал: 4, пицца: 1, меню: 3, это: 0, хоккей: 4, учитель: 2, подъезд: 4, спасибо: 4, привет: 4, телефон: 5, университет: 9 };

export const alphabetTexts = () => {
  const t = new Set();
  for (const g of ALPHABET) { g.letters.forEach((l) => t.add(l[3].replace(/\u0301/g, ''))); g.read.forEach(([w]) => t.add(w)); }
  return [...t];
};

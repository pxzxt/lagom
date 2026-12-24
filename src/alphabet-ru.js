// Reading Cyrillic, gently: eight short parts of about three minutes, one or two a day.
// Each letter comes with a picture-like memory hook, and every few letters unlock real words
// the learner already knows from English (метро, такси, кофе…), so reading feels like decoding,
// not memorising. Words can be learned from day one: until a letter is learned, Lagom shows the
// Latin spelling under Russian text (see translit.js) and the hint fades letter by letter.
//
// letter: [upper, lower, sound, memory hook, example word (' after the stressed vowel), meaning, trap?]
// read:   [word (' after the stressed vowel), meaning]
export const ALPHABET = [
  {
    id: 'b1', title: 'Five letters you already know', minutes: 2,
    intro: 'They look and sound just like English. You can already read your first Russian words.',
    letters: [
      ['А', 'а', 'a as in “father”', 'Same as English.', "ма'ма", 'mum'],
      ['К', 'к', 'k as in “kit”', 'Same as English.', 'кот', 'cat'],
      ['М', 'м', 'm as in “man”', 'Same as English.', "ма'ма", 'mum'],
      ['О', 'о', 'o as in “more”', 'Same as English — but when it is not stressed it sounds like a.', 'кот', 'cat'],
      ['Т', 'т', 't as in “top”', 'Same as English.', 'там', 'there'],
    ],
    read: [["ма'ма", 'mum'], ["а'том", 'atom'], ['кот', 'cat'], ['там', 'there'], ['так', 'so, like this']],
  },
  {
    id: 'b2', title: 'Four false friends', minutes: 3,
    intro: 'They look like English letters but sound different. Four only — the hooks make them easy.',
    letters: [
      ['Р', 'р', 'r, a rolled r', 'Looks like P, but it is R — a P that rolls its tongue: rrr.', 'торт', 'cake', 'p as in “park”'],
      ['С', 'с', 's as in “sun”', 'Always the C of “city” — never k.', 'сок', 'juice', 'k as in “kit”'],
      ['Н', 'н', 'n as in “no”', 'Looks like H, but it is N — the bar is a little bridge to “no”.', 'нос', 'nose', 'h as in “hat”'],
      ['У', 'у', 'oo as in “boot”', 'Looks like y — think of a cup you say “oo” into.', 'суп', 'soup', 'y as in “yes”'],
    ],
    read: [['торт', 'cake'], ["мото'р", 'motor'], ["ко'смос", 'space, cosmos'], ['Марс', 'Mars'], ['курс', 'course'], ['сок', 'juice'], ['нос', 'nose']],
  },
  {
    id: 'b3', title: 'Four more look-alikes', minutes: 3,
    intro: 'Two more false friends, and two letters borrowed from Greek and from X.',
    letters: [
      ['В', 'в', 'v as in “van”', 'Looks like B, but it is V — a B that buzzes: vvv.', 'вот', 'here is', 'b as in “bank”'],
      ['Е', 'е', 'ye as in “yes”', 'Like the E you know, with a little y in front.', 'нет', 'no'],
      ['П', 'п', 'p as in “park”', 'The Greek letter pi, π — it is P.', 'парк', 'park', 'n as in “no”'],
      ['Х', 'х', 'kh, like “loch”', 'Looks like X — the throaty sound of Scottish “loch”.', 'хор', 'choir', 'ks as in “box”'],
    ],
    read: [["метро'", 'metro'], ['спорт', 'sport'], ['парк', 'park'], ['суп', 'soup'], ["Москва'", 'Moscow'], ["рестора'н", 'restaurant'], ["па'спорт", 'passport']],
  },
  {
    id: 'b4', title: 'New shapes, easy sounds', minutes: 3,
    intro: 'New-looking letters for sounds you know well.',
    letters: [
      ['И', 'и', 'ee as in “see”', 'A backwards N — and it says “ee”.', "такси'", 'taxi'],
      ['Л', 'л', 'l as in “lamp”', 'Like the Greek lambda, Λ — it is L.', "лимо'н", 'lemon'],
      ['Д', 'д', 'd as in “door”', 'A little house on two feet — дом means house.', 'дом', 'house'],
      ['Б', 'б', 'b as in “bank”', 'A b with a hat on.', 'банк', 'bank', 'v as in “van”'],
      ['Г', 'г', 'g as in “go”', 'An upside-down L, pointing the way: g as in “go”.', "гита'ра", 'guitar'],
    ],
    read: [["такси'", 'taxi'], ["кино'", 'cinema'], ["ра'дио", 'radio'], ['банк', 'bank'], ["до'ктор", 'doctor'], ["лимо'н", 'lemon'], ["гита'ра", 'guitar'], ["бана'н", 'banana']],
  },
  {
    id: 'b5', title: 'Z, F, Y and the deep i', minutes: 3,
    intro: 'One looks like a 3, one like a face with big glasses.',
    letters: [
      ['З', 'з', 'z as in “zoo”', 'Looks like the number 3 — it is Z.', "зе'бра", 'zebra', 'e as in “bet”'],
      ['Ф', 'ф', 'f as in “photo”', 'A face with big round glasses: f as in “face”.', "фо'то", 'photo'],
      ['Й', 'й', 'y as in “boy”', 'И with a little hat: a short y, always after a vowel.', 'мой', 'my'],
      ['Ы', 'ы', 'a deep i', 'Say “ee” with your tongue pulled back, as if a little surprised.', 'сыр', 'cheese'],
    ],
    read: [["ко'фе", 'coffee'], ["футбо'л", 'football'], ["фо'то", 'photo'], ["зе'бра", 'zebra'], ["му'зыка", 'music'], ['сыр', 'cheese'], ["трамва'й", 'tram']],
  },
  {
    id: 'b6', title: 'zh, sh, ch, ts', minutes: 3,
    intro: 'English needs two letters for these sounds. Russian needs one.',
    letters: [
      ['Ж', 'ж', 'zh, like the s in “pleasure”', 'A beetle with its legs out — жук means beetle, buzzing “zhzh”.', "журна'л", 'magazine'],
      ['Ш', 'ш', 'sh as in “shop”', 'Three fingers on your lips: “shh”.', "шокола'д", 'chocolate', 'w as in “we”'],
      ['Ч', 'ч', 'ch as in “chair”', 'An upside-down chair — ch as in “chair”.', 'чай', 'tea'],
      ['Ц', 'ц', 'ts as in “cats”', 'A letter with a little tail, like a cat’s: ts.', 'цирк', 'circus'],
    ],
    read: [['чай', 'tea'], ["шокола'д", 'chocolate'], ["пи'цца", 'pizza'], ["журна'л", 'magazine'], ['цирк', 'circus'], ["чемпио'н", 'champion']],
  },
  {
    id: 'b7', title: 'ya, yu, e, yo and shch', minutes: 3,
    intro: 'Mirror letters and dotted letters. Я also means “I”.',
    letters: [
      ['Я', 'я', 'ya as in “yard”', 'A backwards R calling “Ya!” — я also means “I”.', 'я', 'I', 'r, a rolled r'],
      ['Ю', 'ю', 'yu as in “you”', 'Looks like I–O: say “you”.', "меню'", 'menu'],
      ['Э', 'э', 'e as in “bet”', 'A backwards E — the plain e of “bet”.', "э'то", 'this is'],
      ['Ё', 'ё', 'yo as in “yoghurt”', 'Е with two dots on top, and always stressed.', "ещё", 'more, still'],
      ['Щ', 'щ', 'a long, soft sh', 'Ш with a little tail — a longer, softer “shh”.', 'борщ', 'borscht'],
    ],
    read: [["меню'", 'menu'], ["ю'мор", 'humour'], ["Росси'я", 'Russia'], ['борщ', 'borscht'], ["эне'ргия", 'energy'], ["э'то", 'this is'], ["ещё", 'more, still']],
  },
  {
    id: 'b8', title: 'Two silent signs', minutes: 2,
    intro: 'Two letters with no sound of their own. After these, you can read any Russian word.',
    letters: [
      ['Ь', 'ь', 'soft sign — no sound', 'Makes the consonant before it soft, with a hint of y.', 'день', 'day'],
      ['Ъ', 'ъ', 'hard sign — no sound', 'A tiny pause before ye, yo, yu, ya. Rare.', "подъе'зд", 'entrance'],
    ],
    read: [['фильм', 'film'], ["компью'тер", 'computer'], ["автомоби'ль", 'car'], ['день', 'day'], ["подъе'зд", 'entrance'], ["спаси'бо", 'thank you'], ["приве'т", 'hi'], ["телефо'н", 'phone']],
  },
];

// Older versions had five parts. Map finished old parts onto the new ones.
const OLD = { a1: ['b1'], a2: ['b2', 'b3'], a3: ['b4', 'b5'], a4: ['b6', 'b7'], a5: ['b8'] };
export const doneParts = (state) => {
  const d = new Set();
  for (const id of state.alphabet || []) (OLD[id] || [id]).forEach((x) => d.add(x));
  return d;
};

// "ма'ма" → plain "мама" and shown "ма́ма"
export const plainWord = (w) => w.replace(/'/g, '');
export const shownWord = (w) => w.replace(/'/g, '\u0301');

// Every letter learned so far, as lower case (null = all of them)
export const learnedLetters = (state) => {
  if (state.alphabetSkipped) return null;
  const d = doneParts(state);
  if (ALPHABET.every((g) => d.has(g.id))) return null;
  const s = new Set();
  ALPHABET.forEach((g) => { if (d.has(g.id)) g.letters.forEach((l) => s.add(l[1])); });
  return s;
};

export const alphabetTexts = () => {
  const t = new Set();
  for (const g of ALPHABET) { g.letters.forEach((l) => t.add(plainWord(l[4]))); g.read.forEach(([w]) => t.add(plainWord(w))); }
  return [...t];
};

// Everything that changes with the language being learnt. Base language is English.
const plural = (n, one, few, many) => {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
};
const SV_NUM = ['Ett', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta', 'Nio', 'Tio', 'Elva', 'Tolv'];

export const LANGS = {
  sv: {
    code: 'sv', fr: 'suédois', frLe: 'le suédois', frDu: 'du suédois', bcp: 'sv-SE', name: 'Swedish', native: 'Svenska', flag: ['#2E5E8C', '#E2B53B'], speakers: 'Swedes',
    sample: 'Hej, Anna!', keys: ['å', 'ä', 'ö'], storeKey: 'lagom-progress-v1',
    hello: (h) => (h < 10 ? 'God morgon' : h >= 18 ? 'God kväll' : 'Hej'),
    welcome: 'Välkommen.', right: 'Rätt', perfect: 'Perfekt', done: 'Klart.', almost: 'Nästan.', youKnow: 'Det kan du redan.',
    goodWork: 'Bra jobbat.', goodPractice: 'Bra tränat.',
    more: (n) => `${SV_NUM[n - 1] || n} ${n === 1 ? 'nytt ord' : 'nya ord'} till.`,
    orderTip: 'Note where the verb goes: second in the sentence.', orderRight: 'that’s Swedish word order.',
    voiceMatch: /^sv/, voiceBoost: /alva|klara|oskar/i,
  },
  ru: {
    code: 'ru', fr: 'russe', frLe: 'le russe', frDu: 'du russe', bcp: 'ru-RU', name: 'Russian', native: 'Русский', flag: ['#FFFFFF', '#2E5E8C', '#B23A2E'], speakers: 'Russians',
    sample: 'Привет, Анна!', keys: [], cyrillic: true, storeKey: 'lagom-progress-ru',
    hello: (h) => (h < 11 ? 'Доброе утро' : h >= 18 ? 'Добрый вечер' : 'Привет'),
    welcome: 'Добро пожаловать.', right: 'Правильно', perfect: 'Отлично', done: 'Готово.', almost: 'Почти.', youKnow: 'Ты это уже знаешь.',
    goodWork: 'Молодец.', goodPractice: 'Хорошая тренировка.',
    more: (n) => `Ещё ${n} ${plural(n, 'новое слово', 'новых слова', 'новых слов')}.`,
    orderTip: 'Russian word order is flexible, but this is the most natural one: new information goes at the end.', orderRight: 'that’s natural Russian word order.',
    voiceMatch: /^ru/, voiceBoost: /milena|yuri|katya/i,
  },
  fr: {
    code: 'fr', fr: 'français', frLe: 'le français', frDu: 'du français', bcp: 'fr-FR', name: 'French', native: 'Français', flag: ['#2E5E8C', '#FFFFFF', '#B23A2E'], speakers: 'French speakers',
    sample: 'Bonjour, Anna !', keys: ['é', 'è', 'ê', 'à', 'ç', 'ù', 'â', 'î', 'ô', 'œ'], storeKey: 'lagom-progress-fr',
    hello: (h) => (h >= 18 ? 'Bonsoir' : 'Bonjour'),
    welcome: 'Bienvenue.', right: 'Juste', perfect: 'Parfait', done: 'Terminé.', almost: 'Presque.', youKnow: 'Tu le sais déjà.',
    goodWork: 'Bien joué.', goodPractice: 'Bon entraînement.',
    more: (n) => (n === 1 ? 'Un nouveau mot de plus.' : `${n} nouveaux mots de plus.`),
    orderTip: 'Note where ne … pas and the little pronouns go: around the verb.', orderRight: 'that’s French word order.',
    voiceMatch: /^fr/, voiceBoost: /thomas|amélie|amelie|audrey/i,
  },
  it: {
    code: 'it', fr: 'italien', frLe: 'l’italien', frDu: 'de l’italien', bcp: 'it-IT', name: 'Italian', native: 'Italiano', flag: ['#2F7A4A', '#FFFFFF', '#B23A2E'], speakers: 'Italians',
    sample: 'Ciao, Anna!', keys: ['à', 'è', 'é', 'ì', 'ò', 'ù'], storeKey: 'lagom-progress-it',
    hello: (h) => (h >= 18 ? 'Buonasera' : 'Buongiorno'),
    welcome: 'Benvenuto.', right: 'Giusto', perfect: 'Perfetto', done: 'Fatto.', almost: 'Quasi.', youKnow: 'Lo sai già.',
    goodWork: 'Bravo.', goodPractice: 'Buon allenamento.',
    more: (n) => (n === 1 ? 'Una parola nuova in più.' : `${n} parole nuove in più.`),
    orderTip: 'Little pronouns (mi, ti, lo, ci) go before the verb.', orderRight: 'that’s Italian word order.',
    voiceMatch: /^it/, voiceBoost: /alice|federica|luca|paola/i,
  },
  es: {
    code: 'es', fr: 'espagnol', frLe: 'l’espagnol', frDu: 'de l’espagnol', bcp: 'es-ES', name: 'Spanish', native: 'Español', flag: ['#B23A2E', '#E8B53A', '#B23A2E'], speakers: 'Spanish speakers',
    sample: '¡Hola, Anna!', keys: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'], storeKey: 'lagom-progress-es',
    hello: (h) => (h >= 20 ? 'Buenas noches' : h >= 13 ? 'Buenas tardes' : 'Buenos días'),
    welcome: 'Bienvenido.', right: 'Correcto', perfect: 'Perfecto', done: 'Hecho.', almost: 'Casi.', youKnow: 'Ya lo sabes.',
    goodWork: 'Muy bien.', goodPractice: 'Buen entrenamiento.',
    more: (n) => (n === 1 ? 'Una palabra nueva más.' : `${n} palabras nuevas más.`),
    orderTip: 'Little pronouns (me, te, lo, le) go before the verb.', orderRight: 'that’s Spanish word order.',
    voiceMatch: /^es/, voiceBoost: /m[oó]nica|jorge|paulina|marisol/i,
  },
  zh: {
    code: 'zh', fr: 'chinois', frLe: 'le chinois', frDu: 'du chinois', bcp: 'zh-CN', name: 'Chinese', native: '中文', flag: ['#C8362B', '#F2C94C'], speakers: 'Chinese speakers',
    sample: '你好，安娜！', keys: [], noTyping: true, storeKey: 'lagom-progress-zh',
    hello: (h) => (h >= 18 ? '晚上好' : h < 11 ? '早上好' : '你好'),
    welcome: '欢迎。', right: '对', perfect: '很好', done: '完成了。', almost: '差不多。', youKnow: '你已经知道了。',
    goodWork: '做得好。', goodPractice: '练习得好。',
    more: (n) => `又学了${n}个新词。`,
    orderTip: 'Chinese order: who · when · where · does what. Time comes early, near the start.', orderRight: 'that’s Chinese word order.',
    voiceMatch: /^zh(-CN|_CN|-Hans)?/i, voiceBoost: /tingting|lili|yu-shu|ting-ting/i,
  },
  en: {
    code: 'en', fr: 'anglais', frLe: 'l’anglais', frDu: 'de l’anglais', bcp: 'en-GB', name: 'English', native: 'English', from: 'French', band: 'B2 → C1', flag: ['#22407A', '#FFFFFF', '#B23A2E'], speakers: 'English speakers',
    sample: 'Nice to meet you, Anna.', keys: [], storeKey: 'lagom-progress-en', glossLang: 'fr',
    hello: (h) => (h < 12 ? 'Good morning' : h >= 18 ? 'Good evening' : 'Hello'),
    welcome: 'Welcome.', right: 'Right', perfect: 'Spot on', done: 'Done.', almost: 'Nearly.', youKnow: 'You already know this one.',
    goodWork: 'Well done.', goodPractice: 'Good practice.',
    more: (n) => (n === 1 ? 'One more new word.' : `${n} more new words.`),
    orderTip: 'English keeps a strict order: subject, verb, object, then where and when.', orderRight: 'that’s natural English word order.',
    voiceMatch: /^en[-_](GB|US|IE|AU)/i, voiceBoost: /daniel|serena|kate|arthur|stephanie|jamie/i,
  },
};

const KEY = 'lagom-lang';
export function savedLang() {
  try { const l = localStorage.getItem(KEY); return LANGS[l] || (l && (l.startsWith('k:') || l.startsWith('t:'))) ? l : null; } catch (e) { return null; }
}
export function saveLang(l) { try { localStorage.setItem(KEY, l); } catch (e) {} }

// the current language, set once at start-up
export let L = LANGS.sv;
export function useLangMeta(code) { L = LANGS[code] || LANGS.sv; }

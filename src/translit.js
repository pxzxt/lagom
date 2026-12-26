// Latin spelling under Russian text, only while some of its letters are still new to the learner.
// The hint disappears for each word as soon as all its letters have been learned.
const T = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '’', э: 'e', ю: 'yu', я: 'ya' };
let learned = null; // null: no hints (all letters known, or not Russian)
export const setLearned = (s) => { learned = s; };
export const hintsOn = () => learned !== null;

export function latin(text) {
  let out = '';
  for (const ch of text.replace(/\u0301/g, '')) {
    const lo = ch.toLowerCase();
    if (lo in T) { const r = T[lo]; out += ch !== lo && r ? r[0].toUpperCase() + r.slice(1) : r; }
    else out += ch;
  }
  return out;
}

// Does this text contain a Cyrillic letter the learner hasn't met yet?
export function needsHint(text) {
  if (!learned || !text) return false;
  for (const ch of text.toLowerCase()) if (ch in T && !learned.has(ch)) return true;
  return false;
}
// Chinese: pinyin for a word, while the setting is on
let py = null;
export const setPinyin = (m) => { py = m; };
export const pyOf = (t) => (py && t && py[t]) || '';
// tone of the first syllable of a pinyin string (1-4, 5 = neutral)
const TONES = { 1: 'āēīōūǖ', 2: 'áéíóúǘ', 3: 'ǎěǐǒǔǚ', 4: 'àèìòùǜ' };
function firstTone(p) {
  const syl = p.split(/[ ']/)[0];
  // the first marked vowel tells the tone of the first syllable when it comes before the next syllable's start
  for (const ch of syl) for (const k in TONES) if (TONES[k].includes(ch)) return +k;
  return 5;
}
// 一 and 不 change tone with the word after them: 一个 yí ge, 一天 yì tiān, 不是 bú shì.
export function pyIn(t, next) {
  const p = pyOf(t);
  if (!p || !next || (t !== '一' && t !== '不')) return p;
  const nt = firstTone(pyOf(next) || '');
  if (t === '不') return nt === 4 ? 'bú' : p;
  if (nt === 4 || (next === '个' )) return 'yí';
  if (nt >= 1 && nt <= 3) return 'yì';
  return p;
}
export const hint = (text) => (py ? pyOf(text) : needsHint(text) ? latin(text) : '');
export const letterHint = (ch) => (learned && ch in T && !learned.has(ch) ? T[ch] || '·' : '');

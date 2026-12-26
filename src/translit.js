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
export const hint = (text) => (py ? pyOf(text) : needsHint(text) ? latin(text) : '');
export const letterHint = (ch) => (learned && ch in T && !learned.has(ch) ? T[ch] || '·' : '');

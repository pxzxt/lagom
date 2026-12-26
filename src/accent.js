// Russian stress marks: the stressed vowel gets an acute accent (молоко́), as in learner books.
// The data comes with the content; answers are always accepted without the marks.
import { L } from './lang.js';
import { content } from './engine.js';
import { WORD } from './tokens.js';
let shown = true;
export const setStressShown = (v) => { shown = v; };
export function acc(t) {
  if (L.code !== 'ru' || !shown || !t || !content.stress) return t;
  const i = content.stress[t.toLowerCase()];
  return i === undefined ? t : t.slice(0, i + 1) + '\u0301' + t.slice(i + 1);
}
export const accText = (s) => (L.code === 'ru' && shown ? s.replace(new RegExp(WORD, 'giu'), acc) : s);

// Optional: after hearing a sentence, say it aloud (shadowing). No microphone, nothing recorded.
let aloud = false;
export const setAloud = (v) => { aloud = !!v; };
export const aloudOn = () => aloud;

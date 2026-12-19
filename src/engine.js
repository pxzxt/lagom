import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs';
import content from './content.json';

export { content, Rating };
export const words = content.words;

// Long-term memory: no same-day learning steps, the session itself handles relearning.
const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: false, maximum_interval: 365 }));

const DAY = 86400000;
export const today = (d = new Date()) => d.toLocaleDateString('sv-SE'); // YYYY-MM-DD

export function emptyState() {
  return { v: 1, cards: {}, introduced: [], storiesRead: [], days: {}, settings: { newPerDay: 35, listening: true, name: '', autoSpeak: true }, created: Date.now() };
}

function reviveCard(c) {
  return { ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined };
}

export function grade(state, wordId, rating, now = new Date()) {
  const prev = state.cards[wordId] ? reviveCard(state.cards[wordId]) : createEmptyCard(now);
  const { card } = scheduler.next(prev, now, rating);
  const cards = { ...state.cards, [wordId]: { ...card, due: card.due.getTime(), last_review: now.getTime() } };
  return { ...state, cards };
}

export function strength(card, now = Date.now()) {
  if (!card) return 'unseen';
  if (card.state === State.Relearning || card.lapses > 0 && card.stability < 3) return 'fragile';
  if (card.stability >= 21) return 'solid';
  if (card.due <= now) return 'fragile';
  return 'settling';
}

export function dueWords(state, now = Date.now()) {
  return state.introduced
    .filter((id) => state.cards[id] && state.cards[id].due <= now)
    .sort((a, b) => state.cards[a].due - state.cards[b].due);
}

export function nextNewWords(state, n) {
  const seen = new Set(state.introduced);
  return words.filter((w) => !seen.has(w.id)).slice(0, n).map((w) => w.id);
}

export function newLeftToday(state) {
  const d = state.days[today()];
  return Math.max(0, state.settings.newPerDay - (d ? d.newWords.length : 0));
}

export function unlockedStories(state) {
  const knownUnits = new Set(state.introduced.map((id) => words[id].unit));
  return content.stories.filter((s) => {
    for (let u = 0; u < s.after; u++) if (!knownUnits.has(u)) return false;
    return content.units.slice(0, s.after).every((u) => u.words.every((id) => state.introduced.includes(id)));
  });
}

export function nextStory(state) {
  return unlockedStories(state).find((s) => !state.storiesRead.includes(s.id));
}

// Share of everyday Swedish (film & TV dialogue frequency list) made of words you know.
export function coverage(ids) {
  const sum = ids.reduce((a, id) => a + words[id].count, 0);
  return sum / content.freqTotal;
}

export const LEVELS = [
  { name: 'A1', words: 1000 },
  { name: 'A2', words: 2000 },
  { name: 'B1', words: 3000 },
  { name: 'B2', words: 4000 },
];

export function levelInfo(known) {
  const next = LEVELS.find((l) => known < l.words) || LEVELS[LEVELS.length - 1];
  const idx = LEVELS.indexOf(next);
  const prevWords = idx === 0 ? 0 : LEVELS[idx - 1].words;
  return { next, reached: idx === 0 ? null : LEVELS[idx - 1], progress: (known - prevWords) / (next.words - prevWords) };
}

function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export function distractors(wordId, n = 2) {
  const w = words[wordId];
  const pool = words.filter((x) => x.id !== wordId && x.en !== w.en && x.kind.split(' ')[0] === w.kind.split(' ')[0]);
  const others = pool.length >= n ? pool : words.filter((x) => x.id !== wordId);
  const right = w.en.split(';')[0];
  return [...new Set(shuffle(others).map((x) => x.en.split(';')[0]).filter((g) => g !== right))].slice(0, n);
}

export const ROUND_NEW = 10;
export const ROUND_REVIEWS = 25;

export function newToday(state) {
  const d = state.days[today()];
  return d ? d.newWords.length : 0;
}

// Which exercise a review gets: alternate between producing the word and recognising its meaning.
function reviewType(state, id) {
  const c = state.cards[id];
  if (!c) return 'write';
  const m = c.reps % 3;
  return m === 1 ? 'meaning' : m === 2 && orderable(id) ? 'order' : 'write';
}

// a sentence of 3–9 words can be rebuilt from shuffled tiles (trains Swedish word order)
export function orderable(id, exi = 0) {
  const ex = words[id].ex[exi] || words[id].ex[0];
  const n = ex.segs.filter((s) => s.kind === 'word').length;
  return n >= 3 && n <= 9;
}

function otherExample(id, not) {
  const n = words[id].ex.length;
  if (n < 2) return 0;
  let i = Math.floor(Math.random() * n);
  if (i === not) i = (i + 1) % n;
  return i;
}

// One round: up to 10 new words met inside sentences, interleaved with the most overdue reviews.
export function buildRound(state, { extra = 0, voice = false } = {}) {
  const due = dueWords(state).slice(0, ROUND_REVIEWS);
  const want = extra || Math.min(ROUND_NEW, newLeftToday(state));
  const fresh = nextNewWords(state, want);
  const reviews = shuffle(due).map((id) => ({ type: reviewType(state, id), w: id, ex: pickExample(id) }));
  const items = [];
  let r = 0;
  fresh.forEach((id) => {
    items.push({ type: 'intro', w: id });
    for (let k = 0; k < 2 && r < reviews.length; k++) items.push(reviews[r++]);
  });
  // each new word is written once, in a different sentence, after the others were met (spacing)
  const writes = fresh.map((id) => ({ type: 'write', w: id, ex: otherExample(id, 0), first: true }));
  writes.forEach((w, i) => { items.push(w); if (r < reviews.length && i % 2) items.push(reviews[r++]); });
  while (r < reviews.length) items.push(reviews[r++]);
  // second retrieval of each new word at the end of the round (successive relearning)
  shuffle(fresh).forEach((id) => items.push({ type: 'meaning', w: id, ex: otherExample(id, 0), retry: true }));
  if (voice && state.settings.listening && state.introduced.length >= 8 && items.length) {
    const id = state.introduced[Math.floor(Math.random() * state.introduced.length)];
    items.splice(Math.floor(items.length * 0.6), 0, { type: 'listen', w: id, ex: pickExample(id) });
  }
  return { mode: 'learn', items, fresh, startedAt: Date.now() };
}

// Free practice once the day's work is done: weakest and least recently seen words first.
export function buildPractice(state, { voice = false, size = 20 } = {}) {
  const now = Date.now();
  const scored = state.introduced.filter((id) => state.cards[id]).map((id) => {
    const c = state.cards[id];
    const weak = 1 / (1 + c.stability) + (c.lapses || 0) * 0.3;
    const stale = (now - (c.last_review || 0)) / 86400000 / 30;
    return { id, s: weak + stale + Math.random() * 0.25 };
  }).sort((a, b) => b.s - a.s).slice(0, size).map((x) => x.id);
  const items = shuffle(scored).map((id, i) => ({ type: i % 2 ? 'meaning' : 'write', w: id, ex: pickExample(id), practice: true }));
  if (voice && state.settings.listening && items.length > 4) {
    const id = scored[0];
    items.splice(4, 0, { type: 'listen', w: id, ex: pickExample(id), practice: true });
  }
  return { mode: 'practice', items, fresh: [], startedAt: Date.now() };
}

export function meaningOptions(id) {
  const right = words[id].en.split(';')[0];
  const opts = [...new Set([right, ...distractors(id, 6)])].slice(0, 4);
  return shuffle(opts);
}

export function pickExample(id) {
  return Math.floor(Math.random() * words[id].ex.length);
}

// ---- answer checking
const strip = (s) => s.toLowerCase().normalize('NFC').replace(/[^a-zåäöéü]/g, '');
const noMarks = (s) => s.replace(/å/g, 'a').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e');

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// 'right' | 'close' (accent or one-letter slip) | 'wrong'
export function checkAnswer(input, answer) {
  const a = strip(input), b = strip(answer);
  if (!a) return 'wrong';
  if (a === b) return 'right';
  if (noMarks(a) === noMarks(b)) return 'close';
  if (b.length >= 5 && lev(a, b) === 1) return 'close';
  return 'wrong';
}

export function compareSentence(input, target) {
  const want = target.match(/[A-Za-zÅÄÖåäöÉé]+/g) || [];
  const got = (input.match(/[A-Za-zÅÄÖåäöÉé]+/g) || []).map(strip);
  return want.map((w) => ({ w, ok: got.includes(strip(w)) }));
}

export function sentenceText(segs) {
  return segs.map((s) => s.t).join('');
}

export function addDay(state, patch) {
  const k = today();
  const d = state.days[k] || { right: 0, total: 0, newWords: [], ms: 0 };
  return { ...state, days: { ...state.days, [k]: { ...d, ...patch(d) } } };
}

export function streakDays(state) {
  let n = 0;
  for (let t = Date.now(); ; t -= DAY) {
    const d = state.days[today(new Date(t))];
    if (d && d.total > 0) n++;
    else if (n > 0 || t < Date.now() - DAY) break;
  }
  return n;
}

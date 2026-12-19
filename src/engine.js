import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs';
import content from './content.json';

export { content, Rating };
export const words = content.words;

// Long-term memory: no same-day learning steps, the session itself handles relearning.
const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: false, maximum_interval: 365 }));

const DAY = 86400000;
export const today = (d = new Date()) => d.toLocaleDateString('sv-SE'); // YYYY-MM-DD

export function emptyState() {
  return { v: 1, cards: {}, introduced: [], storiesRead: [], days: {}, settings: { newPerDay: 6, listening: true, name: '' }, created: Date.now() };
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
  { name: 'A1', words: 500 },
  { name: 'A2', words: 1000 },
  { name: 'B1', words: 2500 },
  { name: 'B2', words: 5000 },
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
  return shuffle(others).slice(0, n).map((x) => x.en.split(';')[0]);
}

// Build today's session: reviews interleaved with new words; each new word is met, then written.
export function buildSession(state, extra = 0) {
  const due = dueWords(state).slice(0, 40);
  const fresh = nextNewWords(state, extra || newLeftToday(state));
  const items = [];
  const reviews = due.map((id) => ({ type: 'write', w: id, ex: pickExample(id) }));
  let r = 0;
  fresh.forEach((id) => {
    items.push({ type: 'intro', w: id });
    // two reviews between meeting a word and writing it (spacing within the session)
    for (let k = 0; k < 2 && r < reviews.length; k++) items.push(reviews[r++]);
    items.push({ type: 'write', w: id, ex: 0, first: true });
  });
  while (r < reviews.length) items.push(reviews[r++]);
  // re-order so new-word writes never come right after their intro when reviews are scarce
  if (state.settings.listening && state.introduced.length >= 8) {
    const pool = state.introduced.filter((id) => words[id].ex.length);
    const id = pool[Math.floor(Math.random() * pool.length)];
    items.push({ type: 'listen', w: id, ex: pickExample(id) });
  }
  return { items, fresh, startedAt: Date.now() };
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

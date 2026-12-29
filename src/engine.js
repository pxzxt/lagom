import { pyOf } from './translit.js';
import { speakingReady } from './speech.js';
import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs';
import { hasPicture } from './pictures.js';
import { wordsOf, strip, noMarks } from './tokens.js';
import { L } from './lang.js';
import { levelFor } from './engine2/level2.js';

export { Rating };
// content of the language being learnt, loaded once at start-up
export let content = { words: [], units: [], stories: [], freqTotal: 1 };
export let words = content.words;
export async function loadContent(code) {
  const load = { sv: () => import('./content.json'), ru: () => import('./content-ru.json'), fr: () => import('./content-fr.json'), it: () => import('./content-it.json'), es: () => import('./content-es.json'), zh: () => import('./content-zh.json'), en: () => import('./content-en.json') };
  const m = await (load[code] || load.sv)();
  content = m.default;
  words = content.words;
  LEVELS = content.levels || BASE_LEVELS;
}

// Long-term memory: no same-day learning steps, the session itself handles relearning.
const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: false, maximum_interval: 365 }));

const DAY = 86400000;
export const today = (d = new Date()) => d.toLocaleDateString('sv-SE'); // YYYY-MM-DD

export function emptyState() {
  return { v: 1, cards: {}, introduced: [], storiesRead: [], days: {}, settings: { newPerDay: 35, listening: true, name: '', autoSpeak: true }, focus: null, skipped: [], created: Date.now() };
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
  const rest = words.filter((w) => !seen.has(w.id));
  // a theme picked on the Path screen comes first
  if (state.focus !== null && state.focus !== undefined) rest.sort((a, b) => (b.unit === state.focus) - (a.unit === state.focus) || a.id - b.id);
  return rest.slice(0, n).map((w) => w.id);
}

export function unitProgress(state, u) {
  const ids = content.units[u].words;
  const known = ids.filter((id) => state.introduced.includes(id)).length;
  return { known, total: ids.length };
}

// Steps of 250 words: A1 has 4 steps, A2 4 more...
export const STEP = 250;
export function stepsOf() {
  const steps = [];
  let count = 0;
  content.units.forEach((u, i) => {
    const s = Math.floor(count / STEP);
    if (!steps[s]) {
      const lvl = LEVELS.find((l) => count < l.words) || LEVELS[LEVELS.length - 1];
      const inLvl = Math.floor((count - (LEVELS[LEVELS.indexOf(lvl) - 1]?.words || 0)) / STEP) + 1;
      steps[s] = { level: lvl.name, n: inLvl, units: [] };
    }
    steps[s].units.push(i);
    count += u.words.length;
  });
  return steps.filter(Boolean);
}

// Words the learner says they already know: they count as known and come back
// for a light check later (graded Easy, so first review is in a few days).
export function markKnown(state, ids, now = new Date()) {
  let s = state;
  for (const id of ids) {
    if (s.introduced.includes(id)) continue;
    s = grade({ ...s, introduced: [...s.introduced, id] }, id, Rating.Easy, now);
  }
  const focusDone = s.focus !== null && s.focus !== undefined && content.units[s.focus].words.every((id) => s.introduced.includes(id));
  return { ...s, skipped: [...new Set([...(s.skipped || []), ...ids])], focus: focusDone ? null : s.focus };
}

// A quick check before skipping: recognise a sample of the words.
export function buildCheck(state, unitIdx, size = 12) {
  const all = unitIdx.flatMap((u) => content.units[u].words).filter((id) => !state.introduced.includes(id));
  const sample = shuffle(all).slice(0, size);
  const items = sample.map((id) => ({ type: hasPicture(words[id].pic) && Math.random() < 0.4 ? 'picture' : 'meaning', w: id, ex: pickExample(id), check: true }));
  return { mode: 'check', items, fresh: [], pool: all, units: unitIdx, startedAt: Date.now() };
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
  return ((content.baseCount || 0) + sum) / content.freqTotal;
}

const BASE_LEVELS = [
  { name: 'A1', words: 1000 },
  { name: 'A2', words: 2000 },
  { name: 'B1', words: 3000 },
  { name: 'B2', words: 4000 },
];
// a course can set its own levels (English starts at B2: the basics are assumed)
export let LEVELS = BASE_LEVELS;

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

// Two glosses clash when they share a word or one word starts another (no / not, he / her):
// offering both would make two answers look right.
const STOP = new Set(['a', 'an', 'the', 'to', 'of', 'be', 'is', 'it', 'in', 'on', 'at', 'for', 'one', 's']);
const gwords = (g) => g.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((x) => x.length > 1 && !STOP.has(x));
export function clash(a, b) {
  const A = gwords(a), B = gwords(b);
  if (!A.length || !B.length) return a.toLowerCase() === b.toLowerCase();
  return A.some((x) => B.some((y) => x === y || (x.length >= 2 && y.startsWith(x)) || (y.length >= 2 && x.startsWith(y))));
}

export function distractors(wordId, n = 2) {
  const w = words[wordId];
  const right = w.en.split(';')[0];
  const ok = (x) => x.id !== wordId && !clash(x.en, w.en);
  const pool = words.filter((x) => ok(x) && x.kind.split(' ')[0] === w.kind.split(' ')[0]);
  const others = pool.length >= n + 2 ? pool : words.filter(ok);
  const out = [];
  for (const x of shuffle(others)) {
    const g = x.en.split(';')[0];
    if (g !== right && !out.some((o) => clash(o, g))) out.push(g);
    if (out.length >= n) break;
  }
  return out;
}

// Listening: the meaning of a whole sentence heard, among two other sentences of similar length.
export function hearOptions(id, exi) {
  const ex = words[id].ex[exi] || words[id].ex[0];
  const right = ex.en;
  const len = right.split(' ').length;
  const pool = shuffle(words.filter((x) => x.id !== id)).flatMap((x) => x.ex.map((e) => e.en))
    .filter((e) => e !== right && Math.abs(e.split(' ').length - len) <= 2);
  const out = [];
  for (const e of pool) { if (!out.includes(e)) out.push(e); if (out.length >= 2) break; }
  return { right, options: shuffle([right, ...out]) };
}

export const ROUND_NEW = 10;
export const ROUND_REVIEWS = 25;
// on a phone, or on a busy day: a five-minute round
export const SHORT_NEW = 4, SHORT_REVIEWS = 10, BUSY_NEW = 2;
export const DAILY_MINUTES = 30; // after this, Lagom suggests stopping for the day
export const minutesToday = (state) => Math.round(((state.days[today()] || {}).ms || 0) / 60000);
export const BACKLOG = 120;

export function newToday(state) {
  const d = state.days[today()];
  return d ? d.newWords.length : 0;
}

// Which exercise a review gets: alternate between producing the word and recognising its meaning.
// règle des 85 % (night/MOTEUR-V2.md §10.3) : au-dessus de 92 % de réussite sur les 20 dernières réponses de cette langue,
// les révisions de reconnaissance deviennent des rappels écrits ; sous 75 %, les rappels écrits redeviennent des choix multiples
export function langLevel() {
  try { return levelFor(JSON.parse(localStorage.getItem('lagom-events-fine') || '[]'), 'lang:' + L.code + ':').level; } catch (e) { return 'normal'; }
}
function reviewType(state, id, level = 'normal') {
  const t = reviewType0(state, id);
  if (level === 'plus-dur' && (t === 'meaning' || t === 'picture') && !L.noTyping) return 'write';
  if (level === 'plus-facile' && state.cards[id] && (t === 'write' || t === 'translate' || t === 'ending' || t === 'order')) return 'meaning';
  return t;
}
function reviewType0(state, id) {
  const c = state.cards[id];
  if (!c) return 'write';
  const m = c.reps % 3;
  const pic = hasPicture(words[id].pic);
  if (m === 1) return pic && c.reps % 2 ? 'picture' : 'meaning';
  // Russian: from the 3rd review, every other written review is "pick the right ending" (cases, persons, past forms)
  if (m === 0 && L.code === 'ru' && c.reps >= 3 && (c.reps / 3) % 2 === 1 && endingExample(id) >= 0) return 'ending';
  if (m === 2 && orderable(id)) return 'order';
  // well-known words: write the whole sentence from the English (production)
  if (m === 0 && c.stability >= 6 && !L.noTyping && translatable(state, id)) return 'translate';
  return 'write';
}

// every word in the sentence is known, and it's short enough to write in one go
export function translatable(state, id, exi = 0) {
  const ex = words[id].ex[exi];
  const ws = ex.segs.filter((s) => s.kind === 'word');
  return ws.length >= 2 && ws.length <= 7 && ws.every((s) => s.name || (s.w !== undefined && state.introduced.includes(s.w)));
}

export const hasPic = (id) => hasPicture(words[id].pic);

// "Which ending fits?": the right form + 2 other forms of the same word sharing its stem
const prefixLen = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
export function endingOptions(id, exi = 0) {
  const w = words[id];
  const ex = w.ex[exi] || w.ex[0];
  const target = ex.answer;
  if (!target || /[\s']/.test(target)) return null;
  const others = [...new Set(w.forms)].filter((f) => f !== target && !/[\s',]/.test(f) && prefixLen(f, target) >= 3)
    .sort((a, b) => prefixLen(b, target) - prefixLen(a, target) || Math.abs(a.length - target.length) - Math.abs(b.length - target.length));
  if (others.length < 2) return null;
  const opts = [target, others[0], others[1]];
  const stem = opts.reduce((p, f) => p.slice(0, prefixLen(p, f)), target);
  return { options: shuffle(opts), stem, target };
}

// prefer the example where the word is not in its dictionary form (that's where endings matter)
export function endingExample(id) {
  const w = words[id];
  let best = -1;
  w.ex.forEach((e, i) => { if (endingOptions(id, i) && (best < 0 || (e.answer !== w.lemma && w.ex[best].answer === w.lemma))) best = i; });
  return best;
}

// pictures to choose from: the right one + 3 other pictured words
export function pictureOptions(id) {
  const pool = words.filter((w) => w.id !== id && hasPicture(w.pic) && w.pic !== words[id].pic && w.en !== words[id].en);
  return shuffle([id, ...shuffle(pool).slice(0, 3).map((w) => w.id)]);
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
export function roundSize(state, { short = false, busy = false } = {}) {
  const allDue = dueWords(state).length;
  const base = busy ? BUSY_NEW : short ? SHORT_NEW : ROUND_NEW;
  // when reviews pile up, fewer new words until the pile is back under control
  const fresh = allDue > BACKLOG ? Math.ceil(base / 2) : base;
  return { fresh, reviews: short || busy ? SHORT_REVIEWS : ROUND_REVIEWS };
}

export function buildRound(state, { extra = 0, voice = false, short = false, busy = false, mini = 0 } = {}) {
  const allDue = dueWords(state);
  // mini = 3 or 5: a round that fits in a few free minutes (3: reviews first; 5: a few new words too)
  const size = mini ? { fresh: mini === 3 ? (allDue.length ? 0 : 2) : 3, reviews: mini === 3 ? 8 : 10 } : roundSize(state, { short, busy });
  if (mini) { short = true; }
  const due = allDue.slice(0, size.reviews);
  const cap = size.fresh;
  const want = extra || Math.min(cap, newLeftToday(state));
  const fresh = nextNewWords(state, want);
  const lvl = langLevel();
  const reviews = shuffle(due).map((id) => { const type = reviewType(state, id, lvl); return { type, w: id, ex: type === 'translate' ? 0 : type === 'ending' ? endingExample(id) : pickExample(id) }; });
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
  if (voice && state.settings.listening) addHearing(state, items, short || busy ? 2 : 4);
  if (voice && state.settings.listening && !L.noTyping && !short && !busy && state.introduced.length >= 8 && items.length) {
    const id = state.introduced[Math.floor(Math.random() * state.introduced.length)];
    items.splice(Math.floor(items.length * 0.6), 0, { type: 'listen', w: id, ex: pickExample(id) });
  }
  if (speakingReady(state)) addSpeaking(state, items, short || busy ? 1 : 2);
  // Chinese: write two of today's new characters stroke by stroke
  if (L.code === 'zh' && !busy) {
    fresh.filter(traceable).slice(0, short ? 1 : 2).forEach((id, k) => items.splice(Math.min(items.length, Math.floor(items.length * (k ? 0.8 : 0.55))), 0, { type: 'trace', w: id }));
  }
  return { mode: 'learn', items, fresh, startedAt: Date.now() };
}

// Say it aloud: words you have already met, in a sentence you have seen, spread through the round.
function addSpeaking(state, items, n) {
  const seen = new Set(state.introduced);
  const pool = items.filter((x) => (x.type === 'meaning' || x.type === 'write' || x.type === 'picture' || x.type === 'hear') && !x.first && seen.has(x.w));
  const met = items.filter((x) => x.type === 'intro').map((x) => ({ w: x.w, ex: 0 }));
  const cand = shuffle([...pool.map((x) => ({ w: x.w, ex: x.ex || 0 })), ...met]).filter((c) => words[c.w].ex[c.ex] && words[c.w].ex[c.ex].segs.filter((g) => g.kind === 'word').length <= 9);
  const used = new Set();
  const pick = cand.filter((c) => !used.has(c.w) && used.add(c.w)).slice(0, n);
  pick.forEach((c, k) => {
    const at = Math.min(items.length, Math.floor(items.length * (n === 1 ? 0.7 : k === 0 ? 0.5 : 0.9)));
    // never before the word itself has been introduced
    const intro = items.findIndex((x) => x.type === 'intro' && x.w === c.w);
    items.splice(Math.max(at, intro + 1), 0, { type: 'speak', w: c.w, ex: c.ex });
  });
}

// Some recognition items become "listen without reading, pick the meaning": reviews of words
// seen at least twice first, then the end-of-round second look at today's new words.
function addHearing(state, items, n) {
  const cand = items.map((x, k) => ({ x, k })).filter(({ x }) => (x.type === 'meaning' || x.type === 'write' || x.type === 'picture') && !x.first
    && (x.retry || (state.cards[x.w] && state.cards[x.w].reps >= 2)));
  const pick = [...cand.filter(({ x }) => !x.retry), ...cand.filter(({ x }) => x.retry)].slice(0, n);
  pick.forEach(({ x, k }) => { items[k] = { ...x, type: 'hear', ex: x.ex || 0 }; });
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
  const items = shuffle(scored).map((id, i) => {
    const k = i % 4;
    const type = k === 0 ? 'write' : k === 1 ? (hasPicture(words[id].pic) ? 'picture' : 'meaning') : k === 2 && orderable(id) ? 'order' : !L.noTyping && translatable(state, id) ? 'translate' : 'meaning';
    return { type, w: id, ex: type === 'translate' ? 0 : pickExample(id), practice: true };
  });
  if (voice && state.settings.listening && !L.noTyping && items.length > 4) {
    const id = scored[0];
    items.splice(4, 0, { type: 'listen', w: id, ex: pickExample(id), practice: true });
  }
  if (speakingReady(state) && items.length > 6) [3, 12].forEach((at) => { const x = items[at]; if (x) items.splice(at, 0, { type: 'speak', w: x.w, ex: pickExample(x.w), practice: true }); });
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
  const want = wordsOf(target);
  const got = wordsOf(input).map(strip);
  return want.map((w) => ({ w, ok: got.includes(strip(w)) }));
}

// whole-sentence answer: 'right' if every word is there in order (accents forgiven as 'close')
export function checkSentence(input, target) {
  const tok = (x) => wordsOf(x).map(strip);
  const a = tok(input), b = tok(target);
  if (!a.length) return { r: 'wrong', marks: b.map(() => false) };
  if (a.join(' ') === b.join(' ')) return { r: 'right', marks: b.map(() => true) };
  const marks = b.map((w, i) => a[i] === w || noMarks(a[i] || '') === noMarks(w));
  const sameWords = a.length === b.length && marks.every(Boolean);
  if (sameWords) return { r: 'close', marks };
  const hit = b.filter((w) => a.includes(w) || a.some((x) => noMarks(x) === noMarks(w))).length;
  if (hit === b.length) return { r: 'close', marks, order: true };
  return { r: hit / b.length >= 0.75 ? 'close' : 'wrong', marks: b.map((w) => a.includes(w) || a.some((x) => noMarks(x) === noMarks(w))) };
}

export function sentenceText(segs) {
  return segs.map((s) => s.t).join('');
}

export function addDay(state, patch) {
  const k = today();
  const d = state.days[k] || { right: 0, total: 0, newWords: [], ms: 0 };
  return { ...state, days: { ...state.days, [k]: { ...d, ...patch(d) } } };
}

const practised = (d) => !!d && ((d.total || 0) > 0 || (d.ms || 0) > 60000 || (d.newWords || []).length > 0);
// Days in a row with practice. One rest day per 7 days doesn't break it, and today doesn't count against you yet.
export function streakDays(state) {
  let n = 0, gaps = [], t = Date.now();
  if (!practised(state.days[today(new Date(t))])) t -= DAY;
  for (let k = 0; k < 2000; k++, t -= DAY) {
    if (practised(state.days[today(new Date(t))])) { n++; continue; }
    gaps = gaps.filter((g) => g - k < 7);
    if (n === 0 || gaps.length) break;
    gaps.push(k);
  }
  return n;
}
// Monday-first week: { days: [{ key, done, isToday, future }], minutes, words, right, total }
export function weekStats(state, back = 0) {
  const now = new Date(); const dow = (now.getDay() + 6) % 7;
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow - back * 7);
  const out = { days: [], minutes: 0, words: 0, right: 0, total: 0, active: 0, key: today(mon) };
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i); const key = today(d); const x = state.days[key];
    const done = practised(x);
    out.days.push({ key, done, isToday: key === today(), future: d > now && key !== today() });
    if (x) { out.minutes += Math.round((x.ms || 0) / 60000); out.words += (x.newWords || []).length; out.right += x.right || 0; out.total += x.total || 0; }
    if (done) out.active++;
  }
  return out;
}

// ---------- words you struggle with ----------
// Every miss is counted per word, and when you pick another word by mistake, the pair is remembered.
// A word with 3 misses since it was last fixed is a "tough word": it gets its own short session,
// your own memory hook, and is shown side by side with the word it gets mixed up with.
export const TOUGH_AT = 3;
let formMap = null;
export function wordOfForm(f) {
  if (!formMap || formMap.words !== words) { formMap = { words, m: new Map() }; words.forEach((w) => w.forms.forEach((x) => { if (!formMap.m.has(x)) formMap.m.set(x, w.id); })); }
  return f ? formMap.m.get(String(f).trim().toLowerCase()) ?? formMap.m.get(String(f).trim()) : undefined;
}
export function wordOfGloss(g) { const w = words.find((x) => x.en.split(';')[0] === g); return w ? w.id : undefined; }

export function noteMiss(state, id, other, count = true) {
  const misses = { ...(state.misses || {}) };
  if (count) misses[id] = (misses[id] || 0) + 1;
  let confused = state.confused || {};
  if (other !== undefined && other !== null && other !== id) {
    const row = { ...(confused[id] || {}) };
    row[other] = (row[other] || 0) + 1;
    confused = { ...confused, [id]: row };
  }
  return { ...state, misses, confused };
}
export function toughScore(state, id) { return ((state.misses || {})[id] || 0) - ((state.toughFixed || {})[id] || 0); }
export function toughWords(state) {
  return state.introduced.filter((id) => toughScore(state, id) >= TOUGH_AT).sort((a, b) => toughScore(state, b) - toughScore(state, a));
}
export function fixTough(state, id) { return { ...state, toughFixed: { ...(state.toughFixed || {}), [id]: (state.misses || {})[id] || 0 } }; }

// the word this one gets mixed up with most (in either direction)
export function confusedWith(state, id) {
  const c = state.confused || {};
  const score = {};
  Object.entries(c[id] || {}).forEach(([o, n]) => { score[o] = (score[o] || 0) + n; });
  Object.entries(c).forEach(([o, row]) => { if (row[id]) score[o] = (score[o] || 0) + row[id]; });
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return best ? +best[0] : null;
}

// words that share a character (Chinese) or the start of the word (other languages): learning them together helps
export function relatedWords(state, id) {
  const w = words[id];
  const known = state.introduced;
  if (L.code === 'zh') {
    const chars = [...w.lemma];
    return known.filter((o) => o !== id && chars.some((c) => words[o].lemma.includes(c))).slice(0, 4);
  }
  const stem = w.lemma.toLowerCase().replace(/[\u0301]/g, '');
  if (stem.length < 5) return [];
  const p = stem.slice(0, Math.max(4, stem.length - 3));
  return known.filter((o) => o !== id && words[o].lemma.toLowerCase().replace(/[\u0301]/g, '').startsWith(p)).slice(0, 3);
}

// Your own memory hooks, available to every screen.
export let hooks = {};
export function setHooks(h) { hooks = h || {}; }

// A short session for tough words: look again closely, then recall each one three ways.
export function buildTough(state, { size = 8 } = {}) {
  const ids = toughWords(state).slice(0, size);
  const items = [];
  ids.forEach((id) => items.push({ type: 'tough', w: id, practice: true }));
  const recall = [];
  shuffle(ids).forEach((id) => recall.push({ type: 'meaning', w: id, ex: otherExample(id, 0), practice: true, tough: true }));
  shuffle(ids).forEach((id) => recall.push({ type: 'write', w: id, ex: pickExample(id), practice: true, tough: true }));
  // spaced: the last check of each word comes after the others
  shuffle(ids).forEach((id) => recall.push({ type: hasPicture(words[id].pic) ? 'picture' : 'meaning', w: id, ex: pickExample(id), practice: true, tough: true, final: true }));
  return { mode: 'tough', items: [...items, ...recall], fresh: [], startedAt: Date.now() };
}

// ---------- Chinese: tones and characters ----------
export const traceable = (id) => { const l = words[id].lemma; return l.length <= 2 && /^[\u3400-\u9fff]+$/.test(l); };
export const toneable = (id) => { const p = pyOf(words[id].lemma); return !!p && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(p) && [...words[id].lemma].length <= 3; };
// A 3-minute ear-training session on the tones of words you already know.
export function buildTones(state, { size = 14 } = {}) {
  const ids = shuffle(state.introduced.filter(toneable)).slice(0, size);
  return { mode: 'tones', items: ids.map((id) => ({ type: 'tone', w: id, practice: true })), fresh: [], startedAt: Date.now() };
}
// Write characters you know, weakest first.
export function buildWriting(state, { size = 8 } = {}) {
  const ids = state.introduced.filter(traceable).map((id) => ({ id, s: (state.cards[id] ? 1 / (1 + state.cards[id].stability) : 1) + Math.random() * 0.3 })).sort((a, b) => b.s - a.s).slice(0, size).map((x) => x.id);
  return { mode: 'writing', items: ids.map((id) => ({ type: 'trace', w: id, practice: true })), fresh: [], startedAt: Date.now() };
}

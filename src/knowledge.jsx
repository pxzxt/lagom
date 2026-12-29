// Beyond languages: general knowledge, critical thinking… The same memory science as the languages:
// each fact is first met, then recalled in different ways, then comes back just before it would be forgotten.
import { useState, useEffect, useMemo, useRef } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { fsrs, generatorParameters, createEmptyCard, Rating, State } from 'ts-fsrs';
import { Icon } from './ui.jsx';
import INDEX from './know-index.json';
import { localizeModule } from './country.js';
import { Play, takeDuel } from './play.jsx';
import { snapIndex } from './lindex.js';
import { IndexLine } from './lindexui.jsx';
import { Surprise } from './surprise.jsx';
import { trackAnswer, track, onceEvery, knowLevel } from './life.js';
import { Confidence, askConfidence, MoreQ } from './journal.jsx';
import { pickDo, acceptDo } from './transfer.js';
import { curioCond, logCurio } from './curiosity.js';

export const MODULES = INDEX;
const files = import.meta.glob('./know-*.json');
const KEY = (id) => `lagom-know-${id}`;
const DAY = 86400000;
const today = (d = new Date()) => d.toLocaleDateString('sv-SE');
const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: false, maximum_interval: 365 }));
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const empty = () => ({ v: 1, cards: {}, introduced: [], days: {}, settings: { newPerDay: 12 }, created: Date.now() });

export async function loadModule(id) {
  const f = files[`./know-${id}.json`];
  if (!f) return null;
  let cc = null; try { cc = (JSON.parse(localStorage.getItem('lagom-profile')) || {}).country || null; } catch (e) {}
  return localizeModule((await f()).default, cc);
}
export function knowProgress(id) { try { return (JSON.parse(localStorage.getItem(KEY(id) + '-mirror')) || {}).introduced?.length || 0; } catch (e) { return 0; } }
async function loadState(id) {
  let s = null;
  try { s = await get(KEY(id)); } catch (e) {}
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY(id) + '-mirror')); } catch (e) {}
  return { ...empty(), ...(s || {}) };
}
function saveState(id, s) {
  try { set(KEY(id), s); } catch (e) {}
  try { localStorage.setItem(KEY(id) + '-mirror', JSON.stringify(s)); } catch (e) {}
}
const revive = (c) => ({ ...c, due: new Date(c.due), last_review: c.last_review ? new Date(c.last_review) : undefined });
function grade(s, id, rating) {
  const now = new Date();
  const prev = s.cards[id] ? revive(s.cards[id]) : createEmptyCard(now);
  const { card } = scheduler.next(prev, now, rating);
  return { ...s, cards: { ...s.cards, [id]: { ...card, due: card.due.getTime(), last_review: now.getTime() } } };
}
const addDay = (s, f) => { const k = today(); const d = s.days[k] || { right: 0, total: 0, fresh: 0, ms: 0 }; return { ...s, days: { ...s.days, [k]: { ...d, ...f(d) } } }; };
const strengthOf = (c) => (!c ? 'new' : c.stability >= 21 ? 'solid' : c.state === State.Relearning || (c.lapses > 0 && c.stability < 3) ? 'fragile' : 'settling');

// ---------- thèmes cochés (A1) : rien de coché = tout ; clé locale à part, rien d'ancien n'est modifié ----------
const DECKS_KEY = (id) => 'lagom-know-decks-' + id;
export function loadDecks(id) { try { const l = JSON.parse(localStorage.getItem(DECKS_KEY(id))); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
export function saveDecks(id, l) { try { localStorage.setItem(DECKS_KEY(id), JSON.stringify(l)); } catch (e) {} }
const inDecks = (decks) => (decks && decks.length ? ((c) => decks.includes(c.deck)) : () => true);

// ---------- building a session ----------
function nextFresh(mod, s, n, decks) {
  const intro = new Set(s.introduced);
  const known = new Set(mod.cards.filter((c) => intro.has(c.id) && c.type === 'concept').map((c) => c.name));
  const byDeck = mod.decks.filter((d) => !decks || !decks.length || decks.includes(d.id)).map((d) => mod.cards.filter((c) => c.deck === d.id && !intro.has(c.id) && (c.type !== 'case' || known.has(c.answer))));
  const out = [];
  // take cards from each deck in turn, so a session mixes subjects (interleaving)
  for (let k = 0; out.length < n && byDeck.some((l) => l.length); k = (k + 1) % byDeck.length) {
    const c = byDeck[k].shift(); if (c) { out.push(c); if (c.type === 'concept') known.add(c.name); }
  }
  return out;
}
function testFor(mod, s, c, review) {
  if (c.type === 'date') return { kind: Math.random() < 0.5 && s.introduced.filter((id) => byId(mod)[id]?.type === 'date').length > 3 ? 'order' : 'year', id: c.id };
  if (c.type === 'fact') return { kind: review && s.cards[c.id] && s.cards[c.id].reps >= 2 && Math.random() < 0.6 ? 'recall' : 'mc', id: c.id };
  if (c.type === 'concept') return { kind: 'name', id: c.id };
  if (c.type === 'steps') return { kind: 'seq', id: c.id };
  return { kind: 'case', id: c.id };
}
const idx = new WeakMap();
function byId(mod) { if (!idx.has(mod)) idx.set(mod, Object.fromEntries(mod.cards.map((c) => [c.id, c]))); return idx.get(mod); }
function freshLeft(s) { const d = s.days[today()]; return Math.max(0, s.settings.newPerDay - ((d && d.fresh) || 0)); }
function dueIds(s) { const now = Date.now(); return s.introduced.filter((id) => s.cards[id] && s.cards[id].due <= now).sort((a, b) => s.cards[a].due - s.cards[b].due); }

export function buildKnowSession(mod, s, { extra = 0, decks = [] } = {}) {
  const B = byId(mod), keep = inDecks(decks);
  const due = dueIds(s).filter((id) => B[id] && keep(B[id])).slice(0, 15);
  const fresh = nextFresh(mod, s, extra || Math.min(6, freshLeft(s)), decks);
  const reviews = shuffle(due).map((id) => testFor(mod, s, B[id], true));
  const items = [];
  let r = 0;
  fresh.forEach((c) => {
    if (c.type === 'case') items.push({ kind: 'case', id: c.id, first: true });
    else items.push({ kind: 'learn', id: c.id });
    for (let k = 0; k < 2 && r < reviews.length; k++) items.push(reviews[r++]);
  });
  // each new card is recalled once after the others were met, then once more at the end
  fresh.filter((c) => c.type !== 'case').forEach((c, i) => { items.push(testFor(mod, s, c, false)); if (r < reviews.length && i % 2) items.push(reviews[r++]); });
  while (r < reviews.length) items.push(reviews[r++]);
  shuffle(fresh.filter((c) => c.type !== 'case')).forEach((c) => items.push({ ...testFor(mod, s, c, false), retry: true }));
  return { items, fresh: fresh.map((c) => c.id), startedAt: Date.now() };
}

// ---------- screens ----------
function Bar({ done, total, onExit, onSkip }) {
  return (
    <header class="sbar">
      <button class="icon-btn" aria-label="Arrêter" onClick={onExit}>{Icon.close}</button>
      <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax={total} aria-valuenow={done}><div style={{ width: `${Math.max(2, (done / Math.max(total, 1)) * 100)}%` }} /></div>
      <span class="num" style="font-size:14px;color:var(--muted)">{Math.min(done + 1, total)} / {total}</span>
      {onSkip && <button class="skip-btn" onClick={onSkip} title="Pas maintenant : la carte revient plus tard">Passer</button>}
    </header>
  );
}

function Choices({ options, right, onPick, picked, render = (o) => o }) {
  return (
    <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:620px">
      {options.map((o) => (
        <button class={'choice' + (picked !== null && o === right ? ' right' : picked === o && o !== right ? ' wrong' : '')} disabled={picked !== null} onClick={() => onPick(o)} style="text-align:left">{render(o)}</button>
      ))}
    </div>
  );
}
const Next = ({ onNext, label = 'Continuer' }) => <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>{label} {Icon.arrow}</button>;
// Public-domain paintings from Wikimedia Commons, kept by the service worker once seen (see vite.config.js)
export const imgUrl = (f) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f.replace(/ /g, '_'))}?width=800`;
export function prefetchImages(mod) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  mod.cards.filter((c) => c.img).forEach((c, k) => setTimeout(() => fetch(imgUrl(c.img), { mode: 'no-cors' }).catch(() => {}), k * 150));
}
// a drawing made for Lagom (public/know/*.svg, works offline) or a Wikimedia picture with its credit
function Pic({ c }) {
  const [bad, setBad] = useState(false);
  if (c.svg) return <figure class="know-pic know-svg"><img src={`${import.meta.env.BASE_URL}know/${c.svg}.svg`} alt="" /></figure>;
  if (!c.img || bad) return null;
  return (
    <figure class="know-pic">
      <img src={imgUrl(c.img)} alt="" loading="eager" onError={() => setBad(true)} />
      <figcaption>{c.credit || 'Domaine public · Wikimedia Commons'}</figcaption>
    </figure>
  );
}
// S1 : une carte de sécurité porte sa source officielle (champ src), affichée avec la mention « moniteur ».
const Note = ({ children, ok, src }) => <div class="rise know-note" style={ok === false ? 'border-color:var(--wrong-soft)' : ''}>{children}{src && <span class="know-src">Source : {src}. Ne remplace pas une formation avec un moniteur.</span>}</div>;
const yearText = (y) => (y < 0 ? `${-y} av. J.-C.` : String(y));

// Tâche 5b : deviner avant de voir la réponse (une carte sur deux, tirage stable, voir src/curiosity.js)
function Guess({ c, deck, onReveal }) {
  const opts = useMemo(() => [c.a, ...(c.wrong || [])].map((o) => [Math.random(), o]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), [c.id]);
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Nouveau · {deck ? deck.title : ''}</p>
      <Pic c={c} />
      <h1 class="know-q">{c.q}</h1>
      <p class="know-sub know-guess-k">À ton avis ? Devine avant de voir la réponse : même une erreur aide à mieux retenir.</p>
      <Choices options={opts} right={c.a} picked={null} onPick={(o) => onReveal(o)} />
      <button class="btn btn-ghost" style="margin-top:12px" onClick={() => onReveal('')}>Je ne sais pas, montre-moi</button>
    </div>
  );
}

function Learn({ c, mod, onNext }) {
  const deck = mod.decks.find((d) => d.id === c.deck);
  const [more] = useState(() => onceEvery('more-card', 4));
  const key = 'know:' + mod.id + ':' + c.id;
  const [cond] = useState(() => (c.type === 'fact' && c.q && c.a && (c.wrong || []).length ? curioCond(key) : null));
  const [guess, setGuess] = useState(null); // null : pas encore deviné ; '' : « je ne sais pas »
  useEffect(() => { if (cond === 'plain') logCurio(key, 'plain'); }, []);
  if (cond === 'guess' && guess === null) return <Guess c={c} deck={deck} onReveal={(o) => { logCurio(key, 'guess', { guessed: !!o, ok: o === c.a }); setGuess(o); }} />;
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Nouveau · {deck ? deck.title : ''}</p>
      {c.type === 'date' && <><p class="know-year">{Math.abs(c.year)}{c.year < 0 && <span class="know-era">av. J.-C.</span>}</p><h1 class="know-big">{c.event}</h1>{c.note && <p class="know-sub">{c.note}</p>}</>}
      {c.type === 'fact' && <><Pic c={c} /><h1 class="know-q">{c.q}</h1>{guess != null && <p class="know-guess-r" data-ok={String(guess === c.a)}>{guess === c.a ? 'Bien vu !' : guess ? `Tu pensais : ${guess}. Voici la réponse :` : 'Voici la réponse :'}</p>}<p class="know-answer">{c.a}</p>{c.note && <p class="know-sub">{c.note}</p>}</>}
      {c.type === 'concept' && <>
        <Pic c={c} />
        <h1 class="know-big">{c.name}</h1>
        <p class="know-sub" style="font-size:20px;color:var(--ink)">{c.def}</p>
        {c.ex && <p class="know-sub"><strong>Exemple :</strong> {c.ex}</p>}
        {c.tip && <p class="know-sub"><strong>{mod.tipLabel || "Pour s'en protéger"} :</strong> {c.tip}</p>}
      </>}
      {c.type === 'steps' && <>
        <Pic c={c} />
        <h1 class="know-big">{c.name}</h1>
        <ol class="know-steps">{c.steps.map((x) => <li>{x}</li>)}</ol>
        {c.note && <p class="know-sub">{c.note}</p>}
      </>}
      {more && <MoreQ id={'know:' + mod.id + ':' + c.id} dom="savoir" />}
      <p style="margin:18px 0 0;font-size:14px;color:var(--muted)">Prends quelques secondes pour te le représenter. On te le redemandera dans un instant.</p>
      <Next onNext={onNext} label="J'ai retenu" />
    </div>
  );
}

function MC({ c, onAnswer, onNext }) {
  const options = useMemo(() => shuffle([c.a, ...c.wrong]), [c]);
  const [p, setP] = useState(null);
  return (
    <div class="stage know-stage">
      {(c.img || p !== null) && <Pic c={c} />}
      <h1 class="know-q">{c.q}</h1>
      <Choices options={options} right={c.a} picked={p} onPick={(o) => { setP(o); onAnswer(o === c.a ? 'right' : 'wrong', { picked: o }); }} />
      {p !== null && <Note ok={p === c.a} src={c.src}><strong>{p === c.a ? 'Exact.' : `C'est : ${c.a}.`}</strong> {c.note}</Note>}
      {p !== null && <Next onNext={onNext} />}
    </div>
  );
}

function Recall({ c, onAnswer, onNext }) {
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);
  const rate = (r) => { setDone(true); onAnswer(r); onNext(); };
  return (
    <div class="stage know-stage">
      <p class="know-kicker">De mémoire</p>
      {(c.img || shown) && <Pic c={c} />}
      <h1 class="know-q">{c.q}</h1>
      {!shown ? <>
        <p style="margin:14px 0 0;font-size:15px;color:var(--muted)">Dis la réponse dans ta tête avant de regarder : c'est cet effort qui fixe le souvenir.</p>
        <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={() => setShown(true)}>Voir la réponse</button>
      </> : <>
        <p class="know-answer rise">{c.a}</p>
        {c.note && <p class="know-sub">{c.note}</p>}
        <div style="margin-top:auto;display:flex;gap:10px;width:100%;max-width:640px;flex-wrap:wrap">
          <button class="btn btn-ghost" style="flex:1" disabled={done} onClick={() => rate('wrong')}>Je ne savais pas</button>
          <button class="btn btn-ghost" style="flex:1" disabled={done} onClick={() => rate('close')}>À moitié</button>
          <button class="btn btn-primary" style="flex:1" disabled={done} onClick={() => rate('right')}>Je savais</button>
        </div>
      </>}
    </div>
  );
}

function Year({ c, mod, onAnswer, onNext }) {
  const options = useMemo(() => {
    const others = [...new Set(mod.cards.filter((x) => x.type === 'date' && x.year !== c.year).map((x) => x.year))].sort((a, b) => Math.abs(a - c.year) - Math.abs(b - c.year)).slice(0, 6);
    const n = wrongCount(mod); // plus dur : les dates les plus proches
    return shuffle([c.year, ...(n === 4 ? others.slice(0, 4) : shuffle(others).slice(0, n))]);
  }, [c]);
  const [p, setP] = useState(null);
  return (
    <div class="stage know-stage">
      <p class="know-kicker">En quelle année ?</p>
      <h1 class="know-q">{c.event}</h1>
      <Choices options={options} right={c.year} picked={p} render={yearText} onPick={(o) => { setP(o); onAnswer(o === c.year ? 'right' : 'wrong', { picked: o }); }} />
      {p !== null && <Note ok={p === c.year}><strong>{yearText(c.year)}.</strong> {c.note}</Note>}
      {p !== null && <Next onNext={onNext} />}
    </div>
  );
}

function Order({ c, mod, s, onAnswer, onNext }) {
  const other = useMemo(() => {
    const B = byId(mod);
    const pool = s.introduced.map((id) => B[id]).filter((x) => x && x.type === 'date' && x.year !== c.year);
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }, [c]);
  const pair = useMemo(() => (other ? shuffle([c, other]) : [c]), [c, other]);
  const [p, setP] = useState(null);
  if (!other) return <Year c={c} mod={mod} onAnswer={onAnswer} onNext={onNext} />;
  const first = c.year < other.year ? c : other;
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Sur la frise</p>
      <h1 class="know-q">Lequel est arrivé en premier ?</h1>
      <Choices options={pair} right={first} picked={p} render={(x) => <span>{x.event}{p !== null && <span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{yearText(x.year)}</span>}</span>} onPick={(o) => { setP(o); onAnswer(o === first ? 'right' : 'wrong', { picked: o.event }); }} />
      {p !== null && <Note ok={p === first}><strong>{p === first ? 'Bien placé.' : 'Pas tout à fait.'}</strong> {yearText(first.year)}, puis {yearText((first === c ? other : c).year)}.</Note>}
      {p !== null && <Next onNext={onNext} />}
    </div>
  );
}

// a procedure: tap the steps in the right order
function Seq({ c, onAnswer, onNext }) {
  const order = useMemo(() => shuffle(c.steps.map((x, k) => k)), [c]);
  const [done, setDone] = useState([]);
  const [miss, setMiss] = useState(null);
  const over = miss !== null || done.length === c.steps.length;
  const tap = (k) => {
    if (over || done.includes(k)) return;
    if (k === done.length) { const d = [...done, k]; setDone(d); if (d.length === c.steps.length) onAnswer('right'); }
    else { setMiss(k); onAnswer('wrong', { step: k + 1, at: done.length + 1 }); }
  };
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Dans l'ordre</p>
      <h1 class="know-q">{c.name}</h1>
      <p class="know-sub" style="margin-top:0">Touche les étapes de la première à la dernière.</p>
      {!over && <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:620px">{order.map((k) => <button class={`choice${done.includes(k) ? ' right' : ''}`} style="text-align:left" disabled={done.includes(k)} onClick={() => tap(k)}>{done.includes(k) && <strong>{done.indexOf(k) + 1}. </strong>}{c.steps[k]}</button>)}</div>}
      {over && <ol class="know-steps">{c.steps.map((x, k) => <li class={k === miss ? 'miss' : ''}>{x}</li>)}</ol>}
      {over && <Note ok={miss === null}><strong>{miss === null ? 'Dans le bon ordre.' : 'Pas dans cet ordre.'}</strong> {c.note}</Note>}
      {over && <Next onNext={onNext} />}
    </div>
  );
}

// règle des 85 % : 5 choix si tu réussis plus de 92 % des 20 dernières réponses du module, 3 choix sous 75 %, sinon 4
const wrongCount = (mod) => { const l = knowLevel(mod.id); return l === 'plus-dur' ? 4 : l === 'plus-facile' ? 2 : 3; };
function conceptOptions(mod, s, right, deckFirst) {
  const want = wrongCount(mod);
  const all = mod.cards.filter((x) => x.type === 'concept' && x.name !== right.name);
  const intro = new Set(s.introduced);
  const pool = [...shuffle(all.filter((x) => intro.has(x.id) && (!deckFirst || x.deck === right.deck))), ...shuffle(all)];
  const names = [];
  for (const x of pool) { if (!names.includes(x.name)) names.push(x.name); if (names.length >= want) break; }
  return shuffle([right.name, ...names]);
}

function NameIt({ c, mod, s, onAnswer, onNext }) {
  const options = useMemo(() => conceptOptions(mod, s, c, true), [c]);
  const [p, setP] = useState(null);
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Comment ça s'appelle ?</p>
      {c.img && <Pic c={c} />}
      <h1 class="know-q" style="font-size:24px">{c.def}</h1>
      {c.ex && <p class="know-sub">Exemple : {c.ex}</p>}
      <Choices options={options} right={c.name} picked={p} onPick={(o) => { setP(o); onAnswer(o === c.name ? 'right' : 'wrong', { picked: o }); }} />
      {p !== null && <Note ok={p === c.name} src={c.src}><strong>{c.name}.</strong> {c.tip && <>{mod.tipLabel || "Pour s'en protéger"} : {c.tip}</>}</Note>}
      {p !== null && <Next onNext={onNext} />}
    </div>
  );
}

function Case({ c, mod, s, onAnswer, onNext }) {
  const concept = mod.cards.find((x) => x.type === 'concept' && x.name === c.answer);
  const options = useMemo(() => conceptOptions(mod, s, concept, false), [c]);
  const [p, setP] = useState(null);
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Quel est le piège ?</p>
      <h1 class="know-q" style="font-size:24px;line-height:1.45">{c.text}</h1>
      <Choices options={options} right={c.answer} picked={p} onPick={(o) => { setP(o); onAnswer(o === c.answer ? 'right' : 'wrong', { picked: o }); }} />
      {p !== null && <Note ok={p === c.answer} src={c.src}><strong>{c.answer}.</strong> {c.note} {concept && <span style="display:block;margin-top:6px;color:var(--muted)">{concept.def}</span>}</Note>}
      {p !== null && <Next onNext={onNext} />}
    </div>
  );
}

function Session({ mod, s, setS, session, onEnd }) {
  const [i, setI] = useState(0);
  const [queue, setQueue] = useState(session.items);
  const [stats, setStats] = useState({ right: 0, total: 0 });
  const graded = useRef(new Set());
  const last = useRef(Date.now());
  const B = byId(mod);
  const item = queue[i];
  const c = item && B[item.id];
  const next = () => {
    const now = Date.now(); const d = Math.min(90000, now - last.current); last.current = now;
    setS((x) => addDay(x, (dd) => ({ ms: (dd.ms || 0) + d })));
    if (i + 1 < queue.length) setI(i + 1); else { track('session-end', { id: 'know:' + mod.id, dom: 'savoir', out: { done: true, pos: queue.length, of: queue.length, right: stats.right, total: stats.total } }); onEnd(stats); }
  };
  const introduce = () => {
    setS((x) => (x.introduced.includes(item.id) ? x : addDay({ ...x, introduced: [...x.introduced, item.id] }, (d) => ({ fresh: (d.fresh || 0) + 1 }))));
    next();
  };
  // infos en or : temps de réponse, type d'erreur, confiance déclarée (une question sur cinq)
  const shownAt = useRef(Date.now());
  const [conf, setConf] = useState(null);
  const [askC, setAskC] = useState(false);
  useEffect(() => { shownAt.current = Date.now(); setConf(null); setAskC(!!item && item.kind !== 'learn' && askConfidence()); }, [i]);
  const answered = useRef(-1);
  const answer = (r, det = {}) => {
    if (answered.current !== i) {
      answered.current = i;
      const err = r === 'wrong' ? (item.kind === 'seq' ? { err: 'etape', step: det.step, at: det.at } : det.picked != null ? { err: c.type === 'concept' || item.kind === 'case' ? 'biais' : 'choix', picked: String(det.picked), expected: String(item.kind === 'case' ? c.answer : c.type === 'concept' ? c.name : c.type === 'date' ? c.year : c.a ?? '') } : {}) : {};
      trackAnswer({ id: 'know:' + mod.id + ':' + item.id, dom: 'savoir', out: { ex: item.kind, ok: r !== 'wrong', r, ms: Date.now() - shownAt.current, conf: conf || undefined, retry: !!item.retry, ...err } });
    }
    setStats((st) => ({ right: st.right + (r === 'wrong' ? 0 : 1), total: st.total + 1 }));
    const id = item.id;
    if (item.first) setS((x) => (x.introduced.includes(id) ? x : addDay({ ...x, introduced: [...x.introduced, id] }, (d) => ({ fresh: (d.fresh || 0) + 1 }))));
    if (!item.retry && !graded.current.has(id)) {
      graded.current.add(id);
      const rating = r === 'wrong' ? Rating.Again : r === 'close' ? Rating.Hard : Rating.Good;
      setS((x) => addDay(grade(x, id, rating), (d) => ({ right: d.right + (r === 'wrong' ? 0 : 1), total: d.total + 1 })));
    }
    // a miss comes back a few cards later, in another form
    if (r === 'wrong' && !item.retry) setQueue((q) => { const n = [...q]; n.splice(Math.min(i + 4, n.length), 0, { ...testFor(mod, s, c, false), kind: c.type === 'fact' ? 'mc' : testFor(mod, s, c, false).kind, retry: true }); return n; });
  };
  // Passer: the card comes back a few cards later (once); a new card skipped twice waits for another day
  const skip = () => {
    let q = queue;
    if (!item.skipped) { q = [...queue]; q.splice(Math.min(i + 5, q.length), 0, { ...item, skipped: true }); setQueue(q); }
    if (i + 1 < q.length) setI(i + 1); else onEnd(stats);
  };
  if (!c) return null;
  const p = { c, mod, s, onAnswer: answer, onNext: next };
  return (
    <div class="session">
      <Bar done={i} total={queue.length} onExit={() => { track('session-end', { id: 'know:' + mod.id, dom: 'savoir', out: { done: false, pos: i + 1, of: queue.length, right: stats.right, total: stats.total } }); onEnd(stats, true); }} onSkip={skip} />
      {askC && <Confidence value={conf} onPick={setConf} />}
      {item.kind === 'learn' ? <Learn key={i} {...p} onNext={introduce} />
        : item.kind === 'mc' ? <MC key={i} {...p} /> : item.kind === 'recall' ? <Recall key={i} {...p} />
        : item.kind === 'year' ? <Year key={i} {...p} /> : item.kind === 'order' ? <Order key={i} {...p} />
        : item.kind === 'name' ? <NameIt key={i} {...p} /> : item.kind === 'seq' ? <Seq key={i} {...p} /> : <Case key={i} {...p} />}
    </div>
  );
}

function streak(s) {
  let n = 0, t = Date.now();
  if (!s.days[today(new Date(t))]) t -= DAY;
  for (let k = 0; k < 2000 && s.days[today(new Date(t))]; k++, t -= DAY) n++;
  return n;
}

function Home({ mod, s, start, extra, play, onSwitch, switchLabel, decks = [], setDecks }) {
  const keep = inDecks(decks), B = byId(mod);
  const intro = new Set(s.introduced);
  const pool = mod.cards.filter(keep);
  const due = dueIds(s).filter((id) => B[id] && keep(B[id])).length;
  const left = Math.min(freshLeft(s), pool.filter((c) => !intro.has(c.id)).length);
  const st = streak(s);
  const d = s.days[today()] || {};
  return (
    <main class="page know-home">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        {onSwitch && <button class="btn btn-ghost btn-small" onClick={onSwitch}>{switchLabel || 'Changer de matière'}</button>}
      </div>
      <h1 style="margin:14px 0 0;font-weight:700;font-size:clamp(34px,5vw,44px);letter-spacing:-0.025em;line-height:1.1">{mod.title}</h1>
      <p class="know-blurb">{mod.blurb}</p>
      <p class="know-line num">{left ? <span><strong>{left}</strong> nouvelles</span> : null}{due ? <span><strong>{due}</strong> à revoir</span> : null}{d.ms ? <span><strong>{Math.round(d.ms / 60000)}</strong> min aujourd’hui</span> : null}{st > 1 ? <span>🔥 <strong>{st}</strong> jours</span> : null}</p>
      <div class="know-modes">
        <button class="know-mode km-learn" onClick={due || left ? start : extra} disabled={!due && !left && pool.every((c) => intro.has(c.id))}>
          <span class="km-t">Apprendre {Icon.arrow}</span>
          <span class="km-s">{due || left ? `${left ? `${left} nouvelles` : ''}${left && due ? ' · ' : ''}${due ? `${due} à revoir` : ''}` : intro.size < mod.cards.length ? "C'est fait pour aujourd'hui · 6 de plus" : 'Tout est appris, les révisions reviendront'}</span>
        </button>
        <button class="know-mode km-play" onClick={play}>
          <span class="km-t">Jouer {Icon.arrow}</span>
          <span class="km-s">Des questions pour le plaisir, sans note ni révision</span>
        </button>
      </div>
      <h2 style="margin:36px 0 0;font-size:20px">Les thèmes</h2>
      <p class="know-decks-hint">{decks.length ? `${decks.length} thème${decks.length > 1 ? 's' : ''} choisi${decks.length > 1 ? 's' : ''} : la série et le jeu n’utilisent qu’eux.` : 'Touche les thèmes qui te tentent : la série et le jeu n’utiliseront qu’eux. Rien de choisi : tout.'}{decks.length ? <button class="link-btn" onClick={() => setDecks([])}> Tout reprendre</button> : null}</p>
      <ul class="know-decks">
        {mod.decks.map((dk) => {
          const cs = mod.cards.filter((c) => c.deck === dk.id);
          const k = cs.filter((c) => intro.has(c.id)).length;
          const solid = cs.filter((c) => strengthOf(s.cards[c.id]) === 'solid').length;
          return (
            <li class="paper know-deck" role="button" tabIndex={0} aria-pressed={decks.includes(dk.id)} onClick={() => setDecks(decks.includes(dk.id) ? decks.filter((x) => x !== dk.id) : [...decks, dk.id])} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }}>
              <span style="font-size:18px;font-weight:600"><span class="know-check" aria-hidden="true">{decks.includes(dk.id) ? '✓' : ''}</span>{dk.title}</span>
              <span style="font-size:14px;color:var(--muted)">{k} / {cs.length} vues{solid ? ` · ${solid} solides` : ''}</span>
              <div aria-hidden="true" style="margin-top:8px;height:4px;border-radius:2px;background:var(--line)"><div style={{ width: `${(k / cs.length) * 100}%`, height: '100%', borderRadius: 2, background: 'var(--sage)' }} /></div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

// Tâche 5 : apprendre puis faire. Un micro-défi réel tiré d'une notion vue pendant la session.
function DoOffer({ mod, ids }) {
  const c = useMemo(() => (mod && ids ? pickDo(mod, ids) : null), [mod, ids]);
  const [st, setSt] = useState(null);
  if (!c || st === 'no') return null;
  return (
    <div class="paper know-do" data-do={c.id}>
      <p class="know-do-k">{st === 'yes' ? 'Défi noté' : 'À essayer d’ici demain'} · {c.name}</p>
      <p class="know-do-t">{c.do}</p>
      {st === 'yes'
        ? <p class="know-do-s">Demain, je te demanderai si tu l’as fait. Sans pression : c’est en essayant qu’une notion devient un réflexe.</p>
        : <div class="know-do-b">
            <button class="btn btn-primary btn-small" onClick={() => { acceptDo(mod, c); setSt('yes'); }}>Je relève le défi</button>
            <button class="btn btn-ghost btn-small" onClick={() => setSt('no')}>Pas cette fois</button>
          </div>}
    </div>
  );
}

function End({ stats, onAgain, onHome, modId, mod }) {
  return (
    <div class="session"><div class="stage know-stage" style="text-align:left">
      <h1 class="know-big">Bien joué.</h1>
      <p style="margin:12px 0 0;font-size:19px;color:var(--muted)">{stats.right} sur {stats.total} justes. Ce que tu as raté reviendra bientôt, sous une autre forme.</p>
      <IndexLine modId={modId} />
      <DoOffer mod={mod} ids={stats.ids} />
      <Surprise dom="savoir" mins={stats.mins || 0} />
      <div style="margin-top:auto;display:flex;gap:12px;flex-wrap:wrap">
        <button class="btn btn-ghost" style="min-width:200px" onClick={onHome}>Arrêter pour aujourd'hui</button>
        <button class="btn btn-primary" style="min-width:260px" onClick={onAgain}>Une autre série {Icon.arrow}</button>
      </div>
    </div></div>
  );
}

export function KnowledgeApp({ id, onSwitch, switchLabel }) {
  const [mod, setMod] = useState(null);
  const [s, setRaw] = useState(null);
  const [session, setSession] = useState(null);
  const [end, setEnd] = useState(null);
  const [n, setN] = useState(0);
  const [duel, setDuel] = useState(() => takeDuel(id));
  const [playing, setPlaying] = useState(() => !!duel);
  const [decks, setDecks0] = useState(() => loadDecks(id));
  const setDecks = (l) => { setDecks0(l); saveDecks(id, l); };
  const ref = useRef(null);
  useEffect(() => { try { snapIndex(); } catch (e) {} Promise.all([loadModule(id), loadState(id)]).then(([m, st]) => { setMod(m); prefetchImages(m); ref.current = st; setRaw(st); }); }, [id]);
  const setS = (f) => setRaw((x) => { const v = f(x); ref.current = v; saveState(id, v); return v; });
  if (!mod || !s) return <div style="min-height:100vh;background:var(--wall)" />;
  const open = (opts) => { setEnd(null); setSession({ ...buildKnowSession(mod, ref.current, { ...opts, decks: decks.filter((d) => mod.decks.some((x) => x.id === d)) }), started: Date.now() }); setN((k) => k + 1); };
  if (playing) return <Play mod={mod} decks={decks} duel={duel} onExit={() => { setPlaying(false); setDuel(null); }} />;
  if (end) return <End modId={id} mod={mod} stats={end} onHome={() => setEnd(null)} onAgain={() => open({ extra: freshLeft(ref.current) ? 0 : 6 })} />;
  if (session && session.items.length) return <Session key={n} mod={mod} s={s} setS={setS} session={session} onEnd={(st, quit) => { setSession(null); if (!quit && st.total) setEnd({ ...st, ids: session.items.map((x) => x.id), mins: session.started ? Math.max(1, Math.round((Date.now() - session.started) / 60000)) : 0 }); }} />;
  return <Home mod={mod} s={s} start={() => open({})} extra={() => open({ extra: 6 })} play={() => setPlaying(true)} onSwitch={onSwitch} switchLabel={switchLabel} decks={decks} setDecks={setDecks} />;
}

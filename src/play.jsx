// Mode jeu : des questions au hasard, juste pour le plaisir. Pas de note, pas de révision programmée,
// rien n'est compté dans l'apprentissage. Les réponses servent seulement aux statistiques d'usage.
// Formats (tâche A5) : classique, vrai ou faux, plus ou moins, qui suis-je ?, chronologie, série de 10 ; « Au hasard » par défaut.
import { useState, useMemo } from 'preact/hooks';
import { Icon } from './ui.jsx';
import { track } from './life.js';

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const yearTxt = (y) => (y < 0 ? `${-y} av. J.-C.` : String(y));

function yearOptions(y) {
  const span = Math.abs(y) > 1500 || y < 0 ? 300 : Math.abs(2026 - y) > 300 ? 60 : 15;
  const set = new Set([y]);
  for (let k = 0; set.size < 4 && k < 50; k++) {
    const d = Math.round((Math.random() * 2 - 1) * span) || span;
    const v = Math.round((y + d) / (span > 50 ? 10 : 1)) * (span > 50 ? 10 : 1);
    if (v !== y && v <= 2026) set.add(v);
  }
  return shuffle([...set]);
}

// transforme une carte en question à choix, ou null si elle ne s'y prête pas
function toQuestion(mod, c) {
  const concepts = mod.cards.filter((x) => x.type === 'concept');
  const others = (name, deck) => {
    const pool = [...shuffle(concepts.filter((x) => x.name !== name && x.deck === deck)), ...shuffle(concepts.filter((x) => x.name !== name))];
    const out = []; for (const x of pool) { if (!out.includes(x.name)) out.push(x.name); if (out.length >= 3) break; }
    return out;
  };
  if (c.type === 'fact' && c.q && c.a && c.wrong?.length) return { id: c.id, kicker: null, q: c.q, right: c.a, options: shuffle([c.a, ...c.wrong.slice(0, 3)]), note: c.note };
  if (c.type === 'date' && typeof c.year === 'number') {
    const opts = yearOptions(c.year);
    return { id: c.id, kicker: 'En quelle année ?', q: c.event, right: yearTxt(c.year), options: opts.map(yearTxt), note: c.note };
  }
  if (c.type === 'concept' && c.name && c.def) {
    const o = others(c.name, c.deck); if (o.length < 2) return null;
    return { id: c.id, kicker: 'Comment ça s’appelle ?', q: c.def, right: c.name, options: shuffle([c.name, ...o]), note: c.ex ? `Exemple : ${c.ex}` : c.tip || '' };
  }
  if (c.type === 'case' && c.text && c.answer) {
    const o = others(c.answer, null); if (o.length < 2) return null;
    return { id: c.id, kicker: 'Qu’est-ce qui se passe ?', q: c.text, right: c.answer, options: shuffle([c.answer, ...o]), note: c.note };
  }
  return null;
}

// idées reçues, toutes fausses (Vrai ou faux, en Culture et Insolite)
const MYTHS = [
  ['La Grande Muraille de Chine se voit à l’œil nu depuis la Lune.', 'Elle est longue mais étroite : depuis la Lune, aucune construction humaine n’est visible à l’œil nu.'],
  ['Le rouge rend les taureaux furieux.', 'Les taureaux voient mal le rouge : c’est le mouvement de la cape qui les fait charger.'],
  ['Napoléon était particulièrement petit.', 'Il mesurait environ 1,69 m, dans la moyenne de son époque ; la légende vient en partie des caricatures anglaises.'],
  ['Les autruches cachent leur tête dans le sable quand elles ont peur.', 'Elles se couchent au sol ou s’enfuient ; vues de loin, tête baissée, elles semblent l’enfouir.'],
  ['Un poisson rouge n’a que quelques secondes de mémoire.', 'Des expériences montrent qu’il retient des choses pendant des mois.'],
  ['Les chauves-souris sont aveugles.', 'Elles voient ; beaucoup s’orientent en plus grâce à l’écho de leurs cris.'],
  ['Les Vikings portaient des casques à cornes.', 'Aucun casque à cornes viking n’a été retrouvé : l’image vient surtout des costumes d’opéra du XIXe siècle.'],
  ['La foudre ne tombe jamais deux fois au même endroit.', 'Elle frappe souvent les mêmes points hauts : l’Empire State Building est touché une vingtaine de fois par an.'],
  ['Einstein était mauvais en maths à l’école.', 'Il excellait en maths très jeune ; la légende vient d’un malentendu sur les notes de son école suisse.'],
  ['On n’utilise que 10 % de son cerveau.', 'L’imagerie montre que toutes les régions du cerveau servent, même si elles ne sont pas toutes actives en même temps.'],
  ['Marie-Antoinette a dit : « Qu’ils mangent de la brioche ! »', 'Aucune source ne le prouve : la phrase circulait déjà avant elle.'],
];
const FORMATS = [['hasard', 'Au hasard'], ['classique', 'Classique'], ['vf', 'Vrai ou faux'], ['pm', 'Plus ou moins'], ['qui', 'Qui suis-je ?'], ['chrono', 'Chronologie'], ['serie', 'Série de 10']];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const datesOf = (cards) => { const seen = new Set(); return shuffle(cards.filter((c) => c.type === 'date' && typeof c.year === 'number')).filter((c) => (seen.has(c.year) ? false : seen.add(c.year))); };
// cache le nom (et ses mots longs) dans un indice
function mask(text, name) {
  let t = text.replace(new RegExp(esc(name), 'gi'), '…');
  for (const w of name.split(/[\s'’-]+/).filter((x) => x.length >= 4)) t = t.replace(new RegExp(esc(w), 'gi'), '…');
  return t;
}
function whoRound(mod, c) {
  const deck = mod.decks.find((d) => d.id === c.deck)?.title;
  const n = c.name.replace(/[^\p{L}]/gu, '').length;
  const clues = [deck && `Thème : ${deck}`, (c.ex || c.tip) && mask(c.ex || c.tip, c.name), mask(c.def, c.name), `Commence par « ${c.name[0].toUpperCase()} », ${n} lettre${n > 1 ? 's' : ''}`].filter(Boolean);
  const base = toQuestion(mod, c); if (!base || clues.length < 3 || base.options.length < 4) return null;
  return { kind: 'who', id: c.id, kicker: 'Qui suis-je ?', clues, right: c.name, options: base.options, note: c.def };
}
function vfRound(mod, cards) {
  if ((mod.id === 'culture' || mod.id === 'insolite') && Math.random() < 0.2) { const k = Math.floor(Math.random() * MYTHS.length); return { kind: 'choice', fmt: 'vf', id: `myth-${k}`, kicker: 'Vrai ou faux ?', q: MYTHS[k][0], right: 'Faux', options: ['Vrai', 'Faux'], reveal: 'C’est faux, une idée reçue.', note: MYTHS[k][1] }; }
  const facts = cards.filter((c) => c.type === 'fact' && c.q && c.a && c.wrong?.length); if (!facts.length) return null;
  const c = rnd(facts), yes = Math.random() < 0.5, prop = yes ? c.a : rnd(c.wrong);
  return { kind: 'choice', fmt: 'vf', id: c.id, kicker: 'Vrai ou faux ?', q: c.q, sub: `« ${prop} »`, right: yes ? 'Vrai' : 'Faux', options: ['Vrai', 'Faux'], reveal: yes ? 'C’est vrai.' : `C’est faux : la réponse est ${c.a}.`, note: c.note };
}
function pmRound(cards) {
  const d = datesOf(cards); if (d.length < 2) return null;
  const [a, b] = d, first = a.year < b.year ? a : b;
  return { kind: 'choice', fmt: 'pm', id: `${a.id}+${b.id}`, kicker: 'Plus ou moins ancien ?', q: 'Lequel est arrivé en premier ?', right: first.event, options: [a.event, b.event], reveal: `${yearTxt(a.year)} : ${a.event}. ${yearTxt(b.year)} : ${b.event}.`, note: '' };
}
function chronoRound(cards) {
  const d = datesOf(cards).slice(0, 4); if (d.length < 3) return null;
  return { kind: 'chrono', id: d.map((c) => c.id).join('+'), kicker: 'Chronologie', q: 'Remets dans l’ordre, du plus ancien au plus récent.', items: d, sorted: [...d].sort((x, y) => x.year - y.year).map((c) => c.id) };
}
function classicRound(mod, cards) { for (let k = 0; k < 12; k++) { const q = toQuestion(mod, rnd(cards)); if (q) return { kind: 'choice', fmt: 'classique', ...q }; } return null; }
function makeRound(mod, cards, fmt) {
  if (!cards.length) return null;
  const who = () => { const cs = shuffle(cards.filter((c) => c.type === 'concept' && c.name && c.def)); for (const c of cs.slice(0, 15)) { const r = whoRound(mod, c); if (r) return r; } return null; };
  const make = { classique: () => classicRound(mod, cards), serie: () => { const r = classicRound(mod, cards); return r && { ...r, fmt: 'serie' }; }, vf: () => vfRound(mod, cards), pm: () => pmRound(cards), qui: who, chrono: () => chronoRound(cards) };
  if (fmt === 'hasard') { for (const f of shuffle(['classique', 'vf', 'pm', 'qui', 'chrono'])) { const r = make[f](); if (r) return r; } return null; }
  return make[fmt]() || classicRound(mod, cards);
}
// formats possibles pour ce module (on cache ceux qui n'ont pas de matière)
function formatsOf(mod) {
  const c = mod.cards, nd = new Set(c.filter((x) => x.type === 'date').map((x) => x.year)).size;
  const ok = { hasard: true, classique: true, serie: true, vf: c.some((x) => x.type === 'fact'), pm: nd >= 2, chrono: nd >= 3, qui: c.filter((x) => x.type === 'concept').length >= 4 };
  return FORMATS.filter(([k]) => ok[k]);
}

export function Play({ mod, onExit, decks: chosen = [] }) {
  const [deck, setDeck] = useState('all');
  const [fmt, setFmt] = useState('hasard');
  // « Tout » = les thèmes cochés dans le module (A1), ou tous s'il n'y en a aucun
  const cards = useMemo(() => {
    const make = (ch) => mod.cards.filter((c) => (deck === 'all' ? !ch.length || ch.includes(c.deck) : c.deck === deck));
    const l = make(chosen); return l.some((c) => toQuestion(mod, c)) || !chosen.length ? l : make([]); // thèmes cochés sans question jouable : tout
  }, [mod, deck]);
  const [i, setI] = useState(0);
  const q = useMemo(() => makeRound(mod, cards, fmt), [cards, fmt, i]);
  const [picked, setPicked] = useState(null);
  const [clue, setClue] = useState(1);
  const [order, setOrder] = useState([]);
  const [score, setScore] = useState({ n: 0, ok: 0, pts: 0 });
  const [over, setOver] = useState(false);
  const fmts = formatsOf(mod);
  const playable = mod.decks.filter((d) => mod.cards.some((c) => c.deck === d.id && toQuestion(mod, c)));
  const decks = chosen.length && playable.some((d) => chosen.includes(d.id)) ? playable.filter((d) => chosen.includes(d.id)) : playable;
  const reset = () => { setPicked(null); setClue(1); setOrder([]); };

  const finish = (ok, pts = 0) => {
    setScore((s) => ({ n: s.n + 1, ok: s.ok + (ok ? 1 : 0), pts: s.pts + pts }));
    track('play', { mod: mod.id, deck: deck === 'all' ? 'tout' : deck, card: q.id, ok, fmt: q.fmt || q.kind, ...(q.kind === 'who' ? { clue, pts } : {}) });
  };
  const pick = (o) => {
    if (picked !== null) return;
    const ok = o === q.right;
    setPicked(o); finish(ok, q.kind === 'who' && ok ? 5 - clue : 0);
  };
  const tap = (id) => {
    if (picked !== null || order.includes(id)) return;
    const o = [...order, id]; setOrder(o);
    if (o.length === q.items.length) { const ok = o.join() === q.sorted.join(); setPicked(ok ? 'ok' : 'ko'); finish(ok); }
  };
  const quit = () => { if (score.n) { track('play_end', { mod: mod.id, n: score.n, ok: score.ok, fmt }); setOver(true); } else onExit(); };
  const next = () => { reset(); if (fmt === 'serie' && score.n >= 10) { quit(); return; } setI((k) => k + 1); };
  const chooseFmt = (f) => { setFmt(f); setI((k) => k + 1); reset(); if (f === 'serie') setScore({ n: 0, ok: 0, pts: 0 }); };

  if (over) return (
    <div class="session"><div class="stage know-stage" style="text-align:left">
      <p class="know-kicker">{fmt === 'serie' ? 'Série de 10' : 'Mode jeu'}</p>
      <h1 class="know-big">{score.ok} sur {score.n}.</h1>
      {score.pts > 0 && <p class="num" style="margin:8px 0 0;font-size:19px">{score.pts} point{score.pts > 1 ? 's' : ''} en « Qui suis-je ? »</p>}
      <p style="margin:12px 0 0;font-size:19px;color:var(--muted)">Juste pour le plaisir : rien n’est noté, rien ne revient en révision.</p>
      <div style="margin-top:auto;display:flex;gap:12px;flex-wrap:wrap">
        <button class="btn btn-ghost" style="min-width:200px" onClick={onExit}>Retour</button>
        <button class="btn btn-primary" style="min-width:240px" onClick={() => { setOver(false); setScore({ n: 0, ok: 0, pts: 0 }); reset(); setI((k) => k + 1); }}>Encore {Icon.arrow}</button>
      </div>
    </div></div>
  );

  const right = picked !== null && (q.kind === 'chrono' ? picked === 'ok' : picked === q.right);
  return (
    <div class="session">
      <header class="sbar">
        <button class="icon-btn" aria-label="Arrêter le jeu" onClick={quit}>{Icon.close}</button>
        <span style="font-size:15px;font-weight:600">Mode jeu</span>
        <span class="num" style="margin-left:auto;font-size:14px;color:var(--muted)">{fmt === 'serie' ? `${Math.min(score.n + (picked === null ? 1 : 0), 10)} / 10` : score.n ? `${score.ok} / ${score.n}` : 'sans note'}</span>
      </header>
      <div class="play-fmts" role="group" aria-label="Format" style="display:flex;gap:8px;margin:4px 0 0;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px">
        {fmts.map(([k, l]) => <button class="chip play-chip play-fmt" aria-pressed={fmt === k} onClick={() => chooseFmt(k)}>{l}</button>)}
      </div>
      {decks.length > 1 && (
        <div class="sh-chips" role="group" aria-label="Thème" style="margin:4px 0 0;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px">
          <button class="chip play-chip" aria-pressed={deck === 'all'} onClick={() => { setDeck('all'); setI(0); reset(); }}>Tout</button>
          {decks.map((d) => <button class="chip play-chip" aria-pressed={deck === d.id} onClick={() => { setDeck(d.id); setI(0); reset(); }}>{d.title}</button>)}
        </div>
      )}
      {!q ? <div class="stage know-stage"><p>Pas encore de questions pour ce thème.</p></div> : (
        <div class="stage know-stage" key={`${fmt}-${i}`} data-kind={q.kind} data-fmt={q.fmt || q.kind}>
          {q.kicker && <p class="know-kicker">{q.kicker}</p>}
          {q.kind === 'who' ? <ol class="play-clues">{q.clues.slice(0, picked !== null ? q.clues.length : clue).map((t) => <li class="rise">{t}</li>)}</ol>
            : <h1 class="know-q" style={q.q.length > 90 ? 'font-size:24px;line-height:1.45' : ''}>{q.q}</h1>}
          {q.sub && <p class="play-sub">{q.sub}</p>}
          {q.kind === 'who' && picked === null && clue < q.clues.length && <button class="link-btn" style="align-self:flex-start" onClick={() => setClue((k) => k + 1)}>Un autre indice ({5 - clue - 1} point{5 - clue - 1 > 1 ? 's' : ''} si tu trouves)</button>}
          {q.kind === 'chrono' ? (
            <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:620px">
              {(picked !== null ? q.sorted.map((id) => q.items.find((c) => c.id === id)) : q.items).map((c, k) => {
                const at = order.indexOf(c.id), cls = picked === null ? '' : order[k] === c.id ? ' right' : ' wrong';
                return <button class={'choice play-order' + cls} disabled={picked !== null || at >= 0} onClick={() => tap(c.id)} style="text-align:left"><span class="num play-rank">{picked !== null ? yearTxt(c.year) : at >= 0 ? at + 1 : '·'}</span>{c.event}</button>;
              })}
            </div>
          ) : (
            <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:620px">
              {q.options.map((o) => (
                <button class={'choice' + (picked !== null && o === q.right ? ' right' : picked === o && o !== q.right ? ' wrong' : '')} disabled={picked !== null} onClick={() => pick(o)} style="text-align:left">{o}</button>
              ))}
            </div>
          )}
          {picked !== null && <div class="rise know-note" style={!right ? 'border-color:var(--wrong-soft)' : ''}>
            <strong>{q.kind === 'chrono' ? (right ? 'Dans l’ordre !' : 'Voilà le bon ordre.') : q.kind === 'who' ? (right ? `Oui ! +${5 - clue} point${5 - clue > 1 ? 's' : ''}.` : `C’était : ${q.right}.`) : q.reveal ? (right ? 'Oui !' : 'Non.') : right ? 'Oui !' : `C’était : ${q.right}.`}</strong> {q.reveal ? `${q.reveal} ` : ''}{q.note}
          </div>}
          {picked !== null && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={next} autoFocus>{fmt === 'serie' && score.n >= 10 ? 'Voir le résultat' : 'Question suivante'} {Icon.arrow}</button>}
        </div>
      )}
    </div>
  );
}

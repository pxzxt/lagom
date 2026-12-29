// Mode jeu : des questions au hasard, juste pour le plaisir. Pas de note, pas de révision programmée,
// rien n'est compté dans l'apprentissage. Les réponses servent seulement aux statistiques d'usage.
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

export function Play({ mod, onExit, decks: chosen = [] }) {
  const [deck, setDeck] = useState('all');
  // « Tout » = les thèmes cochés dans le module (A1), ou tous s'il n'y en a aucun
  const pool = useMemo(() => {
    const make = (ch) => shuffle(mod.cards.filter((c) => (deck === 'all' ? !ch.length || ch.includes(c.deck) : c.deck === deck))).map((c) => toQuestion(mod, c)).filter(Boolean);
    const l = make(chosen); return l.length || !chosen.length ? l : make([]); // thèmes cochés sans question jouable : tout
  }, [mod, deck]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ n: 0, ok: 0 });
  const [over, setOver] = useState(false);
  const q = pool[i % Math.max(pool.length, 1)];
  const playable = mod.decks.filter((d) => mod.cards.some((c) => c.deck === d.id && toQuestion(mod, c)));
  const decks = chosen.length && playable.some((d) => chosen.includes(d.id)) ? playable.filter((d) => chosen.includes(d.id)) : playable;

  const pick = (o) => {
    if (picked !== null) return;
    const ok = o === q.right;
    setPicked(o); setScore((s) => ({ n: s.n + 1, ok: s.ok + (ok ? 1 : 0) }));
    track('play', { mod: mod.id, deck: deck === 'all' ? 'tout' : deck, card: q.id, ok });
  };
  const next = () => { setPicked(null); setI((k) => k + 1); };
  const quit = () => { if (score.n) { track('play_end', { mod: mod.id, n: score.n, ok: score.ok }); setOver(true); } else onExit(); };

  if (over) return (
    <div class="session"><div class="stage know-stage" style="text-align:left">
      <p class="know-kicker">Mode jeu</p>
      <h1 class="know-big">{score.ok} sur {score.n}.</h1>
      <p style="margin:12px 0 0;font-size:19px;color:var(--muted)">Juste pour le plaisir : rien n’est noté, rien ne revient en révision.</p>
      <div style="margin-top:auto;display:flex;gap:12px;flex-wrap:wrap">
        <button class="btn btn-ghost" style="min-width:200px" onClick={onExit}>Retour</button>
        <button class="btn btn-primary" style="min-width:240px" onClick={() => { setOver(false); setScore({ n: 0, ok: 0 }); next(); }}>Encore {Icon.arrow}</button>
      </div>
    </div></div>
  );

  return (
    <div class="session">
      <header class="sbar">
        <button class="icon-btn" aria-label="Arrêter le jeu" onClick={quit}>{Icon.close}</button>
        <span style="font-size:15px;font-weight:600">Mode jeu</span>
        <span class="num" style="margin-left:auto;font-size:14px;color:var(--muted)">{score.n ? `${score.ok} / ${score.n}` : 'sans note'}</span>
      </header>
      {decks.length > 1 && (
        <div class="sh-chips" role="group" aria-label="Thème" style="margin:4px 0 0;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px">
          <button class="chip play-chip" aria-pressed={deck === 'all'} onClick={() => { setDeck('all'); setI(0); setPicked(null); }}>Tout</button>
          {decks.map((d) => <button class="chip play-chip" aria-pressed={deck === d.id} onClick={() => { setDeck(d.id); setI(0); setPicked(null); }}>{d.title}</button>)}
        </div>
      )}
      {!q ? <div class="stage know-stage"><p>Pas encore de questions pour ce thème.</p></div> : (
        <div class="stage know-stage" key={i}>
          {q.kicker && <p class="know-kicker">{q.kicker}</p>}
          <h1 class="know-q" style={q.q.length > 90 ? 'font-size:24px;line-height:1.45' : ''}>{q.q}</h1>
          <div style="margin-top:20px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:620px">
            {q.options.map((o) => (
              <button class={'choice' + (picked !== null && o === q.right ? ' right' : picked === o && o !== q.right ? ' wrong' : '')} disabled={picked !== null} onClick={() => pick(o)} style="text-align:left">{o}</button>
            ))}
          </div>
          {picked !== null && <div class="rise know-note" style={picked !== q.right ? 'border-color:var(--wrong-soft)' : ''}><strong>{picked === q.right ? 'Oui !' : `C’était : ${q.right}.`}</strong> {q.note}</div>}
          {picked !== null && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={next} autoFocus>Question suivante {Icon.arrow}</button>}
        </div>
      )}
    </div>
  );
}

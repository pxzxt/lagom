// Tâche 8 : premier lancement en 90 secondes. Prénom → « Qu'est-ce qui te ferait plaisir d'apprendre ? » → mini-série de
// 3 cartes → « Tu viens de reprendre 3 minutes ». Le reste du profil (rythme, objectifs, goûts, matériel, zones) arrive
// ensuite, une question par jour sur Maintenant (ProfileNudge), ou dans Moi → Mon profil.
// Aucun événement nouveau : seul l'habituel `onboarded` est écrit. Les zones à ménager ne vont jamais dans un événement.
import { useEffect, useState } from 'preact/hooks';
import { loadProfile, saveProfile, track, today, knownName, langStatus, GOALS, LIKES, MATERIAL, ZONES } from './life.js';
import { LANGS } from './lang.js';

const files = import.meta.glob('./know-*.json');
// trois mots très courants par langue (salutation, merci, s'il te plaît / un mot de culture)
const WORDS = {
  sv: [['hej', 'salut'], ['tack', 'merci'], ['fika', 'la pause café, un moment à part en Suède']],
  it: [['ciao', 'salut'], ['grazie', 'merci'], ['per favore', 's’il te plaît']],
  es: [['hola', 'bonjour, salut'], ['gracias', 'merci'], ['por favor', 's’il te plaît']],
  ru: [['привет', 'salut (privet)'], ['спасибо', 'merci (spassiba)'], ['пожалуйста', 's’il te plaît (pajalousta)']],
  en: [['cheers', 'merci, ou santé, au Royaume-Uni'], ['to look forward to', 'se réjouir de'], ['actually', 'en fait (et non « actuellement »)']],
};
// trois mouvements doux, sans matériel ni promesse de santé
const MOVES = [['Roule tes épaules', 'Dix fois vers l’arrière, lentement.'], ['Grandis-toi', 'Debout, bras vers le ciel, tiens 20 secondes en respirant.'], ['Respire lentement', 'Cinq respirations : 4 secondes pour inspirer, 6 pour expirer.']];
export const PICKS = [
  ['lang:sv', 'Le suédois'], ['lang:it', 'L’italien'], ['lang:es', 'L’espagnol'], ['lang:ru', 'Le russe'], ['lang:en', 'L’anglais'],
  ['know:insolite', 'Des faits étonnants'], ['know:culture', 'De la culture générale'], ['know:pensee', 'Penser plus clair'], ['corps', 'Bouger un peu'],
];
const GOAL_OF = (pick) => (pick.startsWith('lang:') ? 'langues' : pick === 'corps' ? 'forme' : pick === 'know:pensee' ? 'skills' : 'culture');

async function seriesFor(pick) {
  if (pick.startsWith('lang:')) return WORDS[pick.slice(5)].map(([w, f]) => ({ kind: 'word', w, f }));
  if (pick === 'corps') return MOVES.map(([t, d]) => ({ kind: 'move', t, d }));
  try {
    const m = await files[`./know-${pick.slice(5)}.json`]();
    const cards = (m.default || m).cards.filter((c) => c.type === 'fact' && c.q && c.a && c.wrong?.length >= 2);
    const pickN = [cards[0], cards[Math.floor(cards.length / 3)], cards[Math.floor((2 * cards.length) / 3)]].filter(Boolean);
    return pickN.map((c) => ({ kind: 'quiz', q: c.q, a: c.a, opts: [c.a, ...c.wrong.slice(0, 2)].sort((x, y) => x.localeCompare(y)), note: c.note }));
  } catch { return MOVES.map(([t, d]) => ({ kind: 'move', t, d })); }
}

function Item({ it, onNext, last }) {
  const [got, setGot] = useState(null);
  const next = <button class="btn btn-primary" onClick={onNext}>{last ? 'Terminer' : 'Suivant'}</button>;
  if (it.kind === 'word') return <div class="fr-card"><p class="fr-big">{it.w}</p><p class="sh-lead">{it.f}</p><div class="sh-onb-foot">{next}</div></div>;
  if (it.kind === 'move') return <div class="fr-card"><p class="fr-big fr-move">{it.t}</p><p class="sh-lead">{it.d}</p><div class="sh-onb-foot"><button class="btn btn-primary" onClick={onNext}>C’est fait</button></div></div>;
  return (
    <div class="fr-card">
      <p class="fr-q">{it.q}</p>
      <div class="fr-opts">{it.opts.map((o) => <button class={`chip${got && o === got && o !== it.a ? ' fr-wrong' : ''}`} aria-pressed={!!got && o === it.a} disabled={!!got} onClick={() => setGot(o)}>{o}</button>)}</div>
      {got && <p class="sh-note">{got === it.a ? 'Juste. ' : `C’était : ${it.a}. `}{it.note || ''}</p>}
      {got && <div class="sh-onb-foot">{next}</div>}
    </div>
  );
}

export function Onboarding({ onDone }) {
  const [p, setP] = useState(() => { const x = loadProfile(); const started = langStatus().filter((l) => l.known).map((l) => l.code); return { ...x, name: x.name || knownName(), langs: x.langs.length ? x.langs : started }; });
  const [step, setStep] = useState(0); // 0 prénom, 1 choix, 2 série, 3 bravo
  const [pick, setPick] = useState(null), [items, setItems] = useState(null), [i, setI] = useState(0);
  useEffect(() => { if (pick) seriesFor(pick).then((s) => { setItems(s); setI(0); }); }, [pick]);
  const finish = () => {
    const langs = pick?.startsWith('lang:') ? [...new Set([...(p.langs || []), pick.slice(5)])] : p.langs;
    const goals = pick ? [...new Set([...(p.goals || []), GOAL_OF(pick)])] : p.goals;
    const np = { ...p, name: p.name.trim(), langs, goals, done: true, first: pick, pending: ['rhythm', 'goals', 'likes', 'material', 'zones'], since: today() };
    saveProfile(np); track('onboarded'); onDone(np);
  };
  return (
    <main class="sh-onb rise" key={step + ':' + i}>
      <div class="sh-dots" aria-label={`Étape ${Math.min(step, 3) + 1} sur 4`}>{[0, 1, 2, 3].map((k) => <span class={k <= step ? 'on' : ''} />)}</div>
      {step === 0 && <>
        <h1 class="sh-h1">Bienvenue dans Lagom.</h1>
        <p class="sh-lead">Au lieu de scroller, quelques minutes qui valent le coup. On commence tout de suite.</p>
        <label class="sh-field"><span>Ton prénom</span><input value={p.name} onInput={(e) => setP({ ...p, name: e.currentTarget.value })} autocomplete="given-name" /></label>
        <div class="sh-onb-foot"><button class="btn btn-primary" disabled={!p.name.trim()} onClick={() => setStep(1)}>Continuer</button></div>
      </>}
      {step === 1 && <>
        <h1 class="sh-h1">Qu’est-ce qui te ferait plaisir d’apprendre ?</h1>
        <p class="sh-lead">Choisis-en un. Tout le reste reste là, Lagom te le proposera petit à petit.</p>
        <div class="fr-picks">{PICKS.filter(([k]) => !k.startsWith('lang:') || LANGS[k.slice(5)]).map(([k, t]) => <button class="chip fr-pick" onClick={() => { setPick(k); setStep(2); }}>{t}</button>)}</div>
      </>}
      {step === 2 && <>
        <p class="sh-kicker">Mini-série · {Math.min(i + 1, 3)} sur 3</p>
        {items ? <Item it={items[i]} last={i === items.length - 1} onNext={() => (i + 1 < items.length ? setI(i + 1) : setStep(3))} /> : <p class="sh-note">Un instant…</p>}
      </>}
      {step === 3 && <>
        <h1 class="sh-h1">Tu viens de reprendre 3 minutes.</h1>
        <p class="sh-lead">{p.name.trim() ? `Bravo, ${p.name.trim()}. ` : ''}C’est ça, Lagom : de petits moments qui comptent, à la place du fil qui ne s’arrête jamais. Le reste de tes réglages viendra au fil des jours.</p>
        <div class="sh-onb-foot"><button class="btn btn-primary" onClick={finish}>Commencer</button></div>
      </>}
    </main>
  );
}

// ---------- une question par jour, sur Maintenant, pour compléter le profil ----------
const QS = {
  rhythm: { q: 'À quelle heure tu te lèves et tu te couches, à peu près ?' },
  goals: { q: 'Qu’est-ce que tu veux devenir ?', opts: GOALS, multi: true },
  likes: { q: 'Qu’est-ce que tu aimes ?', opts: LIKES, multi: true },
  material: { q: 'Tu as du matériel de sport ?', opts: MATERIAL, multi: true },
  zones: { q: 'Des zones à ménager ? (reste sur cet appareil)', opts: ZONES, multi: true },
};
export function nudgeDue(profile, d = today()) {
  const k = (profile.pending || [])[0];
  if (!k || !QS[k] || profile.since === d || profile.nudged === d) return null;
  return k;
}
export function ProfileNudge({ profile, setProfile }) {
  const k = nudgeDue(profile);
  const [val, setVal] = useState(() => (k === 'rhythm' ? { wake: profile.wake, sleep: profile.sleep } : profile[k] || []));
  if (!k) return null;
  const q = QS[k];
  const save = (answered) => {
    const np = { ...profile, ...(answered ? (k === 'rhythm' ? val : { [k]: val }) : {}), pending: answered ? profile.pending.slice(1) : [...profile.pending.slice(1), k], nudged: today() };
    saveProfile(np); setProfile(np);
  };
  return (
    <section class="paper sh-box fr-nudge">
      <p class="sh-kicker">Une question pour mieux te proposer</p>
      <p class="sh-ask-q">{q.q}</p>
      {k === 'rhythm' ? <div class="sh-row2">
        <label class="sh-field"><span>Lever</span><input type="time" value={val.wake} onInput={(e) => setVal({ ...val, wake: e.currentTarget.value })} /></label>
        <label class="sh-field"><span>Coucher</span><input type="time" value={val.sleep} onInput={(e) => setVal({ ...val, sleep: e.currentTarget.value })} /></label>
      </div> : <div class="sh-ask-opts">{q.opts.map(([id, t]) => <button class="chip" aria-pressed={val.includes(id)} onClick={() => setVal(val.includes(id) ? val.filter((x) => x !== id) : [...val, id])}>{t}</button>)}</div>}
      <div class="sh-actions"><button class="btn btn-dark btn-small" onClick={() => save(true)}>OK</button><button class="link-btn" onClick={() => save(false)}>Plus tard</button></div>
    </section>
  );
}

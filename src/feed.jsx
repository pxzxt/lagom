// « 5 cartes » : le contre-feed (tâche 1c). Un fil vertical qu'on fait glisser du pouce, accroché plein écran
// (CSS scroll-snap), mais FINI : exactement 5 cartes, pas de 6e, pas de rechargement.
//   1. un mot à revoir (langue du profil) · 2. une anecdote (src/langfacts.js ou src/anecdotes.js)
//   3. un mouvement de 30 s (exercice sans matériel de src/training-data.js, jamais une zone sensible du profil)
//   4. une question de réflexion · 5. un défi réel, qui se termine toujours par une sortie de l'écran.
// Le tirage est fixe pour la journée (graine = date) : rouvrir donne les mêmes cartes.
// Événements : type `feed`, kind `shown` quand une carte est vue, `result` quand on y répond.
// dom = 'feed' pour toutes les cartes ; jamais de zone du corps, jamais de texte libre.
import { Icon } from './icons.jsx';
import { useEffect, useRef, useState } from 'preact/hooks';
import { LANGS } from './lang.js';
import { track, today, langStatus, dailyChallenge } from './life.js';
import { EX } from './training-data.js';
import { trainingFact } from './anecdotes.js';
import { langFact } from './langfacts.js';

const KEY = 'lagom-feed';
const langFiles = { sv: () => import('./content.json'), ru: () => import('./content-ru.json'), fr: () => import('./content-fr.json'), it: () => import('./content-it.json'), es: () => import('./content-es.json'), zh: () => import('./content-zh.json'), en: () => import('./content-en.json') };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
const mirror = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (arr, seed) => (arr.length ? arr[seed % arr.length] : null);

export const feedDone = () => read().day === today();

// Mouvements de 30 s sans matériel. `avoid` : zones du profil (src/life.js ZONES) qui excluent le mouvement.
// Toujours au moins deux mouvements sans zone exclue (respiration, mollet), donc la carte existe pour tout le monde.
export const MOVES = [
  { id: 'respi_ventre', avoid: [] },
  { id: 'etir_mollet', avoid: [] },
  { id: 'squat_pdc', avoid: ['genou', 'dos'] },
  { id: 'chaise', avoid: ['genou'] },
  { id: 'jumping', avoid: ['genou', 'epaule'] },
  { id: 'cercles_ep', avoid: ['epaule', 'nuque'] },
  { id: 'chat_vache', avoid: ['dos', 'poignet', 'genou'] },
  { id: 'chin_tuck', avoid: ['nuque'] },
  { id: 'etir_quad', avoid: ['genou'] },
  { id: 'mains_dos', avoid: ['epaule'] },
];
export function movesFor(profile) {
  const zones = new Set(profile?.zones || []);
  return MOVES.filter((m) => EX[m.id] && !m.avoid.some((z) => zones.has(z)));
}

// questions de réflexion : courtes, ouvertes, sans rien à écrire dans l'app
export const REFLECT = [
  'Qu’est-ce qui t’a fait du bien cette semaine, même un tout petit truc ?',
  'Si tu avais une heure libre maintenant, qu’est-ce que tu ferais vraiment ?',
  'À qui tu n’as pas parlé depuis trop longtemps ?',
  'Qu’est-ce que tu remets à plus tard, et quelle serait la toute première étape ?',
  'Qu’est-ce que tu as appris récemment qui t’a surpris ?',
  'De quoi tu es fier, que personne n’a remarqué ?',
  'Qu’est-ce qui te prend de l’énergie sans rien te rendre ?',
  'Quel moment de ta journée aimerais-tu allonger ?',
  'Qu’est-ce que tu dirais à toi-même il y a un an ?',
  'Quelle petite chose rendrait demain un peu meilleur ?',
  'Qui t’a aidé dernièrement, et le sait-il ?',
  'Qu’est-ce que tu ferais si tu ne craignais pas d’être mauvais au début ?',
  'Quand t’es-tu senti vraiment concentré pour la dernière fois ? Qu’est-ce qui l’a permis ?',
  'Qu’est-ce que tu as envie d’essayer cette année ?',
  'Qu’est-ce qui te ferait sourire dans dix minutes ?',
];

export async function buildFeed(profile, day = today()) {
  const seed = hash('feed' + day);
  const out = [];
  // 1. un mot à revoir (dû si possible, sinon déjà vu, sinon un des premiers)
  const started = langStatus().filter((l) => l.known).sort((a, b) => b.known - a.known).map((l) => l.code);
  const code = (profile.langs || []).filter((c) => c !== 'fr' && LANGS[c])[0] || started[0] || 'sv';
  try {
    const words = (await langFiles[code]()).default.words;
    const st = mirror(`${LANGS[code].storeKey}-mirror`);
    const intro = st?.introduced || [];
    const due = intro.filter((id) => st.cards?.[id] && st.cards[id].due <= Date.now());
    const wid = pick(due, seed) ?? pick(intro, seed);
    const w = (wid != null && words.find((x) => String(x.id) === String(wid))) || words[seed % Math.min(40, words.length)];
    if (w) out.push({ type: 'word', id: `word:${code}-${w.id}`, lemma: w.lemma, meaning: w.en, ex: w.ex?.[0], code, label: `Un mot à revoir · ${LANGS[code].fr}` });
  } catch (e) {}
  if (!out.length) out.push({ type: 'reflect', id: 'reflect:x', q: REFLECT[(seed >> 7) % REFLECT.length], label: 'Une question pour toi' });
  // 2. une anecdote : la langue du profil un jour sur deux, sinon le corps et l'entraînement
  const lf = seed % 2 ? langFact(code, day) : null;
  out.push({ type: 'fact', id: lf ? `fact:${code}` : 'fact:training', text: lf || trainingFact(day), label: 'Le savais-tu ?' });
  // 3. un mouvement de 30 s, jamais sur une zone sensible
  const mv = pick(movesFor(profile), seed >> 3);
  out.push({ type: 'move', id: `move:${mv.id}`, ex: mv.id, name: EX[mv.id].name, how: EX[mv.id].how || [], label: 'Bouge 30 secondes' });
  // 4. une question de réflexion
  out.push({ type: 'reflect', id: `reflect:${(seed >> 5) % REFLECT.length}`, q: REFLECT[(seed >> 5) % REFLECT.length], label: 'Une question pour toi' });
  // 5. un défi réel (celui du jour), qui fait sortir de l'écran
  const ch = dailyChallenge(profile);
  out.push({ type: 'challenge', id: `challenge:${ch?.id || 'air'}`, text: ch?.text || 'Sors prendre l’air cinq minutes, sans ton téléphone.', why: ch?.why || 'Cinq minutes dehors suffisent à changer d’état d’esprit.', label: 'Un défi pour de vrai' });
  return out.slice(0, 5);
}

const ev = (kind, c, i, out) => track('feed', { kind, id: c.id, dom: 'feed', rank: i + 1, reason: c.type, out, ctx: {} });
const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

function Move({ c, onDone, done }) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (left == null || left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  useEffect(() => { if (left === 0) onDone(true); }, [left]);
  return <>
    <p class="bt-q">{c.name}</p>
    <ol class="fd-how">{c.how.slice(0, 3).map((h) => <li>{h}</li>)}</ol>
    {left == null && !done && <button class="btn btn-primary fd-go" onClick={() => setLeft(30)}>Lancer 30 secondes</button>}
    {left != null && left > 0 && <p class="bt-big num fd-timer" aria-live="polite">{left}</p>}
    {done && <p class="bt-a">Bravo, c’est fait.</p>}
  </>;
}

export function Feed({ profile, onClose }) {
  const [deck, setDeck] = useState(null);
  const [res, setRes] = useState({});
  const [open, setOpen] = useState({});
  const root = useRef(null);
  useEffect(() => { buildFeed(profile).then(setDeck); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  // `shown` une seule fois par carte, quand elle occupe l'écran
  useEffect(() => {
    if (!deck || !root.current) return;
    const seen = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const i = Number(e.target.dataset.i);
      if (e.isIntersecting && !seen.has(i)) { seen.add(i); ev('shown', deck[i], i); }
    }), { root: root.current, threshold: 0.6 });
    root.current.querySelectorAll('.fd-card').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [deck]);
  const next = (i) => setTimeout(() => document.getElementById(`fd-${i + 1}`)?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' }), 300);
  const answer = (c, i, out) => {
    if (res[c.id]) return;
    setRes((x) => ({ ...x, [c.id]: out }));
    ev('result', c, i, out);
    if (i < 4) next(i);
  };
  const finish = (go) => { write({ day: today(), go }); onClose(); };
  return (
    <div class="bt fd" role="dialog" aria-label="5 cartes" ref={root}>
      <button class="bt-close" onClick={onClose} aria-label="Fermer">✕</button>
      {!deck && <section class="bt-card"><p class="bt-note">Un instant…</p></section>}
      {deck && deck.map((c, i) => (
        <section class="bt-card fd-card" id={`fd-${i}`} data-i={i} key={c.id}>
          <p class="bt-kick">{c.label} · {i + 1} / 5</p>
          <div class="bt-body">
            {c.type === 'word' && <>
              <p class="bt-big" lang={c.code}>{c.lemma}</p>
              {!open[i] ? <button class="btn btn-ghost fd-reveal" onClick={() => setOpen((x) => ({ ...x, [i]: true }))}>Voir la traduction</button> : <>
                <p class="bt-a">{c.meaning}</p>
                {c.ex && <p class="bt-note"><span lang={c.code}>{c.ex.segs.map((s) => s.t).join('')}</span><br />{c.ex.en}</p>}
              </>}
            </>}
            {c.type === 'fact' && <p class="bt-q fd-fact">{c.text}</p>}
            {c.type === 'move' && <Move c={c} done={!!res[c.id]} onDone={(ok) => answer(c, i, { done: ok })} />}
            {c.type === 'reflect' && <><p class="bt-q">{c.q}</p><p class="bt-note">Pas besoin de l’écrire. Prends dix secondes pour y penser.</p></>}
            {c.type === 'challenge' && <><p class="bt-q">{c.text}</p>{c.why && <p class="bt-note">{c.why}</p>}</>}
          </div>
          <div class="bt-rx">
            {c.type === 'word' && open[i] && [['ok', 'Je savais'], ['revoir', 'À revoir']].map(([k, l]) => <button class={`bt-r${res[c.id]?.r === k ? ' on' : ''}`} disabled={!!res[c.id] && res[c.id].r !== k} onClick={() => answer(c, i, { r: k, ok: k === 'ok' })}>{l}</button>)}
            {c.type === 'fact' && [['savais', 'Je savais'], ['waouh', 'Waouh']].map(([k, l]) => <button class={`bt-r${res[c.id]?.r === k ? ' on' : ''}`} disabled={!!res[c.id] && res[c.id].r !== k} onClick={() => answer(c, i, { r: k })}>{l}</button>)}
            {c.type === 'move' && !res[c.id] && <button class="bt-r" onClick={() => answer(c, i, { done: false })}>Passer</button>}
            {c.type === 'reflect' && <button class={`bt-r${res[c.id] ? ' on' : ''}`} disabled={!!res[c.id]} onClick={() => answer(c, i, { r: 'pense' })}>J’y ai pensé</button>}
          </div>
          {c.type === 'challenge' && <div class="fd-exit">
            <p class="fd-exit-t">C’est la dernière carte. Pose ton téléphone et fais-le.</p>
            <button class="btn btn-primary fd-bye" onClick={() => { answer(c, i, { choice: 'go' }); finish(true); }}>J’y vais, je pose le téléphone</button>
            <button class="link-btn fd-later" onClick={() => { answer(c, i, { choice: 'later' }); finish(false); }}>Pas maintenant</button>
          </div>}
          {i < 4 && <p class="bt-hint">Glisse vers le haut</p>}
        </section>
      ))}
    </div>
  );
}

// entrée en haut de Maintenant : proposée en premier, tant que les 5 cartes du jour ne sont pas faites
export function FeedEntry({ profile }) {
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  if (feedDone() && !open) return null;
  return <>
    <button class="paper sh-next fd-entry" onClick={() => { track('open', { id: 'feed', dom: 'feed' }); setOpen(true); }}><span class="sh-emoji-s" aria-hidden="true"><Icon name="feed" /></span><span><strong>5 cartes</strong><em>Un mot, une anecdote, 30 s de mouvement, une question, un défi. Et c’est fini.</em></span><span aria-hidden="true">›</span></button>
    {open && <Feed profile={profile} onClose={() => { setOpen(false); bump((x) => x + 1); }} />}
  </>;
}

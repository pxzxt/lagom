// « Dormir moins bête » (tâche A4) : rituel du soir, 5 cartes de partout, sans test.
// Proposé à partir d'une heure avant le coucher du profil. 1 insolite, 1 mot de la langue,
// 1 art ou vin, 1 révision due (sinon une carte de montagne, notre module « sport » en attendant S1),
// puis une énigme dont la réponse s'affiche le lendemain dans Maintenant.
// Événement unique : `react` avec la carte et la réaction, rien d'autre (contexte mis à null).
import { Icon } from './icons.jsx';
import { useEffect, useState } from 'preact/hooks';
import { LANGS } from './lang.js';
import { track, toMin, nowMin, langStatus } from './life.js';

const KEY = 'lagom-bedtime';
const files = import.meta.glob('./know-*.json');
const langFiles = { sv: () => import('./content.json'), ru: () => import('./content-ru.json'), fr: () => import('./content-fr.json'), it: () => import('./content-it.json'), es: () => import('./content-es.json'), zh: () => import('./content-zh.json'), en: () => import('./content-en.json') };

// énigmes : uniquement des explications sûres et connues
export const RIDDLES = [
  { q: 'Pourquoi les flamants sont-ils roses ?', a: 'À cause de ce qu’ils mangent : petites crevettes et algues riches en pigments (des caroténoïdes). Nourri autrement, un flamant pâlit.' },
  { q: 'Pourquoi le ciel est-il bleu ?', a: 'L’air disperse beaucoup plus la lumière bleue que la rouge : ce bleu dispersé nous arrive de tout le ciel.' },
  { q: 'Pourquoi le soleil couchant est-il rouge ?', a: 'Sa lumière traverse bien plus d’air ; le bleu est dispersé en route, il reste surtout l’orange et le rouge.' },
  { q: 'Pourquoi les oignons font-ils pleurer ?', a: 'En les coupant, on casse leurs cellules : elles libèrent un gaz soufré qui irrite les yeux, et les larmes viennent le rincer.' },
  { q: 'Pourquoi la mer est-elle salée ?', a: 'Depuis des millions d’années, les rivières y apportent des sels arrachés aux roches ; l’eau s’évapore, le sel reste.' },
  { q: 'Pourquoi les feuilles jaunissent-elles en automne ?', a: 'L’arbre arrête de fabriquer la chlorophylle verte : les pigments jaunes, déjà là, apparaissent ; le rouge se forme à ce moment.' },
  { q: 'Pourquoi voit-on l’éclair avant d’entendre le tonnerre ?', a: 'La lumière va presque un million de fois plus vite que le son : elle arrive tout de suite, le bruit traîne.' },
  { q: 'Pourquoi la Lune nous montre-t-elle toujours la même face ?', a: 'Elle tourne sur elle-même exactement dans le temps qu’elle met à faire le tour de la Terre.' },
  { q: 'Pourquoi les bulles de champagne montent-elles en colonnes ?', a: 'Elles naissent toujours aux mêmes endroits : de minuscules fibres ou défauts collés au verre.' },
  { q: 'Pourquoi le pain grillé sent-il si bon ?', a: 'La chaleur fait réagir sucres et protéines (la réaction de Maillard) : des centaines d’arômes nouveaux.' },
  { q: 'Pourquoi les avions laissent-ils des traînées blanches ?', a: 'La vapeur d’eau des moteurs gèle tout de suite en cristaux de glace dans l’air très froid d’en haut.' },
  { q: 'Pourquoi les glaçons flottent-ils ?', a: 'En gelant, l’eau prend plus de place : la glace est moins dense que l’eau liquide.' },
  { q: 'Pourquoi les étoiles scintillent-elles, et pas les planètes ?', a: 'L’air agité tord leur lumière ; une étoile est un point minuscule, une planète un petit disque qui brouille moins.' },
  { q: 'Pourquoi l’arc-en-ciel est-il courbé ?', a: 'Chaque goutte renvoie la lumière sous le même angle, autour du point opposé au soleil : ces gouttes dessinent un cercle.' },
  { q: 'Pourquoi les chouettes tournent-elles tant la tête ?', a: 'Leurs yeux sont fixes dans leurs orbites : pour regarder ailleurs, elles tournent la tête, jusqu’à environ trois quarts de tour.' },
  { q: 'Pourquoi la tour de Pise penche-t-elle ?', a: 'Le sol est mou d’un côté : elle a commencé à pencher pendant sa construction, au XIIe siècle.' },
  { q: 'Pourquoi une pomme coupée brunit-elle ?', a: 'Une enzyme de la pomme réagit avec l’oxygène de l’air ; un peu de citron la ralentit.' },
  { q: 'Pourquoi a-t-on la chair de poule ?', a: 'De petits muscles redressent nos poils : un reste de nos ancêtres poilus, pour garder la chaleur ou paraître plus gros.' },
  { q: 'Pourquoi le sel fait-il fondre la glace sur les routes ?', a: 'L’eau salée gèle à une température plus basse que l’eau pure.' },
  { q: 'Pourquoi entend-on la mer dans un coquillage ?', a: 'Ce n’est pas la mer : le coquillage fait résonner les bruits autour de toi.' },
];

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
// la « nuit » commence à 6 h du matin : un rituel fait à 0 h 30 compte pour la soirée d'avant
const nightOf = (t = Date.now()) => { const d = new Date(t - 6 * 3600e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// fenêtre : d'une heure avant le coucher jusqu'à deux heures après (passage de minuit compris)
export function bedtimeOpen(profile, m = nowMin()) {
  const s = toMin(profile.sleep || '23:00');
  return ((m - (s - 60)) % 1440 + 1440) % 1440 < 180;
}
export const bedtimeDone = () => read().night === nightOf();
// la réponse de l'énigme d'hier soir, affichée le lendemain hors de la fenêtre du soir
export function riddleYesterday(profile) {
  const b = read();
  if (b.riddle == null || !b.t || b.night === nightOf()) return null;
  if (Date.now() - b.t > 36 * 3600e3 || bedtimeOpen(profile)) return null;
  return RIDDLES[b.riddle] || null;
}

const pick = (arr, seed) => (arr.length ? arr[seed % arr.length] : null);
async function knowCards(id) { try { return (await files[`./know-${id}.json`]()).default.cards; } catch (e) { return []; } }
const mirror = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };

async function buildDeck(profile) {
  const night = nightOf(), seed = hash(night);
  const out = [];
  const ins = await knowCards('insolite');
  const c1 = pick(ins, seed); if (c1) out.push({ ...c1, mod: 'insolite', label: 'Insolite' });
  // un mot de la langue du profil (de préférence un mot à revoir, sinon un mot déjà vu, sinon un des premiers)
  const started = langStatus().filter((l) => l.known).sort((a, b) => b.known - a.known).map((l) => l.code);
  const code = (profile.langs || []).filter((c) => c !== 'fr' && LANGS[c])[0] || started[0] || 'sv';
  try {
    const words = (await langFiles[code]()).default.words;
    const st = mirror(`${LANGS[code].storeKey}-mirror`);
    const intro = st?.introduced || [];
    const due = intro.filter((id) => st.cards?.[id] && st.cards[id].due <= Date.now());
    const wid = pick(due, seed) ?? pick(intro, seed);
    const w = (wid != null && words.find((x) => String(x.id) === String(wid))) || words[seed % Math.min(40, words.length)];
    if (w) out.push({ type: 'word', id: `${code}-${w.id}`, lemma: w.lemma, meaning: w.en, ex: w.ex?.[0], code, label: `Un mot · ${LANGS[code].fr}` });
  } catch (e) {}
  const artvin = seed % 2 ? 'vin' : 'art';
  const c3 = pick(await knowCards(artvin), seed >> 3); if (c3) out.push({ ...c3, mod: artvin, label: artvin === 'vin' ? 'Vin' : 'Art' });
  // une révision due d'un savoir ; sinon la montagne, en attendant les modules de sport
  let c4 = null;
  for (const m of ['culture', 'pensee', 'networking', 'quotidien', 'finances', 'montagne', 'insolite', 'art', 'vin']) {
    const st = mirror(`lagom-know-${m}-mirror`);
    const due = (st?.introduced || []).filter((id) => st.cards?.[id] && st.cards[id].due <= Date.now() && !out.some((c) => c.id === id));
    if (due.length) { const id = pick(due, seed); const c = (await knowCards(m)).find((x) => x.id === id); if (c) { c4 = { ...c, mod: m, label: 'À revoir' }; break; } }
  }
  if (!c4) { const c = pick(await knowCards('montagne'), seed >> 5); if (c) c4 = { ...c, mod: 'montagne', label: 'Montagne' }; }
  if (c4) out.push(c4);
  const ri = seed % RIDDLES.length;
  out.push({ type: 'riddle', id: `riddle-${ri}`, ri, q: RIDDLES[ri].q, label: 'L’énigme du soir' });
  return out;
}

function Body({ c }) {
  if (c.type === 'word') return <>
    <p class="bt-big" lang={c.code}>{c.lemma}</p>
    <p class="bt-a">{c.meaning}</p>
    {c.ex && <p class="bt-note"><span lang={c.code}>{c.ex.segs.map((s) => s.t).join('')}</span><br />{c.ex.en}</p>}
  </>;
  if (c.type === 'riddle') return <>
    <p class="bt-q">{c.q}</p>
    <p class="bt-note">Pense-y en t’endormant. La réponse t’attend demain matin dans Maintenant.</p>
  </>;
  if (c.type === 'concept') return <><p class="bt-q">{c.name}</p><p class="bt-a">{c.def}</p>{c.ex && <p class="bt-note">{c.ex}</p>}</>;
  if (c.type === 'date') return <><p class="bt-big num">{c.year}</p><p class="bt-a">{c.event}</p>{c.note && <p class="bt-note">{c.note}</p>}</>;
  if (c.type === 'case') return <><p class="bt-q">{c.text}</p><p class="bt-a">{c.answer}</p>{c.note && <p class="bt-note">{c.note}</p>}</>;
  return <><p class="bt-q">{c.q}</p><p class="bt-a">{c.a}</p>{c.note && <p class="bt-note">{c.note}</p>}</>;
}

const REACTS = [['savais', 'Je savais'], ['waouh', 'Waouh'], ['encore', 'Encore']];

export function Bedtime({ profile, onClose }) {
  const [deck, setDeck] = useState(null);
  const [rx, setRx] = useState({});
  useEffect(() => { buildDeck(profile).then(setDeck); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  const react = (c, r, i) => {
    if (rx[c.id]) return;
    setRx((x) => ({ ...x, [c.id]: r }));
    track('react', { id: c.id, r, ctx: { part: null, place: null, energy: null, free_min: null } });
    if (c.type === 'riddle') write({ night: nightOf(), t: Date.now(), riddle: c.ri });
    setTimeout(() => document.getElementById(`bt-${i + 1}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 250);
  };
  return (
    <div class="bt" role="dialog" aria-label="Dormir moins bête">
      <button class="bt-close" onClick={onClose} aria-label="Fermer">✕</button>
      {!deck && <section class="bt-card"><p class="bt-note">Un instant…</p></section>}
      {deck && deck.map((c, i) => (
        <section class="bt-card" id={`bt-${i}`} key={c.id}>
          <p class="bt-kick">{c.label} · {i + 1} / {deck.length}</p>
          <div class="bt-body"><Body c={c} /></div>
          <div class="bt-rx">{REACTS.map(([k, l]) => <button class={`bt-r${rx[c.id] === k ? ' on' : ''}`} aria-pressed={rx[c.id] === k} disabled={!!rx[c.id] && rx[c.id] !== k} onClick={() => react(c, k, i)}>{l}</button>)}</div>
          {i < deck.length - 1 && <p class="bt-hint">Glisse vers le haut</p>}
        </section>
      ))}
      {deck && <section class="bt-card bt-end" id={`bt-${deck.length}`}>
        <p class="bt-moon" aria-hidden="true">☾</p>
        <p class="bt-q">Bonne nuit{profile.name ? `, ${profile.name}` : ''}.</p>
        <p class="bt-note">C’est tout pour ce soir. Pose ton téléphone.</p>
        <button class="btn btn-ghost btn-small bt-bye" onClick={() => { write({ ...read(), night: nightOf(), t: read().t || Date.now() }); onClose(); }}>Fermer</button>
      </section>}
    </div>
  );
}

// entrée dans Maintenant et Apprendre
export function BedtimeEntry({ profile }) {
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  if (!bedtimeOpen(profile) || (bedtimeDone() && !open)) return null;
  return <>
    <button class="paper sh-next bt-entry" onClick={() => { track('open', { id: 'bedtime', dom: 'savoir' }); setOpen(true); }}><span class="sh-emoji-s" aria-hidden="true"><Icon name="moon" /></span><span><strong>Dormir moins bête</strong><em>5 cartes avant de dormir, sans test</em></span><span aria-hidden="true">›</span></button>
    {open && <Bedtime profile={profile} onClose={() => { setOpen(false); bump((x) => x + 1); }} />}
  </>;
}

export function RiddleAnswer({ profile }) {
  const r = riddleYesterday(profile);
  if (!r) return null;
  return <section class="paper sh-box bt-yday"><p class="sh-kicker">Hier soir</p><h2 class="sh-h2">{r.q}</h2><p class="sh-note" style="margin-top:6px">{r.a}</p></section>;
}

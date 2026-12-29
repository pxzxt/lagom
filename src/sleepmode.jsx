// Tâche 16 : « Mode coucher » et « Première minute du matin ».
// Mode coucher : à partir de l'heure de coucher du profil moins 30 min (et jusqu'à 2 h après), sur Maintenant :
// 3 min de respiration guidée ou une histoire courte lue à voix haute dans la langue apprise, puis un écran noir
// « Pose ton téléphone ». Première minute : à l'heure du lever (pendant 90 min), un mot, un mouvement de 30 s
// (jamais sur une zone à ménager), l'objectif du jour. Les deux apparaissent après 3 jours d'usage
// (déverrouillage progressif : rien n'est caché pour toujours, Lagom attend juste que tu sois installé).
// Événements locaux : `open` et `do` avec id `sleepmode` / `morning`, rien d'autre.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons.jsx';
import { LANGS, savedLang, useLangMeta } from './lang.js';
import { track, toMin, nowMin, today, loadEvents, langStatus } from './life.js';
import { speakAll } from './ui.jsx';
import { movesFor } from './feed.jsx';
import { EX } from './training-data.js';
import { nearGoal } from './goal.jsx';

const KEY = 'lagom-sleepmode';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...v })); } catch (e) {} };
const langFiles = { sv: () => import('./content.json'), ru: () => import('./content-ru.json'), fr: () => import('./content-fr.json'), it: () => import('./content-it.json'), es: () => import('./content-es.json'), zh: () => import('./content-zh.json'), en: () => import('./content-en.json') };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// la « nuit » commence à 6 h : un coucher à 0 h 30 compte pour la soirée d'avant
const nightOf = (t = Date.now()) => { const d = new Date(t - 6 * 3600e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const inWin = (m, start, len) => ((m - start) % 1440 + 1440) % 1440 < len;

export const UNLOCK_DAYS = 3;
// nombre de jours différents où Lagom a été utilisé (journal local)
export function daysUsed(events = loadEvents()) {
  const s = new Set();
  for (const e of events) if (e && typeof e.t === 'number') { const d = new Date(e.t); s.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`); }
  return s.size;
}
export const sleepOpen = (profile, m = nowMin()) => inWin(m, toMin(profile.sleep || '23:00') - 30, 150);
export const morningOpen = (profile, m = nowMin()) => inWin(m, toMin(profile.wake || '07:00'), 90);

// ---------- Mode coucher ----------
const BREATH_S = 180, IN = 4, OUT = 6; // expiration plus longue que l'inspiration : rythme lent et apaisant
function Breath({ onEnd }) {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (t >= BREATH_S) onEnd(); }, [t]);
  const ph = t % (IN + OUT), inhale = ph < IN, left = BREATH_S - t;
  return (
    <div class="sm-breath">
      <div class={'sm-circle' + (inhale ? ' in' : ' out')} aria-hidden="true" />
      <p class="sm-say" aria-live="polite">{inhale ? 'Inspire par le nez…' : 'Expire lentement…'}</p>
      <p class="sm-left num">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <button class="btn btn-ghost btn-small sm-soft" onClick={onEnd}>J’ai fini</button>
    </div>
  );
}

const sentence = (segs) => segs.map((s) => s.t).join('');
async function pickStory(code) {
  try {
    const st = (await langFiles[code]()).default.stories || [];
    if (!st.length) return null;
    const known = langStatus().find((l) => l.code === code)?.known || 0;
    const ok = st.filter((s) => Number(s.after || 0) <= known);
    const pool = ok.length ? ok : st.slice(0, 3);
    const s = pool[hash('story' + nightOf()) % pool.length];
    return { id: s.id, title: s.title, lines: s.paras.map((p) => sentence(p.segs)) };
  } catch (e) { return null; }
}
function Story({ code, onEnd }) {
  const [s, setS] = useState(undefined);
  const [i, setI] = useState(-1);
  const stop = useRef(null);
  useEffect(() => { pickStory(code).then(setS); return () => { try { stop.current && stop.current(); } catch (e) {} }; }, []);
  const play = () => { useLangMeta(code); stop.current = speakAll(s.lines, setI, () => setI(-2)); };
  if (s === undefined) return <p class="sm-say">Je cherche une histoire…</p>;
  if (!s) return <div class="sm-story"><p class="sm-say">Pas encore d’histoire dans cette langue. On respire plutôt ?</p><button class="btn btn-primary" onClick={() => onEnd('breath')}>Respirer 3 minutes</button></div>;
  return (
    <div class="sm-story">
      <p class="sm-k">Une histoire en {LANGS[code]?.fr || 'langue apprise'}</p>
      <h2 class="sm-title" lang={code}>{s.title}</h2>
      <div class="sm-text" lang={code}>{s.lines.map((l, k) => <p class={k === i ? 'on' : ''}>{l}</p>)}</div>
      <div class="sh-actions">
        {i === -1 && <button class="btn btn-primary btn-small" onClick={play}>Lire à voix haute</button>}
        <button class="btn btn-ghost btn-small sm-soft" onClick={() => onEnd()}>{i === -2 ? 'Fini, bonne nuit' : 'Terminer'}</button>
      </div>
    </div>
  );
}

export function SleepMode({ onClose }) {
  const [step, setStep] = useState('pick'); // pick | breath | story | black
  const code = savedLang() || 'sv';
  const t0 = useRef(Date.now());
  const done = (next) => {
    if (next === 'breath') { setStep('breath'); return; }
    track('do', { id: 'sleepmode', dom: 'vie', min: Math.max(1, Math.round((Date.now() - t0.current) / 60e3)) });
    write({ night: nightOf() }); setStep('black');
  };
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  if (step === 'black') return <div class="sm sm-black" role="dialog" aria-label="Pose ton téléphone" onClick={onClose}><p>Pose ton téléphone.</p><em>Bonne nuit. Touche l’écran pour fermer.</em></div>;
  return (
    <div class="sm" role="dialog" aria-label="Mode coucher">
      <button class="sm-x" aria-label="Fermer" onClick={onClose}>×</button>
      {step === 'pick' && <div class="sm-pick">
        <p class="sm-k">Mode coucher</p>
        <h2 class="sm-title">On ralentit avant de dormir.</h2>
        <button class="sm-opt" onClick={() => setStep('breath')}><strong>Respirer 3 minutes</strong><em>Inspire 4 secondes, expire 6. Rien d’autre à faire.</em></button>
        <button class="sm-opt" onClick={() => setStep('story')}><strong>Une histoire courte</strong><em>Lue à voix haute en {LANGS[code]?.fr || 'langue apprise'}. Écoute, les yeux fermés si tu veux.</em></button>
      </div>}
      {step === 'breath' && <Breath onEnd={() => done()} />}
      {step === 'story' && <Story code={code} onEnd={done} />}
    </div>
  );
}

export function SleepEntry({ profile }) {
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  if (!sleepOpen(profile) || daysUsed() < UNLOCK_DAYS || (read().night === nightOf() && !open)) return null;
  return <>
    <button class="paper sh-next sm-entry" onClick={() => { track('open', { id: 'sleepmode', dom: 'vie' }); setOpen(true); }}><span class="sh-emoji-s" aria-hidden="true"><Icon name="moon" /></span><span><strong>Mode coucher</strong><em>3 minutes de respiration ou une histoire, puis on pose le téléphone</em></span><span aria-hidden="true">›</span></button>
    {open && <SleepMode onClose={() => { setOpen(false); bump((x) => x + 1); }} />}
  </>;
}

// ---------- Première minute du matin ----------
async function morningWord(profile, day) {
  const code = (profile.langs || []).filter((c) => c !== 'fr' && LANGS[c])[0] || savedLang() || 'sv';
  try {
    const words = (await langFiles[code]()).default.words;
    const known = langStatus().find((l) => l.code === code)?.known || 0;
    const w = words[hash('mw' + day) % Math.max(10, Math.min(words.length, known + 20))] || words[0];
    return { code, lemma: w.lemma, meaning: w.en };
  } catch (e) { return null; }
}
export function Morning({ profile, onClose }) {
  const day = today();
  const [w, setW] = useState(null);
  useEffect(() => { morningWord(profile, day).then(setW); }, []);
  const moves = movesFor(profile);
  const mv = moves[hash('mm' + day) % moves.length];
  const ex = mv && EX[mv.id];
  const g = nearGoal(profile);
  const finish = () => { track('do', { id: 'morning', dom: 'vie', min: 1 }); write({ morning: day }); onClose(); };
  return (
    <div class="sm sm-morning" role="dialog" aria-label="Première minute">
      <button class="sm-x" aria-label="Fermer" onClick={onClose}>×</button>
      <p class="sm-k">Première minute</p>
      <h2 class="sm-title">Bonjour. Une minute pour toi, avant le reste du monde.</h2>
      <ol class="sm-steps">
        <li><span class="sm-n">1</span><div><strong>Un mot</strong>{w ? <p><span class="sm-word" lang={w.code}>{w.lemma}</span> · {w.meaning}</p> : <p>…</p>}</div></li>
        <li><span class="sm-n">2</span><div><strong>Un mouvement, 30 secondes</strong>{ex ? <p>{ex.name}{ex.how?.[0] ? ` : ${ex.how[0]}` : ''}</p> : <p>Étire-toi, bras au plafond, cinq respirations.</p>}</div></li>
        <li><span class="sm-n">3</span><div><strong>L’objectif du jour</strong><p>{g ? g.label + '.' : 'Une activité de Lagom aujourd’hui, même petite.'}</p></div></li>
      </ol>
      <button class="btn btn-primary" onClick={finish}>C’est parti</button>
    </div>
  );
}
export function MorningEntry({ profile }) {
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  if (!morningOpen(profile) || daysUsed() < UNLOCK_DAYS || (read().morning === today() && !open)) return null;
  return <>
    <button class="paper sh-next sm-entry sm-entry-am" onClick={() => { track('open', { id: 'morning', dom: 'vie' }); setOpen(true); }}><span class="sh-emoji-s" aria-hidden="true"><Icon name="sunrise" /></span><span><strong>Première minute</strong><em>Un mot, un mouvement, l’objectif du jour. À la place du scroll du matin.</em></span><span aria-hidden="true">›</span></button>
    {open && <Morning profile={profile} onClose={() => { setOpen(false); bump((x) => x + 1); }} />}
  </>;
}

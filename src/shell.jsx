// La nouvelle maison de Lagom : 5 onglets (Maintenant, Journée, Apprendre, Corps, Moi) et le premier lancement.
import { statsConsent, setStatsConsent } from './telemetry.js';
import { account, openSignup, signOut, backup, accountReady } from './account.js';
import { exportFile, parseBackup, restore } from './backup.js';
import { Rhythm } from './rhythm.jsx';
import { BundleNow, BundleBox } from './bundle.jsx';
import { WonderNow } from './wonder.jsx';
import { WeekCardBox, WeekCardNow } from './weekcard.jsx';
import { CircleBox, CircleNow, ShareChallenge } from './circle.jsx';
import { LeagueBox } from './league.jsx';
import { PROFILE_QS, AGES, LIVES, VIBES, LEARN_QS } from './challenges.js';
import { COUNTRIES } from './country.js';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  loadProfile, saveProfile, nextLearnQ, loadTasks, saveTasks, loadPerso, savePerso, loadCheckin, saveCheckin, track, knownName,
  today, addDays, parseDay, ymd, toMin, fromMin, nowMin, longDate, fmtDur, DAYS, MONTHS, tasksOn, freeSlots, currentSlot, exportIcs,
  REPEATS, CATS, GOALS, MATERIAL, ZONES, LIKES, PLACES, ENERGY, langStatus, knowStatus, suggest, MOODS, saveMood, currentMood, engineOf, understood, cravingPeaks, peakReminder, mrtSummary, dayStats, streak, loadEvents, DOM_FR, dailyChallenge, challengeDone, recentItems, baseOf, startedToday, dailyDiscovery, reactDiscovery, discoveryReacted, learnt,
} from './life.js';
import { saveLang } from './lang.js';
import { Flag } from './screens.jsx';
import { KnowledgeApp, MODULES, saveDecks } from './knowledge.jsx';
import { TrainingApp } from './training.jsx';
import { Feeling, SkipWhy, askSkipWhy, MyData, Footprint } from './journal.jsx';
import { feelingDue } from './life.js';
import { BedtimeEntry, RiddleAnswer } from './bedtime.jsx';
import { FeedEntry } from './feed.jsx';
import { PlanButton, PlanCheck } from './plan.jsx';
import { Labo } from './labo.jsx';
import { WeekGoal } from './goal.jsx';
import { IndexBox } from './lindexui.jsx';
import { snapIndex } from './lindex.js';

const sv = (p) => <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{p}</svg>;
const IC = {
  now: sv(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>),
  day: sv(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>),
  learn: sv(<><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" /></>),
  body: sv(<><circle cx="12" cy="4.5" r="2" /><path d="M5 9l7 1.5L19 9M12 10.5V15M12 15l-3 6M12 15l3 6" /></>),
  me: sv(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>),
  plus: sv(<path d="M12 5v14M5 12h14" />),
  left: sv(<path d="M15 5l-7 7 7 7" />),
  right: sv(<path d="M9 5l7 7-7 7" />),
  check: sv(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  cal: sv(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M12 13v5M9.5 15.5h5" /></>),
};

// keep the first snapshot of the day: « Continuer » must not reset the progress
const lastStartBase = (a) => { const t0 = new Date().setHours(0, 0, 0, 0); const prev = loadEvents().find((e) => e.type === 'start' && e.id === a.id && e.t >= t0); return prev?.base || baseOf(a); };
const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const uid = () => Math.random().toString(36).slice(2, 10);
const hello = () => { const h = new Date().getHours(); return h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'; };

function Chips({ options, value, multi, onChange, label }) {
  return (
    <div class="sh-chips" role="group" aria-label={label}>
      {options.map(([k, t]) => {
        const on = multi ? value.includes(k) : value === k;
        return <button class="chip" aria-pressed={on} onClick={() => onChange(multi ? toggle(value, k) : k)}>{t}</button>;
      })}
    </div>
  );
}

// open a language: it lives in its own screen, reached with a reload (each language loads its own content)
export function openLanguage(code, start) {
  saveLang(code);
  try { localStorage.setItem('lagom-view', 'lang'); if (start) { sessionStorage.setItem('lagom-autostart', start); sessionStorage.setItem('lagom-return', 'now'); } } catch (e) {}
  location.reload();
}

// ---------- premier lancement ----------
function Onboarding({ onDone }) {
  const [p, setP] = useState(() => { const x = loadProfile(); const started = langStatus().filter((l) => l.known).map((l) => l.code); return { ...x, name: x.name || knownName(), langs: x.langs.length ? x.langs : started }; });
  const [step, setStep] = useState(0);
  const set = (k) => (v) => setP((x) => ({ ...x, [k]: v }));
  const steps = [
    <>
      <h1 class="sh-h1">Bienvenue dans Lagom.</h1>
      <p class="sh-lead">Au lieu de scroller, Lagom te propose à chaque moment libre quelque chose qui vaut le coup. Deux minutes pour la régler.</p>
      <label class="sh-field"><span>Ton prénom</span><input value={p.name} onInput={(e) => set('name')(e.currentTarget.value)} autocomplete="given-name" /></label>
      <div class="sh-row2">
        <label class="sh-field"><span>Tu te lèves vers</span><input type="time" value={p.wake} onInput={(e) => set('wake')(e.currentTarget.value)} /></label>
        <label class="sh-field"><span>Tu te couches vers</span><input type="time" value={p.sleep} onInput={(e) => set('sleep')(e.currentTarget.value)} /></label>
      </div>
    </>,
    <>
      <h1 class="sh-h1">Qu’est-ce que tu veux devenir ?</h1>
      <p class="sh-lead">Coche tout ce qui compte. Les propositions suivront.</p>
      <Chips label="Objectifs" multi options={GOALS} value={p.goals} onChange={set('goals')} />
      <h2 class="sh-h2" style="margin-top:28px">Ce que tu aimes</h2>
      <Chips label="Goûts" multi options={LIKES} value={p.likes} onChange={set('likes')} />
    </>,
    <>
      <h1 class="sh-h1">Ton terrain de jeu.</h1>
      <h2 class="sh-h2">Ton matériel de sport</h2>
      <Chips label="Matériel" multi options={MATERIAL} value={p.material} onChange={set('material')} />
      <h2 class="sh-h2" style="margin-top:24px">Les langues qui t’intéressent</h2>
      <Chips label="Langues" multi options={langStatus().map((l) => [l.code, l.name[0].toUpperCase() + l.name.slice(1)])} value={p.langs} onChange={set('langs')} />
      <h2 class="sh-h2" style="margin-top:24px">Des zones à ménager ?</h2>
      <p class="sh-note">Ça reste sur cet appareil et sert seulement à choisir les bons exercices.</p>
      <Chips label="Zones sensibles" multi options={ZONES} value={p.zones} onChange={set('zones')} />
    </>,
  ];
  const ok = step > 0 || p.name.trim();
  return (
    <main class="sh-onb rise" key={step}>
      <div class="sh-dots" aria-label={`Étape ${step + 1} sur 3`}>{[0, 1, 2].map((i) => <span class={i <= step ? 'on' : ''} />)}</div>
      {steps[step]}
      <div class="sh-onb-foot">
        {step > 0 && <button class="btn btn-ghost" onClick={() => setStep(step - 1)}>Retour</button>}
        <button class="btn btn-primary" disabled={!ok} onClick={() => { if (step < 2) setStep(step + 1); else { const np = { ...p, name: p.name.trim(), done: true }; saveProfile(np); track('onboarded'); onDone(np); } }}>{step < 2 ? 'Continuer' : 'Commencer'}</button>
      </div>
    </main>
  );
}

// ---------- Maintenant ----------
const AVAIL = [[5, '5 min'], [15, '15 min'], [30, '30 min'], [60, '1 h'], [120, '2 h']];
const snapAvail = (m) => AVAIL.map((a) => a[0]).reduce((best, v) => (v <= m ? v : best), 5);

function useActive() {
  const [a, setA] = useState(() => { try { return JSON.parse(localStorage.getItem('lagom-active')); } catch (e) { return null; } });
  const set = (v) => { try { v ? localStorage.setItem('lagom-active', JSON.stringify(v)) : localStorage.removeItem('lagom-active'); } catch (e) {} setA(v); };
  return [a, set];
}
function Active({ a, onEnd }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, a.t + a.min * 60e3 - Date.now());
  const mm = Math.floor(left / 60e3), ss = Math.floor((left % 60e3) / 1000);
  return (
    <section class="paper sh-active rise">
      <p class="sh-kicker">En cours · {DOM_FR[a.dom]}</p>
      <h2 class="sh-title">{a.title}</h2>
      {a.tip && <p class="sh-active-step">{a.why}</p>}
      <p class="sh-timer num">{left ? `${mm}:${String(ss).padStart(2, '0')}` : 'C’est fait ?'}</p>
      {a.tip && <p class="sh-active-tip"><strong>L’astuce :</strong> {a.tip}</p>}
      <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={() => onEnd(true)}>J’ai fini</button><button class="btn btn-ghost btn-small" onClick={() => onEnd(false)}>Arrêter</button></div>
    </section>
  );
}

const LIFE_ICON = [[/livre|lire|lecture/i, '📖'], [/march|promen|dehors/i, '🚶'], [/cuisin|recette|repas/i, '🍳'], [/appel|écri(s|re) à|message/i, '📞'], [/dessin|croquis/i, '✏️'], [/musique|album|écoute/i, '🎧'], [/rang|tri|ménage/i, '🧹'], [/médit|respir|calme/i, '🧘'], [/podcast/i, '🎙️'], [/journal|note/i, '📝']];
const cardIcon = (a) => { const k = a.action || {}; if (k.kind === 'lang') return LANG_FLAG[k.code]; if (k.kind === 'know') return KNOW_ICON[k.id] || '💡'; if (k.kind === 'prog') return { matin: '🌅', soir: '🌙', pause: '💻' }[k.id] || (/nuque|soupl|etir|mobil/i.test(k.id) ? '🧘' : '💪'); const m = LIFE_ICON.find(([r]) => r.test(a.title)); return m ? m[1] : '✨'; };
function Card({ a, onDo, onSkip, profile }) {
  return (
    <article class="paper sh-card">
      <div class="sh-card-row"><span class="sh-card-i" aria-hidden="true">{cardIcon(a)}</span><div class="sh-card-main"><h3 class="sh-card-title">{a.title}</h3><span class="sh-card-meta num">{fmtDur(a.min)}{a.screen ? '' : ' · sans écran'}</span></div></div>
      {a.isNew && <span class="sh-new">Nouveau pour toi</span>}
      <p class="sh-why">{a.why}</p>
      {a.reason && <p class="sh-reason">{a.reason}</p>}
      {a.progress && <div class="sh-prog" role="progressbar" aria-valuemin="0" aria-valuemax={a.progress.total} aria-valuenow={a.progress.n} aria-label="Avancement"><i style={`width:${Math.round((a.progress.n / a.progress.total) * 100)}%`} /><span class="num">{a.progress.total > 1 ? `${a.progress.n} / ${a.progress.total}` : 'Commencée'}</span></div>}
      <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={() => onDo(a)}>{a.progress ? 'Continuer' : 'Faire'}</button><button class="btn btn-ghost btn-small sh-skip" onClick={() => onSkip(a)}>Passer</button>{profile && <PlanButton item={a} profile={profile} />}</div>
    </article>
  );
}

const LANG_FLAG = { sv: '🇸🇪', ru: '🇷🇺', fr: '🇫🇷', it: '🇮🇹', es: '🇪🇸', zh: '🇨🇳', en: '🇬🇧' };
const KNOW_ICON = { art: '🎨', vin: '🍷', culture: '🏛️', finances: '💶', montagne: '⛰️', culturesport: '🏅', escalade: '🧗', skirando: '🎿', voile: '⛵', parapente: '🪂', surf: '🏄', plongee: '🤿', networking: '🤝', pensee: '🧠', quotidien: '🏠' };
export const itemIcon = (r) => (r.kind === 'lang' ? LANG_FLAG[r.id] : r.kind === 'know' ? KNOW_ICON[r.id] : '💪') || '✦';
const DUE = (sub) => { const m = /^(\d+) \S+ à revoir/.exec(sub || ''); return m ? +m[1] : 0; };
function Recent({ items, onOpen, title = 'Reprendre' }) {
  if (!items.length) return null;
  return (
    <section class="sh-recent">
      <h2 class="sh-h2">{title}</h2>
      <div class="sh-strip">{items.map((r) => <button class="sh-pill" onClick={() => onOpen(r)} title={r.sub}><span class="sh-pill-i">{itemIcon(r)}{DUE(r.sub) > 0 && <i class="num">{DUE(r.sub)}</i>}</span><span class="sh-pill-t">{r.title}</span></button>)}</div>
    </section>
  );
}
const openRecent = (go) => (r) => { track('open', { id: (r.kind === 'prog' ? 'prog:' : r.kind + ':') + r.id, dom: r.dom }); go(r.kind === 'lang' ? { kind: 'lang', code: r.id } : r.kind === 'know' ? { kind: 'know', id: r.id } : { kind: 'prog', id: r.id }); };

const DISC_ICON = { mains: '✂️', corps: '🤸', creatif: '🎨', science: '🔭', jeux: '♟️', calme: '🧘', cuisine: '🍳', nature: '🌿', musique: '🎸', culture: '🏛️', social: '🤝', langues: '🗣️' };

// one question at a time, asked inside the challenge card, until the profile is complete
function AskProfile({ profile, setProfile }) {
  const q = PROFILE_QS.find((x) => !profile[x.k]);
  if (!q) return null;
  const n = PROFILE_QS.indexOf(q) + 1;
  return (
    <div class="sh-ask rise" key={q.k}>
      <p class="sh-kicker">Pour te proposer juste · {n}/{PROFILE_QS.length}</p>
      <p class="sh-ask-q">{q.q}</p>
      <div class="sh-ask-opts">{q.opts.map(([k, v]) => <button class="chip" onClick={() => { const p = { ...profile, [q.k]: k }; saveProfile(p); setProfile(p); track('profile-answer', { k: q.k, v: k }); }}>{v}</button>)}</div>
    </div>
  );
}

function Challenge({ profile, setProfile }) {
  const [shift, setShift] = useState(0);
  const [why, setWhy] = useState(false);
  const [, redraw] = useState(0);
  if (PROFILE_QS.some((x) => !profile[x.k])) return <AskProfile profile={profile} setProfile={setProfile} />;
  const c = dailyChallenge(profile, shift);
  if (!c) return <p class="sh-note">Tu as relevé tous les défis du moment. De nouveaux arrivent bientôt.</p>;
  const done = challengeDone(c.id);
  const other = () => { setShift(shift + 1); setWhy(false); };
  return (
    <div class="sh-ch rise" key={c.id}>
      <div class="sh-ch-head"><span class="sh-emoji">{c.icon}</span><span class="sh-lv" aria-label={`Niveau ${c.lv} sur 3`}>{[1, 2, 3].map((i) => <i class={i <= c.lv ? 'on' : ''} />)}</span></div>
      <p class="sh-challenge-t">{c.text}</p>
      {why ? <p class="sh-why-open">{c.why}</p> : <button class="link-btn sh-why-btn" onClick={() => setWhy(true)}>Pourquoi ?</button>}
      {done ? <p class="sh-note">{IC.check} Relevé. Le prochain sera un cran au-dessus si tu enchaînes.</p> : (
        <div class="sh-actions"><button class="btn btn-dark btn-small" onClick={() => { track('challenge-done', { id: c.id, dom: c.dom, lv: c.lv }); redraw((x) => x + 1); }}>C’est fait</button>
          <button class="btn btn-ghost btn-small" onClick={() => { track('challenge-no', { id: c.id, dom: c.dom, lv: c.lv }); other(); }}>Pas pour moi</button>
          <button class="link-btn" onClick={() => { track('challenge-swap', { id: c.id }); other(); }}>Un autre</button>
          <PlanButton item={{ id: c.id, title: c.text, min: 15, dom: c.dom }} profile={profile} />
          <ShareChallenge ch={c} /></div>
      )}
    </div>
  );
}

function Discovery({ profile, setTab }) {
  const [shift, setShift] = useState(0);
  const [said, setSaid] = useState(null);
  const [step, setStep] = useState(false);
  const d = dailyDiscovery(profile, shift);
  if (!d) return null;
  const react = (how) => { reactDiscovery(d, how); setSaid(how); };
  return (
    <div class="sh-ch rise" key={d.id}>
      <div class="sh-ch-head"><span class="sh-emoji">{DISC_ICON[d.tag] || '✦'}</span>{d.explore && <span class="sh-new">Nouveau pour toi</span>}</div>
      <h2 class="sh-disc-t">{d.title}</h2>
      <p class="sh-disc-h">{d.hook}</p>
      {step ? <p class="sh-disc-s"><strong>{fmtDur(d.min)}</strong> {d.step}</p> : <button class="link-btn sh-why-btn" onClick={() => setStep(true)}>Le premier pas · {fmtDur(d.min)}</button>}
      {said === 'yes' ? <p class="sh-note">{IC.check} Ajouté à « Quand j’ai du temps ». <button class="link-btn" onClick={() => setTab('day')}>Voir</button></p>
        : said === 'no' ? <p class="sh-note">Noté, tu en verras moins.</p>
        : <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={() => react('yes')}>Ça me tente</button><button class="btn btn-ghost btn-small" onClick={() => react('no')}>Pas pour moi</button>{shift < 3 && <button class="link-btn" onClick={() => { setShift(shift + 1); setStep(false); }}>Une autre</button>}</div>}
    </div>
  );
}

function LearnQ({ profile, setProfile }) {
  const q = nextLearnQ(profile, PROFILE_QS, LEARN_QS);
  if (!q) return null;
  const save = (p) => { saveProfile(p); setProfile(p); };
  return (
    <section class="paper sh-ask sh-learnq rise" key={q.k}>
      <p class="sh-kicker">Une question pour mieux te connaître</p>
      <p class="sh-ask-q">{q.q}</p>
      <div class="sh-ask-opts">{q.opts.map(([k, v]) => <button class="chip" onClick={() => { save({ ...profile, [q.k]: k, askedOn: today() }); track('profile-answer', { k: q.k, v: k }); }}>{v}</button>)}</div>
      <button class="link-btn" style="margin-top:10px" onClick={() => save({ ...profile, laterOn: today() })}>Plus tard</button>
    </section>
  );
}

function ForYou({ profile, setProfile, setTab }) {
  const [tab, setT] = useState(() => (new Date().getDay() % 2 ? 'ch' : 'disc'));
  return (
    <section class="paper sh-foryou">
      <div class="sh-seg" role="tablist">
        <button role="tab" aria-selected={tab === 'ch'} class={tab === 'ch' ? 'on' : ''} onClick={() => setT('ch')}>Défi du jour</button>
        <button role="tab" aria-selected={tab === 'disc'} class={tab === 'disc' ? 'on' : ''} onClick={() => setT('disc')}>Découverte</button>
      </div>
      {tab === 'ch' ? <Challenge profile={profile} setProfile={setProfile} /> : <Discovery profile={profile} setTab={setTab} />}
    </section>
  );
}

function Evening({ profile, setTab, goTomorrow }) {
  const [tasks, setT] = useState(loadTasks);
  const n = nowMin();
  const open = tasksOn(tasks, today()).filter((t) => !t.done?.[today()] && (!t.time || toMin(t.time) + (t.dur || 30) <= n));
  const st = dayStats(), sk = streak();
  const later = (t) => { const tasks = loadTasks(); const tm = addDays(today(), 1); const nt = t.repeat === 'none' ? tasks.map((x) => (x.id === t.id ? { ...x, date: tm } : x)) : tasks.map((x) => (x.id === t.id ? { ...x, skip: { ...(x.skip || {}), [today()]: true } } : x)).concat([{ ...t, id: uid(), date: tm, repeat: 'none', skip: {}, done: {} }]); saveTasks(nt); setT(nt); track('task-later'); };
  if (!st.done && !open.length) return <button class="paper sh-next" onClick={goTomorrow}><span class="sh-emoji-s">🌙</span><span><strong>Préparer demain</strong><em>2 minutes pour bien démarrer</em></span>{IC.right}</button>;
  return (
    <section class="paper sh-box sh-evening">
      <h2 class="sh-h2">Bilan du soir</h2>
      <p class="sh-big num">{st.done} <span>activité{st.done > 1 ? 's' : ''} au lieu de scroller · {fmtDur(st.minutes)}{sk ? ` · série de ${sk} jour${sk > 1 ? 's' : ''}` : ''}</span></p>
      {open.length > 0 && <>
        <p class="sh-note">Pas encore fait aujourd’hui :</p>
        {open.map((t) => <div class="sh-perso"><span>{t.title}</span><button class="link-btn" onClick={() => later(t)}>Reporter à demain</button></div>)}
      </>}
      <div class="sh-actions" style="margin-top:14px"><button class="btn btn-primary btn-small" onClick={goTomorrow}>Préparer demain</button><button class="link-btn" onClick={() => setTab('me')}>Mon bilan complet</button></div>
    </section>
  );
}

function Now({ profile, setProfile, go, setTab }) {
  const tasks = loadTasks();
  const slot = currentSlot(tasks, profile);
  const ck = loadCheckin();
  const [ck0] = useState(!!ck);
  const [editCk, setEditCk] = useState(false);
  const [place, setPlace] = useState(ck?.place || 'maison');
  const [energy, setEnergy] = useState(ck?.energy || 2);
  const [mood, setMood0] = useState(() => currentMood());
  const setMood = (v) => { const m = v === mood ? null : v; setMood0(m); saveMood(m); };
  const [avail, setAvail] = useState(() => (slot?.now ? Math.max(5, snapAvail(Math.min(slot.to - slot.from, 120))) : 30));
  const [skipped, setSkipped] = useState([]);
  const [active, setActive] = useActive();
  const list = useMemo(() => suggest({ profile, place, energy, avail, exclude: skipped, mood }), [place, energy, avail, mood, skipped.join()]);
  const shown = useRef(new Set());
  const ctx = { place, energy, free_min: avail };
  const rankOf = (a) => ({ rank: list.findIndex((x) => x.id === a.id) + 1, reason: a.why || null, ...(a.mrt ? { act: { mrt: a.mrt } } : {}) });
  useEffect(() => { for (const a of list) if (!shown.current.has(a.id)) { shown.current.add(a.id); track('show', { id: a.id, dom: a.dom, ...ctx, ...rankOf(a) }); } }, [list]);
  const [why, setWhy] = useState(null);
  const [feel, setFeel] = useState(() => feelingDue());
  const doIt = (a) => { saveCheckin({ place, energy }); track('start', { id: a.id, dom: a.dom, min: a.min, ...ctx, ...rankOf(a), base: lastStartBase(a) }); if (a.action.kind === 'timer') setActive({ id: a.id, title: a.title, min: a.min, dom: a.dom, t: Date.now(), why: a.why || null, tip: a.tip || null }); else go(a.action); };
  const skip = (a) => { track('skip', { id: a.id, dom: a.dom, ...ctx, ...rankOf(a) }); setSkipped((s) => [...s, a.id]); setWhy(askSkipWhy() ? a : null); };
  const next = tasksOn(tasks, today()).filter((t) => !t.time || toMin(t.time) + (t.dur || 30) > nowMin()).slice(0, 4);
  const st = dayStats(), sk = streak();
  const evening = new Date().getHours() >= 19 || nowMin() >= toMin(profile.sleep) - 180;
  return (
    <main class="page sh-page rise">
      <p class="sh-kicker">{longDate(today())}</p>
      <h1 class="sh-h1">{hello()}{profile.name ? `, ${profile.name}` : ''}.</h1>
      <p class="sh-lead">{slot?.now ? <>Tu es libre jusqu’à <strong class="num">{fromMin(slot.to)}</strong>. Voilà ce qui vaut le coup.</> : slot ? <>Prochain temps libre à <strong class="num">{fromMin(slot.from)}</strong>. Si tu as un moment quand même :</> : 'Ta journée est pleine. Si tu as un moment quand même :'}</p>
      <Rhythm profile={profile} />
      <BundleNow />
      <WonderNow />
      <CircleNow />
      <WeekCardNow />
      <FeedEntry profile={profile} />
      {!editCk && <button class="sh-ck-sum" onClick={() => setEditCk(true)}><span>{PLACES.find((p) => p[0] === place)[1]} · {ENERGY.find((e) => e[0] === energy)[1]} · {AVAIL.find((a) => a[0] === avail)?.[1] || fmtDur(avail)}{mood ? ` · ${MOODS.find((m) => m[0] === mood)[1]}` : ''}</span><em>Modifier</em></button>}
      {editCk && <div class="sh-checkin">
        <div><span class="sh-label">Où es-tu ?</span><Chips label="Où es-tu" options={PLACES} value={place} onChange={(v) => { setPlace(v); saveCheckin({ place: v, energy }); }} /></div>
        <div><span class="sh-label">Ton énergie</span><Chips label="Énergie" options={ENERGY} value={energy} onChange={(v) => { setEnergy(v); saveCheckin({ place, energy: v }); }} /></div>
        <div><span class="sh-label">Ton humeur <em class="sh-opt">(facultatif, reste sur l’appareil)</em></span><Chips label="Humeur" options={MOODS} value={mood} onChange={setMood} /></div>
        <div><span class="sh-label">Temps devant toi</span><Chips label="Temps disponible" options={AVAIL} value={avail} onChange={setAvail} /></div>
        <button class="btn btn-dark btn-small" style="justify-self:start;margin-top:12px" onClick={() => { saveCheckin({ place, energy }); setEditCk(false); }}>OK</button>
      </div>}
      {active && <Active a={active} onEnd={(ok) => { if (ok) track('do', { id: active.id, dom: active.dom, min: active.min, ...ctx }); else track('stop', { id: active.id, dom: active.dom, out: { min: Math.round((Date.now() - active.t) / 60e3) } }); setActive(null); if (ok && feelingDue()) setFeel(true); }} />}
      {feel && !active && <Feeling onDone={() => setFeel(false)} />}
      {why && <SkipWhy a={why} onDone={() => setWhy(null)} />}
      <PlanCheck />
      <RiddleAnswer profile={profile} />
      <BedtimeEntry profile={profile} />
      <div class="sh-cards">{list.map((a) => <Card key={a.id} a={a} onDo={doIt} onSkip={skip} profile={profile} />)}</div>
      {!list.length && <p class="sh-note">Rien ne tient dans ce temps-là ici. Change le lieu ou le temps disponible.</p>}
      <WeekGoal profile={profile} />
      {evening && <Evening profile={profile} setTab={setTab} goTomorrow={() => go({ kind: 'tab', tab: 'day', tomorrow: true })} />}
      <LearnQ profile={profile} setProfile={setProfile} />
      <ForYou profile={profile} setProfile={setProfile} setTab={setTab} />
      <Recent items={recentItems(6)} onOpen={openRecent(go)} title="Reprendre" />
      {next.length > 0 && <button class="paper sh-next" onClick={() => setTab('day')}><span class="sh-emoji-s">📅</span><span><strong>{next[0].title}</strong><em>{next[0].time ? `à ${next[0].time}` : 'aujourd’hui'}{next.length > 1 ? ` · +${next.length - 1}` : ''}</em></span>{IC.right}</button>}
    </main>
  );
}

// ---------- Journée ----------
function TaskSheet({ init, onSave, onDelete, onClose }) {
  const [t, setT] = useState(init);
  const set = (k) => (v) => setT((x) => ({ ...x, [k]: v }));
  const isNew = !init.title;
  return (
    <div class="sh-sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section class="sh-sheet rise" role="dialog" aria-label={isNew ? 'Nouvelle tâche' : 'Modifier la tâche'}>
        <div class="sh-sheet-head"><button class="link-btn" onClick={onClose}>Annuler</button><h2 class="sh-h2">{isNew ? 'Nouvelle tâche' : 'Modifier'}</h2><button class="btn btn-primary btn-small" disabled={!t.title.trim()} onClick={() => onSave({ ...t, title: t.title.trim() })}>OK</button></div>
        <label class="sh-field"><span>Quoi ?</span><input value={t.title} placeholder="Appeler le garage, sport, réunion…" onInput={(e) => set('title')(e.currentTarget.value)} /></label>
        <div class="sh-row2">
          <label class="sh-field"><span>Jour</span><input type="date" value={t.date} onInput={(e) => set('date')(e.currentTarget.value)} /></label>
          <label class="sh-field"><span>Heure (facultatif)</span><input type="time" value={t.time || ''} onInput={(e) => set('time')(e.currentTarget.value || null)} /></label>
        </div>
        {t.time && <label class="sh-field"><span>Durée</span><select value={t.dur} onChange={(e) => set('dur')(+e.currentTarget.value)}>{[15, 30, 45, 60, 90, 120, 180, 240].map((m) => <option value={m}>{fmtDur(m)}</option>)}</select></label>}
        <label class="sh-field"><span>Répéter</span><select value={t.repeat} onChange={(e) => set('repeat')(e.currentTarget.value)}>{REPEATS.map(([k, v]) => <option value={k}>{v}</option>)}</select></label>
        <span class="sh-label">Catégorie</span>
        <Chips label="Catégorie" options={CATS} value={t.cat} onChange={set('cat')} />
        <div class="sh-actions" style="margin-top:20px">
          <button class="btn btn-primary btn-small" disabled={!t.title.trim()} onClick={() => onSave({ ...t, title: t.title.trim() })}>Enregistrer</button>
          {!isNew && <button class="btn btn-ghost btn-small" onClick={() => exportIcs([t], 'lagom-' + t.title.slice(0, 20).replace(/\W+/g, '-'))}>{IC.cal} Calendrier de l’iPad</button>}
        </div>
        {!isNew && <div class="sh-actions" style="margin-top:10px">
          {t.repeat !== 'none' && <button class="link-btn" onClick={() => onDelete('day')}>Supprimer seulement ce jour</button>}
          <button class="link-btn sh-danger" onClick={() => onDelete('all')}>{t.repeat !== 'none' ? 'Supprimer toutes les fois' : 'Supprimer'}</button>
        </div>}
      </section>
    </div>
  );
}

function SlotIdeas({ profile, from, to, onPlan }) {
  const ck = loadCheckin();
  const list = suggest({ profile, place: ck?.place || 'maison', energy: ck?.energy || 2, avail: Math.min(to - from, 120), count: 3, hour: Math.floor(from / 60) });
  return <div class="sh-ideas">{list.map((a) => <button class="sh-idea" onClick={() => onPlan(a, from)}><strong>{a.title}</strong><span>{fmtDur(a.min)} · Planifier à {fromMin(from)}</span></button>)}</div>;
}

function Month({ day, tasks, pick }) {
  const d0 = parseDay(day); const first = new Date(d0.getFullYear(), d0.getMonth(), 1);
  const start = addDays(ymd(first), -((first.getDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  return (
    <div class="sh-month">
      {['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].map((d) => <span class="sh-month-h">{d}</span>)}
      {cells.map((c) => { const n = tasksOn(tasks, c).length; const out = parseDay(c).getMonth() !== d0.getMonth(); return <button class={'sh-month-c' + (c === day ? ' on' : '') + (c === today() ? ' today' : '') + (out ? ' out' : '')} onClick={() => pick(c)}><span class="num">{parseDay(c).getDate()}</span>{n > 0 && <i>{n}</i>}</button>; })}
    </div>
  );
}

function Day({ profile, go, startDay }) {
  const [tasks, setTasks0] = useState(loadTasks);
  const [perso, setPerso0] = useState(loadPerso);
  const [day, setDay] = useState(startDay || today());
  const [view, setView] = useState('day');
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState(null);
  const [np, setNp] = useState({ title: '', min: 15 });
  const setTasks = (t) => { saveTasks(t); setTasks0(t); };
  const setPerso = (t) => { savePerso(t); setPerso0(t); };
  const monday = addDays(day, -((parseDay(day).getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const list = tasksOn(tasks, day);
  const timed = list.filter((t) => t.time), loose = list.filter((t) => !t.time);
  const slots = freeSlots(tasks, day, profile, 15);
  const rows = [...timed.map((t) => ({ at: toMin(t.time), t })), ...slots.map(([a, b]) => ({ at: a, slot: [a, b] }))].sort((x, y) => x.at - y.at);
  const save = (t) => { const exists = tasks.some((x) => x.id === t.id); setTasks(exists ? tasks.map((x) => (x.id === t.id ? t : x)) : [...tasks, t]); track(exists ? 'task-edit' : 'task-add', { cat: t.cat }); setEdit(null); };
  const del = (t, how) => { setTasks(how === 'day' ? tasks.map((x) => (x.id === t.id ? { ...x, skip: { ...(x.skip || {}), [day]: true } } : x)) : tasks.filter((x) => x.id !== t.id)); setEdit(null); };
  const tick = (t) => { const done = { ...(t.done || {}) }; done[day] ? delete done[day] : (done[day] = true); setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done } : x))); if (done[day]) track('task-done', { cat: t.cat }); };
  const plan = (a, from) => { const t = { id: uid(), title: a.title, date: day, time: fromMin(from), dur: a.min, repeat: 'none', cat: a.dom === 'corps' ? 'sport' : a.dom === 'vie' || a.dom === 'perso' ? 'perso' : 'apprendre', action: a.action, done: {} }; setTasks([...tasks, t]); track('plan', { id: a.id, dom: a.dom, min: a.min }); setOpen(null); };
  const blank = (time) => ({ id: uid(), title: '', date: day, time: time || null, dur: 60, repeat: 'none', cat: 'perso', done: {} });
  const Task = ({ t }) => (
    <div class={'sh-task' + (t.done?.[day] ? ' done' : '')}>
      <button class="sh-tick" aria-pressed={!!t.done?.[day]} aria-label={t.done?.[day] ? 'Marquer non fait' : 'Marquer fait'} onClick={() => tick(t)}>{t.done?.[day] && IC.check}</button>
      <button class="sh-task-body" onClick={() => setEdit(t)}>
        <strong>{t.title}</strong>
        <span>{t.time ? `${t.time} – ${fromMin(toMin(t.time) + (t.dur || 30))}` : 'Dans la journée'}{t.repeat !== 'none' ? ' · ' + REPEATS.find((r) => r[0] === t.repeat)[1].toLowerCase() : ''}</span>
      </button>
      {t.action && !t.done?.[day] && <button class="btn btn-ghost btn-small" onClick={() => { track('start', { id: 'task:' + t.id, dom: t.cat, min: t.dur }); go(t.action); }}>Faire</button>}
    </div>
  );
  return (
    <main class="page sh-page rise">
      <div class="sh-box-head"><h1 class="sh-h1" style="margin:0">Journée</h1><button class="btn btn-primary btn-small" onClick={() => setEdit(blank())}>{IC.plus} Ajouter</button></div>
      <div class="sh-weekbar">
        <button class="icon-btn" aria-label={view === 'day' ? 'Semaine précédente' : 'Mois précédent'} onClick={() => setDay(view === 'day' ? addDays(day, -7) : ymd(new Date(parseDay(day).getFullYear(), parseDay(day).getMonth() - 1, 1)))}>{IC.left}</button>
        <strong class="sh-month-name">{MONTHS[parseDay(day).getMonth()]} {parseDay(day).getFullYear()}</strong>
        <button class="icon-btn" aria-label={view === 'day' ? 'Semaine suivante' : 'Mois suivant'} onClick={() => setDay(view === 'day' ? addDays(day, 7) : ymd(new Date(parseDay(day).getFullYear(), parseDay(day).getMonth() + 1, 1)))}>{IC.right}</button>
        <span style="flex:1" />
        {day !== today() && <button class="chip" onClick={() => setDay(today())}>Aujourd’hui</button>}
        <Chips label="Vue" options={[['day', 'Semaine'], ['month', 'Mois']]} value={view} onChange={setView} />
      </div>
      {view === 'month' ? <Month day={day} tasks={tasks} pick={(d) => { setDay(d); setView('day'); }} /> : (
        <div class="sh-week">{week.map((d) => <button class={'sh-wd' + (d === day ? ' on' : '') + (d === today() ? ' today' : '')} onClick={() => setDay(d)}><span>{DAYS[parseDay(d).getDay()]}</span><strong class="num">{parseDay(d).getDate()}</strong>{tasksOn(tasks, d).length > 0 && <i />}</button>)}</div>
      )}
      <h2 class="sh-h2" style="margin-top:22px">{day === today() ? 'Aujourd’hui · ' : ''}{longDate(day)}</h2>
      <div class="sh-line">
        <p class="sh-edge num">{profile.wake} · lever</p>
        {rows.map((r) => r.t ? <Task t={r.t} key={r.t.id} /> : (
          <div class="sh-slot" key={'s' + r.at}>
            <button class="sh-slot-head" onClick={() => setOpen(open === r.at ? null : r.at)}><span class="num">{fromMin(r.slot[0])} – {fromMin(r.slot[1])}</span><strong>Libre · {fmtDur(r.slot[1] - r.slot[0])}</strong><em>{open === r.at ? 'Fermer' : 'Que faire ?'}</em></button>
            {open === r.at && <><SlotIdeas profile={profile} from={r.slot[0]} to={r.slot[1]} onPlan={plan} /><button class="link-btn" onClick={() => setEdit(blank(fromMin(r.slot[0])))}>Ajouter ma propre tâche à {fromMin(r.slot[0])}</button></>}
          </div>
        ))}
        <p class="sh-edge num">{profile.sleep} · coucher</p>
      </div>
      <h2 class="sh-h2" style="margin-top:26px">À faire dans la journée</h2>
      {loose.length ? loose.map((t) => <Task t={t} key={t.id} />) : <p class="sh-note">Une tâche sans heure apparaît ici. <button class="link-btn" onClick={() => setEdit(blank())}>En ajouter une</button></p>}
      <section class="paper sh-box" style="margin-top:28px">
        <h2 class="sh-h2">Quand j’ai du temps</h2>
        <p class="sh-note">Tes propres idées. Lagom te les proposera dans tes temps libres, comme le reste.</p>
        {perso.map((p) => <div class="sh-perso"><span>{p.title}</span><span class="num">{fmtDur(p.min)}</span><button class="link-btn sh-danger" onClick={() => setPerso(perso.filter((x) => x.id !== p.id))}>Retirer</button></div>)}
        <div class="sh-row-add">
          <input value={np.title} placeholder="Ex. apprendre un morceau de guitare" aria-label="Nouvelle idée" onInput={(e) => setNp({ ...np, title: e.currentTarget.value })} />
          <select value={np.min} aria-label="Durée" onChange={(e) => setNp({ ...np, min: +e.currentTarget.value })}>{[5, 10, 15, 20, 30, 45, 60].map((m) => <option value={m}>{fmtDur(m)}</option>)}</select>
          <button class="btn btn-dark btn-small" disabled={!np.title.trim()} onClick={() => { setPerso([...perso, { id: uid(), title: np.title.trim(), min: np.min }]); track('perso-add'); setNp({ title: '', min: 15 }); }}>Ajouter</button>
        </div>
      </section>
      {edit && <TaskSheet init={edit} onSave={save} onDelete={(how) => del(edit, how)} onClose={() => setEdit(null)} />}
    </main>
  );
}

// ---------- Apprendre ----------
const BADGE = { art: '◐', vin: '◇', culture: '✦', pensee: '?', montagne: '▲', culturesport: '◉', escalade: '△', skirando: '⋀', voile: '◭', parapente: '⌒', surf: '∿', plongee: '◡', finances: '€', networking: '◎', quotidien: '⌂' };
// A1 : peu de menus, bien rangés. Apprendre = univers → partie (module, avec ses cartes « Apprendre » et « Jouer »).
// Un module absent du dépôt n'apparaît pas ; un module nouveau sans univers va dans « Autres ».
const UNIVERSES = [
  { id: 'culture', e: '🏛️', t: 'Culture', s: (h) => 'Histoire, géographie, sciences' + (h.has('art') ? ', art' : '') + (h.has('vin') ? ', vin et spiritueux' : ''), mods: ['culture', 'art', 'vin'] },
  { id: 'sport', e: '⛰️', t: 'Sports à apprendre', s: (h, n) => (n > 2 ? 'Montagne, escalade, ski de randonnée, parapente et culture du sport' : n > 1 ? 'Alpinisme, haute montagne et d’autres sports' : 'Alpinisme et haute montagne'), mods: ['montagne', 'culturesport', 'escalade', 'skirando', 'parapente'] },
  // S1 : au plus 6 parties par univers (A1) : les sports de mer ont leur propre univers
  { id: 'mer', e: '🌊', t: 'Sports de mer', s: 'Voile, surf et plongée : la technique, la sécurité et le vocabulaire', mods: ['voile', 'surf', 'plongee'] },
  { id: 'vie', e: '🌱', t: 'Vie', s: 'Argent, vie quotidienne, relations et esprit critique', mods: ['finances', 'quotidien', 'networking', 'pensee'] },
  { id: 'insolite', e: '🦉', t: 'Insolite', s: 'Des faits étonnants et vrais, sur tout', mods: ['insolite'] },
];
function universesOf(mods) {
  const has = new Set(mods.map((m) => m.id)), used = new Set(UNIVERSES.flatMap((u) => u.mods));
  const list = UNIVERSES.map((u) => { const l = u.mods.filter((id) => has.has(id)).map((id) => mods.find((m) => m.id === id)); return { ...u, s: typeof u.s === 'function' ? u.s(has, l.length) : u.s, list: l }; }).filter((u) => u.list.length);
  const rest = mods.filter((m) => !used.has(m.id));
  if (rest.length) list.push({ id: 'autres', t: 'Autres', s: rest.map((m) => m.title).join(', '), list: rest });
  return list;
}
// A1 : la Culture générale se range en parties (thèmes du module culture) ; toucher une partie coche ses thèmes puis ouvre le module
const CULTURE_PARTS = [
  { id: 'histoire', e: '📜', t: 'Histoire', s: 'Les dates clés, de l’Antiquité à nos jours', decks: ['histoire'] },
  { id: 'geo', e: '🌍', t: 'Géographie', s: 'Pays, capitales, fleuves et montagnes', decks: ['geo'] },
  { id: 'sciences', e: '🔬', t: 'Sciences', s: 'Les découvertes et les lois qui expliquent le monde', decks: ['sciences'] },
  { id: 'lettres', e: '📚', t: 'Lettres et idées', s: 'Œuvres, littérature, musique, philosophie, peinture', decks: ['oeuvres', 'litterature', 'musique', 'philo', 'peinture'] },
];
const nParts = (u) => u.list.length + (u.id === 'culture' && u.list.some((m) => m.id === 'culture') ? CULTURE_PARTS.length - 1 : 0);
const seenIn = (modId, decks) => { try { const l = JSON.parse(localStorage.getItem(`lagom-know-${modId}-mirror`))?.introduced || []; return l.filter((id) => decks.some((d) => id.startsWith(d + '-'))).length; } catch (e) { return 0; } };
// un univers d'une seule partie ouvre directement son module (un niveau de moins)
// A1 : « Lagom te propose » : 2 ou 3 choix du moteur (suggest), seulement langues et savoirs, un par langue ou module
function learnPicks(profile) {
  if (!profile) return [];
  let list = [];
  try { const ck = loadCheckin() || {}; list = suggest({ profile, place: ck.place || 'maison', energy: ck.energy || 2, avail: 30, count: 14, mood: currentMood() }); } catch (e) { return []; }
  const seen = new Set(), out = [];
  for (const a of list) {
    if (!['langue', 'savoir'].includes(a.dom) || !a.action) continue;
    const k = a.action.kind + ':' + (a.action.code || a.action.id);
    if (seen.has(k)) continue; seen.add(k); out.push(a);
    if (out.length === 3) break;
  }
  return out;
}
function LearnPicks({ profile, go }) {
  const picks = useMemo(() => learnPicks(profile), []);
  if (picks.length < 2) return null;
  return (
    <section class="sh-lpicks">
      <h2 class="sh-h2">Lagom te propose</h2>
      <div class="sh-lpicks-row">{picks.map((a, i) => (
        <button class="paper sh-lpick" onClick={() => { track('start', { id: a.id, dom: a.dom, min: a.min, rank: i + 1, reason: a.why || null, where: 'learn' }); go(a.action); }}>
          <span class="sh-lpick-i" aria-hidden="true">{cardIcon(a)}</span>
          <span class="sh-lpick-b"><strong>{a.title}</strong><span>{a.why}{a.min ? ` · ${fmtDur(a.min)}` : ''}</span></span>
          <span class="sh-lpick-go" aria-hidden="true">→</span>
        </button>
      ))}</div>
    </section>
  );
}
function Learn({ know, setKnow, go, profile }) {
  const [sub, setSub] = useState(null);
  if (know) return <div class="sh-full"><KnowledgeApp id={know} onSwitch={() => setKnow(null)} switchLabel="← Apprendre" /></div>;
  const langs = langStatus(), mods = knowStatus();
  const metaOf = (id) => MODULES.find((m) => m.id === id) || {};
  if (sub === 'langs') return (
    <main class="page sh-page rise">
      <button class="link-btn" onClick={() => setSub(null)}>← Apprendre</button>
      <h1 class="sh-h1">Langues</h1>
      <p class="sh-lead">Mots dans l’ordre de fréquence, histoires, dialogues et une voix hors ligne. Chaque langue garde sa progression.</p>
      <div class="sh-grid" style="margin-top:22px">
        {[...langs].sort((a, b) => b.known - a.known).map((l) => (
          <button class="paper sh-tile" onClick={() => { track('open', { id: 'lang:' + l.code, dom: 'langue' }); openLanguage(l.code); }}>
            <Flag code={l.code} size={30} />
            <span class="sh-tile-t" lang={l.code}>{l.native}</span>
            <span class="sh-tile-s">{l.name[0].toUpperCase() + l.name.slice(1)}{l.code === 'en' ? ' · B2 → C1' : ''}</span>
            <span class="sh-tile-m num">{l.known ? `${l.known} mots${l.due ? ` · ${l.due} à revoir` : ''}` : 'Commencer'}</span>
          </button>
        ))}
      </div>
    </main>
  );
  const unis = universesOf(mods), uni = unis.find((u) => u.id === sub);
  const modTile = (m) => (
    <button class="paper sh-tile" onClick={() => { track('open', { id: 'know:' + m.id, dom: 'savoir' }); setKnow(m.id); }}>
      <span class="sh-tile-e" aria-hidden="true">{KNOW_ICON[m.id] || '💡'}</span>
      <span class="sh-tile-t">{m.title}</span>
      <span class="sh-tile-s">{metaOf(m.id).blurb}</span>
      <span class="sh-tile-m num">{m.seen ? `${m.seen} cartes vues${m.due ? ` · ${m.due} à revoir` : ''}` : 'Découvrir'}</span>
    </button>
  );
  if (uni) return (
    <main class="page sh-page rise">
      <button class="link-btn" onClick={() => setSub(null)}>← Apprendre</button>
      <h1 class="sh-h1">{uni.t}</h1>
      <p class="sh-lead">{uni.s}.</p>
      <div class="sh-grid" style="margin-top:22px">{uni.id === 'culture' ? uni.list.flatMap((m) => (m.id === 'culture' ? CULTURE_PARTS.map((p) => { const n = seenIn('culture', p.decks); return (
        <button class="paper sh-tile sh-tile-part" data-p={p.id} onClick={() => { saveDecks('culture', p.decks); track('open', { id: 'know:culture:' + p.id, dom: 'savoir' }); setKnow('culture'); }}>
          <span class="sh-tile-e" aria-hidden="true">{p.e}</span>
          <span class="sh-tile-t">{p.t}</span>
          <span class="sh-tile-s">{p.s}</span>
          <span class="sh-tile-m num">{n ? `${n} cartes vues` : 'Découvrir'}</span>
        </button>
      ); }) : [modTile(m)])) : uni.list.map(modTile)}</div>
    </main>
  );
  const started = langs.filter((l) => l.known), dueL = started.reduce((a, l) => a + l.due, 0);
  return (
    <main class="page sh-page rise">
      <h1 class="sh-h1">Apprendre</h1>
      <BedtimeEntry profile={profile} />
      <LearnPicks profile={profile} go={go} />
      <Recent items={recentItems(4).filter((r) => r.kind !== 'prog')} onOpen={openRecent(go)} />
      <h2 class="sh-h2" style="margin-top:26px">Univers</h2>
      <div class="sh-grid">
        <button class="paper sh-tile sh-tile-langs" onClick={() => setSub('langs')}>
          <span class="sh-flags">{langs.map((l) => <Flag code={l.code} size={20} />)}</span>
          <span class="sh-tile-t">Langues</span>
          <span class="sh-tile-s">Suédois, russe, français, italien, espagnol, chinois, anglais</span>
          <span class="sh-tile-m num">{started.length ? `${started.length} commencée${started.length > 1 ? 's' : ''}${dueL ? ` · ${dueL} mot${dueL > 1 ? 's' : ''} à revoir` : ''}` : '7 langues'}</span>
        </button>
        {unis.map((u) => { const seen = u.list.reduce((a, m) => a + (m.seen || 0), 0), due = u.list.reduce((a, m) => a + (m.due || 0), 0); return (
          <button class="paper sh-tile sh-tile-uni" data-u={u.id} onClick={() => { if (nParts(u) === 1) { track('open', { id: 'know:' + u.list[0].id, dom: 'savoir' }); setKnow(u.list[0].id); } else setSub(u.id); }}>
            <span class="sh-tile-e" aria-hidden="true">{u.e || '💡'}</span>
            <span class="sh-tile-t">{u.t}</span>
            <span class="sh-tile-s">{u.s}</span>
            <span class="sh-tile-m num">{seen ? `${seen} cartes vues${due ? ` · ${due} à revoir` : ''}` : `${nParts(u)} partie${nParts(u) > 1 ? 's' : ''}`}</span>
          </button>
        ); })}
      </div>
    </main>
  );
}

// ---------- Moi ----------
// moteur de propositions : la v2 apprend de ce que tu fais (night/MOTEUR-V2.md) ; en essai tant que la simulation ne la valide pas
function EngineBox({ profile, set }) {
  const v2 = engineOf(profile) !== 'v1';
  const u = v2 ? understood(profile) : null;
  const pk = v2 ? cravingPeaks().peaks : [];
  const mrt = ['v3', 'v4'].includes(engineOf(profile)) ? mrtSummary() : null;
  const rem = v2 ? peakReminder(profile) : null;
  return (
    <section class="paper sh-box sh-engine"><h2 class="sh-h2">Les propositions</h2>
      <Chips label="Moteur" options={[['v1', 'Classique'], ['v2', 'Qui apprend de toi'], ['v3', 'Qui apprend aussi tes habitudes (en essai)'], ['v4', 'Qui teste ce qui marche pour toi (en essai)']]} value={engineOf(profile)} onChange={set('engine')} />
      <p class="sh-note" style="margin:6px 0 0">{v2 ? 'Lagom apprend ce que tu fais, quand, et ce qui te fait du bien selon ton humeur. Tout reste sur cet appareil.' : 'Les propositions suivent ton profil et ce que tu fais souvent.'}</p>
      {u && <div class="sh-understood"><h3 class="sh-h3">Ce que Lagom a compris de toi</h3>
        {!u.top.length && !u.parts.length && !u.moods.length && !pk.length && !rem && <p class="sh-note">Pas encore assez de données : fais quelques activités et il apprendra.</p>}
        {u.top.length > 0 && <p>Ce que tu choisis le plus : {u.top.join(', ')}.</p>}
        {u.parts.length > 0 && <p>Tu es le plus actif {u.parts.join(' et ')}.</p>}
        {pk.length > 0 && <p>Tu ouvres Lagom surtout vers {pk.map((p) => `${p.h} h`).join(' et ')}.</p>}
        {u.moods.map((m) => <p>Quand tu es {m.mood} : {m.title.toLowerCase()} te fait du bien.</p>)}
        {mrt && <p class="sh-mrt">Ton expérience « court ou long ? » : {!mrt.enough ? `pas encore assez de données (${mrt.nA + mrt.nB} moment${mrt.nA + mrt.nB > 1 ? 's' : ''} mesuré${mrt.nA + mrt.nB > 1 ? 's' : ''}, il en faut au moins 5 de chaque).` : mrt.weight > 0 ? `tu te lances plus souvent quand c’est court (${mrt.nA + mrt.nB} moments mesurés) : Lagom en propose davantage.` : mrt.weight < 0 ? `tu te lances plus souvent quand c’est plus long (${mrt.nA + mrt.nB} moments mesurés) : Lagom en propose davantage.` : `pas de différence nette pour l’instant (${mrt.nA + mrt.nB} moments mesurés).`}</p>}
        {rem && <div class="sh-peakrem"><p>Un seul rappel par jour, juste avant ton moment d’envie : <strong class="num">{rem.remind}</strong>, avec « {rem.title.replace('Lagom : ', '')} » déjà prêt.</p>
          <button class="btn btn-ghost btn-small" onClick={() => exportIcs([rem], 'lagom-rappel')}>{IC.cal} Mettre ce rappel dans mon calendrier</button></div>}
      </div>}
    </section>
  );
}

function Me({ profile, setProfile }) {
  const [editing, setEditing] = useState(false);
  const set = (k) => (v) => { const p = { ...profile, [k]: v }; saveProfile(p); setProfile(p); };
  if (editing) return (
    <main class="page sh-page rise">
      <button class="link-btn" onClick={() => setEditing(false)}>← Moi</button>
      <h1 class="sh-h1">Mon profil</h1>
      <p class="sh-lead">Ce que tu changes ici modifie tout de suite les propositions.</p>
      <section class="paper sh-box">
        <label class="sh-field"><span>Prénom</span><input value={profile.name} onChange={(e) => set('name')(e.currentTarget.value)} /></label>
        <div class="sh-row2">
          <label class="sh-field"><span>Lever</span><input type="time" value={profile.wake} onChange={(e) => set('wake')(e.currentTarget.value)} /></label>
          <label class="sh-field"><span>Coucher</span><input type="time" value={profile.sleep} onChange={(e) => set('sleep')(e.currentTarget.value)} /></label>
        </div>
        <span class="sh-label">Pays</span><Chips label="Pays" options={COUNTRIES} value={profile.country} onChange={set('country')} />
        <p class="sh-note" style="margin:6px 0 0">Change seulement les numéros d’urgence, les règles de papiers et la monnaie. Le reste est le même pour tout le monde.</p>
          <label class="sh-field" style="margin-top:14px"><span>Ton anniversaire (facultatif)</span><input type="date" value={profile.birthday ? `2000-${profile.birthday}` : ''} onInput={(e) => set('birthday')(e.currentTarget.value ? e.currentTarget.value.slice(5) : undefined)} /></label>
          <p class="sh-note" style="margin:4px 0 0">Seulement le jour et le mois, pour un petit mot ce jour-là. Il reste sur ton appareil.</p>
      </section>
      <AccountBox />
      <BackupBox />
      <StatsBox />
      <section class="paper sh-box"><h2 class="sh-h2">Pour des défis à ta mesure</h2>
        <span class="sh-label">Âge</span><Chips label="Âge" options={AGES} value={profile.age} onChange={set('age')} />
        <span class="sh-label">Situation</span><Chips label="Situation" options={LIVES} value={profile.life} onChange={set('life')} />
        <span class="sh-label">Niveau des défis</span><Chips label="Niveau" options={VIBES} value={profile.vibe} onChange={set('vibe')} />
      </section>
      <section class="paper sh-box"><h2 class="sh-h2">Objectifs</h2><Chips label="Objectifs" multi options={GOALS} value={profile.goals} onChange={set('goals')} /></section>
      <section class="paper sh-box"><h2 class="sh-h2">Ce que tu aimes</h2><Chips label="Goûts" multi options={LIKES} value={profile.likes} onChange={set('likes')} /></section>
      <section class="paper sh-box"><h2 class="sh-h2">Matériel de sport</h2><Chips label="Matériel" multi options={MATERIAL} value={profile.material} onChange={set('material')} /></section>
      <section class="paper sh-box"><h2 class="sh-h2">Langues</h2><Chips label="Langues" multi options={langStatus().map((l) => [l.code, l.name[0].toUpperCase() + l.name.slice(1)])} value={profile.langs} onChange={set('langs')} /></section>
      <EngineBox profile={profile} set={set} />
      <section class="paper sh-box"><h2 class="sh-h2">Zones à ménager</h2><p class="sh-note" style="margin:-4px 0 10px">Reste sur cet appareil.</p><Chips label="Zones" multi options={ZONES} value={profile.zones} onChange={set('zones')} /></section>
    </main>
  );
  const st = dayStats(), sk = streak();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const per = days.map((d) => dayStats(d).minutes); const max = Math.max(30, ...per);
  const ev = loadEvents().filter((e) => Date.now() - e.t < 7 * 864e5);
  const dos = ev.filter((e) => e.type === 'do').length, skips = ev.filter((e) => e.type === 'skip').length;
  const top = Object.entries(ev.filter((e) => e.type === 'do').reduce((m, e) => ({ ...m, [e.dom]: (m[e.dom] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  return (
    <main class="page sh-page rise">
      <h1 class="sh-h1">Moi</h1>
      <section class="paper sh-box">
        <div class="sh-kpis num">
          <div><span>🔥</span><strong>{sk}</strong><em>jour{sk > 1 ? 's' : ''} de suite</em></div>
          <div><span>✅</span><strong>{dos}</strong><em>activités · 7 j</em></div>
          <div><span>⏱️</span><strong>{fmtDur(per.reduce((a, b) => a + b, 0))}</strong><em>au lieu de scroller</em></div>
          <div><span>🏆</span><strong>{ev.filter((e) => e.type === 'challenge-done').length}</strong><em>défis · 7 j</em></div>
        </div>
        {per.some((x) => x > 0) && <div class="sh-bars" aria-label="Minutes par jour sur 7 jours">{days.map((d, i) => <div class="sh-bar"><i style={`height:${Math.round((per[i] / max) * 100)}%`} /><span>{DAYS[parseDay(d).getDay()]}</span></div>)}</div>}
        {top.length > 0 && <p class="sh-note">Ce que tu fais le plus : {top.map(([d, n]) => `${DOM_FR[d] || d} (${n})`).join(', ')}.</p>}
      </section>
      <WeekCardBox />
      <CircleBox />
      <LeagueBox />
      <BundleBox />
      {learnt(profile).length > 0 && <section class="paper sh-box">
        <h2 class="sh-h2">Ce que Lagom a compris de toi</h2>
        {learnt(profile).map((l) => <p class="sh-mini" style="margin-top:8px">{l}</p>)}
      </section>}
      <button class="paper sh-row" onClick={() => setEditing(true)}>
        <span><strong>Mon profil</strong><em>{[profile.name, `${profile.wake}–${profile.sleep}`, `${profile.goals.length} objectif${profile.goals.length > 1 ? 's' : ''}`, profile.material.length ? profile.material.map((m) => MATERIAL.find((x) => x[0] === m)?.[1]).join(', ') : 'sans matériel'].join(' · ')}</em></span>{IC.right}
      </button>
      <IndexBox />
      <Footprint />
      <Labo />
      <MyData />
      <section class="paper sh-box">
        <h2 class="sh-h2">Calendrier et données</h2>
        <button class="btn btn-ghost btn-small" disabled={!loadTasks().length} onClick={() => exportIcs(loadTasks(), 'lagom-agenda')}>{IC.cal} Envoyer mes tâches au calendrier de l’iPad</button>
        <p class="sh-note" style="margin-top:12px">Ton agenda, ton profil et tes progrès restent sur cet appareil.{(statsConsent() || 'base') === 'no' ? ' Rien n’est envoyé ailleurs.' : ' Seules les statistiques anonymes choisies dans « Statistiques anonymes » partent.'}</p>
      </section>
    </main>
  );
}

// ---------- la coquille ----------
function AccountBox() {
  const [a, setA] = useState(account());
  const [msg, setMsg] = useState('');
  if (!accountReady()) return null;
  if (!a) return <section class="paper sh-box"><h2 class="sh-h2">Ton compte</h2>
    <p class="sh-note" style="margin:0 0 10px">Sauvegarde tes progrès et retrouve-les sur un autre appareil. Un code par email, pas de mot de passe.</p>
    <button class="chip" onClick={() => openSignup(true)}>Créer mon compte</button></section>;
  return <section class="paper sh-box"><h2 class="sh-h2">Ton compte</h2>
    <p class="sh-note" style="margin:0 0 10px">{a.email || a.phone}{(() => { const s = localStorage.getItem('lagom-account-saved'); return s ? ` · sauvegardé le ${new Date(s).toLocaleDateString('fr-FR')}` : ''; })()}</p>
    <div class="sh-chips"><button class="chip" onClick={async () => { setMsg('Sauvegarde…'); setMsg((await backup().catch(() => false)) ? 'Sauvegardé.' : 'Sauvegarde impossible, réessaie plus tard.'); }}>Sauvegarder maintenant</button>
    <button class="chip" onClick={() => { signOut(); setA(null); }}>Me déconnecter</button></div>
    {msg && <p class="sh-note" aria-live="polite" style="margin:8px 0 0">{msg}</p>}</section>;
}

function BackupBox() {
  const [msg, setMsg] = useState('');
  const [pending, setPending] = useState(null);
  const pick = (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    f.text().then((t) => { try { const b = parseBackup(t); setPending(b); setMsg(''); } catch (x) { setMsg(x.message); } });
  };
  return <section class="paper sh-box"><h2 class="sh-h2">Tes données</h2>
    <p class="sh-note" style="margin:0 0 10px">Un fichier avec tous tes progrès : langues, savoirs, profil, agenda. Garde-le pour changer d'appareil ou en cas de souci. Il reste chez toi.</p>
    <div class="sh-chips">
      <button class="chip" onClick={() => exportFile().then((n) => setMsg(`Fichier créé (${n} éléments).`)).catch(() => setMsg('Export impossible.'))}>Exporter mes progrès</button>
      <label class="chip" style="cursor:pointer">Importer une sauvegarde<input type="file" accept="application/json,.json" onChange={pick} style="display:none" /></label>
    </div>
    {pending && <div style="margin-top:10px"><p class="sh-note" style="margin:0 0 8px">Sauvegarde du {new Date(pending.created).toLocaleDateString('fr-FR')} ({pending.keys} éléments). Elle remplacera les progrès de cet appareil.</p>
      <div class="sh-chips"><button class="chip" onClick={() => { const n = restore(pending); setPending(null); setMsg(`${n} éléments restaurés. Lagom redémarre…`); setTimeout(() => location.reload(), 900); }}>Remplacer par cette sauvegarde</button>
      <button class="chip" onClick={() => setPending(null)}>Annuler</button></div></div>}
    {msg && <p class="sh-note" aria-live="polite" style="margin:8px 0 0">{msg}</p>}
  </section>;
}

function StatsBox() {
  const [v, setV] = useState(statsConsent() || 'base');
  const pick = (k) => { setStatsConsent(k); setV(k); };
  return <section class="paper sh-box"><h2 class="sh-h2">Statistiques anonymes</h2>
    <Chips label="Statistiques anonymes" options={[['yes', 'Le détail'], ['base', 'Le minimum'], ['no', 'Rien']]} value={v} onChange={pick} />
    <p class="sh-note" style="margin:6px 0 0">Le minimum : combien de fois tu ouvres Lagom, quels onglets, ce que tu finis. Le détail : en plus, comment tu apprends (temps de réponse, erreurs, ce qui te fait passer, tes réponses au profil) pour que Lagom te propose plus juste. Toujours avec un numéro au hasard : jamais ton nom, ce que tu tapes, ton corps ni ton argent. <a href="./confidentialite.html" target="_blank" rel="noopener">Tout le détail</a></p>
    <p class="sh-note" style="margin:4px 0 0">Ton numéro anonyme : {(() => { try { return (localStorage.getItem('lagom-device') || '—').slice(0, 8); } catch { return '—'; } })()}</p>
  </section>;
}

export function Shell() {
  const [profile, setProfile] = useState(loadProfile);
  const [tab, setTab0] = useState(() => { try { const t = sessionStorage.getItem('lagom-tab'); sessionStorage.removeItem('lagom-tab'); return t || 'now'; } catch (e) { return 'now'; } });
  const [know, setKnow] = useState(() => { try { const k = sessionStorage.getItem('lagom-open-know'); sessionStorage.removeItem('lagom-open-know'); return k; } catch (e) { return null; } });
  const [dayStart, setDayStart] = useState(null);
  const [bodyKey, setBodyKey] = useState(0);
  const setTab = (t) => { setTab0(t); if (t !== 'learn') setKnow(null); window.scrollTo(0, 0); };
  useEffect(() => { document.documentElement.lang = 'fr'; try { snapIndex(); } catch (e) {} }, []);
  if (!profile.done) return <Onboarding onDone={setProfile} />;
  const go = (a) => {
    if (a.kind === 'lang') return openLanguage(a.code, a.start);
    if (a.kind === 'know') { setKnow(a.id); setTab0('learn'); return; }
    if (a.kind === 'prog') { track('open', { id: 'prog:' + a.id, dom: 'corps' }); try { sessionStorage.setItem('lagom-open-prog', a.id); } catch (e) {} setBodyKey((k) => k + 1); setTab0('body'); return; }
    if (a.kind === 'tab') { if (a.tomorrow) setDayStart(addDays(today(), 1)); setTab0(a.tab); }
  };
  const item = (id, label, icon) => <button class="nav-item" aria-current={tab === id ? 'page' : undefined} onClick={() => { if (id === 'body' && tab === 'body') setBodyKey((k) => k + 1); setTab(id); }}>{icon}{label}</button>;
  return (
    <div class="shell">
      <nav class="rail" aria-label="Principal">
        <div class="wordmark">lagom</div>
        {item('now', 'Maintenant', IC.now)}
        {item('day', 'Journée', IC.day)}
        {item('learn', 'Apprendre', IC.learn)}
        {item('body', 'Corps', IC.body)}
        {item('me', 'Moi', IC.me)}
        <div class="rail-foot">Hors ligne<br />sur cet appareil</div>
      </nav>
      {tab === 'now' && <Now profile={profile} setProfile={setProfile} go={go} setTab={setTab} />}
      {tab === 'day' && <Day profile={profile} go={go} startDay={dayStart} key={dayStart || 'd'} />}
      {tab === 'learn' && <Learn know={know} setKnow={setKnow} go={go} profile={profile} />}
      {tab === 'body' && <div class="sh-full"><TrainingApp key={bodyKey} /></div>}
      {tab === 'me' && <Me profile={profile} setProfile={setProfile} />}
    </div>
  );
}

// from a language screen back to the shell
export function backToShell(tab = 'learn') {
  try { localStorage.setItem('lagom-view', 'shell'); sessionStorage.setItem('lagom-tab', tab); } catch (e) {}
  location.reload();
}

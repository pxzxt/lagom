// La nouvelle maison de Lagom : 5 onglets (Maintenant, Journée, Apprendre, Corps, Moi) et le premier lancement.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  loadProfile, saveProfile, loadTasks, saveTasks, loadPerso, savePerso, loadCheckin, saveCheckin, track, knownName,
  today, addDays, parseDay, ymd, toMin, fromMin, nowMin, longDate, fmtDur, DAYS, MONTHS, tasksOn, freeSlots, currentSlot, exportIcs,
  REPEATS, CATS, GOALS, MATERIAL, ZONES, LIKES, PLACES, ENERGY, langStatus, knowStatus, suggest, dayStats, streak, loadEvents, DOM_FR,
} from './life.js';
import { saveLang } from './lang.js';
import { Flag } from './screens.jsx';
import { KnowledgeApp, MODULES } from './knowledge.jsx';
import { TrainingApp } from './training.jsx';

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
      <p class="sh-timer num">{left ? `${mm}:${String(ss).padStart(2, '0')}` : 'C’est fait ?'}</p>
      <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={() => onEnd(true)}>J’ai fini</button><button class="btn btn-ghost btn-small" onClick={() => onEnd(false)}>Arrêter</button></div>
    </section>
  );
}

function Card({ a, onDo, onSkip }) {
  return (
    <article class="paper sh-card">
      <div class="sh-card-top"><span class={'sh-dom d-' + a.dom}>{DOM_FR[a.dom]}{a.screen ? '' : ' · sans écran'}</span><span class="sh-dur num">{fmtDur(a.min)}</span></div>
      <h3 class="sh-card-title">{a.title}</h3>
      <p class="sh-why">{a.why}</p>
      <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={() => onDo(a)}>Faire</button><button class="btn btn-ghost btn-small" onClick={() => onSkip(a)}>Passer</button></div>
    </article>
  );
}

function Now({ profile, go, setTab }) {
  const tasks = loadTasks();
  const slot = currentSlot(tasks, profile);
  const ck = loadCheckin();
  const [place, setPlace] = useState(ck?.place || 'maison');
  const [energy, setEnergy] = useState(ck?.energy || 2);
  const [avail, setAvail] = useState(() => (slot?.now ? Math.max(5, snapAvail(Math.min(slot.to - slot.from, 120))) : 30));
  const [skipped, setSkipped] = useState([]);
  const [active, setActive] = useActive();
  const list = useMemo(() => suggest({ profile, place, energy, avail, exclude: skipped }), [place, energy, avail, skipped.join()]);
  const shown = useRef(new Set());
  useEffect(() => { for (const a of list) if (!shown.current.has(a.id)) { shown.current.add(a.id); track('show', { id: a.id, dom: a.dom }); } }, [list]);
  const ctx = { place, energy };
  const doIt = (a) => { saveCheckin(ctx); track('do', { id: a.id, dom: a.dom, min: a.min, ...ctx }); if (a.action.kind === 'timer') setActive({ id: a.id, title: a.title, min: a.min, dom: a.dom, t: Date.now() }); else go(a.action); };
  const skip = (a) => { track('skip', { id: a.id, dom: a.dom, ...ctx }); setSkipped((s) => [...s, a.id]); };
  const next = tasksOn(tasks, today()).filter((t) => !t.time || toMin(t.time) + (t.dur || 30) > nowMin()).slice(0, 4);
  const st = dayStats(), sk = streak();
  return (
    <main class="page sh-page rise">
      <p class="sh-kicker">{longDate(today())}</p>
      <h1 class="sh-h1">{hello()}{profile.name ? `, ${profile.name}` : ''}.</h1>
      <p class="sh-lead">{slot?.now ? <>Tu es libre jusqu’à <strong class="num">{fromMin(slot.to)}</strong>. Voilà ce qui vaut le coup.</> : slot ? <>Prochain temps libre à <strong class="num">{fromMin(slot.from)}</strong>. Si tu as un moment quand même :</> : 'Ta journée est pleine. Si tu as un moment quand même :'}</p>
      <div class="sh-checkin">
        <div><span class="sh-label">Où es-tu ?</span><Chips label="Où es-tu" options={PLACES} value={place} onChange={(v) => { setPlace(v); saveCheckin({ place: v, energy }); }} /></div>
        <div><span class="sh-label">Ton énergie</span><Chips label="Énergie" options={ENERGY} value={energy} onChange={(v) => { setEnergy(v); saveCheckin({ place, energy: v }); }} /></div>
        <div><span class="sh-label">Temps devant toi</span><Chips label="Temps disponible" options={AVAIL} value={avail} onChange={setAvail} /></div>
      </div>
      {active && <Active a={active} onEnd={(ok) => { track(ok ? 'finish' : 'stop', { id: active.id, dom: active.dom }); setActive(null); }} />}
      <div class="sh-cards">{list.map((a) => <Card key={a.id} a={a} onDo={doIt} onSkip={skip} />)}</div>
      {!list.length && <p class="sh-note">Rien ne tient dans ce temps-là ici. Change le lieu ou le temps disponible.</p>}
      <div class="sh-two">
        <section class="paper sh-box">
          <div class="sh-box-head"><h2 class="sh-h2">Aujourd’hui</h2><button class="link-btn" onClick={() => setTab('day')}>Ma journée</button></div>
          {next.length ? next.map((t) => <p class="sh-mini"><span class="num">{t.time || '—'}</span>{t.title}</p>) : <p class="sh-note">Rien de prévu. <button class="link-btn" onClick={() => setTab('day')}>Ajouter une tâche</button></p>}
        </section>
        <section class="paper sh-box">
          <div class="sh-box-head"><h2 class="sh-h2">Au lieu de scroller</h2><button class="link-btn" onClick={() => setTab('me')}>Bilan</button></div>
          <p class="sh-big num">{st.done} <span>activité{st.done > 1 ? 's' : ''} · {fmtDur(st.minutes)}</span></p>
          <p class="sh-note">{sk ? `Série : ${sk} jour${sk > 1 ? 's' : ''} d’affilée.` : 'Fais une activité pour lancer ta série.'}</p>
        </section>
      </div>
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
        <h2 class="sh-h2">{isNew ? 'Nouvelle tâche' : 'Modifier'}</h2>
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
          <button class="btn btn-ghost btn-small" onClick={onClose}>Annuler</button>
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
      {t.action && !t.done?.[day] && <button class="btn btn-ghost btn-small" onClick={() => { track('do', { id: 'task:' + t.id, dom: t.cat, min: t.dur }); go(t.action); }}>Faire</button>}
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
function Learn({ know, setKnow }) {
  if (know) return <div class="sh-full"><KnowledgeApp id={know} onSwitch={() => setKnow(null)} switchLabel="← Apprendre" /></div>;
  const langs = langStatus(), mods = knowStatus();
  const metaOf = (id) => MODULES.find((m) => m.id === id) || {};
  return (
    <main class="page sh-page rise">
      <h1 class="sh-h1">Apprendre</h1>
      <p class="sh-lead">Tout ton savoir au même endroit. Chaque domaine garde ses progrès et sa mémoire de révision.</p>
      <h2 class="sh-h2" style="margin-top:26px">Langues</h2>
      <div class="sh-grid">
        {langs.map((l) => (
          <button class="paper sh-tile" onClick={() => { track('open', { id: 'lang:' + l.code, dom: 'langue' }); openLanguage(l.code); }}>
            <Flag code={l.code} size={30} />
            <span class="sh-tile-t" lang={l.code}>{l.native}</span>
            <span class="sh-tile-s">{l.name[0].toUpperCase() + l.name.slice(1)}{l.code === 'en' ? ' · B2 → C1' : ''}</span>
            <span class="sh-tile-m num">{l.known ? `${l.known} mots${l.due ? ` · ${l.due} à revoir` : ''}` : 'Commencer'}</span>
          </button>
        ))}
      </div>
      <h2 class="sh-h2" style="margin-top:30px">Savoirs et skills</h2>
      <div class="sh-grid">
        {mods.map((m) => (
          <button class="paper sh-tile" onClick={() => { track('open', { id: 'know:' + m.id, dom: 'savoir' }); setKnow(m.id); }}>
            <span class="know-badge" aria-hidden="true">{m.id === 'culture' ? '✦' : m.id === 'pensee' ? '?' : m.id === 'montagne' ? '▲' : '•'}</span>
            <span class="sh-tile-t">{m.title}</span>
            <span class="sh-tile-s">{metaOf(m.id).blurb}</span>
            <span class="sh-tile-m num">{m.seen ? `${m.seen} cartes vues${m.due ? ` · ${m.due} à revoir` : ''}` : 'Découvrir'}</span>
          </button>
        ))}
        <div class="sh-tile sh-soon"><span class="sh-tile-t">Networking et relations</span><span class="sh-tile-s">Bientôt</span></div>
        <div class="sh-tile sh-soon"><span class="sh-tile-t">Vie quotidienne</span><span class="sh-tile-s">Bientôt</span></div>
      </div>
    </main>
  );
}

// ---------- Moi ----------
function Me({ profile, setProfile }) {
  const set = (k) => (v) => { const p = { ...profile, [k]: v }; saveProfile(p); setProfile(p); };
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
        <h2 class="sh-h2">Bilan du jour</h2>
        <p class="sh-big num">{st.done} <span>activité{st.done > 1 ? 's' : ''} au lieu de scroller · {fmtDur(st.minutes)}</span></p>
        <p class="sh-note">{Object.entries(st.byDom).map(([d, n]) => `${DOM_FR[d] || d} : ${n}`).join(' · ') || 'Rien encore aujourd’hui.'}{sk ? ` · Série : ${sk} jour${sk > 1 ? 's' : ''}` : ''}</p>
        <div class="sh-bars" aria-label="Minutes par jour sur 7 jours">{days.map((d, i) => <div class="sh-bar"><i style={`height:${Math.round((per[i] / max) * 100)}%`} /><span>{DAYS[parseDay(d).getDay()]}</span></div>)}</div>
      </section>
      <section class="paper sh-box">
        <h2 class="sh-h2">Tes propositions sur 7 jours</h2>
        <p class="sh-note num">{dos} faite{dos > 1 ? "s" : ""} · {skips} passée{skips > 1 ? "s" : ""}{dos + skips ? ` · ${Math.round((dos / (dos + skips)) * 100)} % acceptées` : ''}</p>
        {top.length > 0 && <p class="sh-note">Ce que tu fais le plus : {top.map(([d, n]) => `${DOM_FR[d] || d} (${n})`).join(', ')}.</p>}
      </section>
      <section class="paper sh-box">
        <h2 class="sh-h2">Ton profil</h2>
        <label class="sh-field"><span>Prénom</span><input value={profile.name} onChange={(e) => set('name')(e.currentTarget.value)} /></label>
        <div class="sh-row2">
          <label class="sh-field"><span>Lever</span><input type="time" value={profile.wake} onChange={(e) => set('wake')(e.currentTarget.value)} /></label>
          <label class="sh-field"><span>Coucher</span><input type="time" value={profile.sleep} onChange={(e) => set('sleep')(e.currentTarget.value)} /></label>
        </div>
        <span class="sh-label">Objectifs</span><Chips label="Objectifs" multi options={GOALS} value={profile.goals} onChange={set('goals')} />
        <span class="sh-label">Goûts</span><Chips label="Goûts" multi options={LIKES} value={profile.likes} onChange={set('likes')} />
        <span class="sh-label">Matériel</span><Chips label="Matériel" multi options={MATERIAL} value={profile.material} onChange={set('material')} />
        <span class="sh-label">Langues</span><Chips label="Langues" multi options={langStatus().map((l) => [l.code, l.name])} value={profile.langs} onChange={set('langs')} />
        <span class="sh-label">Zones à ménager</span><Chips label="Zones" multi options={ZONES} value={profile.zones} onChange={set('zones')} />
      </section>
      <section class="paper sh-box">
        <h2 class="sh-h2">Calendrier et données</h2>
        <button class="btn btn-ghost btn-small" disabled={!loadTasks().length} onClick={() => exportIcs(loadTasks(), 'lagom-agenda')}>{IC.cal} Envoyer mes tâches au calendrier de l’iPad</button>
        <p class="sh-note" style="margin-top:12px">Tout reste sur cet appareil : ton agenda, ton profil, tes progrès et ces statistiques. Rien n’est envoyé ailleurs.</p>
      </section>
    </main>
  );
}

// ---------- la coquille ----------
export function Shell() {
  const [profile, setProfile] = useState(loadProfile);
  const [tab, setTab0] = useState(() => { try { const t = sessionStorage.getItem('lagom-tab'); sessionStorage.removeItem('lagom-tab'); return t || 'now'; } catch (e) { return 'now'; } });
  const [know, setKnow] = useState(() => { try { const k = sessionStorage.getItem('lagom-open-know'); sessionStorage.removeItem('lagom-open-know'); return k; } catch (e) { return null; } });
  const [dayStart, setDayStart] = useState(null);
  const [bodyKey, setBodyKey] = useState(0);
  const setTab = (t) => { setTab0(t); if (t !== 'learn') setKnow(null); window.scrollTo(0, 0); };
  useEffect(() => { document.documentElement.lang = 'fr'; }, []);
  if (!profile.done) return <Onboarding onDone={setProfile} />;
  const go = (a) => {
    if (a.kind === 'lang') return openLanguage(a.code, a.start);
    if (a.kind === 'know') { setKnow(a.id); setTab0('learn'); return; }
    if (a.kind === 'prog') { try { sessionStorage.setItem('lagom-open-prog', a.id); } catch (e) {} setBodyKey((k) => k + 1); setTab0('body'); return; }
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
      {tab === 'now' && <Now profile={profile} go={go} setTab={setTab} />}
      {tab === 'day' && <Day profile={profile} go={go} startDay={dayStart} key={dayStart || 'd'} />}
      {tab === 'learn' && <Learn know={know} setKnow={setKnow} />}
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

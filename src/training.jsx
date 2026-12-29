// Entraînement : a small training app inside Lagom — programmes, a workout player with rest timer,
// a log with double progression, an exercise library and the principles. French UI. Offline, stored on the device.
import { Icon as LineIcon, TRAIN_IC } from './icons.jsx';
import { ParcoursBox } from './parcours.jsx';
import { loadProfile } from './life.js';
import { Surprise } from './surprise.jsx';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { get, set } from 'idb-keyval';
import { EX, PROGRAMS, PRINCIPLES } from './training-data.js';
import { Icon } from './ui.jsx';
import { Demo, hasDemo } from './demo.jsx';
import { MuscleMap, Tile, MUSCLE_GROUPS, exercisesFor, BodyExplorer } from './musclemap.jsx';
import { factFor, factsFor, trainingFact } from './anecdotes.js';
import { lazy, Suspense } from 'preact/compat';
const Demo3D = lazy(() => import('./demo3d.jsx').then((m) => ({ default: m.Demo3D })));
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
const Move = ({ id }) => (!hasDemo(id) ? null : webgl ? <Suspense fallback={<Demo id={id} />}><Demo3D key={id} id={id} /></Suspense> : <Demo key={id} id={id} />);

const KEY = 'lagom-training';
const empty = () => ({ v: 1, log: [], next: {} });
async function load() {
  let s = null;
  try { s = await get(KEY); } catch (e) {}
  if (!s) try { s = JSON.parse(localStorage.getItem(KEY + '-mirror')); } catch (e) {}
  return { ...empty(), ...(s || {}) };
}
function save(s) {
  try { set(KEY, s); } catch (e) {}
  try { localStorage.setItem(KEY + '-mirror', JSON.stringify(s)); } catch (e) {}
}
const dayStr = (d = new Date()) => d.toISOString().slice(0, 10);
const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const kgText = (k) => (Math.round(k * 10) / 10).toString().replace('.', ',');
const secsText = (s) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${s} s`);
const target = (it) => (it.secs ? secsText(it.secs) : `${it.reps[0]}–${it.reps[1]} répétitions`);

// the last logged sets of an exercise, and what to aim for today (double progression)
function lastOf(s, exId) {
  for (let i = s.log.length - 1; i >= 0; i--) { const e = s.log[i].ex.find((x) => x.id === exId && x.sets.length); if (e) return e; }
  return null;
}
function suggest(s, it) {
  const ex = EX[it.ex];
  const last = lastOf(s, it.ex);
  if (!ex.load || !last || !last.sets.some((x) => x.kg)) return { kg: last && last.sets[0] ? last.sets[0].kg || 0 : 0, up: false, last };
  const kg = Math.max(...last.sets.map((x) => x.kg || 0));
  const top = it.reps ? it.reps[1] : 0;
  const done = last.sets.filter((x) => (x.kg || 0) >= kg);
  const up = top && done.length >= it.sets && done.every((x) => x.reps >= top);
  const step = kg >= 20 ? 2.5 : kg >= 6 ? 2 : 1;
  return { kg: up ? kg + step : kg, up, last };
}

let audio;
function beep() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach((t) => { const o = audio.createOscillator(); const g = audio.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.2); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.22); });
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}

function useCountdown(secs, onDone) {
  const [left, setLeft] = useState(secs);
  const end = useRef(Date.now() + secs * 1000);
  useEffect(() => {
    end.current = Date.now() + secs * 1000; setLeft(secs);
    const t = setInterval(() => { const l = Math.max(0, Math.ceil((end.current - Date.now()) / 1000)); setLeft(l); if (l <= 0) { clearInterval(t); beep(); onDone && onDone(); } }, 250);
    return () => clearInterval(t);
  }, [secs]);
  return [left, (d) => { end.current += d * 1000; setLeft((l) => Math.max(0, l + d)); }];
}

// ---------- small pieces ----------
const Btn = ({ children, onClick, ghost, style = '' }) => <button class={`btn ${ghost ? 'btn-ghost' : 'btn-primary'}`} style={style} onClick={onClick}>{children}</button>;
function Stepper({ value, onChange, step, label, unit }) {
  return (
    <div class="tr-step">
      <span class="tr-step-label">{label}</span>
      <div class="tr-step-row">
        <button class="tr-step-btn" aria-label={`moins ${step}`} onClick={() => onChange(Math.max(0, Math.round((value - step) * 10) / 10))}>−</button>
        <span class="tr-step-val num">{unit === 'kg' ? kgText(value) : value}<small> {unit}</small></span>
        <button class="tr-step-btn" aria-label={`plus ${step}`} onClick={() => onChange(Math.round((value + step) * 10) / 10)}>+</button>
      </div>
    </div>
  );
}

// « Le savais-tu ? » : a fact about the exercise or the muscles it works
export function Fact({ text, label = 'Le savais-tu ?' }) {
  if (!text) return null;
  return <aside class="tr-fact"><strong>{label}</strong> {text}</aside>;
}

function HowTo({ ex, open }) {
  const [o, setO] = useState(!!open);
  return (
    <div class="tr-how">
      <button class="link-btn" onClick={() => setO(!o)}>{o ? 'Masquer les consignes' : 'Comment faire'}</button>
      {o && <div class="rise">
        <ol class="know-steps" style="font-size:16px;max-width:none">{ex.how.map((h) => <li>{h}</li>)}</ol>
        {ex.cues.length > 0 && <ul class="tr-cues">{ex.cues.map((c) => <li>{c}</li>)}</ul>}
      </div>}
    </div>
  );
}

// ---------- the workout ----------
function Rest({ secs, next, nextId, onDone }) {
  const [left, add] = useCountdown(secs, () => {});
  const [fact] = useState(() => (nextId ? factFor(nextId, String(Date.now() >> 16)) : trainingFact(String(Date.now()))));
  return (
    <div class="stage know-stage tr-rest">
      <p class="know-kicker">Repos</p>
      <p class="tr-big num">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <div style="display:flex;gap:10px"><button class="btn btn-ghost" onClick={() => add(-15)}>−15 s</button><button class="btn btn-ghost" onClick={() => add(15)}>+15 s</button></div>
      {next && <p class="know-sub" style="margin-top:24px">Ensuite : <strong>{next}</strong></p>}
      <Fact text={fact} />
      <Btn onClick={onDone} style="margin-top:auto;width:100%;max-width:540px">{left > 0 ? 'Passer le repos' : 'C’est reparti'} {Icon.arrow}</Btn>
    </div>
  );
}
function Timed({ secs, onDone }) {
  const [run, setRun] = useState(false);
  return run ? <TimedRun secs={secs} onDone={onDone} /> : <Btn onClick={() => setRun(true)} style="width:100%;max-width:540px">Lancer {secsText(secs)} {Icon.arrow}</Btn>;
}
function TimedRun({ secs, onDone }) {
  const [left] = useCountdown(secs, () => {});
  return (
    <div style="width:100%;max-width:540px;display:flex;flex-direction:column;align-items:center;gap:14px">
      <p class="tr-big num" style="margin:0">{left}</p>
      <Btn onClick={onDone} style="width:100%">{left > 0 ? 'Terminer maintenant' : 'Série faite'} {Icon.arrow}</Btn>
    </div>
  );
}

function Workout({ s, prog, day, onEnd }) {
  // queue of exercise slots; each slot knows how many sets are done
  const [queue, setQueue] = useState(() => day.items.map((it, k) => ({ ...it, key: k, done: [] })));
  const [i, setI] = useState(0);
  const [resting, setResting] = useState(null);
  const [swap, setSwap] = useState(false);
  const started = useRef(Date.now());
  const slot = queue[i];
  const ex = slot ? EX[slot.ex] : null;
  const sug = useMemo(() => (slot ? suggest(s, slot) : null), [i, slot && slot.ex]);
  const [kg, setKg] = useState(0);
  const [reps, setReps] = useState(10);
  useEffect(() => { if (!slot) return; const d = slot.done[slot.done.length - 1]; setKg(d ? d.kg : sug.kg); setReps(d ? d.reps : slot.reps ? slot.reps[1] : 0); setSwap(false); }, [i, slot && slot.ex]);

  const finish = (q) => {
    const exs = q.filter((x) => x.done.length).map((x) => ({ id: x.ex, sets: x.done }));
    onEnd({ date: dayStr(), prog: prog.id, day: day.id, title: `${prog.title} · ${day.title}`, mins: Math.round((Date.now() - started.current) / 60000), ex: exs }, q);
  };
  const nextName = (q, k) => { const sl = q[k]; if (!sl) return null; return sl.done.length < sl.sets ? `${EX[sl.ex].name} · série ${sl.done.length + 1}` : q[k + 1] ? EX[q[k + 1].ex].name : null; };
  const logSet = (entry) => {
    const q = queue.map((x, k) => (k === i ? { ...x, done: [...x.done, entry] } : x));
    setQueue(q);
    const sl = q[i];
    const more = sl.done.length < sl.sets;
    const ni = more ? i : i + 1;
    if (!more && ni >= q.length) return finish(q);
    const rest = sl.rest || (sl.secs ? 20 : 60);
    setResting({ secs: rest, next: nextName(q, ni), nextId: q[ni]?.ex, then: () => { setI(ni); setResting(null); } });
  };
  const skip = () => { // the exercise comes back at the end (machine taken, not ready yet…)
    if (i === queue.length - 1) { const q = [...queue]; return finish(q); }
    const q = [...queue]; const [it] = q.splice(i, 1); q.push(it); setQueue(q);
  };
  const replace = (alt) => { setQueue(queue.map((x, k) => (k === i ? { ...x, ex: alt } : x))); setSwap(false); };

  if (resting) return <Rest secs={resting.secs} next={resting.next} nextId={resting.nextId} onDone={resting.then} />;
  if (!slot) return null;
  const setNo = slot.done.length + 1;
  return (
    <div class="tr-workout">
      <header class="sbar">
        <button class="icon-btn" aria-label="Arrêter la séance" onClick={() => finish(queue)}>{Icon.close}</button>
        <div class="track"><div style={{ width: `${Math.max(2, (queue.filter((x) => x.done.length >= x.sets).length / queue.length) * 100)}%` }} /></div>
        <span class="num" style="font-size:14px;color:var(--muted)">{i + 1} / {queue.length}</span>
        <button class="skip-btn" onClick={skip} title="Plus tard : l’exercice revient à la fin">Plus tard</button>
      </header>
      <div class="stage know-stage tr-stage">
        <p class="know-kicker" style="text-align:center">{ex.muscles}</p>
        <h1 class="know-big" style="text-align:center">{ex.name}</h1>
        <div class="tr-body">
          <div class="tr-left">
            <Move id={slot.ex} />
            <HowTo ex={ex} open={false} />
          </div>
          <div class="tr-right">
            <p class="tr-target">Série {setNo} sur {slot.sets} · {target(slot)}{ex.each ? ' par côté' : ''}</p>
            {ex.load && sug.last && <p class="tr-last">La dernière fois : {sug.last.sets.map((x) => `${x.kg ? kgText(x.kg) + ' kg × ' : ''}${x.reps || ''}`).join(' · ')}{sug.up && <strong> → tu peux monter à {kgText(sug.kg)} kg</strong>}</p>}
            {slot.secs ? (
              <div style="display:flex;justify-content:center;margin-top:18px"><Timed key={`${i}-${setNo}`} secs={slot.secs} onDone={() => logSet({ secs: slot.secs })} /></div>
            ) : <>
              <div class="tr-inputs">
                {ex.load && <Stepper label="Charge" unit="kg" value={kg} step={kg >= 20 ? 2.5 : 1} onChange={setKg} />}
                <Stepper label="Répétitions" unit="" value={reps} step={1} onChange={setReps} />
              </div>
              <Btn onClick={() => logSet(ex.load ? { kg, reps } : { reps })} style="margin-top:18px;width:100%">Série faite {Icon.arrow}</Btn>
            </>}
            {ex.alt.length > 0 && <div style="margin-top:14px;text-align:center">
              {!swap ? <button class="link-btn" onClick={() => setSwap(true)}>{ex.place === 'salle' ? 'Machine prise ? Remplacer' : 'Remplacer cet exercice'}</button>
                : <div class="tr-alts">{ex.alt.map((a) => <button class="choice" onClick={() => replace(a)}>{EX[a].name}</button>)}</div>}
            </div>}
            <Fact text={factFor(slot.ex, 'set')} />
            <MuscleMap id={slot.ex} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Done({ entry, onHome }) {
  const sets = entry.ex.reduce((a, e) => a + e.sets.length, 0);
  const tonnage = entry.ex.reduce((a, e) => a + e.sets.reduce((b, x) => b + (x.kg || 0) * (x.reps || 0), 0), 0);
  return (
    <div class="stage know-stage">
      <p class="know-kicker">Séance terminée</p>
      <h1 class="know-big">Bien joué.</h1>
      <div class="tr-stats" style="margin-top:18px">
        <div class="know-stat"><strong class="num">{sets}</strong><span>séries</span></div>
        <div class="know-stat"><strong class="num">{entry.mins}</strong><span>min</span></div>
        {tonnage > 0 && <div class="know-stat"><strong class="num">{Math.round(tonnage)}</strong><span>kg soulevés</span></div>}
      </div>
      <p class="know-sub" style="margin-top:18px">Tout est noté : la prochaine fois, l’app te proposera la bonne charge.</p>
      <Surprise dom="corps" mins={Math.max(1, entry.mins || 0)} />
      <Btn onClick={onHome} style="margin-top:auto;width:100%;max-width:540px">Retour {Icon.arrow}</Btn>
    </div>
  );
}

// ---------- browsing ----------
function Program({ s, prog, onStart, onBack }) {
  const nextId = s.next[prog.id];
  const nextDay = prog.days.find((d) => d.id === nextId) || prog.days[0];
  return (
    <main class="tr-page rise">
      <button class="link-btn" onClick={onBack}>← Tous les programmes</button>
      <h1 class="tr-h1">{prog.title}</h1>
      <p class="tr-meta">{prog.place}</p>
      <p class="tr-blurb">{prog.blurb}</p>
      {prog.note && <p class="tr-note">{prog.note}</p>}
      {prog.days.map((d) => (
        <section class={'paper tr-day' + (d === nextDay ? ' on' : '')}>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
            <h2 style="margin:0;font-size:20px">{d.title}{d === nextDay && prog.days.length > 1 && <span class="tr-badge">prochaine</span>}</h2>
            <Btn onClick={() => onStart(d)} style="padding:10px 18px">Commencer {Icon.arrow}</Btn>
          </div>
          <ul class="tr-list">{d.items.map((it) => <li><span>{EX[it.ex].name}</span><span class="num">{it.sets > 1 ? `${it.sets} × ` : ''}{it.secs ? secsText(it.secs) : `${it.reps[0]}–${it.reps[1]}`}</span></li>)}</ul>
        </section>
      ))}
    </main>
  );
}
function Library() {
  const [q, setQ] = useState(null);
  const [grp, setGrp] = useState(null);
  if (q) return <main class="tr-page rise"><button class="link-btn" onClick={() => setQ(null)}>← Retour</button><h1 class="tr-h1">{EX[q].name}</h1><p class="tr-meta">{EX[q].muscles} · {EX[q].place === 'both' ? 'salle ou maison' : EX[q].place}</p><Move id={q} /><MuscleMap id={q} /><HowTo ex={EX[q]} open />{factsFor(q).map((f) => <Fact text={f} />)}</main>;
  if (grp) {
    const list = exercisesFor(grp[2]);
    return (
      <div style="margin-top:14px">
        <button class="link-btn" onClick={() => setGrp(null)}>← Groupes musculaires</button>
        <div style="max-width:320px;margin-top:8px"><Tile view={grp[1]} prim={grp[2]} label={grp[0]} /></div>
        <h2 class="tr-h2" style="margin-top:16px">{grp[0]} · {list.length} exercices</h2>
        <div class="tr-grid">{list.map(([id, k]) => <button class="paper tr-ex" onClick={() => setQ(id)}><MuscleMap id={id} compact /><strong>{EX[id].name}</strong><span>{k === 2 ? 'Muscle principal' : 'En renfort'} · {EX[id].place === 'both' ? 'salle ou maison' : EX[id].place}</span></button>)}</div>
      </div>
    );
  }
  return (
    <div>
      <h2 class="tr-h2" style="margin-top:18px">Groupes musculaires</h2>
      <div class="mg-grid">{MUSCLE_GROUPS.map((g) => <button class="mg-card" onClick={() => setGrp(g)}><Tile view={g[1]} prim={g[2]} label="" /><span>{g[0]}</span></button>)}</div>
      <h2 class="tr-h2" style="margin-top:24px">Tous les exercices</h2>
      <div class="tr-grid">{Object.entries(EX).map(([id, e]) => <button class="paper tr-ex" onClick={() => setQ(id)}><MuscleMap id={id} compact /><strong>{e.name}</strong><span>{e.muscles}</span></button>)}</div>
    </div>
  );
}
function History({ s }) {
  if (!s.log.length) return <p class="tr-blurb" style="margin-top:18px">Aucune séance pour l’instant. Ta première séance apparaîtra ici.</p>;
  return <div style="margin-top:12px">{[...s.log].reverse().slice(0, 60).map((e) => <div class="paper tr-hist"><div><strong>{e.title}</strong><span>{fmtDate(e.date)} · {e.mins} min</span></div><span class="num">{e.ex.reduce((a, x) => a + x.sets.length, 0)} séries</span></div>)}</div>;
}

export function TrainingApp({ onSwitch }) {
  const [s, setRaw] = useState(null);
  const [tab, setTab] = useState('body');
  const [exq, setExq] = useState(null);
  const [prog, setProg] = useState(() => { try { const id = sessionStorage.getItem('lagom-open-prog'); sessionStorage.removeItem('lagom-open-prog'); return PROGRAMS.find((p) => p.id === id) || null; } catch (e) { return null; } });
  const [run, setRun] = useState(null);
  const [done, setDone] = useState(null);
  useEffect(() => { load().then(setRaw); }, []);
  if (!s) return <div style="min-height:100vh;background:var(--wall)" />;
  const update = (f) => setRaw((x) => { const v = f(x); save(v); return v; });
  if (done) return <div class="tr-shell tr-run"><Done entry={done} onHome={() => setDone(null)} /></div>;
  if (run) return <div class="tr-shell tr-run"><Workout key={run.day.id + run.n} s={s} prog={run.prog} day={run.day} onEnd={(entry) => {
    setRun(null);
    if (!entry.ex.length) return;
    const days = run.prog.days; const k = days.findIndex((d) => d.id === run.day.id);
    update((x) => ({ ...x, log: [...x.log, entry], next: { ...x.next, [run.prog.id]: days[(k + 1) % days.length].id } }));
    setDone(entry);
  }} /></div>;
  if (prog) return <div class="tr-shell"><Program s={s} prog={prog} onBack={() => setProg(null)} onStart={(day) => setRun({ prog, day, n: Date.now() })} /></div>;
  if (exq) return <div class="tr-shell"><main class="tr-page rise"><button class="link-btn" onClick={() => setExq(null)}>← Retour au corps</button><h1 class="tr-h1">{EX[exq].name}</h1><p class="tr-meta">{EX[exq].muscles} · {EX[exq].place === 'both' ? 'salle ou maison' : EX[exq].place}</p><Move id={exq} /><MuscleMap id={exq} /><HowTo ex={EX[exq]} open />{factsFor(exq).map((f) => <Fact text={f} />)}</main></div>;
  const week = s.log.filter((e) => (Date.now() - new Date(e.date + 'T12:00:00')) / 864e5 < 7).length;
  return (
    <div class="tr-shell">
      <main class="tr-page rise">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <h1 class="tr-h1" style="margin:0">Corps</h1>
          <span class="tr-mini-stat num">{week} séance{week > 1 ? 's' : ''} · 7 jours</span>
          {onSwitch && <button class="btn btn-ghost" style="padding:8px 14px;font-size:14px" onClick={onSwitch}>Changer de matière</button>}
        </div>
        <div class="tr-tabs" role="tablist">{[['body', 'Carte du corps'], ['prog', 'Programmes'], ['lib', 'Exercices'], ['hist', 'Historique'], ['why', 'Principes']].map(([k, t]) => <button role="tab" aria-selected={tab === k} class={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
        {tab === 'prog' && <div class="tr-grid" style="margin-top:14px">{PROGRAMS.map((p) => <button class={'paper tr-prog' + (p.id === 'epaule' ? ' sh' : '')} onClick={() => setProg(p)}><span class="tr-prog-e" aria-hidden="true"><LineIcon name={TRAIN_IC[p.id] || 'dumbbell'} size={30} /></span><span class="tr-prog-b"><strong>{p.title}</strong><span class="tr-meta">{p.place.split(' · ').slice(0, 2).join(' · ')}</span></span></button>)}</div>}
        {tab === 'body' && <ParcoursBox space="body" profile={loadProfile()} />}
        {tab === 'body' && <BodyExplorer onOpen={setExq} onProg={(id) => setProg(PROGRAMS.find((p) => p.id === id))} />}
        {tab === 'lib' && <Library />}
        {tab === 'hist' && <History s={s} />}
        {tab === 'why' && <div style="margin-top:14px">{PRINCIPLES.map(([t, d]) => <section class="paper tr-why"><h2>{t}</h2><p>{d}</p></section>)}<p class="tr-note">Ces conseils sont généraux. En cas de douleur, ou pour adapter ton programme à ton épaule, ton kiné reste la meilleure référence.</p><p class="tr-meta" style="font-size:12px">Illustrations des muscles : js-rich-body-highlighter, licence MIT.</p></div>}
      </main>
    </div>
  );
}

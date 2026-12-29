// Plans « Quand… alors je… » (tâche 1d) : intentions d'implémentation.
// Source : Gollwitzer, P. M. et Sheeran, P. (2006). Implementation intentions and goal achievement:
// A meta-analysis of effects and processes. Advances in Experimental Social Psychology, 38, 69–119.
// (méta-analyse de 94 tests : formuler « quand X, alors je Y » aide nettement à passer à l'acte.)
// Référence vérifiée le 29/12/2026 sur la page des publications de l'université de Constance (socmot.uni-konstanz.de).
// Le plan devient une tâche de Journée (clé `lagom-tasks`, champ `plan`), exportable au calendrier ;
// le lendemain, Maintenant demande « C'était prévu : tu l'as fait ? » (événement `transfer`).
// Le texte libre reste dans la tâche, sur l'appareil ; il n'entre jamais dans un événement.
import { useState } from 'preact/hooks';
import { loadTasks, saveTasks, freeSlots, today, addDays, fromMin, toMin, exportIcs, track } from './life.js';

// situations : se lisent après « Quand » ; `at` = heure proposée si on ne choisit pas un temps libre
export const SITUATIONS = [
  ['je finis mon café du matin', 'wake+60'], ['j’arrive au bureau', '09:00'], ['je fais ma pause de midi', '12:30'],
  ['je rentre chez moi', '18:30'], ['je sors de table le soir', '20:30'], ['je monte dans les transports', '08:00'], ['j’ai envie de scroller', null],
];
const CAT = { corps: 'sport', forme: 'sport', vie: 'perso', perso: 'perso', social: 'social', langue: 'apprendre', langues: 'apprendre', savoir: 'apprendre', culture: 'apprendre' };
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const DAY_FR = (d) => (d === today() ? 'Aujourd’hui' : 'Demain');

// moments : les prochains temps libres d'aujourd'hui puis de demain (au moins 15 min)
export function planMoments(profile, tasks = loadTasks()) {
  const out = [];
  for (const d of [today(), addDays(today(), 1)]) for (const [a] of freeSlots(tasks, d, profile, 15).slice(0, d === today() ? 3 : 2)) out.push({ date: d, time: fromMin(a) });
  return out.slice(0, 5);
}
const situationTime = (at, profile) => (at === 'wake+60' ? fromMin(Math.min(toMin(profile.wake || '07:00') + 60, 23 * 60)) : at);

export function PlanSheet({ item, profile, onClose }) {
  const moments = planMoments(profile);
  const [when, setWhen] = useState(SITUATIONS[0][0]);
  const [whenFree, setWhenFree] = useState('');
  const [mom, setMom] = useState(moments.length ? 0 : -1);
  const [act, setAct] = useState(0);
  const [actFree, setActFree] = useState('');
  const [saved, setSaved] = useState(null);
  const acts = [`je fais « ${item.title} »`, `je commence juste 2 minutes de « ${item.title} »`];
  const w = whenFree.trim() || when;
  const a = actFree.trim() ? lower(actFree.trim().replace(/^alors\s+/i, '').replace(/^je\s+/i, 'je ')) : acts[act];
  const action = /^je /i.test(a) || /^j’/.test(a) ? a : `je ${a}`;
  // heure : le temps libre choisi, sinon l'heure de la situation (aujourd'hui si elle n'est pas passée, sinon demain)
  const slot = () => {
    if (mom >= 0 && moments[mom]) return moments[mom];
    const sit = SITUATIONS.find((s) => s[0] === when);
    const t = situationTime(sit?.[1], profile) || moments[0]?.time || '18:00';
    const now = new Date(); const passed = toMin(t) <= now.getHours() * 60 + now.getMinutes();
    return { date: passed ? addDays(today(), 1) : today(), time: t };
  };
  const save = () => {
    const s = slot();
    const t = { id: uid(), title: action.replace(/^je fais « (.*) »$/, '$1').replace(/^je /, '').replace(/^./, (c) => c.toUpperCase()), date: s.date, time: s.time, dur: item.min || 15, repeat: 'none', cat: CAT[item.dom] || 'perso', done: {}, plan: { when: w, then: action, of: item.id, dom: item.dom || null } };
    if (item.action && !actFree.trim()) t.action = item.action;
    saveTasks([...loadTasks(), t]); // relu juste avant d'écrire : rien n'est écrasé
    track('plan', { id: item.id, dom: item.dom, min: item.min, out: { choice: 'plan', situation: whenFree.trim() ? 'libre' : SITUATIONS.findIndex((x) => x[0] === when), moment: mom >= 0 ? 'temps-libre' : 'situation' } });
    setSaved(t);
  };
  return (
    <div class="sh-sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section class="sh-sheet rise pl-sheet" role="dialog" aria-label="Je le planifie">
        {!saved ? <>
          <div class="sh-sheet-head"><button class="link-btn" onClick={onClose}>Annuler</button><h2 class="sh-h2">Je le planifie</h2><button class="btn btn-primary btn-small pl-save" onClick={save}>OK</button></div>
          <p class="sh-note pl-intro">Décider à l’avance « quand » et « quoi » aide vraiment à passer à l’acte : c’est l’un des effets les mieux étudiés en psychologie.</p>
          <span class="sh-label">Quand…</span>
          <div class="sh-chips pl-when">{SITUATIONS.map(([s]) => <button class={`chip${!whenFree.trim() && when === s ? ' on' : ''}`} aria-pressed={!whenFree.trim() && when === s} onClick={() => { setWhen(s); setWhenFree(''); }}>{s}</button>)}</div>
          <label class="sh-field pl-field"><span>Ou ta situation, avec tes mots</span><input class="pl-when-free" placeholder="je pose mon sac en rentrant" value={whenFree} onInput={(e) => setWhenFree(e.currentTarget.value)} maxLength={80} /></label>
          {moments.length > 0 && <>
            <span class="sh-label">À quel moment ?</span>
            <div class="sh-chips pl-mom">
              {moments.map((m, i) => <button class={`chip${mom === i ? ' on' : ''}`} aria-pressed={mom === i} onClick={() => setMom(i)}>{DAY_FR(m.date)} {m.time}</button>)}
              <button class={`chip${mom === -1 ? ' on' : ''}`} aria-pressed={mom === -1} onClick={() => setMom(-1)}>À l’heure de la situation</button>
            </div>
          </>}
          <span class="sh-label">… alors</span>
          <div class="sh-chips pl-act">{acts.map((x, i) => <button class={`chip${!actFree.trim() && act === i ? ' on' : ''}`} aria-pressed={!actFree.trim() && act === i} onClick={() => { setAct(i); setActFree(''); }}>{x}</button>)}</div>
          <label class="sh-field pl-field"><span>Ou ce que tu feras, avec tes mots</span><input class="pl-act-free" placeholder="je mets mes baskets" value={actFree} onInput={(e) => setActFree(e.currentTarget.value)} maxLength={100} /></label>
          <p class="pl-sentence">« Quand {w}, alors {action}. »</p>
          <p class="sh-note">{(() => { const s = slot(); return `Dans Journée : ${DAY_FR(s.date).toLowerCase()} à ${s.time}.`; })()}</p>
        </> : <>
          <div class="sh-sheet-head"><span /><h2 class="sh-h2">C’est prévu</h2><button class="btn btn-primary btn-small pl-ok" onClick={onClose}>OK</button></div>
          <p class="pl-sentence">« Quand {saved.plan.when}, alors {saved.plan.then}. »</p>
          <p class="sh-note">Ajouté à Journée, {DAY_FR(saved.date).toLowerCase()} à {saved.time}. Demain, je te demanderai si tu l’as fait.</p>
          <button class="btn btn-ghost btn-small pl-ics" style="margin-top:14px" onClick={() => exportIcs([saved], 'lagom-plan')}>Ajouter à mon calendrier</button>
        </>}
      </section>
    </div>
  );
}

// le bouton, à poser sur une proposition ou un défi
export function PlanButton({ item, profile }) {
  const [open, setOpen] = useState(false);
  return <>
    <button class="link-btn pl-btn" onClick={() => setOpen(true)}>Je le planifie</button>
    {open && <PlanSheet item={item} profile={profile} onClose={() => setOpen(false)} />}
  </>;
}

// les plans d'avant (jusqu'à 3 jours) pas encore vérifiés
export function pendingPlans(tasks = loadTasks()) {
  const t0 = today(), min = addDays(t0, -3);
  return tasks.filter((t) => t.plan && !t.plan.asked && t.date < t0 && t.date >= min);
}

// sur Maintenant : « C'était prévu : tu l'as fait ? »
export function PlanCheck() {
  const [, bump] = useState(0);
  const p = pendingPlans()[0];
  if (!p) return null;
  const answer = (done) => {
    const tasks = loadTasks();
    saveTasks(tasks.map((x) => (x.id === p.id ? { ...x, plan: { ...x.plan, asked: true, did: done }, done: done ? { ...(x.done || {}), [x.date]: true } : x.done } : x)));
    track('transfer', { id: p.plan.of, dom: p.plan.dom, out: { done, planned: true } });
    bump((x) => x + 1);
  };
  return (
    <section class="paper sh-box pl-check">
      <p class="sh-kicker">C’était prévu</p>
      <h2 class="sh-h2">Tu l’as fait ?</h2>
      <p class="sh-note" style="margin-top:6px">« Quand {p.plan.when}, alors {p.plan.then}. »</p>
      <div class="sh-actions" style="margin-top:12px"><button class="btn btn-primary btn-small pl-yes" onClick={() => answer(true)}>Oui</button><button class="btn btn-ghost btn-small pl-no" onClick={() => answer(false)}>Pas cette fois</button></div>
    </section>
  );
}

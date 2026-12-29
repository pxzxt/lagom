// Tâche 5c : plaisir couplé (temptation bundling). On réserve un plaisir à une bonne habitude :
// « mon podcast seulement pendant la marche ». Lagom tient le minuteur : le plaisir est « ouvert » pendant l'activité.
// Source : Milkman, Minson et Volpp, « Holding the Hunger Games Hostage at the Gym », Management Science 2014 :
// des livres audio accessibles seulement à la salle ont augmenté la fréquentation de la salle.
// Tout reste sur l'appareil (`lagom-bundles`) ; le plaisir est un texte libre : il n'entre jamais dans un événement.
import { useState, useEffect } from 'preact/hooks';
import { makeEvent, loadFineEvents } from './life.js';

const KEY = 'lagom-bundles';
const MAX = 3;
export const ACTS = [['marche', 'Marcher'], ['velo', 'Vélo d’appartement'], ['menage', 'Ménage'], ['repassage', 'Repassage ou linge'], ['seance', 'Séance de sport'], ['cuisine', 'Cuisiner']];
const IDEAS = ['Les histoires audio de ta langue', 'Ta série de la semaine', 'Ton podcast préféré', 'Ta playlist du moment'];
const MINS = [15, 20, 30, 45];
const actName = (id) => (ACTS.find((a) => a[0] === id) || [id, id])[1];

export const readBundles = () => { try { const v = JSON.parse(localStorage.getItem(KEY)) || {}; return { list: Array.isArray(v.list) ? v.list : [], active: v.active || null }; } catch { return { list: [], active: null }; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

function logBundle(b, out) {
  try {
    const ev = loadFineEvents();
    ev.push(makeEvent('bundle', { id: 'bundle:' + b.act, dom: 'bundle', kind: 'result', out }));
    localStorage.setItem('lagom-events-fine', JSON.stringify(ev.slice(-4000)));
  } catch {}
}

export function startBundle(id, now = Date.now()) {
  const st = readBundles(); const b = st.list.find((x) => x.id === id); if (!b) return;
  st.active = { id, start: now, min: b.min }; save(st);
}
export function endBundle(now = Date.now()) {
  const st = readBundles(); const a = st.active; if (!a) return null;
  const b = st.list.find((x) => x.id === a.id);
  const min = Math.min(a.min, Math.round((now - a.start) / 60000));
  if (b) { b.times = (b.times || 0) + 1; logBundle(b, { done: min >= a.min, min }); }
  st.active = null; save(st); return { b, min };
}

const left = (a, now) => Math.max(0, a.start + a.min * 60000 - now);
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// minuteur en cours ou bouton de départ : sur Maintenant
export function BundleNow() {
  const [st, setSt] = useState(readBundles);
  const [now, setNow] = useState(Date.now());
  const [ended, setEnded] = useState(null);
  useEffect(() => { if (!st.active) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [st.active]);
  const refresh = () => setSt(readBundles());
  if (ended) return (
    <div class="paper sh-rhythm bd-now" role="status">
      <p class="sh-rh-k">Plaisir couplé</p>
      <h2 class="sh-rh-t">{ended.min >= (ended.b?.min || 0) ? 'Bien joué. Plaisir refermé jusqu’à la prochaine fois.' : 'Plaisir refermé. Même un bout compte.'}</h2>
      <p class="sh-rh-s">{ended.min} min de {actName(ended.b?.act).toLowerCase()}.</p>
      <div class="sh-rh-b"><button class="btn btn-ghost btn-small" onClick={() => setEnded(null)}>Fermer</button></div>
    </div>
  );
  if (st.active) {
    const b = st.list.find((x) => x.id === st.active.id);
    const ms = left(st.active, now);
    return (
      <div class="paper sh-rhythm bd-now bd-on" role="timer" aria-live="off">
        <p class="sh-rh-k">Plaisir ouvert · {actName(b?.act)}</p>
        <h2 class="sh-rh-t">{b?.treat}</h2>
        <p class="bd-clock num">{ms > 0 ? mmss(ms) : 'Temps écoulé'}</p>
        <p class="sh-rh-s">{ms > 0 ? 'Profite : il se referme quand l’activité s’arrête.' : 'Tu as tenu jusqu’au bout.'}</p>
        <div class="sh-rh-b"><button class="btn btn-primary btn-small" onClick={() => { setEnded(endBundle()); refresh(); }}>{ms > 0 ? 'J’ai fini' : 'Refermer'}</button></div>
      </div>
    );
  }
  if (!st.list.length) return null;
  return (
    <div class="bd-starts">
      {st.list.map((b) => <button class="sh-ck-sum bd-start" data-b={b.id} onClick={() => { startBundle(b.id); refresh(); setNow(Date.now()); }}><span>{actName(b.act)} + {b.treat} · {b.min} min</span><em>Commencer</em></button>)}
    </div>
  );
}

// création et liste : dans Moi
export function BundleBox() {
  const [st, setSt] = useState(readBundles);
  const [act, setAct] = useState('marche');
  const [treat, setTreat] = useState('');
  const [min, setMin] = useState(20);
  const add = () => {
    const t = treat.trim(); if (!t) return;
    const v = readBundles(); v.list = [...v.list, { id: Date.now().toString(36), act, treat: t.slice(0, 80), min, times: 0 }].slice(-MAX); save(v); setSt(v); setTreat('');
  };
  const del = (id) => { const v = readBundles(); v.list = v.list.filter((x) => x.id !== id); if (v.active?.id === id) v.active = null; save(v); setSt(v); };
  return (
    <section class="paper sh-box bd-box">
      <h2 class="sh-h2">Plaisir couplé</h2>
      <p class="sh-note" style="margin:-4px 0 12px">Réserve un plaisir à une bonne habitude : tu ne te l’offres que pendant l’activité. Coupler les deux aide à s’y tenir (Milkman et ses collègues, 2014). Reste sur ton appareil.</p>
      {st.list.map((b) => <p class="bd-item"><span><strong>{b.treat}</strong> seulement pendant : {actName(b.act).toLowerCase()} ({b.min} min){b.times ? ` · ${b.times} fois` : ''}</span><button class="link-btn" onClick={() => del(b.id)} aria-label={`Supprimer ${b.treat}`}>Supprimer</button></p>)}
      {st.list.length < MAX && <>
        <label class="sh-field"><span>Ton plaisir</span><input class="bd-treat" value={treat} placeholder="Ton podcast préféré" maxLength={80} onInput={(e) => setTreat(e.currentTarget.value)} /></label>
        <div class="sh-chips bd-ideas">{IDEAS.map((x) => <button class="chip" onClick={() => setTreat(x)}>{x}</button>)}</div>
        <span class="sh-label">Seulement pendant</span>
        <div class="sh-chips bd-ideas">{ACTS.map(([id, n]) => <button class="chip" aria-pressed={act === id} onClick={() => setAct(id)}>{n}</button>)}</div>
        <span class="sh-label">Durée</span>
        <div class="sh-chips bd-ideas">{MINS.map((m) => <button class="chip" aria-pressed={min === m} onClick={() => setMin(m)}>{m} min</button>)}</div>
        <button class="btn btn-primary btn-small bd-add" style="margin-top:12px" disabled={!treat.trim()} onClick={add}>Coupler</button>
      </>}
    </section>
  );
}

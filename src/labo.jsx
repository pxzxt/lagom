// Le Labo Lagom, dans Moi (tâche 1e). Logique et mesures : src/labo.js.
import { useState } from 'preact/hooks';
import { EXPS, readLabo, writeLabo, newRun, condAt, weekOf, verdict } from './labo.js';
import { track, allEvents } from './life.js';

const label = (exp, c) => (c === exp.a ? exp.la : exp.lb);
const fmt = (exp, v) => (v == null ? '–' : exp.metric === 'answers' ? `${v} %` : String(v).replace('.', ','));
const nWord = (exp, n) => (exp.metric === 'done' ? `${n} jour${n > 1 ? 's' : ''}` : exp.metric === 'answers' ? `${n} réponse${n > 1 ? 's' : ''}` : `${n} ressenti${n > 1 ? 's' : ''}`);

function Exp({ exp, run, onStart, onStop }) {
  if (!run) return (
    <div class="lb-exp" data-exp={exp.id}>
      <h3 class="lb-t">{exp.title}</h3>
      <p class="sh-note">{exp.how}</p>
      <button class="btn btn-ghost btn-small lb-start" onClick={onStart}>Lancer pour 2 semaines</button>
    </div>
  );
  const now = Date.now();
  const v = verdict(exp, run, allEvents(), now);
  const c = condAt(run, now), w = weekOf(run, now);
  const rows = run.order.map((k) => ({ k, ...v.m[k] }));
  return (
    <div class="lb-exp on" data-exp={exp.id} data-state={v.state}>
      <h3 class="lb-t">{exp.title}</h3>
      {v.state === 'running' && <p class="lb-now"><strong>Semaine {w + 1} sur 2 :</strong> {label(exp, c)}.</p>}
      <table class="lb-tab">
        <thead><tr><th>Semaine</th><th>Résultat</th><th>Échantillon</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr><td>{i + 1}. {label(exp, r.k)}</td><td class="num">{fmt(exp, r.value)}</td><td class="num">{nWord(exp, r.n)}</td></tr>)}</tbody>
      </table>
      <p class="sh-note lb-unit">Résultat en {exp.unit}.</p>
      <p class="lb-verdict">
        {v.state === 'running' && 'En cours. Le verdict arrive à la fin des deux semaines.'}
        {v.state === 'few' && `Pas assez de données pour conclure (il faut au moins ${nWord(exp, exp.min)} par semaine). Tu peux relancer quand tu veux.`}
        {v.state === 'same' && 'Pas de différence nette entre les deux : pour toi, les deux se valent (ou l’écart est trop petit pour être sûr).'}
        {v.state === 'win' && <>Pour toi, <strong>{label(exp, v.winner)}</strong> marche mieux : {fmt(exp, v.m[v.winner].value)} contre {fmt(exp, v.m[run.order.find((k) => k !== v.winner)].value)}.{exp.doms ? ' Lagom en tient compte dans ses propositions.' : ''} Sur un si petit échantillon, ça reste une piste, pas une certitude.</>}
      </p>
      <button class="link-btn lb-stop" onClick={onStop}>{v.state === 'running' ? 'Arrêter l’expérience' : 'Effacer et recommencer plus tard'}</button>
    </div>
  );
}

export function Labo() {
  const [labo, setLabo] = useState(readLabo);
  const save = (l) => { writeLabo(l); setLabo(l); };
  // un résultat net règle le moment préféré pour le moteur (une seule fois)
  const now = Date.now();
  for (const exp of EXPS) {
    const run = labo[exp.id];
    if (run && !run.seen) {
      const v = verdict(exp, run, allEvents(), now);
      if (v.state !== 'running') {
        const nl = { ...labo, [exp.id]: { ...run, seen: true, ...(v.state === 'win' && exp.doms ? { pref: v.winner } : {}) } };
        writeLabo(nl); labo[exp.id] = nl[exp.id];
        track('labo', { id: exp.id, out: { choice: 'result', state: v.state, winner: v.winner || null } });
      }
    }
  }
  return (
    <section class="paper sh-box lb">
      <p class="sh-kicker">Labo</p>
      <h2 class="sh-h2">Des expériences sur toi</h2>
      <p class="sh-note" style="margin:4px 0 6px">Deux semaines, deux façons de faire, une semaine chacune dans un ordre tiré au hasard. Lagom mesure, tu regardes. Tout reste sur cet appareil.</p>
      {EXPS.map((exp) => <Exp exp={exp} run={labo[exp.id]}
        onStart={() => { save({ ...labo, [exp.id]: newRun(exp) }); track('labo', { id: exp.id, out: { choice: 'start' } }); }}
        onStop={() => { const l = { ...labo }; delete l[exp.id]; save(l); track('labo', { id: exp.id, out: { choice: 'stop' } }); }} />)}
    </section>
  );
}

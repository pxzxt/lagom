// Parcours avec destination (tâche 19) : affichés dans Apprendre et dans Corps.
import { useState } from 'preact/hooks';
import { Icon } from './icons.jsx';
import { inSpace, progressOf, relevant, loadParcours, follow, unfollow, MAX_ACTIVE } from './parcours.js';

function One({ p, active, onFollow, onStop, full }) {
  const pr = progressOf(p);
  const on = active.includes(p.id);
  return (
    <article class={'paper pc-card' + (on ? ' on' : '')} data-pc={p.id}>
      <div class="pc-head">
        <span class="pc-i" aria-hidden="true"><Icon name={p.icon} size={28} /></span>
        <div class="pc-b">
          <h3 class="pc-t">{p.t}</h3>
          <p class="pc-s">{p.s}</p>
        </div>
        {on && <span class="pc-tag">Suivi</span>}
      </div>
      <div class="pc-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pr.pct} aria-label={`Avancement : ${pr.pct} %`}>
        <span style={{ width: `${Math.max(pr.pct, 2)}%` }} />
        <i class="pc-flag" aria-hidden="true" />
      </div>
      <p class="pc-meta num">{pr.done ? 'Ligne d’arrivée franchie. Bravo !' : <>{pr.pct} % · Prochaine étape : <strong>{pr.next.t}</strong> ({Math.min(Math.floor(pr.next.v), pr.next.n)}/{pr.next.n})</>}</p>
      <p class="pc-finish">Arrivée : {p.finish}.</p>
      {on && <ol class="pc-steps">{pr.steps.map((s) => <li class={s.done ? 'ok' : ''}>{s.done ? '✓ ' : ''}{s.t}</li>)}</ol>}
      {p.note && <p class="pc-note">{p.note}</p>}
      {full === p.id && <p class="pc-full" role="status">Tu suis déjà {MAX_ACTIVE} parcours. Arrête-en un pour suivre celui-ci : deux à la fois, c’est ce qui avance le mieux.</p>}
      <div class="pc-act">
        {on ? <button class="btn btn-ghost pc-stop" onClick={() => onStop(p.id)}>Arrêter ce parcours</button>
          : <button class="btn pc-go" onClick={() => onFollow(p.id)}>Suivre ce parcours</button>}
      </div>
    </article>
  );
}

export function ParcoursBox({ space, profile }) {
  const [active, setActive] = useState(() => loadParcours().active);
  const [more, setMore] = useState(false);
  const [full, setFull] = useState(null);
  const all = inSpace(space);
  const first = all.filter((p) => relevant(p, profile || {}));
  const rest = all.filter((p) => !first.includes(p));
  const shown = more ? [...first, ...rest] : first;
  const onFollow = (id) => { const r = follow(id); setActive(r.active); setFull(r.ok ? null : id); };
  const onStop = (id) => { setActive(unfollow(id)); setFull(null); };
  return (
    <section class="pc-box">
      <h2 class="sh-h2">Parcours</h2>
      <p class="pc-lead">Une destination, une barre qui avance. Choisis-en au plus {MAX_ACTIVE} : Lagom te proposera plus souvent ce qui t’en rapproche.</p>
      {shown.length > 0 && <div class="pc-list">{shown.map((p) => <One p={p} active={active} onFollow={onFollow} onStop={onStop} full={full} />)}</div>}
      {!more && rest.length > 0 && <button class="link-btn pc-more" onClick={() => setMore(true)}>{first.length ? `Voir les autres parcours (${rest.length})` : `Voir les parcours (${rest.length})`}</button>}
    </section>
  );
}

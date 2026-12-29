// Affichage de l'Indice Lagom (A7) : encadré dans Moi, ligne à la fin des séries. Voir src/lindex.js pour le calcul.
import { useMemo } from 'preact/hooks';
import INDEX from './know-index.json';
import { computeIndex, snapIndex, moduleIndex, progress, todayStart, signed } from './lindex.js';

export function IndexBox() {
  const ix = useMemo(() => snapIndex(computeIndex()), []);
  const pr = progress((h) => h.g);
  return (
    <section class="paper sh-box lx">
      <h2 class="sh-h2">Indice Lagom</h2>
      <p class="lx-big num">{ix.global}<span> / 1000</span>{pr && <em class="lx-delta">{signed(ix.global - pr.from)} {pr.label}</em>}</p>
      <p class="sh-note">Ce que tu sais vraiment dans Lagom : les cartes retenues dans la durée, tes réussites en jeu, les mots que tu connais. C’est la moyenne de tes trois meilleurs univers : commencer quelque chose de nouveau ne le fait jamais baisser. Ce n’est pas un QI et ça ne mesure pas l’intelligence : c’est un repère de tes progrès.</p>
      <div class="lx-list">
        {ix.unis.map((u) => (
          <div class="lx-row" data-u={u.id}>
            <div class="lx-head"><strong>{u.t}</strong><span class="num">{u.index}</span></div>
            <div class="lx-bar" aria-hidden="true"><div style={`width:${u.index / 10}%`} /></div>
            <p class="lx-sub">{!u.seen ? 'Pas encore commencé.'
              : u.id === 'langues' ? `${u.best.title[0].toUpperCase() + u.best.title.slice(1)} : ${u.best.solid} mot${u.best.solid > 1 ? 's' : ''} retenu${u.best.solid > 1 ? 's' : ''} dans la durée, ${u.best.seen} vu${u.best.seen > 1 ? 's' : ''}.`
              : u.list.filter((m) => m.seen).map((m) => `${m.title} : tu en connais ${m.pctTxt}`).join(' · ') + '.'}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function IndexLine({ modId }) {
  const m = INDEX.find((x) => x.id === modId);
  if (!m) return null;
  const r = moduleIndex(m), start = todayStart((h) => h.m?.[modId] ?? 0);
  return <p class="lx-line num">Indice Lagom · {m.title} : <strong>{r.index}</strong> / 1000{start != null && r.index !== start ? ` (${signed(r.index - start)} aujourd’hui)` : ''} · tu connais {r.pctTxt} de ce module.</p>;
}

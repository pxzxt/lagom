// Petits gestes qui nourrissent le journal d'événements v1 (tâche 1) : ressenti du jour, raison d'un « Passer »,
// confiance avant de répondre, « Tu veux en savoir plus ? », et l'écran « Mes données ».
// Tout reste sur l'appareil.
import { useState } from 'preact/hooks';
import { statsConsent } from './telemetry.js';
import { track, loadEvents, loadFineEvents, allEvents, clearEvents, exportEvents, onceEvery } from './life.js';

// « Content d'avoir fait ça ? » de 1 à 5, en un geste
const FEEL = [[1, '😞', 'Pas du tout'], [2, '😕', 'Bof'], [3, '😐', 'Moyen'], [4, '🙂', 'Content'], [5, '😄', 'Très content']];
const lastDone = () => { const e = [...loadEvents()].reverse().find((x) => x.type === 'do' || x.type === 'challenge-done'); return e ? { id: e.act?.id ?? e.id, dom: e.act?.dom ?? e.dom } : {}; };
export function Feeling({ act, onDone }) {
  const [v, setV] = useState(null);
  const [a0] = useState(() => act || lastDone());
  if (v) return <div class="sh-ask jr-feel rise" role="status"><p class="sh-ask-q" style="margin:4px 0">Merci, c’est noté.</p></div>;
  return (
    <div class="sh-ask jr-feel rise">
      <p class="sh-kicker">Une seule question aujourd’hui</p>
      <p class="sh-ask-q">Content d’avoir fait ça ?</p>
      <div class="jr-scale" role="group" aria-label="Ressenti de 1 à 5">
        {FEEL.map(([n, e, l]) => <button class="jr-face" aria-label={`${n} sur 5 : ${l}`} onClick={() => { track('feeling', { ...a0, feeling: n }); setV(n); setTimeout(() => onDone && onDone(n), 900); }}><span aria-hidden="true">{e}</span><em>{n}</em></button>)}
      </div>
      <button class="link-btn" style="margin-top:8px" onClick={() => { track('feeling-later', { kind: 'feeling' }); onDone && onDone(null); }}>Pas maintenant</button>
    </div>
  );
}

// raison d'un « Passer » : proposée une fois sur trois
export const SKIP_WHY = [['long', 'Trop long'], ['envie', 'Pas envie'], ['moment', 'Pas le moment'], ['dur', 'Trop dur'], ['fait', 'Déjà fait']];
export const askSkipWhy = () => onceEvery('skipwhy', 3);
export function SkipWhy({ a, onDone }) {
  return (
    <div class="sh-ask jr-why rise" role="group" aria-label="Pourquoi passer">
      <p class="sh-ask-q" style="font-size:16px;margin:0 0 10px">Pourquoi tu passes « {a.title} » ? <span class="sh-note" style="display:inline">(facultatif)</span></p>
      <div class="sh-ask-opts">
        {SKIP_WHY.map(([k, l]) => <button class="chip" onClick={() => { track('skip-why', { id: a.id, dom: a.dom, out: { choice: 'skip', why: k } }); onDone(); }}>{l}</button>)}
        <button class="link-btn" onClick={onDone}>Laisser</button>
      </div>
    </div>
  );
}

// confiance déclarée avant de répondre, sur une question sur cinq
export const CONF = [['sur', 'Sûr'], ['hesite', 'Hésitant'], ['hasard', 'Au hasard']];
export const askConfidence = () => onceEvery('conf', 5);
export function Confidence({ value, onPick }) {
  return (
    <div class="jr-conf" role="group" aria-label="Ta confiance">
      <span>Avant de répondre, tu es :</span>
      {CONF.map(([k, l]) => <button class="chip" aria-pressed={value === k ? 'true' : 'false'} onClick={() => onPick(k)}>{l}</button>)}
    </div>
  );
}

// « Tu veux en savoir plus ? » après une anecdote ou une carte
export function MoreQ({ id, dom }) {
  const [v, setV] = useState(null);
  const pick = (yes) => { track('more', { id, dom, out: { choice: yes ? 'more' : 'enough' } }); setV(yes ? 'oui' : 'non'); };
  if (v) return <p class="jr-more" role="status">{v === 'oui' ? 'Noté : Lagom t’en proposera davantage.' : 'Noté.'}</p>;
  return <p class="jr-more">Tu veux en savoir plus ? <button class="link-btn" onClick={() => pick(true)}>Oui</button> · <button class="link-btn" onClick={() => pick(false)}>Non</button></p>;
}

// « Mes données » dans Moi
const KIND_FR = { shown: 'vu', choice: 'choix', result: 'résultat', feeling: 'ressenti', session_end: 'fin de séance', transfer: 'dans la vraie vie', urge: 'envie' };
const hm = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const TYPE_FR = { show: 'Proposé', start: 'Commencé', open: 'Ouvert', do: 'Fini', stop: 'Arrêté', skip: 'Passé', 'skip-why': 'Raison de passer', plan: 'Planifié', feeling: 'Ressenti', 'feeling-later': 'Ressenti plus tard', 'session-end': 'Fin de séance', answer: 'Réponse', more: 'En savoir plus', 'challenge-done': 'Défi réussi', 'challenge-no': 'Défi refusé', 'challenge-swap': 'Autre défi', 'task-done': 'Tâche faite', 'task-add': 'Tâche ajoutée', onboarded: 'Bienvenue', 'profile-answer': 'Profil' };
const WHY_FR = Object.fromEntries([['long', 'trop long'], ['envie', 'pas envie'], ['moment', 'pas le moment'], ['dur', 'trop dur'], ['fait', 'déjà fait']]);
const describe = (e) => {
  const o = e.out || {}, bits = [];
  const id = e.act?.id ?? e.id; if (id) bits.push(String(id));
  if (e.type === 'answer') bits.push(o.ok ? 'juste' : 'faux', o.ms != null ? `${(o.ms / 1000).toFixed(1)} s` : '', o.with ? `confondu avec ${o.with}` : '', o.err === 'etape' ? `étape ${o.step} mal placée` : '', o.err === 'biais' ? `choisi : ${o.picked}` : '', o.conf ? { sur: 'sûr', hesite: 'hésitant', hasard: 'au hasard' }[o.conf] : '');
  if (e.type === 'session-end') bits.push(o.done ? 'finie' : `arrêtée à ${o.pos} sur ${o.of}`);
  if (o.why) bits.push(WHY_FR[o.why] || o.why);
  if (o.min) bits.push(`${o.min} min`);
  if (e.feeling != null) bits.push(`${e.feeling} sur 5`);
  return bits.filter(Boolean).join(' · ');
};
export function MyData() {
  const [, redraw] = useState(0);
  const [show, setShow] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const n = loadEvents().length + loadFineEvents().length;
  const last = show ? allEvents().slice(-20).reverse() : [];
  return (
    <section class="paper sh-box jr-data" id="mes-donnees">
      <h2 class="sh-h2">Mes données</h2>
      <p class="sh-note" style="margin-top:0">Lagom note ce que tu fais pour mieux te proposer : <strong class="num">{n}</strong> événement{n > 1 ? 's' : ''} sur cet appareil. Aucune zone du corps. {(statsConsent() || 'base') === 'no' ? 'Rien n’est envoyé.' : 'Ce journal reste ici ; seules les statistiques anonymes que tu as choisies dans « Statistiques anonymes » partent.'}</p>
      <div class="sh-actions" style="margin-top:12px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-small" disabled={!n} onClick={() => setShow(!show)}>{show ? 'Masquer' : 'Voir les 20 derniers'}</button>
        <button class="btn btn-ghost btn-small" disabled={!n} onClick={() => exportEvents()}>Exporter en JSON</button>
        <button class="btn btn-ghost btn-small" disabled={!n} onClick={() => setConfirm(true)}>Tout effacer</button>
      </div>
      {show && <ol class="jr-list">{last.map((e) => <li><span class="num">{hm(e.t)}</span><strong>{TYPE_FR[e.type] || KIND_FR[e.kind] || e.type}</strong><em>{describe(e)}</em></li>)}</ol>}
      {confirm && <div class="jr-confirm" role="alertdialog" aria-label="Confirmer l’effacement">
        <p>Effacer les {n} événements ? Tes statistiques et ta série repartent de zéro. Tes langues, tes savoirs, ton profil et ton agenda ne bougent pas.</p>
        <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={() => { clearEvents(); setConfirm(false); setShow(false); redraw((x) => x + 1); }}>Oui, tout effacer</button><button class="btn btn-ghost btn-small" onClick={() => setConfirm(false)}>Annuler</button></div>
      </div>}
    </section>
  );
}

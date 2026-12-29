// Tâche 4 : nouveau départ (lundi, 1er du mois, anniversaire), série bienveillante, arrêt proposé après 30 minutes.
import { useState } from 'preact/hooks';
import { today, dayStats, streakInfo, track } from './life.js';
import { doToAsk, answerDo } from './transfer.js';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const STOP_AFTER = 30; // minutes cumulées dans la journée

// Dai, Milkman et Riis (2014) : les dates de « nouveau départ » donnent envie de recommencer.
export function freshStartReason(profile, d = today()) {
  const x = new Date(d + 'T12:00:00');
  if (profile?.birthday && d.slice(5) === profile.birthday) return { id: 'anniv', title: `Joyeux anniversaire${profile.name ? `, ${profile.name}` : ''} !`, text: 'Une nouvelle année commence aujourd’hui. Une petite chose pour bien la démarrer ?' };
  if (x.getDate() === 1) return { id: 'mois', title: 'Nouveau mois, page blanche.', text: 'Ce qui s’est passé le mois dernier ne compte plus. On repart d’ici.' };
  if (x.getDay() === 1) return { id: 'lundi', title: 'Nouvelle semaine, nouvelle série.', text: 'Une activité aujourd’hui et la semaine est lancée.' };
  return null;
}

export function Rhythm({ profile }) {
  const [, redraw] = useState(0);
  const d = today();
  const st = dayStats();
  const sk = streakInfo();
  const fresh = freshStartReason(profile, d);
  const showFresh = fresh && get('lagom-fresh-seen') !== d && st.done === 0;
  const showStop = st.minutes >= STOP_AFTER && get('lagom-stop-seen') !== d;
  const close = (k, ev) => { set(k, d); track(ev); redraw((n) => n + 1); };

  const ask = doToAsk(d);
  const answer = (done) => { answerDo(done); redraw((n) => n + 1); };

  return <>
    {ask && (
      <div class="paper sh-rhythm sh-do" role="status" data-do={ask.card}>
        <p class="sh-rh-k">Ton défi · {ask.name}</p>
        <h2 class="sh-rh-t">Tu l’as fait ?</h2>
        <p class="sh-rh-s">{ask.do}</p>
        <div class="sh-rh-b"><button class="btn btn-primary btn-small" onClick={() => answer(true)}>Oui, c’est fait</button>
          <button class="btn btn-ghost btn-small" onClick={() => answer(false)}>Pas encore</button></div>
      </div>
    )}
    {showStop && (
      <div class="paper sh-rhythm sh-stop" role="status">
        <p class="sh-rh-k">Belle journée</p>
        <h2 class="sh-rh-t">{st.minutes} minutes aujourd’hui. Tu peux t’arrêter là.</h2>
        <p class="sh-rh-s">{st.done} activité{st.done > 1 ? 's' : ''} au lieu de scroller{sk.n > 1 ? ` · série de ${sk.n} jours` : ''}. Le reste peut attendre demain : c’est en revenant un peu chaque jour qu’on retient le mieux.</p>
        <div class="sh-rh-b"><button class="btn btn-primary btn-small" onClick={() => close('lagom-stop-seen', 'stop_ok')}>Je m’arrête là</button>
          <button class="btn btn-ghost btn-small" onClick={() => close('lagom-stop-seen', 'stop_more')}>Encore un peu</button></div>
      </div>
    )}
    {!showStop && showFresh && (
      <div class="paper sh-rhythm" role="status">
        <p class="sh-rh-k">Nouveau départ</p>
        <h2 class="sh-rh-t">{fresh.title}</h2>
        <p class="sh-rh-s">{fresh.text}</p>
        <div class="sh-rh-b"><button class="btn btn-ghost btn-small" onClick={() => close('lagom-fresh-seen', 'fresh_' + fresh.id)}>Compris</button></div>
      </div>
    )}
    {!showStop && !showFresh && sk.paused && (
      <p class="sh-rh-pause">Ta série de {sk.n} jours est en pause, pas perdue : une activité aujourd’hui et elle repart.</p>
    )}
  </>;
}

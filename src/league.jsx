// Tâche 7b : écran « Ma ligue ». Sans serveur (LEAGUE_SERVER = null), aucun concurrent n'est affiché : seulement
// les règles, les 10 niveaux et « Les ligues ouvrent avec l'app iPhone ». LeagueView sert quand un serveur existera.
import { useState } from 'preact/hooks';
import { LEVELS, GROUP, UP, DOWN, DAY_CAP, LEAGUE_SERVER, leagueState, leave, rejoin } from './league.js';

export function LeagueView({ vm }) {
  return (
    <div class="lg-view">
      <p class="sh-mini"><strong>Ligue {vm.name}</strong> · {vm.line}</p>
      <ol class="cc-mini lg-rows">{vm.rows.map((r) => <li class={`${r.id === vm.me?.id ? 'me' : ''} lg-${r.zone}`}><span class="num">{r.rank}</span><strong>{r.pseudo}</strong><em class="num">{r.points} pts</em></li>)}</ol>
    </div>
  );
}

export function LeagueBox({ vm = null }) {
  const [st, setSt] = useState(leagueState);
  if (st.out) return (
    <section class="paper sh-box lg">
      <h2 class="sh-h2">Ma ligue</h2>
      <p class="sh-note">Tu as quitté les ligues. Tes points restent les tiens, ton cercle d’amis aussi.</p>
      <button class="btn btn-ghost btn-small" onClick={() => { rejoin(); setSt(leagueState()); }}>Revenir dans les ligues</button>
    </section>
  );
  return (
    <section class="paper sh-box lg">
      <h2 class="sh-h2">Ma ligue</h2>
      {LEAGUE_SERVER && vm ? <LeagueView vm={vm} /> : <>
        <p class="sh-mini"><strong>Les ligues ouvrent avec l’app iPhone.</strong></p>
        <p class="sh-note">Chaque semaine, des groupes de {GROUP} personnes de niveau proche, sous pseudo. Les {UP} premiers montent d’un niveau, les {DOWN} derniers redescendent d’un cran, sans rappel ni alerte. Au plus {DAY_CAP} points par jour : on ne récompense pas l’excès.</p>
        <div class="lg-levels" aria-label="Les 10 niveaux">{LEVELS.map((l, i) => <span class="lg-lv"><i class="num">{i + 1}</i>{l}</span>)}</div>
      </>}
      <button class="link-btn lg-leave" onClick={() => { leave(); setSt(leagueState()); }}>Quitter les ligues</button>
    </section>
  );
}

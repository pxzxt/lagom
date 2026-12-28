import { useState, useMemo, useRef, useEffect } from 'preact/hooks';
import { content, words, dueWords, newLeftToday, nextNewWords, coverage, levelInfo, LEVELS, strength, unlockedStories, today, newToday, ROUND_NEW, ROUND_REVIEWS, BACKLOG, roundSize, minutesToday, DAILY_MINUTES, stepsOf, unitProgress, markKnown , toughWords , weekStats, streakDays } from './engine.js';
import { hasPicture, pictureSvg } from './pictures.js';
import { notes } from './grammar.js';
import { L, LANGS, saveLang } from './lang.js';
import { acc, accText, setStressShown, setAloud } from './accent.js';
import { canRecognise, setSpeakingPref } from './speech.js';
import { DialogueList } from './dialogue.jsx';
import { MODULES, knowProgress } from './knowledge.jsx';
import { Sv, Icon, SpeakBtn, swedishVoices, setVoiceName, speak, useAudioProgress, prefetchAudio, isPhone, isStandalone, isIOS, calendarReminder } from './ui.jsx';
import { exportFile, importFile, mergeStates } from './store.js';
import { langFact } from './langfacts.js';

export function Rail({ route, go }) {
  const item = (id, label, icon) => (
    <button class="nav-item" aria-current={route === id ? 'page' : undefined} onClick={() => go(id)}>{icon}{label}</button>
  );
  return (
    <nav class="rail" aria-label="Main">
      <button class="nav-item rail-back" onClick={() => { try { localStorage.setItem('lagom-view', 'shell'); sessionStorage.setItem('lagom-tab', 'learn'); } catch (e) {} location.reload(); }}>{Icon.back}Lagom</button>
      <span class="lang-chip" aria-label={`Learning ${L.name}`}><Flag code={L.code} />{L.native}</span>
      {item('today', 'Aujourd’hui', Icon.home)}
      {item('path', 'Parcours', Icon.path)}
      {item('stories', 'Histoires', Icon.book)}
      {item('words', 'Mots', Icon.words)}
      {item('settings', 'Réglages', Icon.gear)}
      <div class="rail-foot">Fonctionne hors ligne<br />sur cet appareil</div>
    </nav>
  );
}

function Legend() {
  return (
    <div style="margin-top:auto;padding-top:20px;display:flex;flex-wrap:wrap;gap:8px 22px;font-size:13px;color:var(--muted)">
      <span style="display:flex;align-items:center;gap:8px"><span aria-hidden="true" style="width:18px;height:3px;border-radius:2px;background:var(--ink)" />Mots que tu connais</span>
      <span style="display:flex;align-items:center;gap:8px"><span aria-hidden="true" style="width:18px;height:3px;border-radius:2px;background:#B6BBB4" />Pas encore appris : touche pour voir</span>
    </div>
  );
}

export function Today({ state, setState, start, startBusy, startExtra, practise, go, alphabet, tough, tones, writing }) {
  const toughN = toughWords(state).length;
  const [pushOn, setPushOn] = useState(false);
  const known = useMemo(() => new Set(state.introduced), [state.introduced]);
  const due = dueWords(state).length;
  const remaining = nextNewWords(state, 99999).length;
  const left = Math.min(newLeftToday(state), remaining);
  const goal = state.settings.newPerDay;
  const learned = newToday(state);
  const cov = coverage(state.introduced);
  const preview = content.stories.find((s) => !state.storiesRead.includes(s.id)) || content.stories[content.stories.length - 1];
  const pWords = preview ? preview.paras.flatMap((p) => p.segs.filter((s) => s.kind === 'word')) : [];
  const pKnown = pWords.filter((s) => s.name || (s.w !== undefined && known.has(s.w))).length;
  const lvl = levelInfo(state.introduced.length);
  const first = state.introduced.length === 0;
  const doneToday = !due && !left;
  const size = roundSize(state, { short: isPhone() });
  const roundNew = Math.min(size.fresh, left), roundRev = Math.min(size.reviews, due);
  const spent = minutesToday(state);
  const tired = spent >= DAILY_MINUTES && !doneToday && !pushOn;
  const minutes = Math.max(3, Math.round(due * 0.2 + left * 0.9));
  const hour = new Date().getHours();
  const hello = L.hello(hour);

  return (
    <main class="page" style="display:flex;flex-wrap:wrap;gap:32px 40px">
      {alphabet && <AlphabetCard state={state} {...alphabet} />}
      <Safekeeping state={state} setState={setState} />
      <WeekRecap state={state} setState={setState} />
      <div class="today-main" style="flex:1.55 1 440px;min-width:0;display:flex;flex-direction:column">
        <div class="today-hello">
        <h1 lang={L.code} style="margin:0;font-weight:700;font-size:40px;letter-spacing:-0.025em;line-height:1.1">{hello}{state.settings.name ? `, ${state.settings.name}` : ''}.</h1>
        <p style="margin:10px 0 0;font-size:18px;color:var(--muted);line-height:1.45;max-width:46ch">
          {first ? <>Voici ta première histoire. Chaque série en révèle un peu plus de mots, jusqu’à ce que tu puisses tout lire.</>
            : <>Tu sais déjà lire <strong style="color:var(--ink);font-weight:600">{Math.round(cov * 100)} mots sur 100</strong> du {L.name.toLowerCase()} de tous les jours.</>}
        </p>
        </div>
        {preview && <figure class="paper today-story" style="margin:28px 0 0;flex:1;padding:32px 38px 24px;display:flex;flex-direction:column">
          <figcaption style="font-size:14px;color:var(--muted);display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span lang={L.code} class="sv" style="font-size:20px;color:var(--ink);font-weight:600">{accText(preview.title)}</span> · you know <span class="num">{pKnown}</span> of <span class="num">{pWords.length}</span> words</figcaption>
          <div lang={L.code} class="sv" style="margin-top:14px;font-size:clamp(21px,2.2vw,25px);line-height:1.6">
            {preview.paras.slice(0, 4).map((p) => <p style="margin:0 0 4px"><Sv segs={p.segs} known={known} /></p>)}
          </div>
          <Legend />
        </figure>}
      </div>

      <aside class="today-aside" style="flex:1 1 300px;min-width:0;display:flex;flex-direction:column;padding-top:6px">
        <h2 style="margin:0;font-size:15px;font-weight:600;color:var(--muted)">Today</h2>
        <div style="margin-top:12px;display:flex;align-items:baseline;justify-content:space-between">
          <span style="font-size:17px;font-weight:600">Nouveaux mots</span>
          <span class="num" style="font-size:15px;color:var(--ink-2)"><strong style="font-size:22px;color:var(--ink)">{learned}</strong> / {goal}</span>
        </div>
        <div aria-hidden="true" style="height:6px;border-radius:3px;background:var(--line);margin-top:10px;overflow:hidden"><div style={{ width: `${Math.min(100, (learned / goal) * 100)}%`, height: '100%', background: 'var(--saffron)', borderRadius: 3, transition: 'width 400ms var(--ease-out)' }} /></div>
        <ul style="list-style:none;margin:20px 0 0;padding:0;border-bottom:1px solid var(--line)">
          <li class="list-row"><span class="num" style="width:52px;font-size:28px;font-weight:700;letter-spacing:-0.02em">{due}</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">Mots à réviser</span><span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{due ? 'Chacun juste avant que tu l’oublies' : 'Rien ne s’efface pour l’instant'}</span></span></li>
          <li class="list-row"><span class="num" style="width:52px;font-size:28px;font-weight:700;letter-spacing:-0.02em;color:var(--saffron-ink)">{left}</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">Nouveaux mots restants aujourd’hui</span><span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{left ? `Par séries de ${size.fresh}, environ ${minutes} min en tout` : remaining ? 'Objectif du jour atteint.' : 'Tu as tous les mots de cette version.'}</span></span></li>
        </ul>
        {tired ? (
          <>
            <p style="margin:22px 0 0;font-size:16px;line-height:1.5"><strong>{spent} minutes aujourd’hui.</strong> C’est largement assez : au-delà d’une demi-heure, ce que tu apprends tient beaucoup moins qu’une nouvelle séance demain. Tes mots ne risquent rien, leurs révisions t’attendent.</p>
            <button class="btn btn-ghost" style="margin-top:14px" onClick={() => { setPushOn(true); start(); }}>Continuer quand même</button>
          </>
        ) : !doneToday ? (
          <button class="btn btn-primary" style="margin-top:24px" onClick={start}>{first ? 'Lancer ma première série' : `Lancer une série · ${roundNew ? `${roundNew} nouveaux` : ''}${roundNew && roundRev ? ' + ' : ''}${roundRev ? `${roundRev} révisions` : ''}`} {Icon.arrow}</button>
        ) : (
          <>
            <button class="btn btn-primary" style="margin-top:24px" onClick={practise}>Réviser ce que tu sais {Icon.arrow}</button>
            <p style="margin:12px 0 0;font-size:14px;color:var(--muted);line-height:1.5">Le travail du jour est fait. La révision choisit tes mots les plus fragiles sans rien repousser plus loin.</p>
            {remaining > 0 && <button class="btn btn-ghost" style="margin-top:12px" onClick={startExtra}>Apprendre 10 mots de plus</button>}
          </>
        )}
        {due > BACKLOG && <p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:var(--saffron-ink)">{due} mots t’attendent. Les séries n’apportent plus que 5 nouveaux mots au lieu de 10 jusqu’à ce que la pile baisse : retenir ce que tu as vaut plus pour l’instant.</p>}
        {state.focus !== null && state.focus !== undefined && unitProgress(state, state.focus).known < unitProgress(state, state.focus).total && <p style="margin:12px 0 0;font-size:14px;color:var(--muted)">Les prochains mots viennent de <strong style="color:var(--ink)">{content.units[state.focus].title}</strong>. <button class="link-btn" style="font-size:14px;padding:0" onClick={() => go('path')}>Changer</button></p>}
        {L.code === 'zh' && state.introduced.length >= 10 && (
          <div class="zh-extras">
            <button class="zh-extra" onClick={tones}><strong>Tons</strong><span>Entraîne ton oreille · 3 min</span></button>
            <button class="zh-extra" onClick={writing}><strong>写 Write</strong><span>Caractères trait par trait</span></button>
          </div>
        )}
        {toughN >= 3 && <button class="tough-call" onClick={tough}><strong>{toughN} mots difficiles</strong><span>5 minutes pour régler les mots que tu rates souvent</span>{Icon.arrow}</button>}
        <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:10px">
          {!doneToday && !tired && <button class="link-btn" onClick={startBusy}>Journée chargée ? 5 minutes</button>}
          <button class="link-btn" onClick={() => go('stories')}>Lire une histoire à la place</button>
          <button class="link-btn" onClick={() => go('path')}>Passer ce que tu sais</button>
        </div>
        {langFact(L.code) && <aside class="tr-fact"><strong>Le savais-tu ?</strong> {langFact(L.code)}</aside>}

        <WeekCard state={state} />
        <div style="margin-top:auto;padding-top:24px">
          <div style="display:flex;justify-content:space-between;font-size:14px;color:var(--muted)"><span>En route vers <strong style="color:var(--ink);font-weight:600">{lvl.next.name}</strong></span><span class="num">{state.introduced.length} / {lvl.next.words.toLocaleString('en').replace(',', ' ')} words</span></div>
          <div aria-hidden="true" style="height:4px;border-radius:2px;background:var(--line);margin-top:10px"><div style={{ width: `${Math.max(1.5, lvl.progress * 100)}%`, height: '100%', borderRadius: 2, background: 'var(--sage)' }} /></div>
          <p style="margin:8px 0 0;font-size:13px;color:var(--muted)">{remaining ? `${content.words.length} mots dans cette version · environ ${Math.ceil(remaining / goal)} jours de nouveaux mots à ton rythme.` : 'D’autres mots arrivent avec la prochaine mise à jour.'}</p>
        </div>
      </aside>
    </main>
  );
}

// This week at a glance: days practised (goal 5 of 7), streak, minutes and new words.
function WeekCard({ state }) {
  const w = weekStats(state), streak = streakDays(state), goal = state.settings.weekGoal || 5;
  const letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div class="week-card">
      <div style="display:flex;justify-content:space-between;align-items:baseline">
        <span style="font-size:14px;font-weight:600">Cette semaine · {w.active} jours sur {goal}</span>
        {streak > 1 && <span style="font-size:13px;color:var(--saffron-ink);font-weight:600">{streak} jours d’affilée</span>}
      </div>
      <div class="week-dots" role="img" aria-label={`${w.active} jours de pratique cette semaine`}>
        {w.days.map((d, i) => <span class={'wd' + (d.done ? ' done' : '') + (d.isToday ? ' today' : '') + (d.future ? ' future' : '')}><i>{letters[i]}</i></span>)}
      </div>
      <p style="margin:8px 0 0;font-size:13px;color:var(--muted)">{w.minutes} min · {w.words} nouveaux mots{w.total ? ` · ${Math.round((w.right / w.total) * 100)} % justes` : ''}{w.active >= goal ? ' · objectif de la semaine atteint' : ''}</p>
    </div>
  );
}

// Monday: what last week brought, once.
export function WeekRecap({ state, setState }) {
  const last = weekStats(state, 1);
  const now = weekStats(state);
  if (state.recapSeen === now.key || !last.active || state.introduced.length === 0) return null;
  const close = () => setState((s) => ({ ...s, recapSeen: now.key }));
  return (
    <section class="recap rise" aria-label="La semaine dernière">
      <div style="flex:1;min-width:0">
        <p style="margin:0;font-size:13px;font-weight:600;color:var(--sage-deep);text-transform:uppercase;letter-spacing:.06em">La semaine dernière</p>
        <p style="margin:4px 0 0;font-size:18px;line-height:1.45"><strong>{last.words}</strong> nouveaux mots, <strong>{last.minutes}</strong> minutes sur <strong>{last.active}</strong> jour{last.active === 1 ? '' : 's'}{last.total ? <>, <strong>{Math.round((last.right / last.total) * 100)} %</strong> justes</> : ''}. {last.active >= (state.settings.weekGoal || 5) ? 'Objectif atteint : c’est comme ça que la mémoire tient.' : 'Des séances courtes chaque jour valent mieux que des longues : vise 5 jours cette semaine.'}</p>
      </div>
      <button class="btn btn-ghost btn-small" onClick={close}>Compris</button>
    </section>
  );
}

export function Stories({ state, read, talk }) {
  const open = new Set(unlockedStories(state).map((s) => s.id));
  const known = new Set(state.introduced);
  return (
    <main class="page">
      <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Histoires</h1>
      <p style="margin:8px 0 0;font-size:16px;color:var(--muted);max-width:52ch;line-height:1.5">Chaque histoire s’ouvre quand tu connais presque tous ses mots. De nouvelles histoires arrivent avec les nouveaux mots.</p>
      <ul style="list-style:none;margin:30px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px">
        {content.stories.map((s) => {
          const ws = s.paras.flatMap((p) => p.segs.filter((x) => x.kind === 'word'));
          const k = ws.filter((x) => x.name || (x.w !== undefined && known.has(x.w))).length;
          const isOpen = open.has(s.id);
          return (
            <li>
              <button class="paper" disabled={!isOpen} onClick={() => read(s)} style={`width:100%;text-align:left;border:0;padding:24px 26px;opacity:${isOpen ? 1 : 0.7};transition:transform 160ms var(--ease-out)`}>
                <span lang={L.code} class="sv" style="display:block;font-size:26px;font-weight:600">{accText(s.title)}</span>
                <span class="num" style="display:block;margin-top:6px;font-size:14px;color:var(--muted)">{s.wordCount} mots · tu en connais {Math.round((k / ws.length) * 100)} %</span>
                <span style={`display:block;margin-top:14px;font-size:15px;font-weight:600;color:${isOpen ? 'var(--falu)' : 'var(--muted)'}`}>{isOpen ? (state.storiesRead.includes(s.id) ? 'Relire' : 'Lire maintenant') : `S’ouvre après le thème ${s.after}: ${content.units[s.after - 1].title}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <DialogueList state={state} open={talk} />
    </main>
  );
}

const STRENGTH = {
  solid: { c: 'var(--sage)', label: 'Solide' },
  settling: { c: 'var(--sage-mid)', label: 'En train de s’ancrer' },
  fragile: { c: 'var(--saffron)', label: 'Fragile, revient bientôt' },
  unseen: { c: 'var(--line)', label: 'Pas encore vu' },
};

function when(ts) {
  const d = Math.round((ts - Date.now()) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'demain';
  if (d < 30) return `dans ${d} jours`;
  return `dans environ ${Math.round(d / 30)} mois`;
}

export function Words({ state, setState, practise, go, tough }) {
  const toughSet = new Set(toughWords(state));
  const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState('');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const fileRef = useRef(null);
  const mergeRef = useRef(null);
  const counts = { solid: 0, settling: 0, fragile: 0 };
  const st = words.map((w) => { const s = state.introduced.includes(w.id) ? strength(state.cards[w.id]) : 'unseen'; if (counts[s] !== undefined) counts[s]++; return s; });
  const known = state.introduced.length;
  const lvl = levelInfo(known);
  const w = sel !== null ? words[sel] : null;
  const card = w ? state.cards[w.id] : null;

  return (
    <main class="page" style="display:flex;flex-wrap:wrap;gap:48px">
      <section style="flex:1 1 480px;min-width:0">
        <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Tous tes mots</h1>
        <p style="margin:8px 0 0;font-size:16px;color:var(--muted);line-height:1.5;max-width:54ch">{known} of {words.length} mots vus pour l’instant. Le trait sous chaque mot montre à quel point il est ancré dans ta mémoire.</p>
        <div style="margin-top:20px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          {[['all', 'Tous'], ['tough', 'Difficiles'], ['fragile', 'Fragiles'], ['settling', 'En cours'], ['solid', 'Solides']].filter(([k]) => k !== 'tough' || toughSet.size).map(([k, l]) => (
            <button class="chip" aria-pressed={filter === k ? 'true' : 'false'} onClick={() => setFilter(k)}>{l}{k === 'tough' ? ` · ${toughSet.size}` : k !== 'all' && counts[k] !== undefined ? ` · ${counts[k]}` : ''}</button>
          ))}
          <label class="sr" for="wsearch">Chercher un mot</label>
          <input id="wsearch" type="search" placeholder="Chercher un mot…" value={q} onInput={(e) => setQ(e.currentTarget.value)} style="flex:1 1 140px;min-width:140px;height:40px;border-radius:20px;border:1px solid var(--line);background:#fff;padding:0 16px;font-size:15px" />
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          {toughSet.size > 0 && <button class="btn btn-ghost btn-small" onClick={tough}>Travailler {toughSet.size} mot{toughSet.size === 1 ? '' : 's'} difficile{toughSet.size === 1 ? '' : 's'}</button>}
          {counts.fragile > 0 && <button class="btn btn-ghost btn-small" onClick={practise}>Réviser mes mots les plus fragiles</button>}
        </div>
        <div class="paper" style="margin-top:16px;padding:22px 24px;display:flex;flex-wrap:wrap;gap:6px 12px;max-height:62vh;overflow:auto" lang={L.code}>
          {words.map((x, i) => (filter === 'tough' ? !toughSet.has(x.id) : filter !== 'all' && st[i] !== filter) || (q && !x.lemma.includes(q.toLowerCase()) && !x.en.toLowerCase().includes(q.toLowerCase())) ? null : (
            <button onClick={() => setSel(x.id)} aria-label={`${x.lemma}: ${STRENGTH[st[i]].label}`}
              style={`border:0;background:${sel === x.id ? 'var(--ink)' : 'transparent'};color:${sel === x.id ? 'var(--paper)' : st[i] === 'unseen' ? '#9DA39C' : 'var(--ink)'};font-family:var(--serif);font-size:19px;padding:2px 4px;border-radius:6px;box-shadow:${st[i] === 'unseen' ? 'none' : `inset 0 -3px 0 ${STRENGTH[st[i]].c}`}`}>{acc(x.lemma)}</button>
          ))}
        </div>
        <ul style="list-style:none;margin:16px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px 22px;font-size:14px;color:var(--ink-2)">
          {['solid', 'settling', 'fragile', 'unseen'].map((k) => (
            <li style="display:flex;align-items:center;gap:8px"><span aria-hidden="true" style={`width:16px;height:4px;border-radius:2px;background:${STRENGTH[k].c}`} />{STRENGTH[k].label}{counts[k] !== undefined ? <strong class="num"> · {counts[k]}</strong> : null}</li>
          ))}
        </ul>
      </section>

      <aside style="flex:0 1 300px;min-width:260px;display:flex;flex-direction:column">
        {w ? (
          <div class="rise" style="background:var(--paper);border-radius:16px;padding:22px 24px;margin-bottom:28px">
            <div style="display:flex;align-items:center;gap:10px"><span lang={L.code} class="sv" style="font-size:32px;font-weight:600">{acc(w.lemma)}</span><span style="font-size:13px;color:var(--muted)">{w.kind}</span><span style="margin-left:auto"><SpeakBtn text={w.lemma} size={40} label="Écouter le mot" /></span></div>
            <p style="margin:4px 0 0;font-size:16px;line-height:1.45">{w.en}</p>
            <p lang={L.code} class="sv" style="margin:10px 0 0;font-size:18px;color:var(--ink-2)">{w.ex[0].segs.map((s) => s.t).join('')}</p>
            {(state.hooks || {})[w.id] && <p style="margin:10px 0 0;font-size:14px;color:var(--ink-2)"><strong>Ton astuce :</strong> {state.hooks[w.id]}</p>}
            {toughSet.has(w.id) && <p style="margin:8px 0 0;font-size:13px;font-weight:600;color:var(--saffron-ink)">Mot difficile : dans ta prochaine séance de mots difficiles</p>}
            <p style="margin:12px 0 0;font-size:14px;color:var(--muted)">{card ? `Prochaine révision ${when(card.due)} · révisé ${card.reps} fois` : state.introduced.includes(w.id) ? 'Vu, pas encore écrit' : 'Arrive dans une prochaine séance'}</p>
          </div>
        ) : null}

        <h2 style="margin:0;font-size:15px;font-weight:600;color:var(--muted)">En route vers le B2</h2>
        <ol style="list-style:none;margin:16px 0 0;padding:0">
          {LEVELS.map((l) => {
            const reached = known >= l.words, here = l === lvl.next;
            return (
              <li style="display:flex;gap:14px;padding-bottom:16px">
                <span aria-hidden="true" style={`width:14px;height:14px;margin-top:4px;border-radius:50%;flex-shrink:0;box-sizing:border-box;${reached ? 'background:var(--sage)' : here ? 'background:var(--paper);border:4px solid var(--sage)' : 'border:2px solid #B6BBB4'}`} />
                <span><strong style="font-size:17px">{l.name}</strong>{here ? <span style="font-size:13px;font-weight:600;color:var(--sage)"> prochain</span> : null}<span style="display:block;font-size:14px;color:var(--muted)">environ {l.words.toLocaleString('en').replace(',', ' ')} mots</span></span>
              </li>
            );
          })}
        </ol>

      </aside>
    </main>
  );
}

export function Welcome({ onDone }) {
  const [name, setName] = useState('');
  return (
    <main style="min-height:100vh;min-height:100dvh;background:var(--wall);display:flex;align-items:center;justify-content:center;padding:40px 28px">
      <form class="rise" style="width:100%;max-width:560px" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onDone(name.trim()); }}>
        <img src="./icon-192.png" alt="" width="64" height="64" style="border-radius:16px;display:block" />
        <h1 lang={L.code} class="sv" style="margin:28px 0 0;font-weight:600;font-size:clamp(40px,6vw,54px);letter-spacing:-0.015em;line-height:1.1">{L.welcome}</h1>
        <p style="margin:14px 0 0;font-size:18px;line-height:1.55;color:var(--ink-2)">Lagom t’apprend à lire et écrire le {L.name.toLowerCase()}, en commençant par les mots les plus utilisés. Chaque nouveau mot arrive dans une phrase que tu comprends déjà, et revient juste avant que tu l’oublies.</p>
        <p style="margin:10px 0 0;font-size:16px;line-height:1.55;color:var(--muted)">Environ 30 minutes par jour à plein rythme, par séries de 10 mots. Tout reste sur ton appareil et fonctionne hors ligne.</p>
        <label for="name" style="display:block;margin-top:34px;font-size:15px;font-weight:600">Comment veux-tu qu’on t’appelle ?</label>
        <input id="name" value={name} onInput={(e) => setName(e.currentTarget.value)} maxLength={30} autocomplete="given-name" autocapitalize="words" enterkeyhint="go" placeholder="Ton prénom"
          style="margin-top:10px;width:100%;height:60px;border-radius:14px;border:1px solid var(--line);background:#fff;padding:0 18px;font-size:20px" />
        <button type="submit" class="btn btn-primary" style="margin-top:16px;width:100%" disabled={!name.trim()}>Let's begin {Icon.arrow}</button>
      </form>
    </main>
  );
}

function VoicePicker({ state, setState }) {
  const [voices, setVoices] = useState(() => swedishVoices());
  useEffect(() => {
    const synth = window.speechSynthesis; if (!synth) return;
    const f = () => setVoices(swedishVoices());
    synth.addEventListener && synth.addEventListener('voiceschanged', f);
    const t = setTimeout(f, 600);
    return () => { clearTimeout(t); synth.removeEventListener && synth.removeEventListener('voiceschanged', f); };
  }, []);
  const cur = state.settings.voice || '';
  const pick = (v) => { setVoiceName(v); setState((s) => ({ ...s, settings: { ...s.settings, voice: v } })); setTimeout(() => speak(L.sample), 50); };
  return (
    <div style="margin-top:12px">
      <label for="voice" style="display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">{L.name} voice
        <select id="voice" value={cur} onChange={(e) => pick(e.currentTarget.value)} style="max-width:170px;height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;padding:0 10px">
          <option value="">Voix Lagom (naturelle)</option>
          {voices.map((v) => <option value={v.voiceURI}>iPad: {v.name}</option>)}
        </select>
      </label>
      <p style="margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">La voix Lagom est enregistrée dans l’app et fonctionne hors ligne. Choisir une voix joue un exemple.</p>
      <AudioStatus />
    </div>
  );
}


/* ---------- settings: everything about how Lagom works for you ---------- */
export function Settings({ state, setState, go }) {
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);
  const mergeRef = useRef(null);
  return (
    <main class="page settings-page">
      <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Réglages</h1>
      <p style="margin:8px 0 0;font-size:16px;color:var(--muted);max-width:56ch;line-height:1.5">Ces réglages concernent le {L.name.toLowerCase()}. Chaque langue garde les siens.</p>
      <div class="settings-grid">
      <section class="paper settings-card">
        <h2>Toi et ton rythme</h2>
        
        <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:15px">
          <span style="display:flex;align-items:center;gap:8px">Learning <Flag code={L.code} /> <strong>{L.name}</strong></span>
          <button class="btn btn-ghost btn-small" onClick={() => go && go('lang')}>Languages & subjects</button>
        </div>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Ton prénom
          <input value={state.settings.name} maxLength={30} autocomplete="given-name" onChange={(e) => { const v = e.currentTarget.value.trim(); setState((s) => ({ ...s, settings: { ...s.settings, name: v } })); }} style="width:150px;height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;padding:0 10px" />
        </label>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Nouveaux mots par jour
          <select value={state.settings.newPerDay} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, newPerDay: Number(e.currentTarget.value) } }))} style="height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;padding:0 10px">
            {[10, 20, 30, 35, 40, 50].map((n) => <option value={n}>{n}</option>)}
          </select>
        </label>
        <VoicePicker state={state} setState={setState} />
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Lire les nouveaux mots à voix haute
          <input type="checkbox" checked={state.settings.autoSpeak !== false} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, autoSpeak: e.currentTarget.checked } }))} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>
        {L.code === 'zh' && (
          <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Afficher le pinyin au-dessus des caractères <span lang="zh">(<ruby>你好<rt>nǐhǎo</rt></ruby>)</span></span>
            <input type="checkbox" checked={state.settings.pinyin !== false} onChange={(e) => { const v = e.currentTarget.checked; setState((s) => ({ ...s, settings: { ...s.settings, pinyin: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
          </label>
        )}
        {L.code === 'ru' && (
          <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Afficher les accents toniques <span lang="ru" style="font-family:var(--serif)">(молоко́)</span></span>
            <input type="checkbox" checked={state.settings.stress !== false} onChange={(e) => { const v = e.currentTarget.checked; setStressShown(v); setState((s) => ({ ...s, settings: { ...s.settings, stress: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
          </label>
        )}
      </section>
      <section class="paper settings-card">
        <h2>Exercices</h2>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Répéter à voix haute après la voix <span style="color:var(--muted)">(sans micro)</span></span>
          <input type="checkbox" checked={!!state.settings.aloud} onChange={(e) => { const v = e.currentTarget.checked; setAloud(v); setState((s) => ({ ...s, settings: { ...s.settings, aloud: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Parler avec le micro <span style="color:var(--muted)">{canRecognise() ? '(demande internet)' : '(indisponible dans ce navigateur)'}</span></span>
          <input type="checkbox" disabled={!canRecognise()} checked={canRecognise() && state.settings.speaking !== false} onChange={(e) => { const v = e.currentTarget.checked; setSpeakingPref(v); setState((s) => ({ ...s, settings: { ...s.settings, speaking: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>
        <Reminder />
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Listening exercise
          <input type="checkbox" checked={state.settings.listening} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, listening: e.currentTarget.checked } }))} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>

      </section>
      <section class="paper settings-card">
        <h2>Ta progression</h2>
        <div style="margin-top:12px;display:flex;flex-direction:column;gap:10px">
          <button class="btn btn-ghost btn-small" onClick={async () => { if (await exportFile(state)) { setState((s) => ({ ...s, lastBackup: Date.now() })); setMsg('Enregistré. Choisis « Enregistrer dans Fichiers » et garde-le dans iCloud Drive.'); } }}>{Icon.down}Sauvegarder ma progression</button>
          <button class="btn btn-ghost btn-small" onClick={() => fileRef.current && fileRef.current.click()}>{Icon.up}Restaurer une copie</button>
          <input ref={fileRef} type="file" accept="application/json,.json" class="sr" onChange={async (e) => {
            const el = e.currentTarget; const f = el.files[0]; if (!f) return;
            try { const s = await importFile(f); if (confirm('Remplacer la progression de cet appareil par cette copie ?')) { setState(() => s); setMsg('Progression restaurée.'); } }
            catch (err) { setMsg(err.message || 'Impossible de lire ce fichier.'); }
            el.value = '';
          }} />
          <div class="sync-box">
            <p style="margin:0;font-size:15px;font-weight:600">Utiliser Lagom sur deux appareils</p>
            <p style="margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">Sur cet appareil, touche « Envoyer vers mon autre appareil » et choisis AirDrop (ou Messages). Sur l’autre, ouvre Lagom, puis « Fusionner depuis mon autre appareil » et choisis le fichier. Les mots, révisions et histoires des deux sont gardés.</p>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-ghost btn-small" onClick={async () => { if (await exportFile(state)) setMsg('Envoyé. Sur l’autre appareil, choisis « Fusionner depuis mon autre appareil ».'); }}>{Icon.up}Envoyer vers mon autre appareil</button>
              <button class="btn btn-ghost btn-small" onClick={() => mergeRef.current && mergeRef.current.click()}>{Icon.down}Fusionner depuis mon autre appareil</button>
            </div>
            <input ref={mergeRef} type="file" accept="application/json,.json" class="sr" onChange={async (e) => {
              const el = e.currentTarget; const f = el.files[0]; if (!f) return;
              try { const other = await importFile(f); const before = state.introduced.length; setState((s) => mergeStates(s, other)); setMsg(`Fusionné. Tu as maintenant ${new Set([...state.introduced, ...(other.introduced || [])]).size} mots (${before} avant).`); }
              catch (err) { setMsg(err.message || 'Impossible de lire ce fichier.'); }
              el.value = '';
            }} />
          </div>
          {msg && <p role="status" style="margin:4px 0 0;font-size:14px;line-height:1.45;color:var(--sage-deep)">{msg}</p>}
          <p style="margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">Enregistré sur cet appareil après chaque réponse. Garde une copie dans Fichiers de temps en temps, au cas où l’appareil serait réinitialisé.</p>
        </div>
      </section>
      </div>
    </main>
  );
}

/* ---------- the path: every theme, in order; pick one or skip what you know ---------- */
export function Path({ state, setState, learnUnit, check }) {
  const steps = useMemo(() => stepsOf(), []);
  const [open, setOpen] = useState(() => {
    const firstOpen = steps.findIndex((st) => st.units.some((u) => unitProgress(state, u).known < unitProgress(state, u).total));
    return Math.max(0, firstOpen);
  });
  const [confirm, setConfirm] = useState(null);
  return (
    <main class="page">
      <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Ton parcours</h1>
      <p style="margin:8px 0 0;font-size:16px;color:var(--muted);max-width:60ch;line-height:1.5">Les mots arrivent du plus utilisé au moins utilisé, regroupés en petits thèmes. Tu connais déjà un peu de {L.name.toLowerCase()} ? Fais un test rapide et passe un thème ou une étape entière. Tu veux un thème tout de suite ? Mets-le en suivant : les mots des thèmes passés apparaissent en pâle dans ses phrases, touche-les pour les voir.</p>
      <div style="margin-top:26px;display:flex;flex-direction:column;gap:14px">
        {steps.map((st, si) => {
          const prog = st.units.reduce((a, u) => { const p = unitProgress(state, u); return { k: a.k + p.known, t: a.t + p.total }; }, { k: 0, t: 0 });
          const isOpen = open === si;
          const done = prog.k === prog.t;
          return (
            <section class="paper" style="padding:0;overflow:hidden">
              <button class="step-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : si)}>
                <span class="step-badge" style={done ? 'background:var(--sage);color:#fff' : ''}>{st.level}<small>{st.n}</small></span>
                <span style="flex:1;text-align:left"><span style="display:block;font-size:19px;font-weight:600">{st.level} · étape {st.n}</span><span class="num" style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">{st.units.length} thèmes · {prog.k}/{prog.t} mots</span></span>
                <span aria-hidden="true" class="step-bar" style="width:120px;height:5px;border-radius:3px;background:var(--line);overflow:hidden"><span style={{ display: 'block', height: '100%', width: `${(prog.k / prog.t) * 100}%`, background: 'var(--sage)' }} /></span>
                <span aria-hidden="true" style={`transition:transform 200ms var(--ease-out);transform:rotate(${isOpen ? 90 : 0}deg);color:var(--muted)`}>›</span>
              </button>
              {isOpen && (
                <div class="rise" style="padding:4px 22px 20px">
                  {!done && <div style="display:flex;justify-content:flex-end;margin:0 0 6px"><button class="btn btn-ghost btn-small" onClick={() => check(st.units.filter((u) => unitProgress(state, u).known < unitProgress(state, u).total), 20)}>Je connais cette étape : test rapide</button></div>}
                  <ul style="list-style:none;margin:0;padding:0">
                    {st.units.map((u) => {
                      const p = unitProgress(state, u);
                      const unit = content.units[u];
                      const full = p.known === p.total;
                      const isFocus = state.focus === u;
                      const pic = unit.words.map((id) => words[id].pic).find((l) => hasPicture(l));
                      return (
                        <li class="unit-row">
                          <span class="unit-pic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pic ? pictureSvg(pic) : '' }} />
                          <span style="flex:1;min-width:0">
                            <span lang={L.code} class="sv" style="display:block;font-size:20px;font-weight:600">{accText(unit.title)}{isFocus && <span class="tag-next">next</span>}</span>
                            <span lang={L.code} style="display:block;margin-top:2px;font-size:14px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{unit.words.slice(0, 7).map((id) => acc(words[id].lemma)).join(' · ')}</span>
                          </span>
                          <span class="num" style="font-size:14px;color:var(--muted);min-width:52px;text-align:right">{p.known}/{p.total}</span>
                          {full ? <span style="color:var(--sage-deep);display:flex;align-items:center;gap:6px;font-size:14px;min-width:150px;justify-content:flex-end">{Icon.check}Known</span> : (
                            <span style="display:flex;gap:8px;min-width:150px;justify-content:flex-end;flex-wrap:wrap">
                              {!isFocus && <button class="btn btn-ghost btn-small" onClick={() => learnUnit(u)}>Apprendre ensuite</button>}
                              <button class="btn btn-ghost btn-small" onClick={() => check([u], 10)}>Passer</button>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {!done && (
                    <p style="margin:14px 0 0;font-size:13px;color:var(--muted)">
                      Sûr de tout savoir ? <button class="link-btn" style="font-size:13px;padding:0" onClick={() => setConfirm(si)}>Marquer toute l’étape comme connue sans test</button>
                    </p>
                  )}
                  {confirm === si && (
                    <div class="rise" style="margin-top:10px;padding:14px 16px;border-radius:12px;background:var(--paper-2);display:flex;flex-wrap:wrap;gap:12px;align-items:center">
                      <span style="flex:1;min-width:240px;font-size:15px">{prog.t - prog.k} mots compteront comme connus et reviendront pour une petite vérification dans quelques jours.</span>
                      <button class="btn btn-ghost btn-small" onClick={() => setConfirm(null)}>Annuler</button>
                      <button class="btn btn-primary btn-small" onClick={() => { setState((s) => markKnown(s, st.units.flatMap((u) => content.units[u].words))); setConfirm(null); }}>Marquer comme connu</button>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <Grammar state={state} />
    </main>
  );
}

function Grammar({ state }) {
  const [open, setOpen] = useState(null);
  const seen = new Set(state.notesSeen || []);
  return (
    <section style="margin-top:40px">
      <h2 style="margin:0;font-size:26px;font-weight:700;letter-spacing:-0.02em">How {L.name} works</h2>
      <p style="margin:6px 0 0;font-size:15px;color:var(--muted);max-width:60ch;line-height:1.5">{notes().length} notes courtes. Chacune apparaît une fois dans une série, juste avant le premier mot qui en a besoin. Relis-les ici quand tu veux.</p>
      {L.code === 'ru' && <CaseTable />}
      <div style="margin-top:16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;align-items:start">
        {notes().map((n) => (
          <button class="paper g-card" aria-expanded={open === n.id} onClick={() => setOpen(open === n.id ? null : n.id)}>
            <span style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--sage-deep);text-transform:uppercase;letter-spacing:.04em">{n.tag}{seen.has(n.id) && <span style="color:var(--muted);text-transform:none;letter-spacing:0;font-weight:500">· seen</span>}</span>
            <span style="display:block;margin-top:6px;font-size:17px;font-weight:600;line-height:1.3">{n.title}</span>
            {open === n.id && (
              <span class="rise" style="display:block;margin-top:10px;text-align:left">
                <span style="display:block;font-size:15px;line-height:1.5;color:var(--ink-2)">{n.rule}</span>
                {n.ex.map(([sv, en]) => <span style="display:block;margin-top:8px"><span lang={L.code} class="sv" style="display:block;font-size:20px" dangerouslySetInnerHTML={{ __html: accText(sv).replace(/\*(.+?)\*/g, '<b class="g-hi">$1</b>') }} /><span style="font-size:13px;color:var(--muted)">{en}</span></span>)}
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}


export function Flag({ code, size = 18 }) {
  const c = LANGS[code].flag;
  const h = Math.round(size * 0.7);
  if (code === 'sv') return <svg aria-hidden="true" width={size} height={h} viewBox="0 0 16 10" style="border-radius:2px;flex-shrink:0"><rect width="16" height="10" fill={c[0]} /><path d="M5 0v10M0 5h16" stroke={c[1]} stroke-width="2" /></svg>;
  if (code === 'zh') return <svg aria-hidden="true" width={size} height={h} viewBox="0 0 15 10" style="border-radius:2px;flex-shrink:0"><rect width="15" height="10" fill={c[0]} /><path d="M2.5 1.2l.55 1.7h1.8l-1.45 1.05.55 1.7-1.45-1.05-1.45 1.05.55-1.7L.15 2.9h1.8z" fill={c[1]} /></svg>;
  if (code === 'en') return <svg aria-hidden="true" width={size} height={h} viewBox="0 0 15 10" style="border-radius:2px;flex-shrink:0"><rect width="15" height="10" fill={c[0]} /><path d="M0 0L15 10M15 0L0 10" stroke={c[1]} stroke-width="2" /><path d="M0 0L15 10M15 0L0 10" stroke={c[2]} stroke-width="0.7" /><path d="M7.5 0v10M0 5h15" stroke={c[1]} stroke-width="3" /><path d="M7.5 0v10M0 5h15" stroke={c[2]} stroke-width="1.6" /></svg>;
  if (code === 'es') return <svg aria-hidden="true" width={size} height={h} viewBox="0 0 15 10" style="border-radius:2px;flex-shrink:0"><rect width="15" height="10" fill={c[0]} /><rect y="2.5" width="15" height="5" fill={c[1]} /></svg>;
  if (code === 'ru') return <svg aria-hidden="true" width={size} height={h} viewBox="0 0 15 10" style="border-radius:2px;flex-shrink:0;outline:1px solid rgba(0,0,0,.12)"><rect width="15" height="10" fill={c[0]} /><rect y="3.33" width="15" height="3.34" fill={c[1]} /><rect y="6.66" width="15" height="3.34" fill={c[2]} /></svg>;
  return <svg aria-hidden="true" width={size} height={h} viewBox="0 0 15 10" style="border-radius:2px;flex-shrink:0;outline:1px solid rgba(0,0,0,.12)"><rect width="5" height="10" fill={c[0]} /><rect x="5" width="5" height="10" fill={c[1]} /><rect x="10" width="5" height="10" fill={c[2]} /></svg>;
}

/* ---------- choose the language to learn; each has its own progress ---------- */
export function LanguagePicker({ current, onClose, progress = {} }) {
  const pick = (code) => { if (code === current) return onClose && onClose(); saveLang(code); location.reload(); };
  return (
    <main class={current ? 'page' : ''} style={current ? '' : 'min-height:100vh;min-height:100dvh;background:var(--wall);display:flex;align-items:center;justify-content:center;padding:40px 28px'}>
      <div class="rise" style="width:100%;max-width:720px">
        {!current && <img src="./icon-192.png" alt="" width="64" height="64" style="border-radius:16px;display:block" />}
        <h1 style="margin:28px 0 0;font-weight:700;font-size:clamp(34px,5vw,44px);letter-spacing:-0.025em;line-height:1.1">{current ? 'Langues et sujets' : 'Qu’as-tu envie d’apprendre ?'}</h1>
        <p style="margin:12px 0 0;font-size:17px;line-height:1.55;color:var(--ink-2);max-width:56ch">Chacun garde sa propre progression. Change quand tu veux, rien ne se perd.</p>
        <div style="margin-top:28px;display:flex;flex-direction:column;gap:12px">
          {Object.values(LANGS).map((l) => (
            <button class={'paper lang-card' + (l.code === current ? ' on' : '')} onClick={() => pick(l.code)}>
              <Flag code={l.code} size={34} />
              <span style="flex:1;text-align:left">
                <span lang={l.code} style="display:block;font-family:var(--serif);font-size:26px;font-weight:600">{l.native}</span>
                <span style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">{l.name} depuis le {l.from ? 'français' : 'français'}{l.band ? ` · ${l.band}` : ''}{progress[l.code] ? ` · ${progress[l.code]} mots appris` : ''}</span>
              </span>
              <span style="font-size:14px;font-weight:600;color:var(--sage-deep)">{l.code === current ? 'En cours' : progress[l.code] ? 'Continuer' : 'Commencer'}</span>
            </button>
          ))}
        </div>
        <h2 style="margin:40px 0 0;font-size:22px;letter-spacing:-0.01em">Corps <span style="font-weight:400;color:var(--muted);font-size:16px">· en français</span></h2>
        <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
          <button class={'paper lang-card' + (current === 't:muscu' ? ' on' : '')} onClick={() => pick('t:muscu')}>
            <span class="know-badge" aria-hidden="true">◆</span>
            <span style="flex:1;text-align:left">
              <span lang="fr" style="display:block;font-family:var(--serif);font-size:24px;font-weight:600">Musculation et mobilité</span>
              <span lang="fr" style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">Salle et maison, routine épaule, minuteur de repos et carnet de progression.</span>
            </span>
            <span style="font-size:14px;font-weight:600;color:var(--sage-deep)">{current === 't:muscu' ? 'En cours' : 'Ouvrir'}</span>
          </button>
        </div>
        <h2 style="margin:40px 0 0;font-size:22px;letter-spacing:-0.01em">Au-delà des langues <span style="font-weight:400;color:var(--muted);font-size:16px">· en français</span></h2>
        <p style="margin:6px 0 0;font-size:15px;line-height:1.5;color:var(--ink-2);max-width:56ch">La même science de la mémoire, pour des savoirs utiles partout.</p>
        <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
          {MODULES.map((m) => { const k = 'k:' + m.id; const n = knowProgress(m.id); return (
            <button class={'paper lang-card' + (k === current ? ' on' : '')} onClick={() => pick(k)}>
              <span class="know-badge" aria-hidden="true">{m.id === 'culture' ? '✦' : m.id === 'pensee' ? '?' : m.id === 'montagne' ? '▲' : '•'}</span>
              <span style="flex:1;text-align:left">
                <span lang="fr" style="display:block;font-family:var(--serif);font-size:24px;font-weight:600">{m.title}</span>
                <span lang="fr" style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">{m.blurb}{n ? ` · ${n} cartes vues` : ''}</span>
              </span>
              <span style="font-size:14px;font-weight:600;color:var(--sage-deep)">{k === current ? 'En cours' : n ? 'Continuer' : 'Commencer'}</span>
            </button>
          ); })}
        </div>
      </div>
    </main>
  );
}

function AudioStatus() {
  const p = useAudioProgress();
  if (!p.total) return null;
  const done = !p.running && p.done >= p.total;
  return (
    <p class="num" style="margin:6px 0 0;font-size:13px;color:var(--muted);display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      {done ? <>{Icon.check} All {p.total} phrases enregistrées pour l’écoute hors ligne.</>
        : p.running ? <>Enregistrement de la voix pour le hors ligne… {p.done} of {p.total}</>
        : <>{p.done} of {p.total} phrases enregistrées hors ligne. <button class="link-btn" style="font-size:13px;padding:0" onClick={() => prefetchAudio()}>Terminer maintenant</button></>}
    </p>
  );
}

/* Russian: learn to read Cyrillic first (can be skipped by those who already read it) */
import { ALPHABET, doneParts } from './alphabet-ru.js';
export function AlphabetCard({ state, open, skip }) {
  const done = doneParts(state);
  const next = ALPHABET.findIndex((g) => !done.has(g.id));
  if (next < 0) return null;
  const learnt = ALPHABET.slice(0, next).reduce((n, g) => n + g.letters.length, 0);
  return (
    <section class="paper rise" style="flex:1 1 100%;padding:24px 28px;display:flex;flex-wrap:wrap;align-items:center;gap:18px 28px">
      <span lang="ru" aria-hidden="true" style="font-family:var(--serif);font-size:54px;font-weight:600;line-height:1;letter-spacing:.06em">{ALPHABET[next].letters.map((l) => l[0]).join(' ')}</span>
      <span style="flex:1 1 320px">
        <span style="display:block;font-size:13px;font-weight:600;color:var(--saffron-ink);text-transform:uppercase;letter-spacing:.05em">Lettres · partie {next + 1} sur {ALPHABET.length} · {ALPHABET[next].minutes} min</span>
        <span style="display:block;margin-top:6px;font-size:21px;font-weight:600">{next ? ALPHABET[next].title : 'Lire le russe en quelques minutes par jour'}</span>
        <span style="display:block;margin-top:4px;font-size:15px;line-height:1.5;color:var(--muted)">{next ? `${learnt} lettres sur 33 pour l’instant. ` : 'Huit petites parties, une ou deux par jour. '}Tu peux apprendre des mots en même temps : l’alphabet latin s’affiche sous le russe jusqu’à ce que tu connaisses toutes ses lettres.</span>
      </span>
      <span style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
        <button class="btn btn-primary" style="min-width:240px" onClick={() => open(next)}>{next ? `Partie ${next + 1}` : 'Commencer par 5 lettres'} {Icon.arrow}</button>
        <button class="link-btn" style="font-size:14px" onClick={skip}>Je sais déjà lire le cyrillique</button>
      </span>
    </section>
  );
}

/* Progress lives only on this device: ask for the Home Screen app (Safari may clear websites it
   hasn't seen for a week) and for a copy in Files every week once there is something to lose. */
const WEEK = 7 * 86400000;
function Safekeeping({ state, setState }) {
  const [hide, setHide] = useState(false);
  if (hide) return null;
  const inSafari = isIOS() && !isStandalone();
  const due = state.introduced.length >= 20 && Date.now() - (state.lastBackup || state.created || 0) > WEEK;
  if (!inSafari && !due) return null;
  const save = async () => { if (await exportFile(state)) setState((s) => ({ ...s, lastBackup: Date.now() })); };
  return (
    <section class="paper rise safe-card">
      <span class="safe-icon" aria-hidden="true">{Icon.down}</span>
      <span style="flex:1 1 280px">
        {inSafari ? <>
          <strong style="display:block;font-size:17px">Garde Lagom sur ton écran d’accueil</strong>
          <span style="display:block;margin-top:3px;font-size:15px;line-height:1.45;color:var(--muted)">Tu es dans Safari, qui peut effacer les données d’un site après une semaine sans visite. Touche le bouton Partager, puis « Sur l’écran d’accueil », et ouvre Lagom depuis là.</span>
        </> : <>
          <strong style="display:block;font-size:17px">Sauvegarde ta progression</strong>
          <span style="display:block;margin-top:3px;font-size:15px;line-height:1.45;color:var(--muted)">Tes {state.introduced.length} mots ne vivent que sur cet appareil. Une fois par semaine, garde une copie dans Fichiers (iCloud Drive) : un appareil perdu ou réinitialisé ne te coûtera rien.</span>
        </>}
      </span>
      <span style="display:flex;gap:10px;align-items:center">
        {due && <button class="btn btn-primary btn-small" onClick={save}>Sauvegarder</button>}
        <button class="link-btn" style="font-size:14px" onClick={() => { setHide(true); if (due) setState((s) => ({ ...s, lastBackup: Date.now() - WEEK + 86400000 })); }}>Plus tard</button>
      </span>
    </section>
  );
}

function Reminder() {
  const [time, setTime] = useState('19:00');
  const [done, setDone] = useState(false);
  return (
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
      <span style="display:block;font-size:15px">Rappel quotidien</span>
      <span style="display:block;margin-top:2px;font-size:13px;color:var(--muted);line-height:1.45">Ajoute un événement quotidien de 15 minutes à ton calendrier. Fonctionne hors ligne ; supprime-le dans Calendrier quand tu veux.</span>
      <span style="margin-top:8px;display:flex;gap:10px;align-items:center">
        <input type="time" value={time} onInput={(e) => setTime(e.currentTarget.value)} aria-label="Heure du rappel" style="font:inherit;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:#fff" />
        <button class="btn btn-ghost btn-small" onClick={() => { calendarReminder(time); setDone(true); }}>Ajouter à mon calendrier</button>
      </span>
      {done && <span role="status" style="display:block;margin-top:6px;font-size:13px;color:var(--sage-deep)">Ouvre le fichier, puis touche « Tout ajouter » dans Calendrier.</span>}
    </div>
  );
}

// Russian cases on one card: the question each answers, what it is for, and the endings for three common words
const CASES = [
  ['Nominatif', 'кто? что?', 'le sujet', 'ма́ма', 'брат', 'я'],
  ['Génitif', 'кого́? чего́?', 'de ; après нет, у, мно́го', 'ма́мы', 'бра́та', 'меня́'],
  ['Datif', 'кому́? чему́?', 'à, pour ; мне нра́вится', 'ма́ме', 'бра́ту', 'мне'],
  ['Accusatif', 'кого́? что?', 'le COD ; в/на + où l’on va', 'ма́му', 'бра́та', 'меня́'],
  ['Instrumental', 'кем? чем?', 'avec ; par ; рабо́тать кем', 'ма́мой', 'бра́том', 'мной'],
  ['Prépositionnel', 'о ком? где?', 'about; в/на + where', 'о ма́ме', 'о бра́те', 'обо мне'],
];
export function CaseTable() {
  return (
    <section class="paper case-card">
      <h3 style="margin:0;font-size:19px;font-weight:700">Les six cas en un coup d’œil</h3>
      <p style="margin:4px 0 12px;font-size:14px;color:var(--muted);line-height:1.45">Un nom russe change de terminaison selon son rôle. Pas besoin d’apprendre ce tableau : les terminaisons viennent avec les mots. Sers-t’en pour vérifier.</p>
      <div class="case-scroll">
        <table class="case-table">
          <thead><tr><th>Cas</th><th>Question</th><th>Sert à</th><th lang="ru">ма́ма</th><th lang="ru">брат</th><th lang="ru">я</th></tr></thead>
          <tbody>{CASES.map((r) => <tr><th scope="row">{r[0]}</th><td lang="ru">{r[1]}</td><td>{r[2]}</td><td lang="ru">{r[3]}</td><td lang="ru">{r[4]}</td><td lang="ru">{r[5]}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

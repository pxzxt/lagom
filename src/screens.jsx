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

export function Rail({ route, go }) {
  const item = (id, label, icon) => (
    <button class="nav-item" aria-current={route === id ? 'page' : undefined} onClick={() => go(id)}>{icon}{label}</button>
  );
  return (
    <nav class="rail" aria-label="Main">
      <button class="nav-item rail-back" onClick={() => { try { localStorage.setItem('lagom-view', 'shell'); sessionStorage.setItem('lagom-tab', 'learn'); } catch (e) {} location.reload(); }}>{Icon.back}Lagom</button>
      <span class="lang-chip" aria-label={`Learning ${L.name}`}><Flag code={L.code} />{L.native}</span>
      {item('today', 'Today', Icon.home)}
      {item('path', 'Path', Icon.path)}
      {item('stories', 'Stories', Icon.book)}
      {item('words', 'Words', Icon.words)}
      {item('settings', 'Settings', Icon.gear)}
      <div class="rail-foot">Works offline<br />on this iPad</div>
    </nav>
  );
}

function Legend() {
  return (
    <div style="margin-top:auto;padding-top:20px;display:flex;flex-wrap:wrap;gap:8px 22px;font-size:13px;color:var(--muted)">
      <span style="display:flex;align-items:center;gap:8px"><span aria-hidden="true" style="width:18px;height:3px;border-radius:2px;background:var(--ink)" />Words you know</span>
      <span style="display:flex;align-items:center;gap:8px"><span aria-hidden="true" style="width:18px;height:3px;border-radius:2px;background:#B6BBB4" />Not learned yet — tap to see</span>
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
          {first ? <>This is your first story. Each round inks in more of its words, until you can read all of it.</>
            : <>You can already read <strong style="color:var(--ink);font-weight:600">{Math.round(cov * 100)} words out of every 100</strong> in everyday {L.name}.</>}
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
          <span style="font-size:17px;font-weight:600">New words</span>
          <span class="num" style="font-size:15px;color:var(--ink-2)"><strong style="font-size:22px;color:var(--ink)">{learned}</strong> / {goal}</span>
        </div>
        <div aria-hidden="true" style="height:6px;border-radius:3px;background:var(--line);margin-top:10px;overflow:hidden"><div style={{ width: `${Math.min(100, (learned / goal) * 100)}%`, height: '100%', background: 'var(--saffron)', borderRadius: 3, transition: 'width 400ms var(--ease-out)' }} /></div>
        <ul style="list-style:none;margin:20px 0 0;padding:0;border-bottom:1px solid var(--line)">
          <li class="list-row"><span class="num" style="width:52px;font-size:28px;font-weight:700;letter-spacing:-0.02em">{due}</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">Words to recall</span><span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{due ? 'Each one just before you would forget it' : 'Nothing is fading right now'}</span></span></li>
          <li class="list-row"><span class="num" style="width:52px;font-size:28px;font-weight:700;letter-spacing:-0.02em;color:var(--saffron-ink)">{left}</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">New words left today</span><span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{left ? `In rounds of ${size.fresh}, about ${minutes} min in all` : remaining ? 'Daily goal reached.' : 'You have every word in this version.'}</span></span></li>
        </ul>
        {tired ? (
          <>
            <p style="margin:22px 0 0;font-size:16px;line-height:1.5"><strong>{spent} minutes today.</strong> That is plenty: past about half an hour, extra study sticks much less than a fresh session tomorrow. Your words are safe — their reviews wait for you.</p>
            <button class="btn btn-ghost" style="margin-top:14px" onClick={() => { setPushOn(true); start(); }}>Keep going anyway</button>
          </>
        ) : !doneToday ? (
          <button class="btn btn-primary" style="margin-top:24px" onClick={start}>{first ? 'Start my first round' : `Start a round · ${roundNew ? `${roundNew} new` : ''}${roundNew && roundRev ? ' + ' : ''}${roundRev ? `${roundRev} reviews` : ''}`} {Icon.arrow}</button>
        ) : (
          <>
            <button class="btn btn-primary" style="margin-top:24px" onClick={practise}>Practise what you know {Icon.arrow}</button>
            <p style="margin:12px 0 0;font-size:14px;color:var(--muted);line-height:1.5">Today's work is done. Practice picks your weakest words and never pushes anything further away.</p>
            {remaining > 0 && <button class="btn btn-ghost" style="margin-top:12px" onClick={startExtra}>Learn 10 more words</button>}
          </>
        )}
        {due > BACKLOG && <p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:var(--saffron-ink)">{due} words are waiting. Rounds now bring 5 new words instead of 10 until the pile is smaller — recalling what you have is worth more right now.</p>}
        {state.focus !== null && state.focus !== undefined && unitProgress(state, state.focus).known < unitProgress(state, state.focus).total && <p style="margin:12px 0 0;font-size:14px;color:var(--muted)">Next new words come from <strong style="color:var(--ink)">{content.units[state.focus].title}</strong>. <button class="link-btn" style="font-size:14px;padding:0" onClick={() => go('path')}>Change</button></p>}
        {L.code === 'zh' && state.introduced.length >= 10 && (
          <div class="zh-extras">
            <button class="zh-extra" onClick={tones}><strong>Tones</strong><span>Train your ear · 3 min</span></button>
            <button class="zh-extra" onClick={writing}><strong>写 Write</strong><span>Characters stroke by stroke</span></button>
          </div>
        )}
        {toughN >= 3 && <button class="tough-call" onClick={tough}><strong>{toughN} tough words</strong><span>A 5-minute session to fix the words you keep missing</span>{Icon.arrow}</button>}
        <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:10px">
          {!doneToday && !tired && <button class="link-btn" onClick={startBusy}>Busy day? 5 minutes</button>}
          <button class="link-btn" onClick={() => go('stories')}>Read a story instead</button>
          <button class="link-btn" onClick={() => go('path')}>Skip what you know</button>
        </div>

        <WeekCard state={state} />
        <div style="margin-top:auto;padding-top:24px">
          <div style="display:flex;justify-content:space-between;font-size:14px;color:var(--muted)"><span>On the way to <strong style="color:var(--ink);font-weight:600">{lvl.next.name}</strong></span><span class="num">{state.introduced.length} / {lvl.next.words.toLocaleString('en').replace(',', ' ')} words</span></div>
          <div aria-hidden="true" style="height:4px;border-radius:2px;background:var(--line);margin-top:10px"><div style={{ width: `${Math.max(1.5, lvl.progress * 100)}%`, height: '100%', borderRadius: 2, background: 'var(--sage)' }} /></div>
          <p style="margin:8px 0 0;font-size:13px;color:var(--muted)">{remaining ? `${content.words.length} words in this version · about ${Math.ceil(remaining / goal)} days of new words left at your pace.` : 'More words arrive with the next update.'}</p>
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
        <span style="font-size:14px;font-weight:600">This week · {w.active} of {goal} days</span>
        {streak > 1 && <span style="font-size:13px;color:var(--saffron-ink);font-weight:600">{streak}-day streak</span>}
      </div>
      <div class="week-dots" role="img" aria-label={`Practised ${w.active} days this week`}>
        {w.days.map((d, i) => <span class={'wd' + (d.done ? ' done' : '') + (d.isToday ? ' today' : '') + (d.future ? ' future' : '')}><i>{letters[i]}</i></span>)}
      </div>
      <p style="margin:8px 0 0;font-size:13px;color:var(--muted)">{w.minutes} min · {w.words} new words{w.total ? ` · ${Math.round((w.right / w.total) * 100)} % right` : ''}{w.active >= goal ? ' · weekly goal reached' : ''}</p>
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
    <section class="recap rise" aria-label="Last week">
      <div style="flex:1;min-width:0">
        <p style="margin:0;font-size:13px;font-weight:600;color:var(--sage-deep);text-transform:uppercase;letter-spacing:.06em">Last week</p>
        <p style="margin:4px 0 0;font-size:18px;line-height:1.45"><strong>{last.words}</strong> new words, <strong>{last.minutes}</strong> minutes over <strong>{last.active}</strong> day{last.active === 1 ? '' : 's'}{last.total ? <>, <strong>{Math.round((last.right / last.total) * 100)} %</strong> right</> : ''}. {last.active >= (state.settings.weekGoal || 5) ? 'Goal reached — that is how memories stick.' : 'Short daily sessions beat long ones: aim for 5 days this week.'}</p>
      </div>
      <button class="btn btn-ghost btn-small" onClick={close}>Got it</button>
    </section>
  );
}

export function Stories({ state, read, talk }) {
  const open = new Set(unlockedStories(state).map((s) => s.id));
  const known = new Set(state.introduced);
  return (
    <main class="page">
      <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Stories</h1>
      <p style="margin:8px 0 0;font-size:16px;color:var(--muted);max-width:52ch;line-height:1.5">Each story opens once you know almost every word in it. New stories arrive with new word packs.</p>
      <ul style="list-style:none;margin:30px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px">
        {content.stories.map((s) => {
          const ws = s.paras.flatMap((p) => p.segs.filter((x) => x.kind === 'word'));
          const k = ws.filter((x) => x.name || (x.w !== undefined && known.has(x.w))).length;
          const isOpen = open.has(s.id);
          return (
            <li>
              <button class="paper" disabled={!isOpen} onClick={() => read(s)} style={`width:100%;text-align:left;border:0;padding:24px 26px;opacity:${isOpen ? 1 : 0.7};transition:transform 160ms var(--ease-out)`}>
                <span lang={L.code} class="sv" style="display:block;font-size:26px;font-weight:600">{accText(s.title)}</span>
                <span class="num" style="display:block;margin-top:6px;font-size:14px;color:var(--muted)">{s.wordCount} words · you know {Math.round((k / ws.length) * 100)} %</span>
                <span style={`display:block;margin-top:14px;font-size:15px;font-weight:600;color:${isOpen ? 'var(--falu)' : 'var(--muted)'}`}>{isOpen ? (state.storiesRead.includes(s.id) ? 'Read again' : 'Read it now') : `Opens after unit ${s.after}: ${content.units[s.after - 1].title}`}</span>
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
  solid: { c: 'var(--sage)', label: 'Solid' },
  settling: { c: 'var(--sage-mid)', label: 'Settling in' },
  fragile: { c: 'var(--saffron)', label: 'Fragile, back soon' },
  unseen: { c: 'var(--line)', label: 'Not met yet' },
};

function when(ts) {
  const d = Math.round((ts - Date.now()) / 86400000);
  if (d <= 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d < 30) return `in ${d} days`;
  return `in about ${Math.round(d / 30)} month${d >= 60 ? 's' : ''}`;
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
        <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Every word you know</h1>
        <p style="margin:8px 0 0;font-size:16px;color:var(--muted);line-height:1.5;max-width:54ch">{known} of {words.length} words met so far. The line under each word shows how solid it is in your memory.</p>
        <div style="margin-top:20px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          {[['all', 'All'], ['tough', 'Tough'], ['fragile', 'Fragile'], ['settling', 'Settling'], ['solid', 'Solid']].filter(([k]) => k !== 'tough' || toughSet.size).map(([k, l]) => (
            <button class="chip" aria-pressed={filter === k ? 'true' : 'false'} onClick={() => setFilter(k)}>{l}{k === 'tough' ? ` · ${toughSet.size}` : k !== 'all' && counts[k] !== undefined ? ` · ${counts[k]}` : ''}</button>
          ))}
          <label class="sr" for="wsearch">Find a word</label>
          <input id="wsearch" type="search" placeholder="Find a word…" value={q} onInput={(e) => setQ(e.currentTarget.value)} style="flex:1 1 140px;min-width:140px;height:40px;border-radius:20px;border:1px solid var(--line);background:#fff;padding:0 16px;font-size:15px" />
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
          {toughSet.size > 0 && <button class="btn btn-ghost btn-small" onClick={tough}>Work on {toughSet.size} tough word{toughSet.size === 1 ? '' : 's'}</button>}
          {counts.fragile > 0 && <button class="btn btn-ghost btn-small" onClick={practise}>Practise my weakest words</button>}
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
            <div style="display:flex;align-items:center;gap:10px"><span lang={L.code} class="sv" style="font-size:32px;font-weight:600">{acc(w.lemma)}</span><span style="font-size:13px;color:var(--muted)">{w.kind}</span><span style="margin-left:auto"><SpeakBtn text={w.lemma} size={40} label="Listen to the word" /></span></div>
            <p style="margin:4px 0 0;font-size:16px;line-height:1.45">{w.en}</p>
            <p lang={L.code} class="sv" style="margin:10px 0 0;font-size:18px;color:var(--ink-2)">{w.ex[0].segs.map((s) => s.t).join('')}</p>
            {(state.hooks || {})[w.id] && <p style="margin:10px 0 0;font-size:14px;color:var(--ink-2)"><strong>Your hook:</strong> {state.hooks[w.id]}</p>}
            {toughSet.has(w.id) && <p style="margin:8px 0 0;font-size:13px;font-weight:600;color:var(--saffron-ink)">Tough word — in your next tough-word session</p>}
            <p style="margin:12px 0 0;font-size:14px;color:var(--muted)">{card ? `Next review ${when(card.due)} · reviewed ${card.reps} time${card.reps === 1 ? '' : 's'}` : state.introduced.includes(w.id) ? 'Met, not written yet' : 'Coming in a later session'}</p>
          </div>
        ) : null}

        <h2 style="margin:0;font-size:15px;font-weight:600;color:var(--muted)">Road to B2</h2>
        <ol style="list-style:none;margin:16px 0 0;padding:0">
          {LEVELS.map((l) => {
            const reached = known >= l.words, here = l === lvl.next;
            return (
              <li style="display:flex;gap:14px;padding-bottom:16px">
                <span aria-hidden="true" style={`width:14px;height:14px;margin-top:4px;border-radius:50%;flex-shrink:0;box-sizing:border-box;${reached ? 'background:var(--sage)' : here ? 'background:var(--paper);border:4px solid var(--sage)' : 'border:2px solid #B6BBB4'}`} />
                <span><strong style="font-size:17px">{l.name}</strong>{here ? <span style="font-size:13px;font-weight:600;color:var(--sage)"> next</span> : null}<span style="display:block;font-size:14px;color:var(--muted)">about {l.words.toLocaleString('en').replace(',', ' ')} words</span></span>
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
        <p style="margin:14px 0 0;font-size:18px;line-height:1.55;color:var(--ink-2)">Lagom teaches you to read and write {L.name}, starting with the words people use most. Every new word arrives inside a sentence you can already understand, and comes back just before you would forget it.</p>
        <p style="margin:10px 0 0;font-size:16px;line-height:1.55;color:var(--muted)">About 30 minutes a day at full pace, in rounds of 10 words. Everything stays on this iPad and works offline.</p>
        <label for="name" style="display:block;margin-top:34px;font-size:15px;font-weight:600">What should we call you?</label>
        <input id="name" value={name} onInput={(e) => setName(e.currentTarget.value)} maxLength={30} autocomplete="given-name" autocapitalize="words" enterkeyhint="go" placeholder="Your first name"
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
          <option value="">Lagom voice (natural)</option>
          {voices.map((v) => <option value={v.voiceURI}>iPad: {v.name}</option>)}
        </select>
      </label>
      <p style="margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">The Lagom voice is recorded into the app and works offline. Choosing a voice plays a sample.</p>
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
      <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Settings</h1>
      <p style="margin:8px 0 0;font-size:16px;color:var(--muted);max-width:56ch;line-height:1.5">These settings are for {L.name}. Each language and subject keeps its own.</p>
      <div class="settings-grid">
      <section class="paper settings-card">
        <h2>You and your pace</h2>
        
        <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:15px">
          <span style="display:flex;align-items:center;gap:8px">Learning <Flag code={L.code} /> <strong>{L.name}</strong></span>
          <button class="btn btn-ghost btn-small" onClick={() => go && go('lang')}>Languages & subjects</button>
        </div>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Your name
          <input value={state.settings.name} maxLength={30} autocomplete="given-name" onChange={(e) => { const v = e.currentTarget.value.trim(); setState((s) => ({ ...s, settings: { ...s.settings, name: v } })); }} style="width:150px;height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;padding:0 10px" />
        </label>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">New words a day
          <select value={state.settings.newPerDay} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, newPerDay: Number(e.currentTarget.value) } }))} style="height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;padding:0 10px">
            {[10, 20, 30, 35, 40, 50].map((n) => <option value={n}>{n}</option>)}
          </select>
        </label>
        <VoicePicker state={state} setState={setState} />
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Read new words aloud
          <input type="checkbox" checked={state.settings.autoSpeak !== false} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, autoSpeak: e.currentTarget.checked } }))} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>
        {L.code === 'zh' && (
          <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Show pinyin above the characters <span lang="zh">(<ruby>你好<rt>nǐhǎo</rt></ruby>)</span></span>
            <input type="checkbox" checked={state.settings.pinyin !== false} onChange={(e) => { const v = e.currentTarget.checked; setState((s) => ({ ...s, settings: { ...s.settings, pinyin: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
          </label>
        )}
        {L.code === 'ru' && (
          <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Show stress marks <span lang="ru" style="font-family:var(--serif)">(молоко́)</span></span>
            <input type="checkbox" checked={state.settings.stress !== false} onChange={(e) => { const v = e.currentTarget.checked; setStressShown(v); setState((s) => ({ ...s, settings: { ...s.settings, stress: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
          </label>
        )}
      </section>
      <section class="paper settings-card">
        <h2>Exercises</h2>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Say it aloud after the voice <span style="color:var(--muted)">(no microphone)</span></span>
          <input type="checkbox" checked={!!state.settings.aloud} onChange={(e) => { const v = e.currentTarget.checked; setAloud(v); setState((s) => ({ ...s, settings: { ...s.settings, aloud: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px"><span>Speaking with the microphone <span style="color:var(--muted)">{canRecognise() ? '(needs internet)' : '(not available in this browser)'}</span></span>
          <input type="checkbox" disabled={!canRecognise()} checked={canRecognise() && state.settings.speaking !== false} onChange={(e) => { const v = e.currentTarget.checked; setSpeakingPref(v); setState((s) => ({ ...s, settings: { ...s.settings, speaking: v } })); }} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>
        <Reminder />
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Listening exercise
          <input type="checkbox" checked={state.settings.listening} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, listening: e.currentTarget.checked } }))} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>

      </section>
      <section class="paper settings-card">
        <h2>Your progress</h2>
        <div style="margin-top:12px;display:flex;flex-direction:column;gap:10px">
          <button class="btn btn-ghost btn-small" onClick={async () => { if (await exportFile(state)) { setState((s) => ({ ...s, lastBackup: Date.now() })); setMsg('Saved. Choose “Save to Files” and keep it in iCloud Drive.'); } }}>{Icon.down}Save a copy of my progress</button>
          <button class="btn btn-ghost btn-small" onClick={() => fileRef.current && fileRef.current.click()}>{Icon.up}Restore from a copy</button>
          <input ref={fileRef} type="file" accept="application/json,.json" class="sr" onChange={async (e) => {
            const el = e.currentTarget; const f = el.files[0]; if (!f) return;
            try { const s = await importFile(f); if (confirm('Replace the progress on this iPad with this copy?')) { setState(() => s); setMsg('Progress restored.'); } }
            catch (err) { setMsg(err.message || 'That file could not be read.'); }
            el.value = '';
          }} />
          <div class="sync-box">
            <p style="margin:0;font-size:15px;font-weight:600">Use Lagom on two devices</p>
            <p style="margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">On this device tap “Send to my other device” and choose AirDrop (or Messages). On the other one, open Lagom, then “Merge from my other device” and pick the file. Words, reviews and stories from both are kept.</p>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-ghost btn-small" onClick={async () => { if (await exportFile(state)) setMsg('Sent. On the other device, choose “Merge from my other device”.'); }}>{Icon.up}Send to my other device</button>
              <button class="btn btn-ghost btn-small" onClick={() => mergeRef.current && mergeRef.current.click()}>{Icon.down}Merge from my other device</button>
            </div>
            <input ref={mergeRef} type="file" accept="application/json,.json" class="sr" onChange={async (e) => {
              const el = e.currentTarget; const f = el.files[0]; if (!f) return;
              try { const other = await importFile(f); const before = state.introduced.length; setState((s) => mergeStates(s, other)); setMsg(`Merged. You now have ${new Set([...state.introduced, ...(other.introduced || [])]).size} words (${before} before).`); }
              catch (err) { setMsg(err.message || 'That file could not be read.'); }
              el.value = '';
            }} />
          </div>
          {msg && <p role="status" style="margin:4px 0 0;font-size:14px;line-height:1.45;color:var(--sage-deep)">{msg}</p>}
          <p style="margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">Saved on this iPad after every answer. Keep a copy in Files now and then, in case the iPad is reset. Version 5.2 · Swedish, Russian, French, Italian, Spanish and Chinese, plus general knowledge and critical thinking, each with its own progress.</p>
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
      <h1 style="margin:0;font-weight:700;font-size:36px;letter-spacing:-0.025em">Your path</h1>
      <p style="margin:8px 0 0;font-size:16px;color:var(--muted);max-width:60ch;line-height:1.5">Words come in order of how often {L.speakers} use them, grouped in small themes. Already know some {L.name}? Take a quick check and skip a theme or a whole step. Want a theme now? Make it next — words from themes you skipped show pale in its sentences, tap them to see.</p>
      <div style="margin-top:26px;display:flex;flex-direction:column;gap:14px">
        {steps.map((st, si) => {
          const prog = st.units.reduce((a, u) => { const p = unitProgress(state, u); return { k: a.k + p.known, t: a.t + p.total }; }, { k: 0, t: 0 });
          const isOpen = open === si;
          const done = prog.k === prog.t;
          return (
            <section class="paper" style="padding:0;overflow:hidden">
              <button class="step-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : si)}>
                <span class="step-badge" style={done ? 'background:var(--sage);color:#fff' : ''}>{st.level}<small>{st.n}</small></span>
                <span style="flex:1;text-align:left"><span style="display:block;font-size:19px;font-weight:600">{st.level} · step {st.n}</span><span class="num" style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">{st.units.length} themes · {prog.k}/{prog.t} words</span></span>
                <span aria-hidden="true" class="step-bar" style="width:120px;height:5px;border-radius:3px;background:var(--line);overflow:hidden"><span style={{ display: 'block', height: '100%', width: `${(prog.k / prog.t) * 100}%`, background: 'var(--sage)' }} /></span>
                <span aria-hidden="true" style={`transition:transform 200ms var(--ease-out);transform:rotate(${isOpen ? 90 : 0}deg);color:var(--muted)`}>›</span>
              </button>
              {isOpen && (
                <div class="rise" style="padding:4px 22px 20px">
                  {!done && <div style="display:flex;justify-content:flex-end;margin:0 0 6px"><button class="btn btn-ghost btn-small" onClick={() => check(st.units.filter((u) => unitProgress(state, u).known < unitProgress(state, u).total), 20)}>I know this step — quick check</button></div>}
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
                              {!isFocus && <button class="btn btn-ghost btn-small" onClick={() => learnUnit(u)}>Learn next</button>}
                              <button class="btn btn-ghost btn-small" onClick={() => check([u], 10)}>Skip</button>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {!done && (
                    <p style="margin:14px 0 0;font-size:13px;color:var(--muted)">
                      Sure you know it all? <button class="link-btn" style="font-size:13px;padding:0" onClick={() => setConfirm(si)}>Mark the whole step as known without a check</button>
                    </p>
                  )}
                  {confirm === si && (
                    <div class="rise" style="margin-top:10px;padding:14px 16px;border-radius:12px;background:var(--paper-2);display:flex;flex-wrap:wrap;gap:12px;align-items:center">
                      <span style="flex:1;min-width:240px;font-size:15px">{prog.t - prog.k} words will count as known and come back for a light check in a few days.</span>
                      <button class="btn btn-ghost btn-small" onClick={() => setConfirm(null)}>Cancel</button>
                      <button class="btn btn-primary btn-small" onClick={() => { setState((s) => markKnown(s, st.units.flatMap((u) => content.units[u].words))); setConfirm(null); }}>Mark as known</button>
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
      <p style="margin:6px 0 0;font-size:15px;color:var(--muted);max-width:60ch;line-height:1.5">{notes().length} short notes. Each appears once in a round, just before the first word that needs it. Read them again here any time.</p>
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
        <h1 style="margin:28px 0 0;font-weight:700;font-size:clamp(34px,5vw,44px);letter-spacing:-0.025em;line-height:1.1">{current ? 'Languages & subjects' : 'What do you want to learn?'}</h1>
        <p style="margin:12px 0 0;font-size:17px;line-height:1.55;color:var(--ink-2);max-width:56ch">Each one keeps its own progress. Switch any time — nothing is lost.</p>
        <div style="margin-top:28px;display:flex;flex-direction:column;gap:12px">
          {Object.values(LANGS).map((l) => (
            <button class={'paper lang-card' + (l.code === current ? ' on' : '')} onClick={() => pick(l.code)}>
              <Flag code={l.code} size={34} />
              <span style="flex:1;text-align:left">
                <span lang={l.code} style="display:block;font-family:var(--serif);font-size:26px;font-weight:600">{l.native}</span>
                <span style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">{l.name} from {l.from || 'English'}{l.band ? ` · ${l.band}` : ''}{progress[l.code] ? ` · ${progress[l.code]} words learnt` : ''}</span>
              </span>
              <span style="font-size:14px;font-weight:600;color:var(--sage-deep)">{l.code === current ? 'Learning now' : progress[l.code] ? 'Continue' : 'Start'}</span>
            </button>
          ))}
        </div>
        <h2 style="margin:40px 0 0;font-size:22px;letter-spacing:-0.01em">Body <span style="font-weight:400;color:var(--muted);font-size:16px">· in French</span></h2>
        <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
          <button class={'paper lang-card' + (current === 't:muscu' ? ' on' : '')} onClick={() => pick('t:muscu')}>
            <span class="know-badge" aria-hidden="true">◆</span>
            <span style="flex:1;text-align:left">
              <span lang="fr" style="display:block;font-family:var(--serif);font-size:24px;font-weight:600">Musculation et mobilité</span>
              <span lang="fr" style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">Salle et maison, routine épaule, minuteur de repos et carnet de progression.</span>
            </span>
            <span style="font-size:14px;font-weight:600;color:var(--sage-deep)">{current === 't:muscu' ? 'Now' : 'Open'}</span>
          </button>
        </div>
        <h2 style="margin:40px 0 0;font-size:22px;letter-spacing:-0.01em">Beyond languages <span style="font-weight:400;color:var(--muted);font-size:16px">· in French</span></h2>
        <p style="margin:6px 0 0;font-size:15px;line-height:1.5;color:var(--ink-2);max-width:56ch">The same memory science, for knowledge that serves everywhere.</p>
        <div style="margin-top:16px;display:flex;flex-direction:column;gap:12px">
          {MODULES.map((m) => { const k = 'k:' + m.id; const n = knowProgress(m.id); return (
            <button class={'paper lang-card' + (k === current ? ' on' : '')} onClick={() => pick(k)}>
              <span class="know-badge" aria-hidden="true">{m.id === 'culture' ? '✦' : m.id === 'pensee' ? '?' : m.id === 'montagne' ? '▲' : '•'}</span>
              <span style="flex:1;text-align:left">
                <span lang="fr" style="display:block;font-family:var(--serif);font-size:24px;font-weight:600">{m.title}</span>
                <span lang="fr" style="display:block;margin-top:2px;font-size:14px;color:var(--muted)">{m.blurb}{n ? ` · ${n} cartes vues` : ''}</span>
              </span>
              <span style="font-size:14px;font-weight:600;color:var(--sage-deep)">{k === current ? 'Now' : n ? 'Continue' : 'Start'}</span>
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
      {done ? <>{Icon.check} All {p.total} sentences saved for offline listening.</>
        : p.running ? <>Saving the voice for offline use… {p.done} of {p.total}</>
        : <>{p.done} of {p.total} sentences saved offline. <button class="link-btn" style="font-size:13px;padding:0" onClick={() => prefetchAudio()}>Finish now</button></>}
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
        <span style="display:block;font-size:13px;font-weight:600;color:var(--saffron-ink);text-transform:uppercase;letter-spacing:.05em">Letters · part {next + 1} of {ALPHABET.length} · {ALPHABET[next].minutes} min</span>
        <span style="display:block;margin-top:6px;font-size:21px;font-weight:600">{next ? ALPHABET[next].title : 'Read Russian in a few minutes a day'}</span>
        <span style="display:block;margin-top:4px;font-size:15px;line-height:1.5;color:var(--muted)">{next ? `${learnt} of 33 letters so far. ` : 'Eight short parts, one or two a day. '}You can learn words at the same time: Latin letters appear under Russian until you know all of its letters.</span>
      </span>
      <span style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
        <button class="btn btn-primary" style="min-width:240px" onClick={() => open(next)}>{next ? `Part ${next + 1}` : 'Start with 5 letters'} {Icon.arrow}</button>
        <button class="link-btn" style="font-size:14px" onClick={skip}>I can already read Cyrillic</button>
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
          <strong style="display:block;font-size:17px">Keep Lagom on your Home Screen</strong>
          <span style="display:block;margin-top:3px;font-size:15px;line-height:1.45;color:var(--muted)">You are in Safari, which can erase a website’s data after about a week without a visit. Tap the Share button, then “Add to Home Screen”, and open Lagom from there.</span>
        </> : <>
          <strong style="display:block;font-size:17px">Save a copy of your progress</strong>
          <span style="display:block;margin-top:3px;font-size:15px;line-height:1.45;color:var(--muted)">Your {state.introduced.length} words live only on this device. Once a week, keep a copy in Files (iCloud Drive) so a lost or reset device costs you nothing.</span>
        </>}
      </span>
      <span style="display:flex;gap:10px;align-items:center">
        {due && <button class="btn btn-primary btn-small" onClick={save}>Save a copy</button>}
        <button class="link-btn" style="font-size:14px" onClick={() => { setHide(true); if (due) setState((s) => ({ ...s, lastBackup: Date.now() - WEEK + 86400000 })); }}>Later</button>
      </span>
    </section>
  );
}

function Reminder() {
  const [time, setTime] = useState('19:00');
  const [done, setDone] = useState(false);
  return (
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
      <span style="display:block;font-size:15px">Daily reminder</span>
      <span style="display:block;margin-top:2px;font-size:13px;color:var(--muted);line-height:1.45">Adds a repeating 15-minute event to your calendar. Works offline; delete it in Calendar any time.</span>
      <span style="margin-top:8px;display:flex;gap:10px;align-items:center">
        <input type="time" value={time} onInput={(e) => setTime(e.currentTarget.value)} aria-label="Reminder time" style="font:inherit;font-size:16px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:#fff" />
        <button class="btn btn-ghost btn-small" onClick={() => { calendarReminder(time); setDone(true); }}>Add to my calendar</button>
      </span>
      {done && <span role="status" style="display:block;margin-top:6px;font-size:13px;color:var(--sage-deep)">Open the file, then tap “Add All” in Calendar.</span>}
    </div>
  );
}

// Russian cases on one card: the question each answers, what it is for, and the endings for three common words
const CASES = [
  ['Nominative', 'кто? что?', 'the subject', 'ма́ма', 'брат', 'я'],
  ['Genitive', 'кого́? чего́?', 'of; after нет, у, мно́го', 'ма́мы', 'бра́та', 'меня́'],
  ['Dative', 'кому́? чему́?', 'to, for; мне нра́вится', 'ма́ме', 'бра́ту', 'мне'],
  ['Accusative', 'кого́? что?', 'the object; в/на + where to', 'ма́му', 'бра́та', 'меня́'],
  ['Instrumental', 'кем? чем?', 'with; by; рабо́тать кем', 'ма́мой', 'бра́том', 'мной'],
  ['Prepositional', 'о ком? где?', 'about; в/на + where', 'о ма́ме', 'о бра́те', 'обо мне'],
];
export function CaseTable() {
  return (
    <section class="paper case-card">
      <h3 style="margin:0;font-size:19px;font-weight:700">The six cases at a glance</h3>
      <p style="margin:4px 0 12px;font-size:14px;color:var(--muted);line-height:1.45">A Russian noun changes its ending to show its role. You don’t need to learn this table: the endings come with the words. Use it to look things up.</p>
      <div class="case-scroll">
        <table class="case-table">
          <thead><tr><th>Case</th><th>Asks</th><th>Used for</th><th lang="ru">ма́ма</th><th lang="ru">брат</th><th lang="ru">я</th></tr></thead>
          <tbody>{CASES.map((r) => <tr><th scope="row">{r[0]}</th><td lang="ru">{r[1]}</td><td>{r[2]}</td><td lang="ru">{r[3]}</td><td lang="ru">{r[4]}</td><td lang="ru">{r[5]}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

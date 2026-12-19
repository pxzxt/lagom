import { useState, useMemo, useRef, useEffect } from 'preact/hooks';
import { content, words, dueWords, newLeftToday, nextNewWords, coverage, levelInfo, LEVELS, strength, unlockedStories, today, newToday, ROUND_NEW, ROUND_REVIEWS } from './engine.js';
import { Sv, Icon, SpeakBtn, swedishVoices, setVoiceName, speak } from './ui.jsx';
import { exportFile, importFile } from './store.js';

export function Rail({ route, go }) {
  const item = (id, label, icon) => (
    <button class="nav-item" aria-current={route === id ? 'page' : undefined} onClick={() => go(id)}>{icon}{label}</button>
  );
  return (
    <nav class="rail" aria-label="Main">
      <div class="wordmark">lagom</div>
      {item('today', 'Today', Icon.home)}
      {item('stories', 'Stories', Icon.book)}
      {item('words', 'Words', Icon.words)}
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

export function Today({ state, start, startExtra, practise, go }) {
  const known = useMemo(() => new Set(state.introduced), [state.introduced]);
  const due = dueWords(state).length;
  const remaining = nextNewWords(state, 99999).length;
  const left = Math.min(newLeftToday(state), remaining);
  const goal = state.settings.newPerDay;
  const learned = newToday(state);
  const cov = coverage(state.introduced);
  const preview = content.stories.find((s) => !state.storiesRead.includes(s.id)) || content.stories[content.stories.length - 1];
  const pWords = preview.paras.flatMap((p) => p.segs.filter((s) => s.kind === 'word'));
  const pKnown = pWords.filter((s) => s.name || (s.w !== undefined && known.has(s.w))).length;
  const lvl = levelInfo(state.introduced.length);
  const first = state.introduced.length === 0;
  const doneToday = !due && !left;
  const roundNew = Math.min(ROUND_NEW, left), roundRev = Math.min(ROUND_REVIEWS, due);
  const minutes = Math.max(3, Math.round(due * 0.2 + left * 0.9));
  const hour = new Date().getHours();
  const hello = hour < 10 ? 'God morgon' : hour >= 18 ? 'God kväll' : 'Hej';

  return (
    <main class="page" style="display:flex;flex-wrap:wrap;gap:32px 40px">
      <div style="flex:1.55 1 440px;min-width:0;display:flex;flex-direction:column">
        <h1 lang="sv" style="margin:0;font-weight:700;font-size:40px;letter-spacing:-0.025em;line-height:1.1">{hello}{state.settings.name ? `, ${state.settings.name}` : ''}.</h1>
        <p style="margin:10px 0 0;font-size:18px;color:var(--muted);line-height:1.45;max-width:46ch">
          {first ? <>This is your first story. Each round inks in more of its words, until you can read all of it.</>
            : <>You can already read <strong style="color:var(--ink);font-weight:600">{Math.round(cov * 100)} words out of every 100</strong> in everyday Swedish.</>}
        </p>
        <figure class="paper" style="margin:28px 0 0;flex:1;padding:32px 38px 24px;display:flex;flex-direction:column">
          <figcaption style="font-size:14px;color:var(--muted);display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span lang="sv" class="sv" style="font-size:20px;color:var(--ink);font-weight:600">{preview.title}</span> · you know <span class="num">{pKnown}</span> of <span class="num">{pWords.length}</span> words</figcaption>
          <div lang="sv" class="sv" style="margin-top:14px;font-size:clamp(21px,2.2vw,25px);line-height:1.6">
            {preview.paras.slice(0, 4).map((p) => <p style="margin:0 0 4px"><Sv segs={p.segs} known={known} /></p>)}
          </div>
          <Legend />
        </figure>
      </div>

      <aside style="flex:1 1 300px;min-width:0;display:flex;flex-direction:column;padding-top:6px">
        <h2 style="margin:0;font-size:15px;font-weight:600;color:var(--muted)">Today</h2>
        <div style="margin-top:12px;display:flex;align-items:baseline;justify-content:space-between">
          <span style="font-size:17px;font-weight:600">New words</span>
          <span class="num" style="font-size:15px;color:var(--ink-2)"><strong style="font-size:22px;color:var(--ink)">{learned}</strong> / {goal}</span>
        </div>
        <div aria-hidden="true" style="height:6px;border-radius:3px;background:var(--line);margin-top:10px;overflow:hidden"><div style={{ width: `${Math.min(100, (learned / goal) * 100)}%`, height: '100%', background: 'var(--saffron)', borderRadius: 3, transition: 'width 400ms var(--ease-out)' }} /></div>
        <ul style="list-style:none;margin:20px 0 0;padding:0;border-bottom:1px solid var(--line)">
          <li class="list-row"><span class="num" style="width:52px;font-size:28px;font-weight:700;letter-spacing:-0.02em">{due}</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">Words to recall</span><span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{due ? 'Each one just before you would forget it' : 'Nothing is fading right now'}</span></span></li>
          <li class="list-row"><span class="num" style="width:52px;font-size:28px;font-weight:700;letter-spacing:-0.02em;color:var(--saffron-ink)">{left}</span><span style="flex:1"><span style="display:block;font-size:16px;font-weight:600">New words left today</span><span style="display:block;font-size:14px;color:var(--muted);margin-top:2px">{left ? `In rounds of ${ROUND_NEW}, about ${minutes} min in all` : remaining ? 'Daily goal reached.' : 'You have every word in this version.'}</span></span></li>
        </ul>
        {!doneToday ? (
          <button class="btn btn-primary" style="margin-top:24px" onClick={start}>{first ? 'Start my first round' : `Start a round · ${roundNew ? `${roundNew} new` : ''}${roundNew && roundRev ? ' + ' : ''}${roundRev ? `${roundRev} reviews` : ''}`} {Icon.arrow}</button>
        ) : (
          <>
            <button class="btn btn-primary" style="margin-top:24px" onClick={practise}>Practise what you know {Icon.arrow}</button>
            <p style="margin:12px 0 0;font-size:14px;color:var(--muted);line-height:1.5">Today's work is done. Practice picks your weakest words and never pushes anything further away.</p>
            {remaining > 0 && <button class="btn btn-ghost" style="margin-top:12px" onClick={startExtra}>Learn 10 more words</button>}
          </>
        )}
        <button class="link-btn" style="align-self:flex-start;margin-top:10px" onClick={() => go('stories')}>Read a story instead</button>

        <div style="margin-top:auto;padding-top:24px">
          <div style="display:flex;justify-content:space-between;font-size:14px;color:var(--muted)"><span>On the way to <strong style="color:var(--ink);font-weight:600">{lvl.next.name}</strong></span><span class="num">{state.introduced.length} / {lvl.next.words.toLocaleString('en').replace(',', ' ')} words</span></div>
          <div aria-hidden="true" style="height:4px;border-radius:2px;background:var(--line);margin-top:10px"><div style={{ width: `${Math.max(1.5, lvl.progress * 100)}%`, height: '100%', borderRadius: 2, background: 'var(--sage)' }} /></div>
          <p style="margin:8px 0 0;font-size:13px;color:var(--muted)">{remaining ? `${content.words.length} words in this version · about ${Math.ceil(remaining / goal)} days of new words left at your pace.` : 'More words arrive with the next update.'}</p>
        </div>
      </aside>
    </main>
  );
}

export function Stories({ state, read }) {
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
                <span lang="sv" class="sv" style="display:block;font-size:26px;font-weight:600">{s.title}</span>
                <span class="num" style="display:block;margin-top:6px;font-size:14px;color:var(--muted)">{s.wordCount} words · you know {Math.round((k / ws.length) * 100)} %</span>
                <span style={`display:block;margin-top:14px;font-size:15px;font-weight:600;color:${isOpen ? 'var(--falu)' : 'var(--muted)'}`}>{isOpen ? (state.storiesRead.includes(s.id) ? 'Read again' : 'Read it now') : `Opens after unit ${s.after}: ${content.units[s.after - 1].title}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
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

export function Words({ state, setState, practise }) {
  const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState('');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const fileRef = useRef(null);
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
          {[['all', 'All'], ['fragile', 'Fragile'], ['settling', 'Settling'], ['solid', 'Solid']].map(([k, l]) => (
            <button class="chip" aria-pressed={filter === k ? 'true' : 'false'} onClick={() => setFilter(k)}>{l}{k !== 'all' && counts[k] !== undefined ? ` · ${counts[k]}` : ''}</button>
          ))}
          <label class="sr" for="wsearch">Find a word</label>
          <input id="wsearch" type="search" placeholder="Find a word…" value={q} onInput={(e) => setQ(e.currentTarget.value)} style="flex:1 1 140px;min-width:140px;height:40px;border-radius:20px;border:1px solid var(--line);background:#fff;padding:0 16px;font-size:15px" />
        </div>
        {counts.fragile > 0 && <button class="btn btn-ghost btn-small" style="margin-top:14px" onClick={practise}>Practise my weakest words</button>}
        <div class="paper" style="margin-top:16px;padding:22px 24px;display:flex;flex-wrap:wrap;gap:6px 12px;max-height:62vh;overflow:auto" lang="sv">
          {words.map((x, i) => (filter !== 'all' && st[i] !== filter) || (q && !x.lemma.includes(q.toLowerCase()) && !x.en.toLowerCase().includes(q.toLowerCase())) ? null : (
            <button onClick={() => setSel(x.id)} aria-label={`${x.lemma}: ${STRENGTH[st[i]].label}`}
              style={`border:0;background:${sel === x.id ? 'var(--ink)' : 'transparent'};color:${sel === x.id ? 'var(--paper)' : st[i] === 'unseen' ? '#9DA39C' : 'var(--ink)'};font-family:var(--serif);font-size:19px;padding:2px 4px;border-radius:6px;box-shadow:${st[i] === 'unseen' ? 'none' : `inset 0 -3px 0 ${STRENGTH[st[i]].c}`}`}>{x.lemma}</button>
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
            <div style="display:flex;align-items:center;gap:10px"><span lang="sv" class="sv" style="font-size:32px;font-weight:600">{w.lemma}</span><span style="font-size:13px;color:var(--muted)">{w.kind}</span><span style="margin-left:auto"><SpeakBtn text={w.lemma} size={40} label="Listen to the word" /></span></div>
            <p style="margin:4px 0 0;font-size:16px;line-height:1.45">{w.en}</p>
            <p lang="sv" class="sv" style="margin:10px 0 0;font-size:18px;color:var(--ink-2)">{w.ex[0].segs.map((s) => s.t).join('')}</p>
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

        <h2 style="margin:14px 0 0;font-size:15px;font-weight:600;color:var(--muted)">Settings</h2>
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
        <label style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Listening exercise
          <input type="checkbox" checked={state.settings.listening} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, listening: e.currentTarget.checked } }))} style="width:22px;height:22px;accent-color:var(--sage)" />
        </label>

        <div style="margin-top:24px;display:flex;flex-direction:column;gap:10px">
          <button class="btn btn-ghost btn-small" onClick={() => { exportFile(state); setMsg('Saved. On the iPad, choose “Save to Files” and keep it in iCloud Drive.'); }}>{Icon.down}Save a copy of my progress</button>
          <button class="btn btn-ghost btn-small" onClick={() => fileRef.current && fileRef.current.click()}>{Icon.up}Restore from a copy</button>
          <input ref={fileRef} type="file" accept="application/json,.json" class="sr" onChange={async (e) => {
            const f = e.currentTarget.files[0]; if (!f) return;
            try { const s = await importFile(f); if (confirm('Replace the progress on this iPad with this copy?')) { setState(() => s); setMsg('Progress restored.'); } }
            catch (err) { setMsg(err.message || 'That file could not be read.'); }
            e.currentTarget.value = '';
          }} />
          {msg && <p role="status" style="margin:4px 0 0;font-size:14px;line-height:1.45;color:var(--sage-deep)">{msg}</p>}
          <p style="margin:4px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">Saved on this iPad after every answer. Keep a copy in Files now and then, in case the iPad is reset. Version 1.4 · voice picker.</p>
        </div>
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
        <h1 lang="sv" class="sv" style="margin:28px 0 0;font-weight:600;font-size:clamp(40px,6vw,54px);letter-spacing:-0.015em;line-height:1.1">Välkommen.</h1>
        <p style="margin:14px 0 0;font-size:18px;line-height:1.55;color:var(--ink-2)">Lagom teaches you to read and write Swedish, starting with the words people use most. Every new word arrives inside a sentence you can already understand, and comes back just before you would forget it.</p>
        <p style="margin:10px 0 0;font-size:16px;line-height:1.55;color:var(--muted)">About 10 minutes a day. Everything stays on this iPad and works offline.</p>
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
  const pick = (v) => { setVoiceName(v); setState((s) => ({ ...s, settings: { ...s.settings, voice: v } })); setTimeout(() => speak('Hej! Jag heter Lagom. Hur mår du?'), 50); };
  return (
    <div style="margin-top:12px">
      <label for="voice" style="display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:10px">Swedish voice
        <select id="voice" value={cur} onChange={(e) => pick(e.currentTarget.value)} style="max-width:170px;height:40px;border-radius:10px;border:1px solid var(--line);background:#fff;padding:0 10px">
          <option value="">Best available</option>
          {voices.map((v) => <option value={v.voiceURI}>{v.name}</option>)}
        </select>
      </label>
      <p style="margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--muted)">{voices.length ? `${voices.length} Swedish voice${voices.length > 1 ? 's' : ''} found on this iPad. Choosing one plays a sample.` : 'No Swedish voice found yet.'}</p>
    </div>
  );
}

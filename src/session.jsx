import { useState, useMemo, useEffect, useRef } from 'preact/hooks';
import { words, Rating, grade, checkAnswer, compareSentence, sentenceText, distractors, pickExample, addDay, coverage, today } from './engine.js';
import { Sv, Icon, speak, useSwedishVoice, useAutoFocus } from './ui.jsx';

const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

function Bar({ done, total, onExit }) {
  return (
    <header class="sbar">
      <button class="icon-btn" aria-label="Pause and go back" onClick={onExit}>{Icon.close}</button>
      <div class="track" role="progressbar" aria-label="Session progress" aria-valuemin="0" aria-valuemax={total} aria-valuenow={done}><div style={{ width: `${Math.max(2, (done / Math.max(total, 1)) * 100)}%` }} /></div>
      <span class="num" style="font-size:14px;color:var(--muted)">{Math.min(done + 1, total)} of {total}</span>
    </header>
  );
}

/* ---------- meet a new word: guess first, then see it ---------- */
function Intro({ item, known, onDone }) {
  const w = words[item.w];
  const ex = w.ex[0];
  const options = useMemo(() => shuffle([w.en.split(';')[0], ...distractors(w.id)]), [item]);
  const [pick, setPick] = useState(null);
  const right = w.en.split(';')[0];
  const target = ex.segs.find((s) => s.target).t;
  return (
    <div class="stage" style="flex-direction:row;flex-wrap:wrap;gap:56px;margin-top:44px">
      <section style="flex:1.5 1 420px;min-width:0;display:flex;flex-direction:column">
        <h1 style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">New word · number {w.id + 1} of the most useful</h1>
        <p lang="sv" class="sv" style="margin:22px 0 0;font-size:clamp(34px,4.4vw,50px);line-height:1.22;letter-spacing:-0.01em"><Sv segs={ex.segs} known={known} highlight /></p>
        {pick === null ? (
          <div class="rise" style="margin-top:30px">
            <p style="margin:0 0 14px;font-size:18px;font-weight:600">What do you think <span lang="sv" class="sv" style="font-size:22px">{target}</span> means here?</p>
            <div style="display:flex;flex-direction:column;gap:10px;max-width:460px">
              {options.map((o) => <button class="choice" onClick={() => setPick(o)}>{o}</button>)}
            </div>
            <p style="margin:14px 0 0;font-size:14px;color:var(--muted)">A guess is fine. Guessing first helps the answer stay.</p>
          </div>
        ) : (
          <div class="rise">
            <p style="margin:18px 0 0;font-size:20px;color:var(--muted)">{ex.en}</p>
            <p style="margin:26px 0 0;display:flex;align-items:center;gap:10px;font-size:16px;color:var(--sage-deep)">
              {pick === right ? <>{Icon.check}<span>Your guess was right. Guessing first is what makes it stick.</span></> : <span style="color:var(--ink-2)">You guessed “{pick}”. Now you've seen it in use, it will stay better than if you'd just been told.</span>}
            </p>
            {w.ex[1] && (
              <div style="margin-top:34px;padding-top:24px;border-top:1px solid var(--line-2)">
                <p lang="sv" class="sv" style="margin:0;font-size:28px;line-height:1.3"><Sv segs={w.ex[1].segs} known={known} /></p>
                <p style="margin:6px 0 0;font-size:16px;color:var(--muted)">{w.ex[1].en}</p>
              </div>
            )}
          </div>
        )}
      </section>
      <aside style="flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:20px">
        {pick !== null && (
          <div class="rise" style="background:var(--paper-2);border-radius:16px;padding:28px 30px">
            <div style="display:flex;align-items:baseline;gap:12px"><span lang="sv" class="sv" style="font-size:42px;font-weight:600">{w.lemma}</span><span style="font-size:14px;color:var(--muted)">{w.kind}</span></div>
            <p style="margin:8px 0 0;font-size:18px;line-height:1.45">{w.en}</p>
            {w.forms.length > 1 && (
              <p lang="sv" class="sv" style="margin:20px 0 0;font-size:22px;color:var(--ink-2)">{w.forms.join(' · ')}</p>
            )}
          </div>
        )}
        <button class="btn btn-primary" style="margin-top:auto" disabled={pick === null} onClick={onDone}>Now write it yourself {Icon.arrow}</button>
      </aside>
    </div>
  );
}

/* ---------- write the word from memory ---------- */
function Write({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const [val, setVal] = useState('');
  const [hint, setHint] = useState(false);
  const [res, setRes] = useState(null);
  const [shakeN, setShakeN] = useState(0);
  const input = useAutoFocus();
  const nextRef = useRef(null);
  useEffect(() => { if (res && nextRef.current) nextRef.current.focus({ preventScroll: true }); }, [res]);

  const submit = () => {
    if (res) return onNext();
    const r = checkAnswer(val, ex.answer);
    setRes(r);
    if (r === 'wrong') setShakeN((n) => n + 1);
    onAnswer(r, hint);
  };
  const type = (c) => { setVal((v) => v + c); input.current && input.current.focus({ preventScroll: true }); };
  const color = res === 'right' ? 'var(--sage-deep)' : res === 'close' ? 'var(--saffron-ink)' : res === 'wrong' ? 'var(--wrong)' : 'var(--ink)';
  const bg = res === 'right' ? 'var(--sage-soft)' : res === 'close' ? '#F7EDD6' : res === 'wrong' ? 'var(--wrong-soft)' : undefined;

  const slot = (
    <>
      <label for="answer" class="sr">The missing Swedish word</label>
      <input id="answer" ref={input} class="answer-input" value={val} readOnly={!!res} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck={false} enterkeyhint="go"
        style={{ color, background: bg, borderBottomColor: res ? color : undefined, width: `${Math.max(4, ex.answer.length + 1.5)}ch` }}
        onInput={(e) => setVal(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} />
    </>
  );

  return (
    <form class="stage" style="align-items:center;text-align:center;padding-top:8vh" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h1 style="margin:0;font-size:20px;font-weight:500;color:var(--muted)">{ex.en}</h1>
      <p key={shakeN} lang="sv" class={'sv' + (shakeN ? ' shake' : '')} style="margin:34px 0 0;font-size:clamp(34px,4.4vw,50px);line-height:1.5;letter-spacing:-0.01em;max-width:960px">
        <Sv segs={ex.segs} known={known} slot={slot} />
      </p>
      {!res && (
        <div role="group" aria-label="Swedish letters" style="margin-top:26px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
          {['å', 'ä', 'ö'].map((c) => <button type="button" class="key" aria-label={`Type ${c}`} onClick={() => type(c)}>{c}</button>)}
          <button type="button" class="link-btn" disabled={hint} onClick={() => { setHint(true); setVal(ex.answer[0]); input.current && input.current.focus(); }}>Show the first letter</button>
        </div>
      )}
      <div style="min-height:96px;margin-top:26px;max-width:620px">
        {!res && <p style="margin:0;font-size:15px;line-height:1.5;color:var(--muted)">Pulling a word out of memory is what makes it stay. Small slips are forgiven.</p>}
        {res === 'right' && <p class="rise" role="status" style="margin:0;font-size:18px;line-height:1.5;color:var(--sage-deep)"><strong lang="sv">Rätt.</strong> {item.first ? 'Your first time writing it — it comes back tomorrow.' : 'It comes back later, just before it would fade.'}</p>}
        {res === 'close' && <p class="rise" role="status" style="margin:0;font-size:18px;line-height:1.5;color:var(--saffron-ink)"><strong>Almost.</strong> It's spelled <strong lang="sv" class="sv" style="font-size:22px">{ex.answer}</strong>. Counted, but it comes back a bit sooner.</p>}
        {res === 'wrong' && <p class="rise" role="status" style="margin:0;font-size:18px;line-height:1.5;color:var(--wrong)">It's <strong lang="sv" class="sv" style="font-size:22px">{ex.answer}</strong> — {w.en.split(';')[0]}. {item.retry ? 'It will come back soon.' : "You'll get another try in a minute."}</p>}
      </div>
      <div style="margin-top:auto;display:flex;gap:12px;width:100%;max-width:540px">
        {!res && <button type="button" class="btn btn-ghost" style="flex:1" onClick={() => { setRes('wrong'); setShakeN((n) => n + 1); onAnswer('wrong', hint); }}>I don't know it yet</button>}
        {!res ? <button type="submit" class="btn btn-primary" style="flex:1.4">Check my answer</button>
          : <button type="submit" ref={nextRef} class="btn btn-primary" style="flex:1">Next {Icon.arrow}</button>}
      </div>
    </form>
  );
}

/* ---------- optional listening ---------- */
function Listen({ item, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const text = sentenceText(ex.segs);
  const voice = useSwedishVoice();
  const [val, setVal] = useState('');
  const [plays, setPlays] = useState(0);
  const [res, setRes] = useState(null);
  const play = (rate) => { if (speak(text, rate)) setPlays((p) => p + 1); };
  return (
    <div class="stage" style="flex-direction:row;flex-wrap:wrap;gap:56px;margin-top:52px">
      <div style="flex:0 1 300px;display:flex;flex-direction:column">
        <h1 style="margin:0;font-size:28px;font-weight:700;letter-spacing:-0.02em;line-height:1.2">Listen, then write what you hear.</h1>
        <p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:var(--muted)">Optional. Uses the Swedish voice built into your iPad.</p>
        {voice === false && <p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:var(--wrong)">No Swedish voice found. On the iPad: Settings › Accessibility › Spoken Content › Voices › Swedish, then download one.</p>}
        <div style="margin-top:36px;display:flex;align-items:center;gap:16px">
          <button aria-label="Play the sentence" onClick={() => play(0.9)} style="width:96px;height:96px;border-radius:50%;border:0;background:var(--falu);color:var(--on-falu);display:flex;align-items:center;justify-content:center;box-shadow:var(--btn-lift)">{Icon.play}</button>
          <button class="btn btn-ghost btn-small" style="border-radius:24px;background:#fff" onClick={() => play(0.6)}>Slower</button>
        </div>
        <p style="margin:14px 0 0;font-size:14px;color:var(--muted)">{plays ? `Heard ${plays} time${plays > 1 ? 's' : ''}. Replay as often as you like.` : 'Tap play to hear it.'}</p>
        <button class="link-btn" style="margin-top:auto;align-self:flex-start" onClick={onNext}>Skip listening for today</button>
      </div>
      <div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column">
        {!res ? (
          <>
            <label for="dict" style="font-size:14px;font-weight:600;color:var(--muted)">What you hear</label>
            <textarea id="dict" lang="sv" value={val} onInput={(e) => setVal(e.currentTarget.value)} autocapitalize="sentences" autocorrect="off" spellcheck={false} rows="3"
              style="margin-top:10px;font-family:var(--serif);font-size:30px;line-height:1.35;padding:16px 20px;border-radius:14px;border:1px solid var(--line);background:#fff;resize:none" />
            <div style="margin-top:12px;display:flex;gap:10px">{['å', 'ä', 'ö'].map((c) => <button type="button" class="key" aria-label={`Type ${c}`} onClick={() => setVal((v) => v + c)}>{c}</button>)}</div>
            <button class="btn btn-primary" style="margin-top:auto;align-self:flex-end;width:300px" disabled={!val.trim()} onClick={() => setRes(compareSentence(val, text))}>Compare</button>
          </>
        ) : (
          <div class="rise" style="display:flex;flex-direction:column;flex:1">
            <div style="font-size:14px;font-weight:600;color:var(--muted)">What was said</div>
            <p lang="sv" class="sv" style="margin:10px 0 0;font-size:36px;line-height:1.35">{res.map((r, i) => <><span style={r.ok ? null : 'background:var(--wrong-soft);color:var(--wrong);border-radius:6px;padding:0 6px'}>{r.w}</span>{i < res.length - 1 ? ' ' : ''}</>)}</p>
            <p style="margin:10px 0 0;font-size:16px;color:var(--muted)">{ex.en}</p>
            <p style="margin:28px 0 0;padding-top:22px;border-top:1px solid var(--line-2);font-size:17px">{res.filter((r) => r.ok).length} of {res.length} words right.{res.every((r) => r.ok) ? ' Every word — lovely.' : ' The marked words are the ones to listen for.'}</p>
            <button class="btn btn-dark" style="margin-top:auto;align-self:flex-end;width:300px" onClick={onNext}>Next {Icon.arrow}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- a story ---------- */
export function Story({ story, known, onDone, doneLabel = 'Finish the story' }) {
  const [showEn, setShowEn] = useState({});
  const [pick, setPick] = useState(null);
  const options = useMemo(() => shuffle(story.question.options.map((o, i) => ({ o, i }))), [story]);
  const knownCount = story.paras.reduce((a, p) => a + p.segs.filter((s) => s.kind === 'word' && (s.name || (s.w !== undefined && known.has(s.w)))).length, 0);
  return (
    <div class="stage" style="flex-direction:row;flex-wrap:wrap;gap:48px;margin-top:36px">
      <article lang="sv" style="flex:1 1 480px;min-width:0">
        <h1 class="sv" style="margin:0;font-weight:600;font-size:40px;letter-spacing:-0.01em">{story.title}</h1>
        <p lang="en" style="margin:6px 0 0;font-size:14px;color:var(--muted)">{story.wordCount} words · about {Math.max(1, Math.round(story.wordCount / 80))} minute{story.wordCount > 120 ? 's' : ''}</p>
        <div style="margin-top:26px;max-width:34em">
          {story.paras.map((p, i) => (
            <div style="margin-bottom:14px">
              <p class="sv" style="margin:0;font-size:23px;line-height:1.66"><Sv segs={p.segs} known={known} /></p>
              {showEn[i] ? <p lang="en" class="rise" style="margin:4px 0 0;font-size:15px;line-height:1.5;color:var(--muted)">{p.en}</p>
                : <button lang="en" class="link-btn" style="font-size:13px;padding:2px 0" onClick={() => setShowEn({ ...showEn, [i]: true })}>English</button>}
            </div>
          ))}
        </div>
      </article>
      <aside style="flex:0 1 300px;display:flex;flex-direction:column;border-left:1px solid var(--line-2);padding-left:32px">
        <p style="margin:0;font-size:15px;line-height:1.5;color:var(--muted)">You know <strong style="color:var(--ink)">{knownCount} of these {story.wordCount} words</strong>. Dotted words are new: tap any word when you can't guess it.</p>
        <fieldset style="margin:34px 0 0;padding:0;border:0">
          <legend style="padding:0;font-size:17px;font-weight:600">{story.question.q}</legend>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
            {options.map(({ o, i }) => (
              <button class={'choice' + (pick !== null && i === 0 ? ' right' : pick === i && i !== 0 ? ' wrong' : '')} disabled={pick !== null} onClick={() => setPick(i)}>{o}</button>
            ))}
          </div>
          {pick !== null && <p class="rise" style="margin:12px 0 0;font-size:15px;color:var(--muted)">{pick === 0 ? 'Yes — you read it right.' : 'Not quite. Have another look at the story.'}</p>}
        </fieldset>
        <button class="btn btn-primary" style="margin-top:auto;padding-top:0" onClick={onDone}>{doneLabel}</button>
      </aside>
    </div>
  );
}

/* ---------- end of session ---------- */
function End({ state, session, before, onClose }) {
  const day = state.days[today()] || { right: 0, total: 0 };
  const knownNow = new Set(state.introduced);
  const after = coverage(state.introduced);
  const soon = state.introduced.filter((id) => state.cards[id] && state.cards[id].due <= Date.now() + 86400000).length;
  const mins = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
  const fresh = session.fresh.filter((id) => state.introduced.includes(id));
  return (
    <div class="stage" style="background:var(--wall);margin:calc(-1 * max(24px, env(safe-area-inset-top))) calc(-1 * clamp(24px,5vw,64px)) calc(-1 * max(36px, env(safe-area-inset-bottom)));padding:56px clamp(24px,7vw,96px) 48px">
      <h1 lang="sv" class="sv" style="margin:0;font-weight:600;font-size:clamp(40px,5vw,54px);letter-spacing:-0.015em;line-height:1.1">{fresh.length ? `${['Ett', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta', 'Nio', 'Tio'][fresh.length - 1] || fresh.length} ${fresh.length === 1 ? 'nytt ord är ditt' : 'nya ord är dina'}.` : 'Bra jobbat.'}</h1>
      <p style="margin:10px 0 0;font-size:19px;color:var(--muted)">{fresh.length ? `${fresh.length === 1 ? 'One new word is' : `${fresh.length} new words are`} yours. Here they are, inked in.` : 'Reviews done. Every word you recalled now lasts longer.'}</p>
      {fresh.length > 0 && (
        <div class="paper" style="margin-top:30px;padding:28px 36px">
          {fresh.map((id, i) => (
            <p lang="sv" class="sv" style="margin:0 0 6px;font-size:24px;line-height:1.55"><Sv segs={words[id].ex[0].segs} known={knownNow} inkTargets={{ delay: i * 200 }} tappable={false} /></p>
          ))}
        </div>
      )}
      <div style="margin-top:30px;display:flex;flex-wrap:wrap;gap:24px 56px">
        <dl style="margin:0;display:flex;gap:44px">
          <div><dt style="font-size:14px;color:var(--muted)">Right answers</dt><dd class="num" style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em">{day.right} of {day.total}</dd></div>
          <div><dt style="font-size:14px;color:var(--muted)">Words you read</dt><dd class="num" style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em">{Math.round(after * 100)} in 100</dd></div>
          <div><dt style="font-size:14px;color:var(--muted)">Time</dt><dd class="num" style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em">{mins} min</dd></div>
        </dl>
        <p style="margin:0;flex:1 1 280px;padding-left:32px;border-left:1px solid var(--line);font-size:16px;line-height:1.55;color:var(--ink-2)">
          {Math.round(after * 100) > Math.round(before * 100) ? <>You went from {Math.round(before * 100)} to {Math.round(after * 100)} words in every 100 of everyday Swedish. </> : null}
          <strong style="color:var(--ink)">Tomorrow:</strong> {soon ? `about ${soon} word${soon === 1 ? '' : 's'} to recall, plus new ones.` : 'new words, and nothing fading yet.'} Sleep does part of the work tonight.
        </p>
      </div>
      <div style="margin-top:auto;padding-top:32px;display:flex;justify-content:flex-end">
        <button class="btn btn-primary" style="width:240px" onClick={onClose}>Done for today</button>
      </div>
    </div>
  );
}

/* ---------- the session runner ---------- */
export function Session({ state, setState, session, pickStory, onExit }) {
  const [story, setStory] = useState(null);
  const [queue, setQueue] = useState(session.items);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState('items'); // items | story | end
  const before = useRef(coverage(state.introduced)).current;
  const known = useMemo(() => new Set(state.introduced), [state.introduced]);
  const graded = useRef(new Set());

  const total = queue.length + (story ? 1 : 0);
  const next = () => {
    if (i + 1 < queue.length) { setI(i + 1); return; }
    const s = phase === 'items' ? pickStory() : null;
    if (s) { setStory(s); setPhase('story'); } else setPhase('end');
  };

  const item = queue[i];

  const introduce = () => {
    setState((s) => {
      if (s.introduced.includes(item.w)) return s;
      const s2 = { ...s, introduced: [...s.introduced, item.w] };
      return addDay(s2, (d) => ({ newWords: [...d.newWords, item.w] }));
    });
    next();
  };

  const answer = (r, hint) => {
    const key = item.w;
    if (!item.retry && !graded.current.has(key)) {
      graded.current.add(key);
      const rating = r === 'wrong' ? Rating.Again : r === 'close' || hint ? Rating.Hard : Rating.Good;
      setState((s) => addDay(grade(s, key, rating), (d) => ({ right: d.right + (r === 'wrong' ? 0 : 1), total: d.total + 1 })));
    }
    if (r === 'wrong' && !item.retry) {
      const w = words[key];
      const exi = w.ex.length > 1 ? (item.ex + 1) % w.ex.length : item.ex;
      setQueue((q) => { const n = [...q]; n.splice(Math.min(i + 4, n.length), 0, { type: 'write', w: key, ex: exi, retry: true }); return n; });
    }
  };

  if (phase === 'end') return <div class="session"><End state={state} session={session} before={before} onClose={onExit} /></div>;

  return (
    <div class="session">
      <Bar done={phase === 'story' ? queue.length : i} total={total} onExit={onExit} />
      {phase === 'story' ? (
        <Story story={story} known={known} onDone={() => { setState((s) => ({ ...s, storiesRead: [...new Set([...s.storiesRead, story.id])] })); setPhase('end'); }} />
      ) : item.type === 'intro' ? <Intro key={i} item={item} known={known} onDone={introduce} />
        : item.type === 'write' ? <Write key={i} item={item} known={known} onAnswer={answer} onNext={next} />
          : <Listen key={i} item={item} onNext={next} />}
    </div>
  );
}

export { pickExample };

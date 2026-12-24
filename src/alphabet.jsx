// Reading Cyrillic, a few letters at a time. Each letter: meet it (memory hook + a word you hear),
// then recognise it once. As soon as a word's letters are all known it appears to decode — mostly
// international words, so the meaning clicks without a translation. Each part opens with a short
// warm-up from earlier parts (spaced retrieval), and a wrong answer simply comes back once later.
import { useState, useEffect, useRef } from 'preact/hooks';
import { ALPHABET, plainWord, shownWord } from './alphabet-ru.js';
import { Icon, SpeakBtn, speak } from './ui.jsx';
import { latin } from './translit.js';

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function buildSteps(gi) {
  const g = ALPHABET[gi];
  const before = ALPHABET.slice(0, gi).flatMap((x) => x.letters);
  const knownSounds = [...before, ...g.letters];
  const readOpt = (w, en, pool) => ({ kind: 'read', w, en, options: shuffle([en, ...shuffle(pool.filter((r) => r[1] !== en)).slice(0, 2).map((r) => r[1])]) });
  const allReads = ALPHABET.slice(0, gi + 1).flatMap((x) => x.read);
  const steps = [];
  // warm-up: three words from earlier parts
  if (gi > 0) shuffle(ALPHABET.slice(0, gi).flatMap((x) => x.read)).slice(0, 3).forEach(([w, en]) => steps.push({ ...readOpt(w, en, allReads), warm: true }));
  // each word appears right after the last of its new letters has been met
  const newLetters = g.letters.map((l) => l[1]);
  const unlockAt = (w) => Math.max(-1, ...[...plainWord(w).toLowerCase()].map((c) => newLetters.indexOf(c)));
  const reads = g.read.map(([w, en]) => ({ at: unlockAt(w), step: readOpt(w, en, allReads) }));
  reads.filter((r) => r.at < 0).forEach((r) => steps.push(r.step));
  g.letters.forEach((l, li) => {
    steps.push({ kind: 'meet', l });
    const others = shuffle(knownSounds.filter((k) => k !== l).map((k) => k[2])).slice(0, l[6] ? 1 : 2);
    steps.push({ kind: 'sound', l, options: shuffle([l[2], ...(l[6] ? [l[6]] : []), ...others]) });
    reads.filter((r) => r.at === li).forEach((r) => steps.push(r.step));
  });
  return steps;
}

export function Alphabet({ part, onDone, onExit }) {
  const g = ALPHABET[part];
  const [phase, setPhase] = useState('start');
  const [queue, setQueue] = useState(() => buildSteps(part));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const item = queue[i];
  const answer = item && (item.kind === 'read' ? item.en : item.kind === 'sound' ? item.l[2] : null);
  const next = () => { clearTimeout(timer.current); setPick(null); if (i + 1 >= queue.length) setPhase('end'); else setI(i + 1); };
  const choose = (o) => {
    if (pick !== null) return;
    setPick(o);
    if (item.kind === 'read') speak(plainWord(item.w), 0.85);
    if (o === answer) { setRight((r) => r + 1); timer.current = setTimeout(next, item.kind === 'read' ? 1500 : 800); }
    else if (!item.retry) setQueue((q) => [...q.slice(0, i + 1), ...q.slice(i + 1, i + 4), { ...item, retry: true, options: shuffle(item.options) }, ...q.slice(i + 4)]);
  };
  const total = queue.length;
  const last = part + 1 >= ALPHABET.length;
  return (
    <div class="session">
      <header class="sbar">
        <button class="icon-btn" aria-label="Pause and go back" onClick={onExit}>{Icon.close}</button>
        <div class="track" role="progressbar" aria-label="Alphabet progress" aria-valuenow={phase === 'quiz' ? i : 0} aria-valuemax={total}><div style={{ width: `${phase === 'start' ? 3 : phase === 'end' ? 100 : Math.max(3, (i / total) * 100)}%` }} /></div>
        <span class="num" style="font-size:14px;color:var(--muted);white-space:nowrap">Letters · part {part + 1} of {ALPHABET.length}</span>
      </header>

      {phase === 'start' && (
        <div class="stage" style="max-width:860px;margin:0 auto;width:100%;padding-top:5vh">
          <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">Reading Russian · part {part + 1} · about {g.minutes} minutes</p>
          <h1 style="margin:10px 0 0;font-size:clamp(30px,3.6vw,40px);font-weight:700;letter-spacing:-0.02em">{g.title}</h1>
          <p style="margin:10px 0 0;font-size:18px;color:var(--ink-2);max-width:58ch;line-height:1.5">{g.intro}</p>
          <p lang="ru" aria-hidden="true" style="margin:34px 0 0;font-family:var(--serif);font-size:clamp(54px,8vw,84px);font-weight:600;letter-spacing:.08em;line-height:1">{g.letters.map((l) => l[0]).join(' ')}</p>
          <p style="margin:24px 0 0;font-size:15px;color:var(--muted);max-width:58ch;line-height:1.5">No need to memorise anything: each letter comes with a picture to hold on to, and you will read real words straight away.{part > 0 ? ' First, three words from last time.' : ''}</p>
          <button class="btn btn-primary" style="margin-top:auto;align-self:flex-end;min-width:260px" onClick={() => setPhase('quiz')} autoFocus>Begin {Icon.arrow}</button>
        </div>
      )}

      {phase === 'quiz' && item && item.kind === 'meet' && (
        <div class="stage" style="align-items:center;text-align:center;padding-top:5vh" key={i}>
          <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">New letter</p>
          <span lang="ru" class="abc-letter big rise" style="margin-top:12px">{item.l[0]}<span>{item.l[1]}</span></span>
          <p style="margin:14px 0 0;font-size:clamp(22px,2.6vw,28px);font-weight:600">{item.l[2]}</p>
          <p class="abc-hook">{item.l[3]}</p>
          <div style="margin-top:24px;display:flex;align-items:center;gap:14px;justify-content:center">
            <span lang="ru" style="font-family:var(--serif);font-size:clamp(34px,4.4vw,46px)">{shownWord(item.l[4])}</span>
            <SpeakBtn text={plainWord(item.l[4])} size={46} label={`Hear ${plainWord(item.l[4])}`} />
          </div>
          <p style="margin:4px 0 0;font-size:16px;color:var(--muted)">{latin(plainWord(item.l[4]))} · {item.l[5]}</p>
          <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={next} autoFocus>Got it {Icon.arrow}</button>
        </div>
      )}

      {phase === 'quiz' && item && item.kind !== 'meet' && (
        <div class="stage" style="align-items:center;text-align:center;padding-top:6vh" key={i}>
          <h1 style="margin:0;font-size:16px;font-weight:600;color:var(--muted)">
            {item.kind === 'sound' ? 'How does this letter sound?' : item.warm ? 'From last time — what does it mean?' : 'You can read this now. What does it mean?'}
          </h1>
          <div style="margin-top:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:130px">
            {item.kind === 'sound' && <span lang="ru" class="abc-letter big">{item.l[0]}<span>{item.l[1]}</span></span>}
            {item.kind === 'read' && <>
              <span style="display:flex;align-items:center;gap:16px"><span lang="ru" style="font-family:var(--serif);font-size:clamp(46px,6vw,66px)">{shownWord(item.w)}</span>{pick !== null && <SpeakBtn text={plainWord(item.w)} size={48} />}</span>
              <span class="abc-latin" style={{ visibility: pick !== null ? 'visible' : 'hidden' }}>{latin(plainWord(item.w))}</span>
            </>}
          </div>
          <div style="margin-top:22px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:520px">
            {item.options.map((o) => (
              <button class={'choice' + (pick !== null && o === answer ? ' right' : pick === o ? ' wrong' : '')} disabled={pick !== null} onClick={() => choose(o)}>{o}</button>
            ))}
          </div>
          <div style="min-height:56px;margin-top:16px">
            {pick !== null && pick !== answer && item.kind === 'sound' && <p class="rise" role="status" style="margin:0;font-size:17px;color:var(--wrong)"><span lang="ru" style="font-family:var(--serif);font-size:22px">{item.l[0]}</span> — {item.l[2]}. {item.l[3]} It comes back once more in a moment.</p>}
            {pick !== null && pick !== answer && item.kind === 'read' && <p class="rise" role="status" style="margin:0;font-size:17px;color:var(--wrong)">It means “{item.en}”. Say it slowly, letter by letter: {latin(plainWord(item.w)).split('').join('·')}.</p>}
          </div>
          {pick !== null && pick !== answer && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={next} autoFocus>Next {Icon.arrow}</button>}
        </div>
      )}

      {phase === 'end' && (
        <div class="stage" style="padding-top:28px;max-width:860px">
          <h1 lang="ru" class="sv" style="margin:0;font-weight:600;font-size:clamp(40px,5vw,54px);line-height:1.1">{last ? 'Ты чита́ешь по-ру́сски!' : 'Хорошо́!'}</h1>
          <p style="margin:12px 0 0;font-size:19px;color:var(--muted);line-height:1.5;max-width:60ch">
            {last ? 'You can now read every Russian letter. Lagom marks the stressed vowel (молоко́) so you also know how to say each word.'
              : `${ALPHABET.slice(0, part + 1).reduce((n, x) => n + x.letters.length, 0)} of 33 letters. You can learn words now: until you know all the letters, Lagom writes Russian in Latin letters underneath, and the help fades as you learn them. One or two parts a day is plenty.`}
          </p>
          <div style="margin-top:auto;padding-top:28px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px">
            {!last && <button class="btn btn-ghost" style="min-width:240px" onClick={() => onDone(part, 'letters')}>Next letters · part {part + 2}</button>}
            <button class="btn btn-primary" style="min-width:260px" onClick={() => onDone(part, 'words')}>Learn words {Icon.arrow}</button>
          </div>
          <button class="link-btn" style="align-self:flex-end;margin-top:10px;font-size:14px" onClick={() => onDone(part, false)}>Stop for now</button>
        </div>
      )}
    </div>
  );
}

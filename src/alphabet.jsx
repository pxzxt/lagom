// The Cyrillic alphabet, in five short parts. Meet the letters, recognise them, read words.
import { useState, useMemo, useEffect, useRef } from 'preact/hooks';
import { ALPHABET, READ_STRESS } from './alphabet-ru.js';
import { Icon, SpeakBtn } from './ui.jsx';

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const stressed = (w) => { const i = READ_STRESS[w.toLowerCase()]; return i === undefined ? w : w.slice(0, i + 1) + '\u0301' + w.slice(i + 1); };
const plain = (w) => w.replace(/\u0301/g, '');

function buildQuiz(gi) {
  const g = ALPHABET[gi];
  const known = ALPHABET.slice(0, gi + 1).flatMap((x) => x.letters);
  const items = [];
  for (const l of g.letters) {
    const others = shuffle(known.filter((k) => k !== l)).slice(0, 3);
    items.push({ kind: 'sound', l, show: Math.random() < 0.5 ? 0 : 1, options: shuffle([l, ...others]) });
    items.push({ kind: 'letter', l, options: shuffle([l, ...shuffle(known.filter((k) => k !== l)).slice(0, 3)]) });
  }
  const reads = g.read.map(([w, en]) => {
    const pool = ALPHABET.slice(0, gi + 1).flatMap((x) => x.read).filter((r) => r[1] !== en);
    return { kind: 'read', w, en, options: shuffle([en, ...shuffle(pool).slice(0, 2).map((r) => r[1])]) };
  });
  // letters first (mixed), then reading real words
  return [...shuffle(items), ...reads];
}

export function Alphabet({ part, onDone, onExit }) {
  const g = ALPHABET[part];
  const [phase, setPhase] = useState('meet');
  const [queue, setQueue] = useState(() => buildQuiz(part));
  const [i, setI] = useState(0);
  const [pick, setPick] = useState(null);
  const [right, setRight] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const item = queue[i];
  const isRight = (o) => (item.kind === 'read' ? o === item.en : o === item.l);
  const next = () => { setPick(null); if (i + 1 >= queue.length) setPhase('end'); else setI(i + 1); };
  const choose = (o) => {
    if (pick !== null) return;
    setPick(o);
    if (isRight(o)) { setRight((r) => r + 1); timer.current = setTimeout(next, 700); }
    else if (!item.retry) setQueue((q) => [...q.slice(0, i + 1), ...q.slice(i + 1, i + 4), { ...item, retry: true }, ...q.slice(i + 4)]);
  };
  const total = queue.length;
  return (
    <div class="session">
      <header class="sbar">
        <button class="icon-btn" aria-label="Pause and go back" onClick={onExit}>{Icon.close}</button>
        <div class="track" role="progressbar" aria-label="Alphabet progress" aria-valuenow={phase === 'meet' ? 0 : i} aria-valuemax={total}><div style={{ width: `${phase === 'meet' ? 3 : phase === 'end' ? 100 : Math.max(3, (i / total) * 100)}%` }} /></div>
        <span class="num" style="font-size:14px;color:var(--muted);white-space:nowrap">Alphabet · part {part + 1} of {ALPHABET.length}</span>
      </header>

      {phase === 'meet' && (
        <div class="stage" style="max-width:980px;margin:0 auto;width:100%">
          <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">Reading Russian · part {part + 1}</p>
          <h1 style="margin:10px 0 0;font-size:clamp(30px,3.6vw,40px);font-weight:700;letter-spacing:-0.02em">{g.title}</h1>
          <p style="margin:10px 0 0;font-size:18px;color:var(--ink-2);max-width:58ch;line-height:1.5">{g.intro} Tap 🔊 to hear each one in a word.</p>
          <div class="abc-grid">
            {g.letters.map(([U, l, sound, word, en]) => (
              <div class="paper abc-card">
                <span lang="ru" class="abc-letter">{U}<span>{l}</span></span>
                <span style="flex:1;min-width:0">
                  <span style="display:block;font-size:15px;line-height:1.4">{sound}</span>
                  <span style="display:flex;align-items:center;gap:8px;margin-top:6px"><span lang="ru" style="font-family:var(--serif);font-size:22px">{word}</span><span style="font-size:13px;color:var(--muted)">{en}</span></span>
                </span>
                <SpeakBtn text={plain(word)} size={38} label={`Hear ${word}`} />
              </div>
            ))}
          </div>
          <button class="btn btn-primary" style="margin-top:28px;align-self:flex-end;min-width:280px" onClick={() => setPhase('quiz')}>Practise these letters {Icon.arrow}</button>
        </div>
      )}

      {phase === 'quiz' && item && (
        <div class="stage" style="align-items:center;text-align:center;padding-top:6vh" key={i}>
          <h1 style="margin:0;font-size:16px;font-weight:600;color:var(--muted)">
            {item.kind === 'sound' ? 'How does this letter sound?' : item.kind === 'letter' ? 'Which letter makes this sound?' : 'Read the word. What does it mean?'}
          </h1>
          <div style="margin-top:20px;display:flex;align-items:center;gap:16px;justify-content:center;min-height:120px">
            {item.kind === 'sound' && <span lang="ru" class="abc-letter big">{item.l[item.show]}</span>}
            {item.kind === 'letter' && <span style="font-size:clamp(24px,3vw,32px);font-weight:600;max-width:640px">{item.l[2]}</span>}
            {item.kind === 'read' && <><span lang="ru" style="font-family:var(--serif);font-size:clamp(44px,6vw,64px)">{stressed(item.w)}</span>{pick !== null && <SpeakBtn text={item.w} size={48} />}</>}
          </div>
          <div style="margin-top:26px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;max-width:640px">
            {item.options.map((o) => (
              <button class={'choice' + (pick !== null && isRight(o) ? ' right' : pick === o ? ' wrong' : '')} disabled={pick !== null} onClick={() => choose(o)}>
                {item.kind === 'sound' ? o[2] : item.kind === 'letter' ? <span lang="ru" style="font-family:var(--serif);font-size:30px">{o[0]} {o[1]}</span> : o}
              </button>
            ))}
          </div>
          <div style="min-height:56px;margin-top:16px">
            {pick !== null && !isRight(pick) && item.kind !== 'read' && <p class="rise" role="status" style="margin:0;font-size:17px;color:var(--wrong)"><span lang="ru" style="font-family:var(--serif);font-size:22px">{item.l[0]} {item.l[1]}</span> — {item.l[2]}. You'll see it again in a moment.</p>}
            {pick !== null && !isRight(pick) && item.kind === 'read' && <p class="rise" role="status" style="margin:0;font-size:17px;color:var(--wrong)">It means “{item.en}”. Read it letter by letter once more.</p>}
          </div>
          {pick !== null && !isRight(pick) && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={next} autoFocus>Next {Icon.arrow}</button>}
        </div>
      )}

      {phase === 'end' && (
        <div class="stage" style="padding-top:28px;max-width:860px">
          <h1 lang="ru" class="sv" style="margin:0;font-weight:600;font-size:clamp(40px,5vw,54px);line-height:1.1">{part + 1 < ALPHABET.length ? 'Хорошо́!' : 'Ты чита́ешь по-ру́сски!'}</h1>
          <p style="margin:12px 0 0;font-size:19px;color:var(--muted);line-height:1.5">
            {part + 1 < ALPHABET.length ? `${right} right answers. Part ${part + 2} of ${ALPHABET.length} is next — ${ALPHABET[part + 1].title.toLowerCase()}.` : 'You can now read every Russian letter. Lagom marks the stressed vowel (молоко́) so you also know how to say each word.'}
          </p>
          <div style="margin-top:auto;padding-top:28px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px">
            <button class="btn btn-ghost" style="min-width:200px" onClick={() => onDone(part, false)}>Stop for now</button>
            <button class="btn btn-primary" style="min-width:280px" onClick={() => onDone(part, true)}>{part + 1 < ALPHABET.length ? `Part ${part + 2}` : 'Learn my first words'} {Icon.arrow}</button>
          </div>
        </div>
      )}
    </div>
  );
}

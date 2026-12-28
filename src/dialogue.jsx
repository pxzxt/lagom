// Conversations you take part in: the other person speaks, you choose what to say (and can say it aloud).
import { useState, useEffect, useRef, useMemo } from 'preact/hooks';
import { content, sentenceText } from './engine.js';
import { L } from './lang.js';
import { Sv, Icon, speak, speakAll, SpeakBtn, rb } from './ui.jsx';
import { micAvailable } from './speech.js';
import { useMic, micIcon } from './session.jsx';
import { accText } from './accent.js';

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const lineWords = (d) => d.lines.flatMap((l) => (l.options ? l.options.flatMap((o) => o.segs) : l.segs)).filter((x) => x.kind === 'word' && !x.name && !x.pale);

export function dialogueKnown(d, known) { const ws = lineWords(d); return ws.length ? ws.filter((x) => x.w !== undefined && known.has(x.w)).length / ws.length : 1; }
export const unlockedDialogues = (state) => { const k = new Set(state.introduced); return (content.dialogues || []).filter((d) => dialogueKnown(d, k) >= 0.92); };

function SayIt({ segs }) {
  const mic = useMic(segs);
  return (
    <span class="say-it">
      <button class={'mic mic-small' + (mic.st === 'listening' ? ' on' : '')} aria-label="Dis-le à voix haute" onClick={mic.listen}>{micIcon}</button>
      <span style="font-size:13px;color:var(--muted)">
        {mic.st === 'listening' ? 'J’écoute…' : mic.st === 'error' ? mic.error : mic.result ? (mic.result.score >= 0.75 ? 'Bien dit.' : `${Math.round(mic.result.score * 100)} % clair, réessaie`) : 'Dis-le à voix haute'}
      </span>
    </span>
  );
}

export function Dialogue({ d, known, onDone }) {
  const [shown, setShown] = useState(0); // lines revealed so far
  const [wrong, setWrong] = useState([]); // wrong option indexes tried on the current turn
  const [en, setEn] = useState({});
  const [done, setDone] = useState(false);
  const endRef = useRef(null);
  const turnOptions = useMemo(() => d.lines.map((l) => (l.options ? shuffle(l.options.map((o, i) => ({ ...o, i }))) : null)), [d]);
  const line = d.lines[shown];

  // the other person's lines play one after another until it's your turn
  useEffect(() => {
    if (shown >= d.lines.length) { setDone(true); return; }
    if (line.who === 'them') {
      const text = sentenceText(line.segs);
      speak(text, 0.9);
      const t = setTimeout(() => setShown((n) => n + 1), Math.min(6000, 1400 + text.length * 70));
      return () => clearTimeout(t);
    }
  }, [shown]);
  useEffect(() => { endRef.current && endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [shown, wrong.length, done]);

  const choose = (o) => {
    if (o.i === 0) { speak(sentenceText(o.segs), 0.9); setWrong([]); setShown((n) => n + 1); }
    else if (!wrong.includes(o.i)) setWrong([...wrong, o.i]);
  };
  const replayAll = () => speakAll(d.lines.map((l) => sentenceText(l.segs)), () => {}, () => {});

  return (
    <div class="stage dlg" style="max-width:820px;padding-top:20px">
      <h1 lang={L.code} class="sv" style="margin:0;font-size:34px;font-weight:600">{accText(d.title)}</h1>
      <p style="margin:6px 0 0;font-size:16px;color:var(--muted)">{d.setting}</p>
      <div class="bubbles" lang={L.code}>
        {d.lines.slice(0, Math.min(shown + (line && line.who === 'them' ? 1 : 0), d.lines.length)).map((l, k) => (
          <div class={'bubble ' + l.who + ' rise'}>
            {l.who === 'them' && l.name && <span class="who" lang="en">{l.name}</span>}
            <p class="sv" style="margin:0;font-size:22px;line-height:1.5"><Sv segs={l.segs} known={known} /></p>
            <div class="bubble-tools" lang="en">
              <SpeakBtn text={sentenceText(l.segs)} size={32} label="Écouter" />
              {en[k] ? <span style="font-size:14px;color:var(--muted)">{l.en}</span> : <button class="link-btn" style="font-size:13px;padding:0" onClick={() => setEn({ ...en, [k]: true })}>Traduction</button>}
              {l.who === 'you' && micAvailable() && <SayIt segs={l.segs} />}
            </div>
          </div>
        ))}
      </div>
      {line && line.who === 'you' && (
        <div class="your-turn rise" lang="en">
          <p style="margin:0;font-size:15px;font-weight:600">À toi : que réponds-tu ?</p>
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:8px">
            {turnOptions[shown].map((o) => (
              <button class={'choice' + (wrong.includes(o.i) ? ' wrong' : '')} disabled={wrong.includes(o.i)} onClick={() => choose(o)} style="text-align:left;flex-direction:column;align-items:flex-start;gap:2px">
                <span lang={L.code} class="sv" style="font-size:20px"><Sv segs={o.segs} known={known} tappable={false} /></span>
                {wrong.includes(o.i) && <span style="font-size:14px">“{o.en}” — ne va pas ici</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {done && (
        <div class="rise" style="margin-top:20px;text-align:center" lang="en">
          <p style="margin:0;font-size:18px;font-weight:600;color:var(--sage-deep)">Conversation terminée.</p>
          <div style="margin-top:12px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
            <button class="btn btn-ghost" onClick={replayAll}>{Icon.play} Tout réécouter</button>
            <button class="btn btn-primary" onClick={onDone}>Finish {Icon.arrow}</button>
          </div>
        </div>
      )}
      <div ref={endRef} style="height:24px" />
    </div>
  );
}

export function DialogueList({ state, open }) {
  const list = content.dialogues || [];
  if (!list.length) return null;
  const known = new Set(state.introduced);
  const done = new Set(state.dialoguesDone || []);
  return (
    <section style="margin-top:44px">
      <h2 style="margin:0;font-size:26px;font-weight:700;letter-spacing:-0.02em">Conversations</h2>
      <p style="margin:6px 0 0;font-size:16px;color:var(--muted);max-width:56ch;line-height:1.5">Tu participes : écoute, choisis quoi dire, et dis-le à voix haute. Chacune s’ouvre quand tu connais presque tous ses mots.</p>
      <ul style="list-style:none;margin:22px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">
        {list.map((d) => {
          const k = dialogueKnown(d, known), isOpen = k >= 0.92;
          return (
            <li>
              <button class="paper" disabled={!isOpen} onClick={() => open(d)} style={`width:100%;text-align:left;border:0;padding:20px 22px;opacity:${isOpen ? 1 : 0.7}`}>
                <span lang={L.code} class="sv" style="display:block;font-size:22px;font-weight:600">{accText(d.title)}</span>
                <span style="display:block;margin-top:4px;font-size:14px;color:var(--muted)">{d.setting}</span>
                <span style={`display:block;margin-top:12px;font-size:15px;font-weight:600;color:${isOpen ? 'var(--falu)' : 'var(--muted)'}`}>{isOpen ? (done.has(d.id) ? 'Reparler' : 'Commencer') : `Tu connais ${Math.round(k * 100)} % de ses mots`}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

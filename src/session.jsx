import { useState, useMemo, useEffect, useRef } from 'preact/hooks';
import { orderable, words, Rating, grade, checkAnswer, compareSentence, sentenceText, distractors, addDay, coverage, meaningOptions, newToday, dueWords, nextNewWords, pictureOptions, checkSentence, markKnown, ROUND_REVIEWS, content, endingOptions, hearOptions, noteMiss, wordOfForm, wordOfGloss, fixTough, confusedWith, relatedWords, hooks, toughScore } from './engine.js';
import { pictureSvg, hasPicture, sceneSvg } from './pictures.js';
import { grammarFor, notes } from './grammar.js';
import { L } from './lang.js';
import { langFact } from './langfacts.js';
import { trackAnswer, track } from './life.js';
import { Surprise } from './surprise.jsx';
import { Confidence, askConfidence, MoreQ } from './journal.jsx';
import { acc, accText } from './accent.js';
import { CyrKeys } from './cyrillic.jsx';
import { Sv, Icon, speak, speakAll, useSwedishVoice, SpeakBtn, Latin, Aloud, rb, kindFr, tagFr } from './ui.jsx';
import { ToneItem, TraceItem } from './zh-extra.jsx';
import { recognise, compare, speechErrorText, blockSpeaking, micAvailable } from './speech.js';

const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* iPad: the on-screen keyboard only opens when an input is focused inside a tap.
   We focus a hidden input during the tap, then hand focus to the real field once it exists. */
export function keepKeyboard() {
  if (L.cyrillic) return; // Russian uses the built-in Cyrillic keyboard, not the iPad one
  const p = document.getElementById('kb-proxy');
  if (p) p.focus({ preventScroll: true });
}
function useFieldFocus() {
  const ref = useRef(null);
  useEffect(() => { const t = setTimeout(() => ref.current && ref.current.focus({ preventScroll: true }), 30); return () => clearTimeout(t); }, []);
  return ref;
}

// keys 1–4 pick a choice
function useChoiceKeys(n, onPick, active) {
  useEffect(() => {
    if (!active) return;
    const h = (e) => { const k = Number(e.key); if (k >= 1 && k <= n) { e.preventDefault(); onPick(k - 1); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [n, onPick, active]);
}

function Bar({ done, total, onExit, label, onSkip }) {
  return (
    <header class="sbar">
      <button class="icon-btn" aria-label="Pause et retour" onClick={onExit}>{Icon.close}</button>
      <div class="track" role="progressbar" aria-label="Progression de la série" aria-valuemin="0" aria-valuemax={total} aria-valuenow={done}><div style={{ width: `${Math.max(2, (done / Math.max(total, 1)) * 100)}%` }} /></div>
      <span class="num" style="font-size:14px;color:var(--muted);white-space:nowrap">{label}</span>
      {onSkip && <button class="skip-btn" onClick={onSkip} title="Pas maintenant : il revient plus tard">Passer</button>}
    </header>
  );
}

const Kbd = ({ k }) => <span aria-hidden="true" class="kbd">{k}</span>;
export const Pic = ({ lemma, style }) => <div class="pic" style={style} dangerouslySetInnerHTML={{ __html: pictureSvg(lemma) }} />;

/* ---------- a short grammar note, shown once when its first word appears ---------- */
function GrammarNote({ note, onDone }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Enter') { e.preventDefault(); onDone(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div class="stage" style="max-width:860px;margin:40px auto 0;width:100%">
      <p style="margin:0;font-size:15px;font-weight:600;color:var(--sage-deep)">Comment marche {L.frLe} · {tagFr(note.tag)}</p>
      <h1 style="margin:12px 0 0;font-size:clamp(30px,3.6vw,40px);font-weight:700;letter-spacing:-0.02em;line-height:1.15">{note.title}</h1>
      <p style="margin:16px 0 0;font-size:19px;line-height:1.55;color:var(--ink-2);max-width:56ch">{note.rule}</p>
      <div class="paper" style="margin-top:26px;padding:22px 28px;display:flex;flex-direction:column;gap:14px">
        {note.ex.map(([sv, en]) => (
          <div style="display:flex;align-items:center;gap:14px">
            <div style="flex:1"><p lang={L.code} class="sv" style="margin:0;font-size:25px;line-height:1.35" dangerouslySetInnerHTML={{ __html: accText(sv).replace(/\*(.+?)\*/g, '<b class="g-hi">$1</b>') }} /><p style="margin:2px 0 0;font-size:15px;color:var(--muted)">{en}</p></div>
            <SpeakBtn text={sv.replace(/\*/g, '').replace(/→/g, ',')} size={40} />
          </div>
        ))}
      </div>
      {note.tip && <p style="margin:18px 0 0;font-size:16px;color:var(--muted);line-height:1.5">{note.tip}</p>}
      <button class="btn btn-primary" style="margin-top:auto;align-self:flex-end;min-width:280px" onClick={() => { keepKeyboard(); onDone(); }}>J’ai compris {Icon.arrow}</button>
    </div>
  );
}

/* ---------- right after a grammar note: use it once or twice (fill the gap) ---------- */
const STAR = /\*([^*]+)\*/g;
export function grammarChecks(note, max = 2) {
  if (note.tag === 'sounds') return [];
  const chunkOf = (sv) => { const m = [...sv.matchAll(STAR)]; return m.length === 1 ? m[0][1] : null; };
  const usable = note.ex.filter(([sv]) => { const c = chunkOf(sv); return c && sv.replace(STAR, '').trim().length > 1 && !sv.includes('→'); });
  const same = [...new Set(note.ex.map(([sv]) => chunkOf(sv)).filter(Boolean))];
  const others = notes().filter((n) => n.id !== note.id && n.tag !== 'sounds').flatMap((n) => n.ex.map(([sv]) => chunkOf(sv)).filter(Boolean));
  const low = (x) => x.toLowerCase().trim();
  return shuffle(usable).slice(0, max).map(([sv, en]) => {
    const answer = chunkOf(sv);
    const pool = [...shuffle(same), ...shuffle(others.filter((o) => Math.abs(o.length - answer.length) <= 3))];
    const opts = [];
    for (const o of pool) { if (low(o) !== low(answer) && !opts.some((x) => low(x) === low(o))) opts.push(o); if (opts.length >= 2) break; }
    const [before, after] = sv.split(`*${answer}*`);
    return { type: 'gcheck', note, before, after, answer, en, options: shuffle([answer, ...opts]) };
  }).filter((x) => x.options.length >= 2);
}

function GramCheck({ item, onNext }) {
  const [pick, setPick] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (o) => { if (pick !== null) return; setPick(o); if (o === item.answer) timer.current = setTimeout(onNext, 1100); };
  useChoiceKeys(item.options.length, (i) => choose(item.options[i]), pick === null);
  const full = item.before + item.answer + item.after;
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:7vh">
      <p style="margin:0;font-size:15px;font-weight:600;color:var(--sage-deep)">À toi · {item.note.title}</p>
      <div style="margin-top:22px;display:flex;align-items:center;gap:14px;justify-content:center;max-width:960px">
        <p lang={L.code} class="sv" style="margin:0;font-size:clamp(32px,4.2vw,46px);line-height:1.3">
          {accText(item.before)}<span class={'gap-slot' + (pick === null ? '' : ' gap-right')}>{pick === null ? '\u00a0\u00a0\u00a0\u00a0' : accText(item.answer)}</span>{accText(item.after)}
        </p>
        {pick !== null && <SpeakBtn text={full.replace(/→/g, ',')} size={44} />}
      </div>
      <p style="margin:10px 0 0;font-size:18px;color:var(--muted)">{item.en}</p>
      <div style="margin-top:26px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:640px">
        {item.options.map((o, i) => (
          <button lang={L.code} class={'choice sv' + (pick !== null && o === item.answer ? ' right' : pick === o ? ' wrong' : '')} style="width:auto;min-width:150px;justify-content:center;font-size:22px" disabled={pick !== null} onClick={() => choose(o)}><Kbd k={i + 1} />{accText(o)}</button>
        ))}
      </div>
      {pick !== null && pick !== item.answer && <p class="rise" role="status" style="margin:18px 0 0;font-size:16px;color:var(--ink-2);max-width:56ch">{item.note.rule}</p>}
      {pick !== null && pick !== item.answer && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}

/* ---------- which picture? (Swedish straight to meaning, no English) ---------- */
function Picture({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const options = useMemo(() => pictureOptions(w.id), [item]);
  const [pick, setPick] = useState(null);
  const [tr, setTr] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (id) => {
    if (pick !== null) return;
    setPick(id);
    onAnswer(id === w.id ? 'right' : 'wrong', tr, id);
    if (id === w.id) timer.current = setTimeout(onNext, 750);
  };
  useChoiceKeys(options.length, (i) => choose(options[i]), pick === null);
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:5vh">
      <h1 style="margin:0;font-size:16px;font-weight:600;color:var(--muted)">Quelle image correspond à la phrase ?</h1>
      <div style="margin-top:16px;display:flex;align-items:center;justify-content:center;gap:18px;max-width:1000px">
        <p lang={L.code} class="sv" style="margin:0;font-size:clamp(32px,4.2vw,46px);line-height:1.3"><Sv segs={ex.segs} known={known} highlight /></p>
        <SpeakBtn text={sentenceText(ex.segs)} size={48} label="Écouter la phrase" />
      </div>
      {pick === null && <TranslateHint en={ex.en} shown={tr} onShow={() => setTr(true)} />}
      <div class="pic-grid" style="margin-top:30px">
        {options.map((id, i) => (
          <button class={'pic-choice' + (pick !== null && id === w.id ? ' right' : pick === id ? ' wrong' : '')} disabled={pick !== null} aria-label={`Picture ${i + 1}`} onClick={() => choose(id)}>
            <Kbd k={i + 1} /><Pic lemma={words[id].pic} />
            {pick !== null && <span lang={L.code} class="sv" style="font-size:18px">{acc(words[id].lemma)}</span>}
          </button>
        ))}
      </div>
      <div style="min-height:60px;margin-top:18px">
        {pick !== null && <p class="rise" role="status" style={`margin:0;font-size:17px;color:${pick === w.id ? 'var(--sage-deep)' : 'var(--wrong)'}`}><b lang={L.code}>{acc(ex.answer)}</b> — {w.en.split(';')[0]}. {pick === w.id ? '' : ex.en}</p>}
      </div>
      {pick !== null && pick !== w.id && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}

/* ---------- which ending fits? (Russian cases and verb forms, in context) ---------- */
function Ending({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const data = useMemo(() => endingOptions(w.id, item.ex), [item]);
  const [pick, setPick] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { options, stem, target } = data || { options: [], stem: '', target: '' };
  useEffect(() => { if (!data) onNext(); }, []);
  const end = (f) => f.slice(stem.length) || '—';
  const choose = (f) => {
    if (pick !== null) return;
    setPick(f);
    onAnswer(f === target ? 'right' : 'wrong', false);
    if (f === target) timer.current = setTimeout(onNext, 900);
  };
  useChoiceKeys(options.length, (i) => choose(options[i]), pick === null && !!data);
  if (!data) return null;
  const cap = (t) => (ex.segs.find((x) => x.target)?.t[0] === ex.segs.find((x) => x.target)?.t[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t);
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:6vh">
      <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">Quelle terminaison va ici ?</p>
      <p style="margin:10px 0 0;font-size:18px;color:var(--muted)">{ex.en}</p>
      <p lang={L.code} class="sv" style="margin:16px 0 0;font-size:clamp(32px,4.2vw,46px);line-height:1.3;max-width:1000px">
        {ex.segs.map((x) => x.target
          ? <span class="end-slot">{cap(stem)}<span class={pick === null ? 'end-blank' : pick === target ? 'end-right' : 'end-wrong'}>{pick === null ? '…' : end(target)}</span></span>
          : x.kind === 'word' ? <Sv segs={[x]} known={known} /> : x.t)}
      </p>
      <div style="margin-top:30px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        {options.map((f, i) => (
          <button class={'choice end-choice' + (pick !== null && f === target ? ' right' : pick === f ? ' wrong' : '')} disabled={pick !== null} onClick={() => choose(f)}>
            <Kbd k={i + 1} /><span lang={L.code} style="font-family:var(--serif);font-size:30px">-{end(f)}</span><span lang={L.code} style="display:block;font-size:14px;color:var(--muted)">{acc(f)}</span>
          </button>
        ))}
      </div>
      <div style="min-height:60px;margin-top:18px">
        {pick !== null && <p class="rise" role="status" style={`margin:0;font-size:17px;color:${pick === target ? 'var(--sage-deep)' : 'var(--wrong)'}`}>{pick === target ? `${L.right}.` : <>Ici, c’est <b lang={L.code}>{acc(target)}</b>. La terminaison montre le rôle du mot dans la phrase.</>}</p>}
      </div>
      {pick !== null && pick !== target && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}

/* ---------- write the whole sentence (production) ---------- */
function Translate({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const said = sentenceText(ex.segs);
  const [val, setVal] = useState('');
  const [res, setRes] = useState(null);
  const input = useFieldFocus();
  const wordsIn = ex.segs.filter((x) => x.kind === 'word');
  const submit = () => {
    if (res) { keepKeyboard(); return onNext(); }
    if (!val.trim()) return;
    const out = checkSentence(val, said);
    setRes(out);
    onAnswer(out.r, false);
  };
  const type = (c) => { setVal((v) => v + c); input.current && input.current.focus({ preventScroll: true }); };
  return (
    <form class="stage" style="align-items:center;text-align:center;padding-top:6vh" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">Écris-le en {L.fr}</p>
      <h1 style="margin:12px 0 0;font-size:clamp(26px,3vw,34px);font-weight:600;letter-spacing:-0.01em;max-width:900px">{ex.en}</h1>
      <p style="margin:8px 0 0;font-size:14px;color:var(--muted)">{wordsIn.length} mots · tu les connais tous</p>
      <label for="tr" class="sr">Ta phrase</label>
      <textarea id="tr" inputMode={L.cyrillic ? 'none' : undefined} ref={input} lang={L.code} rows="2" value={val} readOnly={!!res} autocapitalize="sentences" autocorrect="off" spellcheck={false} enterkeyhint="go"
        onInput={(e) => setVal(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
        style={`margin-top:26px;width:100%;max-width:820px;font-family:var(--serif);font-size:clamp(26px,3vw,34px);line-height:1.35;padding:16px 20px;border-radius:14px;border:1px solid ${res ? (res.r === 'right' ? 'var(--sage)' : res.r === 'close' ? 'var(--saffron)' : 'var(--falu)') : 'var(--line)'};background:#fff;resize:none;text-align:center`} />
      {!res && L.cyrillic && <CyrKeys onKey={(c) => (c === '⌫' ? setVal((v) => v.slice(0, -1)) : type(c))} />}
      {!res && !L.cyrillic && <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center">{L.keys.map((c) => <button type="button" class="key" aria-label={`Type ${c}`} onMouseDown={(e) => e.preventDefault()} onClick={() => type(c)}>{c}</button>)}</div>}
      <div style="min-height:110px;margin-top:18px;max-width:820px">
        {res && (
          <div class="rise" role="status">
            <div style="display:flex;align-items:center;justify-content:center;gap:14px">
              <p lang={L.code} class="sv" style="margin:0;font-size:30px;line-height:1.35">{(() => { let k = -1; return ex.segs.map((x) => { if (x.kind !== 'word') return x.t; k++; return <span style={res.marks[k] ? null : 'background:var(--wrong-soft);color:var(--wrong);border-radius:6px;padding:0 6px'}>{acc(x.t)}</span>; }); })()}</p>
              <SpeakBtn text={said} size={44} />
            </div>
            <p style="margin:8px 0 0;font-size:16px;color:var(--muted)">{res.r === 'right' ? `${L.perfect}. Écrire des phrases entières, c’est ce qui rend les mots utilisables.` : res.r === 'close' ? (res.order ? 'Tous les mots sont justes : vérifie l’ordre.' : 'Presque : regarde encore les mots marqués.') : 'Voici la phrase. Les mots marqués sont ceux à regarder.'}</p>
          </div>
        )}
      </div>
      <div style="margin-top:auto;display:flex;gap:12px;width:100%;max-width:540px">
        {!res && <button type="button" class="btn btn-ghost" style="flex:1" onClick={() => { const out = { r: 'wrong', marks: wordsIn.map(() => false) }; setRes(out); onAnswer('wrong', false); }}>Montre-moi</button>}
        {!res ? <button type="submit" class="btn btn-primary" style="flex:1.4" disabled={!val.trim()}>Vérifier</button>
          : <button type="submit" class="btn btn-primary" style="flex:1">Next {Icon.arrow}</button>}
      </div>
    </form>
  );
}

/* ---------- meet a new word: guess first, then see it ---------- */
function Intro({ item, known, onDone, autoSpeak }) {
  const w = words[item.w];
  const ex = w.ex[0];
  const right = w.en.split(';')[0];
  const options = useMemo(() => shuffle([right, ...distractors(w.id)]), [item]);
  const [pick, setPick] = useState(null);
  const target = ex.segs.find((s) => s.target).t;
  const said = sentenceText(ex.segs);
  useEffect(() => { if (autoSpeak) { const t = setTimeout(() => speak(said), 350); return () => clearTimeout(t); } }, []);
  useChoiceKeys(options.length, (i) => setPick(options[i]), pick === null);
  useEffect(() => {
    if (pick === null) return;
    const h = (e) => { if (e.key === 'Enter') { e.preventDefault(); onDone(); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [pick]);
  return (
    <div class="stage" style="flex-direction:row;flex-wrap:wrap;gap:24px 56px;margin-top:40px">
      <section style="flex:1.5 1 420px;min-width:0;display:flex;flex-direction:column">
        <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">Nouveau mot · {kindFr(w.kind).split(' · ')[0]}</p>
        <div style="margin-top:20px;display:flex;align-items:flex-start;gap:18px">
          <p lang={L.code} class="sv" style="margin:0;flex:1;font-size:clamp(34px,4.4vw,50px);line-height:1.22;letter-spacing:-0.01em"><Sv segs={ex.segs} known={known} highlight /></p>
          <span style="margin-top:6px"><SpeakBtn text={said} size={52} label="Écouter la phrase" /></span>
        </div>
        <Latin text={said} style="margin-top:8px;font-size:18px" />
        {pick !== null && <Aloud text={said} />}
        {pick === null ? (
          <div class="rise" style="margin-top:28px">
            <h1 style="margin:0 0 14px;font-size:18px;font-weight:600">Que veut dire <span lang={L.code} class="sv" style="font-size:22px">{acc(target)}</span> ici, d’après toi ?</h1>
            <div style="display:flex;flex-direction:column;gap:10px;max-width:480px">
              {options.map((o, i) => <button class="choice" onClick={() => setPick(o)}><Kbd k={i + 1} />{o}</button>)}
            </div>
            <p style="margin:14px 0 0;font-size:14px;color:var(--muted)">Deviner, c’est bien : chercher d’abord aide la réponse à rester.</p>
          </div>
        ) : (
          <div class="rise">
            <p style="margin:16px 0 0;font-size:20px;color:var(--ink-2)">{ex.en}</p>
            <p style="margin:22px 0 0;display:flex;align-items:center;gap:10px;font-size:16px;color:var(--sage-deep)">
              {pick === right ? <>{Icon.check}<span>Bien deviné.</span></> : <span style="color:var(--ink-2)">Tu as choisi « {pick} ». Le voir en contexte maintenant le fixe mieux que si on te le disait.</span>}
            </p>
            {w.ex[1] && (
              <div style="margin-top:28px;padding-top:22px;border-top:1px solid var(--line-2)">
                <div style="display:flex;align-items:center;gap:14px"><p lang={L.code} class="sv" style="margin:0;flex:1;font-size:26px;line-height:1.3"><Sv segs={w.ex[1].segs} known={known} /></p><SpeakBtn text={sentenceText(w.ex[1].segs)} size={40} /></div>
                <p style="margin:6px 0 0;font-size:16px;color:var(--muted)">{w.ex[1].en}</p>
              </div>
            )}
          </div>
        )}
      </section>
      <aside style="flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:20px">
        {hasPicture(w.pic) && (
          <figure class="pic-card" style="margin:0">
            <Pic lemma={w.pic} style="height:clamp(150px,22vh,220px)" />
            {pick !== null && <figcaption lang={L.code} class="sv rise" style="text-align:center;font-size:24px;font-weight:600;margin-top:6px">{(() => { const art = L.code === 'ru' ? '' : (w.kind.match(/· (\S+)/) || [])[1]; if (L.code === 'zh') return art ? `一${art}${w.lemma}` : w.lemma; return art ? (art.endsWith("'") ? art + w.lemma : `${art} ${w.lemma}`) : acc(w.lemma); })()}</figcaption>}
          </figure>
        )}
        {pick !== null && (
          <div class="rise" style="background:var(--paper-2);border-radius:16px;padding:26px 28px">
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span lang={L.code} class="sv" style="font-size:40px;font-weight:600">{acc(w.lemma)}</span><Latin text={w.lemma} style="font-size:16px" /><span style="font-size:14px;color:var(--muted)">{kindFr(w.kind)}</span><span style="margin-left:auto"><SpeakBtn text={w.forms.length > 1 ? w.forms.join(', ') : w.lemma} size={40} label="Écouter le mot" /></span></div>
            <p style="margin:6px 0 0;font-size:18px;line-height:1.45">{w.en}</p>
            {w.pair !== undefined && <p class="pair-note"><span>{w.aspect === 'impf' ? 'En cours ou répété.' : 'Un résultat fini.'}</span> Son pendant : <b lang={L.code}>{acc(words[w.pair].lemma)}</b> — {w.aspect === 'impf' ? 'fait une fois, terminé' : 'en cours ou habituel'}.</p>}
            {w.forms.length > 1 && <p lang={L.code} class="sv" style="margin:18px 0 0;font-size:21px;color:var(--ink-2)">{w.forms.map(acc).join(' · ')}</p>}
          </div>
        )}
        <button class="btn btn-primary" style="margin-top:auto" disabled={pick === null} onClick={() => { keepKeyboard(); onDone(); }}>{item.last ? 'Maintenant, écris-les' : 'Suivant'} {Icon.arrow}</button>
      </aside>
    </div>
  );
}

/* ---------- listen without reading, then pick the meaning ---------- */
function Hear({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const exi = w.ex[item.ex] ? item.ex : 0;
  const ex = w.ex[exi];
  const text = sentenceText(ex.segs);
  const { right, options } = useMemo(() => hearOptions(w.id, exi), [item]);
  const [pick, setPick] = useState(null);
  const [plays, setPlays] = useState(0);
  const play = (rate = 0.9) => { if (speak(text, rate)) setPlays((p) => p + 1); };
  useEffect(() => { const t = setTimeout(() => play(), 300); return () => clearTimeout(t); }, []);
  const choose = (o) => { if (pick !== null) return; setPick(o); onAnswer(o === right ? 'right' : 'wrong', plays > 2); };
  useChoiceKeys(options.length, (i) => choose(options[i]), pick === null);
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:6vh">
      <h1 style="margin:0;font-size:18px;font-weight:600">Écoute. Qu’est-ce que ça veut dire ?</h1>
      <p style="margin:6px 0 0;font-size:14px;color:var(--muted)">Pas encore de texte : juste tes oreilles.</p>
      <div style="margin-top:22px;display:flex;align-items:center;gap:14px;justify-content:center">
        <button aria-label="Jouer la phrase" onClick={() => play(0.9)} style="width:88px;height:88px;border-radius:50%;border:0;background:var(--falu);color:var(--on-falu);display:flex;align-items:center;justify-content:center;box-shadow:var(--btn-lift)">{Icon.play}</button>
        <button class="btn btn-ghost btn-small" style="border-radius:24px;background:#fff" onClick={() => play(0.6)}>Plus lent</button>
      </div>
      <div style="margin-top:26px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:560px">
        {options.map((o, i) => (
          <button class={'choice' + (pick !== null && o === right ? ' right' : pick === o ? ' wrong' : '')} disabled={pick !== null} onClick={() => choose(o)}><Kbd k={i + 1} />{o}</button>
        ))}
      </div>
      {pick !== null && (
        <div class="rise" style="margin-top:22px;max-width:900px">
          <p lang={L.code} class="sv" style="margin:0;font-size:clamp(26px,3.4vw,36px);line-height:1.3"><Sv segs={ex.segs} known={known} highlight /></p>
          <Latin text={text} style="margin-top:6px;font-size:17px" />
          <Aloud text={text} />
          <p style="margin:8px 0 0;font-size:15px;color:var(--muted)">{pick === right ? 'Compris à l’oreille.' : 'Réécoute en lisant.'}</p>
        </div>
      )}
      {pick !== null && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}


/* ---------- say it: the microphone listens and checks each word ---------- */
export const micIcon = <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></svg>;
const wordSegs = (segs) => segs.filter((x) => x.kind === 'word');

// One listening attempt, shared by exercises and stories. Returns { listen, state, result, error, partial }.
export function useMic(segs) {
  const [st, setSt] = useState('idle'); // idle | listening | done | error
  const [partial, setPartial] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const handle = useRef(null);
  useEffect(() => () => handle.current && handle.current.stop(), []);
  const listen = () => {
    if (st === 'listening') { handle.current && handle.current.stop(); return; }
    setPartial(''); setError(''); setResult(null); setSt('listening');
    handle.current = recognise(setPartial);
    handle.current.promise.then((heard) => {
      const r = compare(wordSegs(segs).map((x) => (x.name ? null : x.t)), heard);
      if (!heard.length) { setError(speechErrorText('no-speech')); setSt('error'); return; }
      setResult(r); setSt('done');
    }).catch((e) => {
      const code = e.message;
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'network') blockSpeaking();
      setError(speechErrorText(code)); setSt('error');
    });
  };
  return { listen, st, partial, result, error };
}

// The sentence with each word marked as heard (green) or not (amber).
export function SaidLine({ segs, result, size = 'clamp(28px,3.6vw,40px)' }) {
  let k = -1;
  return (
    <p lang={L.code} class="sv said" style={`margin:0;font-size:${size};line-height:1.45`}>
      {segs.map((x) => {
        if (x.kind !== 'word') return x.t;
        k++;
        const cls = !result ? '' : result.ok[k] ? 'said-ok' : 'said-miss';
        return <span class={cls}>{rb(x.t)}</span>;
      })}
    </p>
  );
}

export function MicButton({ mic, size = 92 }) {
  return (
    <button class={'mic' + (mic.st === 'listening' ? ' on' : '')} aria-label={mic.st === 'listening' ? 'Arrêter l’écoute' : 'Parle maintenant'} onClick={mic.listen}
      style={`width:${size}px;height:${size}px`}>{micIcon}</button>
  );
}

// Read a story paragraph aloud: says which words didn't come through.
function ParaMic({ segs }) {
  const mic = useMic(segs);
  const ws = segs.filter((x) => x.kind === 'word');
  const missed = mic.result ? [...new Set(ws.filter((_, k) => !mic.result.ok[k]).map((x) => x.t))] : [];
  return (
    <>
      <button class={'mic mic-small' + (mic.st === 'listening' ? ' on' : '')} aria-label={mic.st === 'listening' ? 'Arrêter l’écoute' : 'Lis ce paragraphe à voix haute'} onClick={mic.listen}>{micIcon}</button>
      <span lang="en" role="status" style="font-size:13px;color:var(--muted)">
        {mic.st === 'listening' ? 'J’écoute… lis le paragraphe'
          : mic.st === 'error' ? <span style="color:var(--wrong)">{mic.error}</span>
          : mic.result ? (missed.length ? <>{Math.round(mic.result.score * 100)} % clair · travaille <span lang={L.code} class="sv" style="color:#B7791F;font-size:15px">{missed.slice(0, 6).map((t) => acc(t)).reduce((a, b) => [a, ' · ', b])}</span></> : <span style="color:var(--sage)">Chaque mot est bien passé.</span>)
          : ''}
      </span>
    </>
  );
}

function Speak({ item, known, onNext, onSkipAll }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const text = sentenceText(ex.segs);
  const mic = useMic(ex.segs);
  const [tries, setTries] = useState(0);
  useEffect(() => { const t = setTimeout(() => speak(text, 0.85), 300); return () => clearTimeout(t); }, []);
  useEffect(() => { if (mic.st === 'done' || mic.st === 'error') setTries((n) => n + 1); }, [mic.st]);
  const pct = mic.result ? Math.round(mic.result.score * 100) : 0;
  const good = mic.result && mic.result.score >= 0.75;
  const blocked = mic.st === 'error' && /internet|isn’t allowed|No microphone/.test(mic.error);
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:5vh">
      <h1 style="margin:0;font-size:18px;font-weight:600">Dis-le à voix haute</h1>
      <p style="margin:6px 0 0;font-size:14px;color:var(--muted)">Écoute, puis touche le micro et lis la phrase.</p>
      <div style="margin-top:22px;display:flex;align-items:center;justify-content:center;gap:16px;max-width:1000px">
        <SaidLine segs={ex.segs} result={mic.result} />
        <SpeakBtn text={text} size={48} label="Écouter la phrase" />
      </div>
      <Latin text={text} style="margin-top:6px;font-size:17px" />
      <p style="margin:10px 0 0;font-size:16px;color:var(--muted)">{ex.en}</p>
      <div style="margin-top:26px;display:flex;flex-direction:column;align-items:center;gap:12px;min-height:170px">
        {!blocked && <MicButton mic={mic} />}
        <p role="status" style="margin:0;font-size:16px;min-height:24px;max-width:620px">
          {mic.st === 'listening' ? (mic.partial ? <span lang={L.code} class="sv">{mic.partial}</span> : 'J’écoute…')
            : mic.st === 'error' ? <span style="color:var(--wrong)">{mic.error}</span>
            : mic.result ? (good ? <span style="color:var(--sage);font-weight:600">Bien dit : {pct} % des mots compris.</span>
              : <span>{pct} % compris. Les mots en orange demandent plus de soin : réécoute et réessaie.</span>)
            : ''}
        </p>
        {mic.result && mic.result.heard && <p style="margin:0;font-size:14px;color:var(--muted)">Entendu : <span lang={L.code}>{mic.result.heard}</span></p>}
      </div>
      <div style="margin-top:auto;display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;max-width:540px">
        {(good || tries >= 2 || blocked) ? <button class="btn btn-primary" style="width:100%" onClick={onNext} autoFocus>Next {Icon.arrow}</button>
          : <button class="btn btn-ghost" style="width:100%" onClick={onNext}>Passer celle-ci</button>}
        {!good && <button class="link-btn" style="font-size:14px" onClick={onSkipAll}>Je ne peux pas parler : plus d’oral pour cette série</button>}
      </div>
    </div>
  );
}


/* ---------- stuck? show the whole sentence in English (counts as a hint) ---------- */
function TranslateHint({ en, shown, onShow }) {
  if (!en) return null;
  return shown ? <p class="rise" lang="en" style="margin:8px 0 0;font-size:16px;color:var(--ink-2)">{en}</p>
    : <button class="link-btn" style="margin-top:4px;font-size:14px" onClick={onShow}>Traduire la phrase</button>;
}

/* ---------- when you mix two words up: both side by side, plus your own hook ---------- */
function Mixup({ right, other }) {
  const hook = hooks[right];
  const show = other !== undefined && other !== null && other !== right && words[other];
  if (!show && !hook) return null;
  return (
    <div class="rise mixup" lang="en">
      {show && <div class="mixup-pair">
        {[right, other].map((id, k) => (
          <div class={'mixup-cell' + (k ? ' other' : '')}>
            <span lang={L.code} class="sv" style="font-size:24px">{rb(words[id].lemma)}</span>
            <span style="font-size:14px;color:var(--ink-2)">{words[id].en.split(';')[0]}</span>
            <span style="font-size:12px;color:var(--muted)">{k ? 'ton choix' : 'celui d’ici'}</span>
          </div>
        ))}
      </div>}
      {hook && <p style="margin:8px 0 0;font-size:14px;color:var(--ink-2)"><strong>Your hook:</strong> {hook}</p>}
    </div>
  );
}

/* ---------- a tough word, looked at closely ---------- */
function Tough({ item, known, state, setState, onNext }) {
  const w = words[item.w];
  const mix = confusedWith(state, w.id);
  const rel = relatedWords(state, w.id).filter((x) => x !== mix);
  const [hook, setHook] = useState((state.hooks || {})[w.id] || '');
  useEffect(() => { const t = setTimeout(() => speak(w.lemma, 0.8), 300); return () => clearTimeout(t); }, []);
  const save = () => { const v = hook.trim(); setState((s) => { const h = { ...(s.hooks || {}) }; if (v) h[w.id] = v; else delete h[w.id]; return { ...s, hooks: h }; }); onNext(); };
  return (
    <div class="stage" style="padding-top:4vh;max-width:980px">
      <p style="margin:0;font-size:14px;font-weight:600;color:var(--saffron-ink)">Mot difficile · raté {toughScore(state, w.id)} fois</p>
      <div style="margin-top:10px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
        <span lang={L.code} class="sv" style="font-size:clamp(44px,6vw,64px);font-weight:600;line-height:1.2">{rb(w.lemma)}</span>
        <SpeakBtn text={w.lemma} size={52} label="Écouter le mot" />
        <span style="font-size:15px;color:var(--muted)">{kindFr(w.kind)}</span>
      </div>
      {L.code !== 'zh' && <Latin text={w.lemma} style="font-size:18px" />}
      <p style="margin:6px 0 0;font-size:22px">{w.en}</p>
      <div style="margin-top:18px;display:flex;flex-direction:column;gap:10px">
        {w.ex.slice(0, 2).map((ex) => (
          <div style="display:flex;align-items:center;gap:12px">
            <SpeakBtn text={sentenceText(ex.segs)} size={38} label="Écouter la phrase" />
            <div><p lang={L.code} class="sv" style="margin:0;font-size:23px;line-height:1.5"><Sv segs={ex.segs} known={known} highlight /></p><p style="margin:0;font-size:15px;color:var(--muted)">{ex.en}</p></div>
          </div>
        ))}
      </div>
      {mix !== null && words[mix] && (
        <div class="mixup" style="margin-top:20px;text-align:left">
          <p style="margin:0 0 8px;font-size:14px;font-weight:600">Tu le confonds avec :</p>
          <div class="mixup-pair" style="justify-content:flex-start">
            {[w.id, mix].map((id, k) => (
              <div class={'mixup-cell' + (k ? ' other' : '')}>
                <span lang={L.code} class="sv" style="font-size:26px">{rb(words[id].lemma)}</span>
                <span style="font-size:14px;color:var(--ink-2)">{words[id].en.split(';')[0]}</span>
                <SpeakBtn text={words[id].lemma} size={34} label="Écouter" />
              </div>
            ))}
          </div>
          <p style="margin:8px 0 0;font-size:14px;color:var(--muted)">Dis les deux à voix haute et repère la seule chose qui change.</p>
        </div>
      )}
      {rel.length > 0 && (
        <p style="margin:16px 0 0;font-size:15px;color:var(--ink-2)">{L.code === 'zh' ? 'Même caractère dans : ' : 'Même famille : '}
          {rel.map((id, k) => <span>{k ? ' · ' : ''}<span lang={L.code} class="sv" style="font-size:19px">{rb(words[id].lemma)}</span> <span style="color:var(--muted)">{words[id].en.split(';')[0]}</span></span>)}
        </p>
      )}
      <label style="margin-top:20px;display:block;font-size:15px;font-weight:600" for="hook">Ton astuce <span style="font-weight:400;color:var(--muted)">— une image, un mot qui sonne pareil, une histoire absurde. La tienne marche le mieux.</span></label>
      <textarea id="hook" rows="2" value={hook} onInput={(e) => setHook(e.currentTarget.value)} placeholder={L.code === 'zh' ? 'ex. 买 (acheter) n’a rien en haut ; 卖 (vendre) ajoute 十 en haut : on vend ce qu’on a en trop' : 'ex. ça sonne comme… / j’imagine…'}
        style="margin-top:8px;width:100%;max-width:640px;border:1px solid var(--line);border-radius:12px;padding:10px 14px;font-size:16px;font-family:inherit;background:#fff;resize:vertical" />
      <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px;align-self:center" onClick={save}>{hook.trim() ? 'Garder mon astuce' : 'Suivant'} {Icon.arrow}</button>
    </div>
  );
}

/* ---------- recognise the meaning (fast reviews) ---------- */
function Meaning({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const right = w.en.split(';')[0];
  const options = useMemo(() => meaningOptions(w.id), [item]);
  const [pick, setPick] = useState(null);
  const [tr, setTr] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (o) => {
    if (pick !== null) return;
    setPick(o);
    onAnswer(o === right ? 'right' : 'wrong', tr, wordOfGloss(o));
    if (o === right) timer.current = setTimeout(onNext, 650);
  };
  useChoiceKeys(options.length, (i) => choose(options[i]), pick === null);
  const target = ex.segs.find((s) => s.target).t;
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:7vh">
      <div style="display:flex;align-items:center;justify-content:center;gap:18px;max-width:1000px">
        <p lang={L.code} class="sv" style="margin:0;font-size:clamp(34px,4.4vw,48px);line-height:1.3"><Sv segs={ex.segs} known={known} highlight /></p>
        <SpeakBtn text={sentenceText(ex.segs)} size={48} label="Écouter la phrase" />
      </div>
      <Latin text={sentenceText(ex.segs)} style="margin-top:8px;font-size:18px" />
      {pick === null && <TranslateHint en={ex.en} shown={tr} onShow={() => setTr(true)} />}
      <h1 style="margin:28px 0 0;font-size:18px;font-weight:600">Que veut dire <span lang={L.code} class="sv" style="font-size:22px">{acc(target)}</span> ici ?</h1>
      <div style="margin-top:16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;max-width:640px">
        {options.map((o, i) => (
          <button class={'choice' + (pick !== null && o === right ? ' right' : pick === o ? ' wrong' : '')} disabled={pick !== null} onClick={() => choose(o)}><Kbd k={i + 1} />{o}</button>
        ))}
      </div>
      <div style="min-height:70px;margin-top:20px">
        {pick !== null && pick !== right && <p class="rise" role="status" style="margin:0;font-size:17px;color:var(--wrong)">{ex.en}</p>}
        {pick !== null && pick !== right && <Mixup right={w.id} other={wordOfGloss(pick)} />}
      </div>
      {pick !== null && pick !== right && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}


/* ---------- rebuild the sentence (Swedish word order) ---------- */
function Order({ item, known, onAnswer, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  // lower-case every tile except names, so the capital letter doesn't give away the first word
  const target = ex.segs.filter((s) => s.kind === 'word').map((s) => (s.name ? s.t : s.t.toLowerCase()));
  const tiles = useMemo(() => {
    let t = shuffle(target.map((x, k) => ({ x, k })));
    if (t.every((o, k) => o.k === k)) t = [...t.slice(1), t[0]];
    return t;
  }, [item]);
  const [placed, setPlaced] = useState([]);
  const [res, setRes] = useState(null);
  const left = tiles.filter((t) => !placed.includes(t));
  const check = () => {
    const ok = placed.map((t) => t.x.toLowerCase()).join(' ') === target.map((x) => x.toLowerCase()).join(' ');
    setRes(ok ? 'right' : 'wrong');
    onAnswer(ok ? 'right' : 'close', false);
  };
  const said = sentenceText(ex.segs);
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:6vh">
      <p style="margin:0;font-size:15px;font-weight:600;color:var(--saffron-ink)">Remets les mots dans l’ordre</p>
      <h1 style="margin:10px 0 0;font-size:22px;font-weight:500;color:var(--ink-2)">{ex.en}</h1>
      <div lang={L.code} aria-label="Ta phrase" style={`margin-top:28px;min-height:76px;width:100%;max-width:820px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:center;padding:12px;border-bottom:2px solid ${res === 'right' ? 'var(--sage)' : res === 'wrong' ? 'var(--falu)' : 'var(--line)'}`}>
        {placed.map((t) => <button class="tile" disabled={!!res} onClick={() => setPlaced(placed.filter((p) => p !== t))}>{rb(t.x)}</button>)}
      </div>
      {!res && (
        <div lang={L.code} style="margin-top:22px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:820px">
          {left.map((t) => <button class="tile tile-free" onClick={() => setPlaced([...placed, t])}>{rb(t.x)}</button>)}
        </div>
      )}
      <div style="min-height:110px;margin-top:20px">
        {res && (
          <div class="rise" role="status">
            <div style="display:flex;align-items:center;justify-content:center;gap:14px">
              <p lang={L.code} class="sv" style={`margin:0;font-size:30px;color:${res === 'right' ? 'var(--sage-deep)' : 'var(--ink)'}`}>{said}</p>
              <SpeakBtn text={said} size={44} />
            </div>
            <p style="margin:8px 0 0;font-size:16px;color:var(--muted)">{res === 'right' ? `${L.right} — ${L.orderRight}` : `Voici le bon ordre. ${L.orderTip}`}</p>
          </div>
        )}
      </div>
      <div style="margin-top:auto;display:flex;gap:12px;width:100%;max-width:540px">
        {!res && <button class="btn btn-ghost" style="flex:1" disabled={!placed.length} onClick={() => setPlaced([])}>Effacer</button>}
        {!res ? <button class="btn btn-primary" style="flex:1.4" disabled={left.length > 0} onClick={check}>Vérifier</button>
          : <button class="btn btn-primary" style="flex:1" onClick={onNext}>Next {Icon.arrow}</button>}
      </div>
    </div>
  );
}

/* ---------- write the word from memory ---------- */
// Chinese has no keyboard here: the gap is filled by choosing the right word among four
// by default the gap is filled by choosing among words; typing stays available for those who want it
const typingOn = () => { try { return localStorage.getItem('lagom-typing') === '1'; } catch (e) { return false; } };
function Write(props) {
  const [typing, setTyping] = useState(typingOn);
  const set = (v) => { try { localStorage.setItem('lagom-typing', v ? '1' : '0'); } catch (e) {} setTyping(v); };
  if (L.noTyping) return <WritePick {...props} />;
  return typing ? <WriteType {...props} onPickMode={() => set(false)} /> : <WritePick {...props} onTypeMode={() => set(true)} />;
}

function WritePick({ item, known, onAnswer, onNext, onTypeMode }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const options = useMemo(() => {
    const ans = ex.answer, kind = w.kind.split(' ')[0];
    const pool = words.filter((x) => x.id !== w.id && (known.has(x.id) || x.id < w.id + 40)).flatMap((x) => x.forms.map((f) => ({ f, same: x.kind.split(' ')[0] === kind })))
      .filter((o) => o.f !== ans && o.f.length === ans.length);
    const pick = [];
    for (const o of [...pool.filter((o) => o.same).sort(() => Math.random() - 0.5), ...pool.sort(() => Math.random() - 0.5)]) { if (!pick.includes(o.f)) pick.push(o.f); if (pick.length >= 3) break; }
    if (pick.length < 3) {
      // short or rare forms: fall back to words of a close length, same kind first
      const near = words.filter((x) => x.id !== w.id && (known.has(x.id) || x.id < w.id + 80)).flatMap((x) => x.forms.map((f) => ({ f, same: x.kind.split(' ')[0] === kind })))
        .filter((o) => o.f !== ans && !/\s/.test(o.f) && Math.abs(o.f.length - ans.length) <= 2);
      for (const o of [...near.filter((o) => o.same).sort(() => Math.random() - 0.5), ...near.sort(() => Math.random() - 0.5)]) { if (!pick.includes(o.f)) pick.push(o.f); if (pick.length >= 3) break; }
    }
    return [ans, ...pick].sort(() => Math.random() - 0.5);
  }, [item]);
  const [pick, setPick] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const choose = (o) => { if (pick !== null) return; setPick(o); const ok = o === ex.answer; onAnswer(ok ? 'right' : 'wrong', false, wordOfForm(o)); if (ok) timer.current = setTimeout(onNext, 1000); };
  useChoiceKeys(options.length, (i) => choose(options[i]), pick === null);
  const slot = <span class={'gap-slot' + (pick === null ? '' : ' gap-right')}>{pick === null ? '\u00a0\u00a0\u00a0' : rb(ex.answer)}</span>;
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:7vh">
      <h1 style="margin:0;font-size:20px;font-weight:500;color:var(--muted)">{ex.en}</h1>
      <p lang={L.code} class="sv" style="margin:30px 0 0;font-size:clamp(34px,4.4vw,50px);line-height:1.8;max-width:960px"><Sv segs={ex.segs} known={known} slot={slot} /></p>
      <div style="margin-top:26px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:640px">
        {options.map((o, i) => <button lang={L.code} class={'choice sv' + (pick !== null && o === ex.answer ? ' right' : pick === o ? ' wrong' : '')} style="width:auto;min-width:130px;justify-content:center;font-size:26px" disabled={pick !== null} onClick={() => choose(o)}><Kbd k={i + 1} />{rb(o)}</button>)}
      </div>
      <div style="min-height:70px;margin-top:18px">
        {pick !== null && <div class="rise" style="display:flex;justify-content:center"><SpeakBtn text={sentenceText(ex.segs)} size={48} label="Écouter la phrase" /></div>}
        {pick !== null && pick !== ex.answer && <p class="rise" role="status" style="margin:10px 0 0;font-size:18px;color:var(--wrong)">C’est <strong lang={L.code} class="sv" style="font-size:24px">{rb(ex.answer)}</strong> — {w.en.split(';')[0]}.</p>}
        {pick !== null && pick !== ex.answer && <Mixup right={w.id} other={wordOfForm(pick)} />}
      </div>
      {pick === null && onTypeMode && <button class="link-btn" style="margin-top:auto" onClick={onTypeMode}>Taper le mot plutôt</button>}
      {pick !== null && pick !== ex.answer && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}

function WriteType({ item, known, onAnswer, onNext, onPickMode }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const [val, setVal] = useState('');
  const [hint, setHint] = useState(false);
  const [res, setRes] = useState(null);
  const [shakeN, setShakeN] = useState(0);
  const input = useFieldFocus();
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = () => { clearTimeout(timer.current); keepKeyboard(); onNext(); };
  const submit = () => {
    if (res) return go();
    if (!val.trim()) { input.current && input.current.focus(); return; }
    const r = checkAnswer(val, ex.answer);
    setRes(r);
    if (r === 'wrong') setShakeN((n) => n + 1);
    onAnswer(r, hint, r === 'wrong' ? wordOfForm(val) : undefined);
    if (r === 'right') timer.current = setTimeout(go, 900);
  };
  const type = (c) => { setVal((v) => v + c); input.current && input.current.focus({ preventScroll: true }); };
  const color = res === 'right' ? 'var(--sage-deep)' : res === 'close' ? 'var(--saffron-ink)' : res === 'wrong' ? 'var(--wrong)' : 'var(--ink)';
  const bg = res === 'right' ? 'var(--sage-soft)' : res === 'close' ? '#F7EDD6' : res === 'wrong' ? 'var(--wrong-soft)' : undefined;

  const slot = (
    <>
      <label for="answer" class="sr">Le mot manquant</label>
      <input id="answer" inputMode={L.cyrillic ? 'none' : undefined} ref={input} class="answer-input" value={val} readOnly={!!res} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck={false} enterkeyhint="go"
        style={{ color, background: bg, borderBottomColor: res ? color : undefined, width: `${Math.max(4, ex.answer.length + 1.5)}ch` }}
        onInput={(e) => setVal(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} />
    </>
  );

  return (
    <form class="stage" style="align-items:center;text-align:center;padding-top:7vh" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h1 style="margin:0;font-size:20px;font-weight:500;color:var(--muted)">{ex.en}</h1>
      <p key={shakeN} lang={L.code} class={'sv' + (shakeN ? ' shake' : '')} style="margin:30px 0 0;font-size:clamp(34px,4.4vw,50px);line-height:1.5;letter-spacing:-0.01em;max-width:960px">
        <Sv segs={ex.segs} known={known} slot={slot} />
      </p>
      {!res && L.cyrillic && <CyrKeys onKey={(c) => (c === '⌫' ? setVal((v) => v.slice(0, -1)) : type(c))} />}
      {!res && (
        <div role="group" aria-label="Lettres spéciales" style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center">
          {!L.cyrillic && L.keys.map((c) => <button type="button" class="key" aria-label={`Type ${c}`} onMouseDown={(e) => e.preventDefault()} onClick={() => type(c)}>{c}</button>)}
          <button type="button" class="link-btn" disabled={hint} onMouseDown={(e) => e.preventDefault()} onClick={() => { setHint(true); setVal(ex.answer.slice(0, 1)); input.current && input.current.focus(); }}>Première lettre</button>
          {onPickMode && <button type="button" class="link-btn" onClick={onPickMode}>Choisir parmi des mots</button>}
        </div>
      )}
      <div style="min-height:90px;margin-top:24px;max-width:640px">
        {res && <div class="rise" style="margin-bottom:12px;display:flex;justify-content:center"><SpeakBtn text={sentenceText(ex.segs)} size={48} label="Écouter la phrase" /></div>}
        {res === 'right' && <p class="rise" role="status" style="margin:0;font-size:18px;color:var(--sage-deep)"><strong lang={L.code}>{L.right}.</strong></p>}
        {res === 'close' && <p class="rise" role="status" style="margin:0;font-size:18px;line-height:1.5;color:var(--saffron-ink)"><strong>Presque.</strong> Ça s’écrit <strong lang={L.code} class="sv" style="font-size:22px">{acc(ex.answer)}</strong>. Compté, mais il reviendra plus tôt.</p>}
        {res === 'wrong' && <p class="rise" role="status" style="margin:0;font-size:18px;line-height:1.5;color:var(--wrong)">C’est <strong lang={L.code} class="sv" style="font-size:22px">{acc(ex.answer)}</strong> — {w.en.split(';')[0]}. {item.retry ? '' : 'Nouvel essai dans une minute.'}</p>}
        {res === 'wrong' && <Mixup right={w.id} other={wordOfForm(val)} />}
      </div>
      <div style="margin-top:auto;display:flex;gap:12px;width:100%;max-width:540px">
        {!res && <button type="button" class="btn btn-ghost" style="flex:1" onClick={() => { setRes('wrong'); setShakeN((n) => n + 1); onAnswer('wrong', hint); }}>I don't know</button>}
        {!res ? <button type="submit" class="btn btn-primary" style="flex:1.4" disabled={!val.trim()}>Vérifier</button>
          : <button type="submit" class="btn btn-primary" style="flex:1">Next {Icon.arrow}</button>}
      </div>
    </form>
  );
}

/* ---------- optional listening ---------- */
function Listen({ item, onNext }) {
  const w = words[item.w];
  const ex = w.ex[item.ex] || w.ex[0];
  const text = sentenceText(ex.segs);
  const [val, setVal] = useState('');
  const [plays, setPlays] = useState(0);
  const [res, setRes] = useState(null);
  const play = (rate) => { if (speak(text, rate)) setPlays((p) => p + 1); };
  return (
    <div class="stage" style="flex-direction:row;flex-wrap:wrap;gap:32px 56px;margin-top:48px">
      <div style="flex:0 1 300px;display:flex;flex-direction:column">
        <h1 style="margin:0;font-size:28px;font-weight:700;letter-spacing:-0.02em;line-height:1.2">Écoute, puis écris ce que tu entends.</h1>
        <div style="margin-top:32px;display:flex;align-items:center;gap:16px">
          <button aria-label="Jouer la phrase" onClick={() => play(0.9)} style="width:96px;height:96px;border-radius:50%;border:0;background:var(--falu);color:var(--on-falu);display:flex;align-items:center;justify-content:center;box-shadow:var(--btn-lift)">{Icon.play}</button>
          <button class="btn btn-ghost btn-small" style="border-radius:24px;background:#fff" onClick={() => play(0.6)}>Plus lent</button>
        </div>
        <p style="margin:14px 0 0;font-size:14px;color:var(--muted)">{plays ? `Écouté ${plays}×. Réécoute autant que tu veux.` : 'Touche lecture pour l’entendre.'}</p>
        <button class="link-btn" style="margin-top:auto;align-self:flex-start" onClick={onNext}>Passer</button>
      </div>
      <div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column">
        {!res ? (
          <>
            <label for="dict" style="font-size:14px;font-weight:600;color:var(--muted)">Ce que tu entends</label>
            <textarea id="dict" inputMode={L.cyrillic ? 'none' : undefined} lang={L.code} value={val} onInput={(e) => setVal(e.currentTarget.value)} autocapitalize="sentences" autocorrect="off" spellcheck={false} rows="3"
              style="margin-top:10px;font-family:var(--serif);font-size:30px;line-height:1.35;padding:16px 20px;border-radius:14px;border:1px solid var(--line);background:#fff;resize:none" />
            {L.cyrillic ? <CyrKeys onKey={(c) => setVal((v) => (c === '⌫' ? v.slice(0, -1) : v + c))} /> : <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">{L.keys.map((c) => <button type="button" class="key" aria-label={`Type ${c}`} onClick={() => setVal((v) => v + c)}>{c}</button>)}</div>}
            <button class="btn btn-primary" style="margin-top:auto;align-self:flex-end;width:300px" disabled={!val.trim()} onClick={() => setRes(compareSentence(val, text))}>Comparer</button>
          </>
        ) : (
          <div class="rise" style="display:flex;flex-direction:column;flex:1">
            <div style="font-size:14px;font-weight:600;color:var(--muted)">Ce qui a été dit</div>
            <p lang={L.code} class="sv" style="margin:10px 0 0;font-size:36px;line-height:1.35">{res.map((r, i) => <><span style={r.ok ? null : 'background:var(--wrong-soft);color:var(--wrong);border-radius:6px;padding:0 6px'}>{r.w}</span>{i < res.length - 1 ? ' ' : ''}</>)}</p>
            <p style="margin:10px 0 0;font-size:16px;color:var(--muted)">{ex.en}</p>
            <p style="margin:26px 0 0;padding-top:22px;border-top:1px solid var(--line-2);font-size:17px">{res.filter((r) => r.ok).length} of {res.length} mots justes.{res.every((r) => r.ok) ? ' Tous les mots.' : ' Les mots marqués sont ceux à écouter.'}</p>
            <button class="btn btn-dark" style="margin-top:auto;align-self:flex-end;width:300px" onClick={onNext}>Next {Icon.arrow}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- a story ---------- */
export function Story({ story, known, onDone, doneLabel = 'Terminer l’histoire' }) {
  const [showEn, setShowEn] = useState({});
  const [pick, setPick] = useState(null);
  const options = useMemo(() => shuffle(story.question.options.map((o, i) => ({ o, i }))), [story]);
  const knownCount = story.paras.reduce((a, p) => a + p.segs.filter((s) => s.kind === 'word' && (s.name || (s.w !== undefined && known.has(s.w)))).length, 0);
  // listen first: the text stays blurred while the whole story plays, then it is revealed
  const [hidden, setHidden] = useState(false);
  const [playing, setPlaying] = useState(-1);
  const stopRef = useRef(null);
  useEffect(() => () => stopRef.current && stopRef.current(), []);
  const playAll = (hide) => {
    stopRef.current && stopRef.current();
    if (hide) setHidden(true);
    stopRef.current = speakAll(story.paras.map((p) => sentenceText(p.segs)), setPlaying, () => setPlaying(-1));
  };
  const stop = () => { stopRef.current && stopRef.current(); setPlaying(-1); };
  return (
    <div class="stage" style="flex-direction:row;flex-wrap:wrap;gap:32px 48px;margin-top:36px">
 <article lang={L.code} style="flex:1 1 480px;min-width:0">
        {sceneSvg(story.id) && <div class="scene" dangerouslySetInnerHTML={{ __html: sceneSvg(story.id) }} />}
        <h1 class="sv" style="margin:0;font-weight:600;font-size:40px;letter-spacing:-0.01em">{accText(story.title)}</h1>
        <p lang="en" style="margin:6px 0 0;font-size:14px;color:var(--muted)">{story.wordCount} mots · tu en connais {knownCount} · touche un mot pour le voir</p>
        <div lang="en" class="listen-bar">
          {playing < 0
            ? <><button class="btn btn-ghost btn-small" onClick={() => playAll(true)}>{Icon.play} Écouter d’abord, texte caché</button><button class="link-btn" style="font-size:14px" onClick={() => playAll(false)}>Lire avec la voix</button></>
            : <button class="btn btn-ghost btn-small" onClick={stop}>Stop · paragraphe {playing + 1} sur {story.paras.length}</button>}
          {hidden && <button class="link-btn" style="font-size:14px" onClick={() => setHidden(false)}>Afficher le texte</button>}
        </div>
        {hidden && <p lang="en" style="margin:10px 0 0;font-size:15px;color:var(--ink-2);max-width:46ch;line-height:1.5">Comprends ce que tu peux à l’oreille, puis affiche le texte et lis-le. Écouter avant de lire entraîne la vraie compréhension orale.</p>}
        <div class={hidden ? 'story-hidden' : ''} style="margin-top:24px;max-width:34em">
          {story.paras.map((p, i) => (
            <div style="margin-bottom:14px" class={playing === i ? 'para-now' : ''}>
              <p class="sv" style="margin:0;font-size:23px;line-height:1.66" aria-hidden={hidden ? 'true' : undefined}><Sv segs={p.segs} known={known} tappable={!hidden} /></p>
              <div style="display:flex;align-items:center;gap:14px;margin-top:2px">
                <SpeakBtn text={sentenceText(p.segs)} size={36} label="Écouter ce paragraphe" />
                {!hidden && micAvailable() && <ParaMic segs={p.segs} />}
                {!showEn[i] && !hidden && <button lang="en" class="link-btn" style="font-size:13px;padding:2px 0" onClick={() => setShowEn({ ...showEn, [i]: true })}>Voir la traduction</button>}
              </div>
              {showEn[i] && !hidden && <p lang="en" class="rise" style="margin:4px 0 0;font-size:15px;line-height:1.5;color:var(--muted)">{p.en}</p>}
            </div>
          ))}
        </div>
      </article>
      <aside style="flex:0 1 300px;display:flex;flex-direction:column;border-left:1px solid var(--line-2);padding-left:32px">
        <fieldset style="margin:0;padding:0;border:0">
          <legend style="padding:0;font-size:17px;font-weight:600">{story.question.q}</legend>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
            {options.map(({ o, i }) => (
              <button class={'choice' + (pick !== null && i === 0 ? ' right' : pick === i && i !== 0 ? ' wrong' : '')} disabled={pick !== null} onClick={() => setPick(i)}>{o}</button>
            ))}
          </div>
          {pick !== null && <p class="rise" style="margin:12px 0 0;font-size:15px;color:var(--muted)">{pick === 0 ? 'Oui, tu as bien lu.' : 'Pas tout à fait. Relis l’histoire.'}</p>}
        </fieldset>
        <button class="btn btn-primary" style="margin-top:auto" onClick={onDone}>{doneLabel}</button>
      </aside>
    </div>
  );
}

/* ---------- end of a round ---------- */
function CheckEnd({ state, setState, session, stats, onClose, onLearnUnit }) {
  const pass = stats.total ? stats.right / stats.total : 0;
  const ok = pass >= 0.8;
  const left = session.pool.filter((id) => !state.introduced.includes(id));
  const [done, setDone] = useState(false);
  const [armed, setArmed] = useState(false);
  useEffect(() => { const t = setTimeout(() => setArmed(true), 700); return () => clearTimeout(t); }, []);
  const skip = () => { setState((s) => markKnown(s, session.pool.filter((id) => !s.introduced.includes(id)))); setDone(true); };
  return (
    <div class="stage" style="padding-top:28px;max-width:860px">
      <h1 lang={L.code} class="sv" style="margin:0;font-weight:600;font-size:clamp(40px,5vw,54px);letter-spacing:-0.015em;line-height:1.1">{done ? L.done : ok ? L.youKnow : L.almost}</h1>
      <p style="margin:12px 0 0;font-size:19px;color:var(--muted);line-height:1.5">
        {done ? `${session.pool.length} mots comptent maintenant comme connus. Ils reviennent de temps en temps pour une petite vérification, pour que rien ne file.`
          : ok ? `${stats.right} justes sur ${stats.total}. Tu peux passer les ${left.length} mots de cette partie : ils reviendront pour une petite vérification dans quelques jours.`
          : `${stats.right} justes sur ${stats.total}. Les mots que tu savais sont marqués comme connus ; mieux vaut apprendre les autres pour de bon, ça va vite quand on les connaît à moitié.`}
      </p>
      <div style="margin-top:auto;padding-top:28px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px">
        {!done && ok && <button class="btn btn-ghost" style="min-width:220px" disabled={!armed} onClick={() => onLearnUnit(session.units[0])}>Les apprendre quand même</button>}
        {!done && ok && <button class="btn btn-primary" style="min-width:300px" disabled={!armed} onClick={skip}>Passer ces {left.length} mots {Icon.arrow}</button>}
        {!done && !ok && <button class="btn btn-primary" style="min-width:300px" disabled={!armed} onClick={() => onLearnUnit(session.units[0])}>Apprendre cette partie ensuite {Icon.arrow}</button>}
        {(done || !ok) && <button class="btn btn-ghost" style="min-width:200px" disabled={!armed} onClick={onClose}>Retour au parcours</button>}
      </div>
    </div>
  );
}

function RoundEnd({ state, session, before, stats, onNext, onClose, onPractice }) {
  const knownNow = new Set(state.introduced);
  const after = coverage(state.introduced);
  const fresh = session.fresh.filter((id) => state.introduced.includes(id));
  const goal = state.settings.newPerDay;
  const learned = newToday(state);
  const due = dueWords(state).length;
  const moreNew = Math.min(10, Math.max(0, goal - learned), nextNewWords(state, 99).length);
  const hasNext = moreNew > 0 || due > 0;
  const mins = Math.max(1, Math.round((Date.now() - session.startedAt) / 60000));
  const practice = ['practice', 'tough', 'tones', 'writing'].includes(session.mode);
  const title = practice ? L.goodPractice : fresh.length ? L.more(fresh.length) : L.goodWork;
  const gain = Math.round(after * 100) - Math.round(before * 100);
  // ignore taps for a moment so a quick double tap on the last answer can't skip this screen
  const [armed, setArmed] = useState(false);
  useEffect(() => { const t = setTimeout(() => setArmed(true), 700); return () => clearTimeout(t); }, []);
  return (
    <div class="stage" style="padding-top:28px">
      <h1 lang={L.code} class="sv" style="margin:0;font-weight:600;font-size:clamp(40px,5vw,54px);letter-spacing:-0.015em;line-height:1.1">{title}</h1>
      <p style="margin:10px 0 0;font-size:19px;color:var(--muted)">
        {practice ? `${stats.right} justes sur ${stats.total}. Les mots ratés reviennent dans ta prochaine série.`
          : fresh.length ? `${fresh.length} mot${fresh.length === 1 ? '' : 's'} de plus ${fresh.length === 1 ? 'ancré' : 'ancrés'}. Aujourd’hui : ${learned} nouveaux mots sur ${goal}.` : 'Révisions faites : chaque mot retrouvé tient maintenant plus longtemps.'}
      </p>
      {fresh.length > 0 && (
        <div class="paper" style="margin-top:26px;padding:24px 32px;columns:2 320px;column-gap:40px">
          {fresh.map((id, i) => (
            <p lang={L.code} class="sv" style="margin:0 0 6px;font-size:21px;line-height:1.5;break-inside:avoid"><Sv segs={words[id].ex[0].segs} known={knownNow} inkTargets={{ delay: i * 120 }} tappable={false} /></p>
          ))}
        </div>
      )}
      <dl style="margin:26px 0 0;display:flex;flex-wrap:wrap;gap:20px 44px">
        <div><dt style="font-size:14px;color:var(--muted)">Cette série</dt><dd class="num" style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em">{stats.right} / {stats.total}</dd></div>
        <div><dt style="font-size:14px;color:var(--muted)">Mots que tu sais lire</dt><dd style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em"><span class="num">{Math.round(after * 100)}</span> in 100{gain > 0 ? <span style="font-size:16px;color:var(--sage);font-weight:600"> +{gain}</span> : null}</dd></div>
        <div><dt style="font-size:14px;color:var(--muted)">Mots connus</dt><dd class="num" style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em">{state.introduced.length}</dd></div>
        <div><dt style="font-size:14px;color:var(--muted)">Temps</dt><dd class="num" style="margin:4px 0 0;font-size:28px;font-weight:700;letter-spacing:-0.02em">{mins} min</dd></div>
      </dl>
      {langFact(L.code, 'fin' + state.introduced.length) && <aside class="tr-fact" style="margin-top:22px"><strong>Le savais-tu ?</strong> {langFact(L.code, 'fin' + state.introduced.length)}<MoreQ id={'fact:' + L.code + ':fin' + state.introduced.length} dom="langue" /></aside>}
      <Surprise dom="langue" mins={mins} lang={L.code} noFact={!!langFact(L.code, 'fin' + state.introduced.length)} />
      <div style="margin-top:auto;padding-top:28px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:12px">
        <button class="btn btn-ghost" style="min-width:200px" disabled={!armed} onClick={onClose}>Arrêter pour l’instant</button>
        {!practice && hasNext ? <button class="btn btn-primary" style="min-width:300px" disabled={!armed} onClick={onNext}>Série suivante · {moreNew ? `${moreNew} nouveaux mots` : `${Math.min(due, ROUND_REVIEWS)} révisions`} {Icon.arrow}</button>
          : <button class="btn btn-primary" style="min-width:300px" disabled={!armed} onClick={onPractice}>Réviser 20 de plus {Icon.arrow}</button>}
      </div>
    </div>
  );
}

/* ---------- the session runner ---------- */
export function Session({ state, setState, session, pickStory, onExit, onNextRound, onPractice, onLearnUnit }) {
  const [queue, setQueue] = useState(() => {
    const items = session.items;
    const lastIntro = items.map((x) => x.type).lastIndexOf('intro');
    const out = [];
    const seenNotes = new Set(state.notesSeen || []);
    items.forEach((x, k) => {
      // a grammar note comes right before the first word that needs it
      if (x.type === 'intro') {
        const note = grammarFor(words[x.w].lemma);
        if (note && !seenNotes.has(note.id)) { seenNotes.add(note.id); out.push({ type: 'grammar', note, w: x.w }); out.push(...grammarChecks(note)); }
      }
      out.push(k === lastIntro ? { ...x, last: true } : x);
    });
    return out;
  });
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState(session.items.length ? 'items' : 'end');
  const [story, setStory] = useState(null);
  const [stats, setStats] = useState({ right: 0, total: 0 });
  const before = useRef(coverage(state.introduced)).current;
  const known = useMemo(() => new Set(state.introduced), [state.introduced]);
  const graded = useRef(new Set());
  const lastT = useRef(Date.now());
  // time spent today (pauses longer than 90 s are not counted)
  const tick = () => { const now = Date.now(); const d = Math.min(90000, now - lastT.current); lastT.current = now; setState((s) => addDay(s, (dd) => ({ ms: (dd.ms || 0) + d }))); };


  const advance = (q) => {
    tick();
    if (i + 1 < q.length) { setI(i + 1); return; }
    const s = phase === 'items' && session.mode === 'learn' ? pickStory() : null;
    if (s) { setStory(s); setPhase('story'); } else setPhase('end');
  };
  const next = () => advance(queue);
  // Skip: the exercise comes back a little later in the round (once); a skipped new word waits for another round
  const skipItem = () => {
    let q;
    if (item.type === 'intro') q = queue.filter((x, k) => k <= i || x.w !== item.w);
    else if (item.skipped) q = queue;
    else { q = [...queue]; q.splice(Math.min(i + 6, q.length), 0, { ...item, skipped: true }); }
    setQueue(q); advance(q);
  };
  const skipSpeaking = () => { const q = queue.filter((x, k) => k <= i || x.type !== 'speak'); setQueue(q); advance(q); };
  const item = queue[i];

  const introduce = () => {
    setState((s) => {
      if (s.introduced.includes(item.w)) return s;
      return addDay({ ...s, introduced: [...s.introduced, item.w] }, (d) => ({ newWords: [...d.newWords, item.w] }));
    });
    next();
  };

  // infos en or : temps de réponse, mot confondu, confiance déclarée (une question sur cinq), abandon
  const ASKS = ['meaning', 'write', 'picture', 'hear', 'ending', 'translate', 'order'];
  const shownAt = useRef(Date.now());
  const [conf, setConf] = useState(null);
  const [askC, setAskC] = useState(false);
  useEffect(() => { shownAt.current = Date.now(); setConf(null); setAskC(phase === 'items' && !!item && ASKS.includes(item.type) && !item.check && askConfidence()); }, [i, phase]);
  const answered = useRef(-1);
  const exit = () => { if (phase !== 'end') track('session-end', { id: 'lang:' + L.code, dom: 'langue', out: { done: false, pos: i + 1, of: total, right: stats.right, total: stats.total, mode: session.mode } }); onExit(); };
  useEffect(() => { if (phase === 'end') track('session-end', { id: 'lang:' + L.code, dom: 'langue', out: { done: true, pos: queue.length, of: queue.length, right: stats.right, total: stats.total, mode: session.mode } }); }, [phase]);
  const missedHere = useRef(new Set());
  const answer = (r, hint, picked) => {
    const key = item.w;
    if (answered.current !== i) {
      answered.current = i;
      const conf0 = picked != null && picked !== key && r === 'wrong' ? { err: 'confusion', with: words[picked]?.lemma || String(picked) } : {};
      trackAnswer({ id: 'lang:' + L.code + ':' + (words[key]?.lemma || key), dom: 'langue', out: { ex: item.type, ok: r !== 'wrong', r, ms: Date.now() - shownAt.current, conf: conf || undefined, hint: !!hint || undefined, retry: !!item.retry || undefined, ...conf0 } });
    }
    if (item.type === 'tone') { setStats((st) => ({ right: st.right + (r === 'wrong' ? 0 : 1), total: st.total + 1 })); return; }
    if (r === 'wrong' && !item.check) { const first = !missedHere.current.has(key); missedHere.current.add(key); setState((s) => noteMiss(s, key, picked, first)); }
    // a tough word recalled cleanly all through its session counts as fixed
    if (item.final && r !== 'wrong' && !missedHere.current.has(key)) setState((s) => fixTough(s, key));
    setStats((st) => ({ right: st.right + (r === 'wrong' ? 0 : 1), total: st.total + 1 }));
    if (item.check) {
      // a skip test: words you recognise count as known straight away
      if (r === 'right') setState((s) => markKnown(s, [key]));
      return;
    }
    if (item.practice) {
      // practice never pushes a word further away; a miss brings it back for the next real round
      if (r === 'wrong') setState((s) => (s.cards[key] ? { ...s, cards: { ...s.cards, [key]: { ...s.cards[key], due: Date.now() } } } : s));
    } else if (!item.retry && !graded.current.has(key)) {
      graded.current.add(key);
      const rating = r === 'wrong' ? Rating.Again : r === 'close' || hint ? Rating.Hard : Rating.Good;
      setState((s) => addDay(grade(s, key, rating), (d) => ({ right: d.right + (r === 'wrong' ? 0 : 1), total: d.total + 1 })));
    }
    if (r === 'wrong' && !item.retry) {
      const w = words[key];
      const exi = w.ex.length > 1 ? (item.ex + 1) % w.ex.length : item.ex;
      setQueue((q) => { const n = [...q]; n.splice(Math.min(i + 4, n.length), 0, { type: 'write', w: key, ex: exi, retry: true, practice: item.practice }); return n; });
    }
  };

  const total = queue.length + (story ? 1 : 0);
  const label = session.mode === 'tones' ? `Tons · ${Math.min(i + 1, queue.length)} sur ${queue.length}` : session.mode === 'writing' ? `Écriture · ${Math.min(i + 1, queue.length)} sur ${queue.length}` : session.mode === 'tough' ? `Mots difficiles · ${Math.min(i + 1, queue.length)} sur ${queue.length}` : session.mode === 'practice' ? `Révision · ${Math.min(i + 1, queue.length)} sur ${queue.length}` : session.mode === 'check' ? `Test rapide · ${Math.min(i + 1, queue.length)} sur ${queue.length}` : `${Math.min(i + 1, total)} sur ${total}`;

  return (
    <div class="session">
      <input id="kb-proxy" aria-hidden="true" tabIndex={-1} style="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px" />
      {phase === 'end' && session.mode === 'check' ? (
        <CheckEnd state={state} setState={setState} session={session} stats={stats} onClose={onExit} onLearnUnit={onLearnUnit} />
      ) : phase === 'end' ? (
        <RoundEnd state={state} session={session} before={before} stats={stats} onNext={onNextRound} onClose={onExit} onPractice={onPractice} />
      ) : (
        <>
          <Bar done={phase === 'story' ? queue.length : i} total={total} onExit={exit} label={label} onSkip={phase === 'items' && item && item.type !== 'grammar' ? skipItem : null} />
          {askC && <Confidence value={conf} onPick={setConf} />}
          {phase === 'story' ? (
            <Story story={story} known={known} onDone={() => { setState((s) => ({ ...s, storiesRead: [...new Set([...s.storiesRead, story.id])] })); setPhase('end'); }} />
          ) : item.type === 'grammar' ? <GrammarNote key={i} note={item.note} onDone={() => { setState((s) => ({ ...s, notesSeen: [...new Set([...(s.notesSeen || []), item.note.id])] })); next(); }} />
          : item.type === 'gcheck' ? <GramCheck key={i} item={item} onNext={next} />
          : item.type === 'tone' ? <ToneItem key={i} item={item} onAnswer={answer} onNext={next} />
          : item.type === 'trace' ? <TraceItem key={i} item={item} onNext={next} />
          : item.type === 'tough' ? <Tough key={i} item={item} known={known} state={state} setState={setState} onNext={next} />
          : item.type === 'picture' ? <Picture key={i} item={item} known={known} onAnswer={answer} onNext={next} />
          : item.type === 'translate' ? <Translate key={i} item={item} known={known} onAnswer={answer} onNext={next} />
          : item.type === 'ending' ? <Ending key={i} item={item} known={known} onAnswer={answer} onNext={next} />
          : item.type === 'intro' ? <Intro key={i} item={item} known={known} onDone={introduce} autoSpeak={state.settings.autoSpeak !== false} />
            : item.type === 'meaning' ? <Meaning key={i} item={item} known={known} onAnswer={answer} onNext={next} />
              : item.type === 'order' ? <Order key={i} item={item} known={known} onAnswer={answer} onNext={next} />
              : item.type === 'hear' ? <Hear key={i} item={item} known={known} onAnswer={answer} onNext={next} />
              : item.type === 'speak' ? <Speak key={i} item={item} known={known} onNext={next} onSkipAll={skipSpeaking} />
              : item.type === 'write' ? <Write key={i} item={item} known={known} onAnswer={answer} onNext={next} />
                : <Listen key={i} item={item} onNext={next} />}
        </>
      )}
    </div>
  );
}

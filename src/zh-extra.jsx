// Chinese-only practice: hearing tones, and writing characters stroke by stroke.
import { useState, useEffect, useRef, useMemo } from 'preact/hooks';
import HanziWriter from 'hanzi-writer';
import { words } from './engine.js';
import { pyOf } from './translit.js';
import { Icon, speak, SpeakBtn, rb } from './ui.jsx';

const base = import.meta.env.BASE_URL || '/';
export const strokeUrl = (c) => `${base}strokes/${encodeURIComponent(c)}.json`;
const loadChar = (c, onLoad, onError) => fetch(strokeUrl(c)).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then(onLoad).catch(onError);

// Save stroke data for the characters you know, in the background, so writing works offline too.
export function prefetchStrokes(ids) {
  const chars = [...new Set(ids.flatMap((id) => [...words[id].lemma]).filter((c) => /[\u3400-\u9fff]/.test(c)))];
  let k = 0;
  const step = () => { const batch = chars.slice(k, k + 10); k += 10; if (!batch.length) return; Promise.all(batch.map((c) => fetch(strokeUrl(c)).catch(() => {}))).then(() => setTimeout(step, 300)); };
  setTimeout(step, 4000);
}

// ---------- tones ----------
const MARKS = ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'];
const PLAIN = 'aeiouü';
const toneAt = (ch) => { for (let t = 0; t < 4; t++) { const i = MARKS[t].indexOf(ch); if (i >= 0) return [t, i]; } return null; };
function variants(p) {
  const pos = [...p].map((ch, i) => (toneAt(ch) ? i : -1)).filter((i) => i >= 0);
  if (!pos.length) return null;
  const chars = [...p];
  const make = (tones) => chars.map((ch, i) => { const k = pos.indexOf(i); if (k < 0) return ch; const [, v] = toneAt(ch); return MARKS[tones[k]][v]; }).join('');
  const right = pos.map((i) => toneAt(chars[i])[0]);
  const seen = new Set([make(right)]); const out = [make(right)];
  for (let tries = 0; out.length < 4 && tries < 60; tries++) {
    const t = pos.length === 1 ? [(right[0] + 1 + tries) % 4] : right.map((x) => (Math.random() < 0.6 ? Math.floor(Math.random() * 4) : x));
    const v = make(t); if (!seen.has(v)) { seen.add(v); out.push(v); }
  }
  return { right: out[0], options: out.sort(() => Math.random() - 0.5) };
}
export const toneable = (id) => { const p = pyOf(words[id].lemma); return !!p && !!variants(p) && [...words[id].lemma].length <= 3; };

export function ToneItem({ item, onAnswer, onNext }) {
  const w = words[item.w];
  const v = useMemo(() => variants(pyOf(w.lemma)), [item]);
  const [pick, setPick] = useState(null);
  useEffect(() => { const t = setTimeout(() => speak(w.lemma, 0.8), 300); return () => clearTimeout(t); }, []);
  if (!v) { onNext(); return null; }
  const choose = (o) => { if (pick) return; setPick(o); onAnswer(o === v.right ? 'right' : 'wrong', false); speak(w.lemma, 0.8); };
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:6vh">
      <h1 style="margin:0;font-size:18px;font-weight:600">Quels tons entends-tu ?</h1>
      <p style="margin:6px 0 0;font-size:14px;color:var(--muted)">ā high · á rising · ǎ dipping · à falling</p>
      <div style="margin-top:22px;display:flex;align-items:center;gap:16px;justify-content:center">
        <span lang="zh" class="sv" style="font-size:64px;font-weight:600">{w.lemma}</span>
        <SpeakBtn text={w.lemma} size={56} label="Réécouter" />
      </div>
      <div style="margin-top:24px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;max-width:560px">
        {v.options.map((o) => <button class={'choice' + (pick && o === v.right ? ' right' : pick === o ? ' wrong' : '')} style="justify-content:center;font-size:26px;font-family:-apple-system,'Helvetica Neue',Arial,sans-serif" disabled={!!pick} onClick={() => choose(o)}>{o}</button>)}
      </div>
      {pick && <p class="rise" style="margin:18px 0 0;font-size:17px">{pick === v.right ? 'Bien entendu.' : <>C’est <strong>{v.right}</strong>. Réécoute en suivant la mélodie.</>} <span style="color:var(--muted)">— {w.en.split(';')[0]}</span></p>}
      {pick && <button class="btn btn-primary" style="margin-top:auto;width:100%;max-width:540px" onClick={onNext} autoFocus>Next {Icon.arrow}</button>}
    </div>
  );
}

// ---------- writing characters ----------
export const traceable = (id) => { const l = words[id].lemma; return l.length <= 2 && /^[\u3400-\u9fff]+$/.test(l); };

export function TraceItem({ item, onNext }) {
  const w = words[item.w];
  const chars = [...w.lemma];
  const [k, setK] = useState(0);
  const [state, setState] = useState('quiz'); // quiz | done | error
  const [mistakes, setMistakes] = useState(0);
  const box = useRef(null);
  const writer = useRef(null);
  useEffect(() => {
    if (!box.current || k >= chars.length) return;
    box.current.innerHTML = '';
    setState('quiz');
    const size = Math.min(300, Math.round(window.innerWidth * 0.6));
    writer.current = HanziWriter.create(box.current, chars[k], {
      width: size, height: size, padding: 10, showOutline: true, showCharacter: false,
      strokeColor: '#1F2421', outlineColor: '#E4E1D8', drawingColor: '#2F4F3E', highlightColor: '#C9A24B', radicalColor: '#8C2F23',
      drawingWidth: 26, charDataLoader: loadChar, onLoadCharDataError: () => setState('error'),
    });
    writer.current.quiz({
      showHintAfterMisses: 2,
      onMistake: () => setMistakes((m) => m + 1),
      onComplete: () => { setState('done'); },
    });
  }, [k]);
  const next = () => (k + 1 < chars.length ? setK(k + 1) : onNext());
  const showMe = () => { if (!writer.current) return; writer.current.cancelQuiz(); writer.current.animateCharacter({ onComplete: () => writer.current.quiz({ showHintAfterMisses: 2, onComplete: () => setState('done') }) }); };
  return (
    <div class="stage" style="align-items:center;text-align:center;padding-top:3vh">
      <h1 style="margin:0;font-size:18px;font-weight:600">Écris-le avec ton doigt</h1>
      <p style="margin:6px 0 0;font-size:15px;color:var(--muted)">{rb(w.lemma)} · {w.en.split(';')[0]}{chars.length > 1 ? ` · caractère ${k + 1} sur ${chars.length}` : ''}</p>
      <div class="trace-box" ref={box} aria-label={`Write ${chars[k]}, stroke by stroke`} />
      <p role="status" style="margin:8px 0 0;font-size:15px;min-height:22px;color:var(--muted)">
        {state === 'error' ? 'Ce caractère n’est pas encore disponible hors ligne.' : state === 'done' ? <span style="color:var(--sage);font-weight:600">{mistakes ? 'Fait : l’ordre des traits compte, ça devient plus facile.' : 'Ordre des traits parfait.'}</span> : 'De haut en bas, de gauche à droite. Un indice apparaît après deux erreurs.'}
      </p>
      <div style="margin-top:auto;display:flex;gap:12px;width:100%;max-width:540px">
        {state === 'quiz' && <button class="btn btn-ghost" style="flex:1" onClick={showMe}>Montre-moi</button>}
        <button class={'btn ' + (state === 'quiz' ? 'btn-ghost' : 'btn-primary')} style="flex:1" onClick={next}>{state === 'quiz' ? 'Passer' : 'Suivant'} {Icon.arrow}</button>
      </div>
    </div>
  );
}

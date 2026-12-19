import { useState, useEffect, useRef } from 'preact/hooks';
import { words } from './engine.js';

export const Icon = {
  home: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20H4z" /><path d="M10 20v-5h4v5" /></svg>,
  book: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" /></svg>,
  words: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="1.6" /><circle cx="12" cy="6" r="1.6" /><circle cx="18" cy="6" r="1.6" /><circle cx="6" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="6" cy="18" r="1.6" /></svg>,
  back: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>,
  close: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>,
  arrow: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  check: <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  play: <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.8v12.4a1 1 0 0 0 1.53.85l9.7-6.2a1 1 0 0 0 0-1.7l-9.7-6.2A1 1 0 0 0 8 5.8z" /></svg>,
  down: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>,
  up: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V9M7 14l5-5 5 5M5 4h14" /></svg>,
  plus: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>,
};

// A tappable word gloss, shown above the tapped word.
let setPopGlobal = null;
export function GlossLayer() {
  const [pop, setPop] = useState(null);
  setPopGlobal = setPop;
  useEffect(() => {
    if (!pop) return;
    const t = setTimeout(() => setPop(null), 3200);
    const off = () => setPop(null);
    window.addEventListener('scroll', off, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener('scroll', off); };
  }, [pop]);
  if (!pop) return null;
  const left = Math.min(Math.max(150, pop.x), window.innerWidth - 150);
  const top = pop.y > 140 ? pop.y - 12 : pop.y + pop.h + 12;
  return (
    <div style={{ position: 'fixed', zIndex: 20, left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, transform: pop.y > 140 ? 'translate(-50%, -100%)' : 'translateX(-50%)', pointerEvents: 'none' }}>
      <div class="gloss-pop" role="status"><b lang="sv">{pop.lemma}</b>{pop.en}</div>
    </div>
  );
}

export function showGloss(el, lemma, en) {
  const r = el.getBoundingClientRect();
  setPopGlobal && setPopGlobal({ x: r.left + r.width / 2, y: r.top, h: r.height, lemma, en });
}

// Swedish text. known: Set of word ids the learner knows. hideTarget: render an input slot instead.
export function Sv({ segs, known, highlight, slot, tappable = true, inkTargets }) {
  return segs.map((s, i) => {
    if (s.kind === 'sep') return s.t;
    if (s.target && slot) return <span key={i}>{slot}</span>;
    const isKnown = s.name || (s.w !== undefined && known && known.has(s.w));
    let cls = 'w';
    if (s.target && highlight) cls += ' w-new';
    else if (inkTargets && s.target) cls += ' ink';
    else if (s.pale && !isKnown) cls += ' w-pale';
    else if (!isKnown && !s.target) cls += ' w-dim';
    const lemma = s.w !== undefined ? words[s.w].lemma : s.t;
    const en = s.gloss || (s.w !== undefined ? words[s.w].en : '');
    if (!tappable || s.name || !en) return <span key={i} class={cls} style={inkTargets && s.target ? { animationDelay: `${300 + (inkTargets.delay || 0)}ms` } : null}>{s.t}</span>;
    return (
      <span key={i} class={cls + ' w-tap'} role="button" tabIndex={0} aria-label={`${s.t}: ${en}`}
        onClick={(e) => showGloss(e.currentTarget, lemma, en)}
        onKeyDown={(e) => { if (e.key === 'Enter') showGloss(e.currentTarget, lemma, en); }}>{s.t}</span>
    );
  });
}

export function speak(text, rate = 0.9) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'sv-SE';
    u.rate = rate;
    const v = synth.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith('sv'));
    if (v) u.voice = v;
    synth.speak(u);
    return true;
  } catch (e) { return false; }
}

export function useSwedishVoice() {
  const [ok, setOk] = useState(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) { setOk(false); return; }
    const check = () => setOk(synth.getVoices().some((x) => x.lang && x.lang.toLowerCase().startsWith('sv')));
    check();
    synth.addEventListener && synth.addEventListener('voiceschanged', check);
    const t = setTimeout(check, 800);
    return () => { clearTimeout(t); synth.removeEventListener && synth.removeEventListener('voiceschanged', check); };
  }, []);
  return ok;
}

export function useAutoFocus() {
  const ref = useRef(null);
  useEffect(() => { const t = setTimeout(() => ref.current && ref.current.focus({ preventScroll: true }), 280); return () => clearTimeout(t); }, []);
  return ref;
}

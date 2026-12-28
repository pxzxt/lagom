import { useState, useEffect, useRef } from 'preact/hooks';
import { hint, pyOf, pyIn } from './translit.js';
import { aloudOn } from './accent.js';
import { L } from './lang.js';
import { acc } from './accent.js';
import { audioTexts, audioUrl } from './audiolist.js';
import { alphabetTexts } from './alphabet-ru.js';
import { notes } from './grammar.js';
import { words, content } from './engine.js';
import { audioKey } from './audiokey.js';

export const Icon = {
  home: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20H4z" /><path d="M10 20v-5h4v5" /></svg>,
  book: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" /><path d="M12 6.5v13" /></svg>,
  words: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="1.6" /><circle cx="12" cy="6" r="1.6" /><circle cx="18" cy="6" r="1.6" /><circle cx="6" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="6" cy="18" r="1.6" /></svg>,
  back: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>,
  explore: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5z" /></svg>,
  gear: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>,
  close: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>,
  arrow: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  check: <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  play: <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.8v12.4a1 1 0 0 0 1.53.85l9.7-6.2a1 1 0 0 0 0-1.7l-9.7-6.2A1 1 0 0 0 8 5.8z" /></svg>,
  down: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>,
  up: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V9M7 14l5-5 5 5M5 4h14" /></svg>,
  path: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6" /></svg>,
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
      <div class="gloss-pop" role="status"><b lang={L.code}>{acc(pop.lemma)}</b>{hint(pop.lemma) && <i class="gloss-latin">{hint(pop.lemma)}</i>}{pop.en}</div>
    </div>
  );
}

// Latin letters under Russian text while some of its letters are still new (fades as they are learned)
export function Latin({ text, style }) {
  const h = hint(text);
  return h ? <span class="latin-hint" lang="ru-Latn" style={style}>{h}</span> : null;
}

export function showGloss(el, lemma, en) {
  const r = el.getBoundingClientRect();
  if (el.textContent) speak(el.textContent, 0.85);
  setPopGlobal && setPopGlobal({ x: r.left + r.width / 2, y: r.top, h: r.height, lemma, en });
}

// Swedish text. known: Set of word ids the learner knows. hideTarget: render an input slot instead.
// A word with its pinyin above it (Chinese), otherwise the word as usual
export const rb = (t, next) => { const p = next ? pyIn(t, next) : pyOf(t); return p ? <ruby>{t}<rt>{p}</rt></ruby> : acc(t); };

export function Sv({ segs, known, highlight, slot, tappable = true, inkTargets }) {
  const nextWord = (i) => { for (let k = i + 1; k < segs.length; k++) { if (segs[k].kind === 'word') return segs[k].t; if (segs[k].t.trim()) return null; } return null; };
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
    const pw = s.w !== undefined && words[s.w].pair !== undefined ? words[words[s.w].pair] : null;
    const en = (s.gloss || (s.w !== undefined ? words[s.w].en : '')) + (pw && !s.gloss ? ` · pair: ${pw.lemma}` : '');
    if (!tappable || s.name || !en) return <span key={i} class={cls} style={inkTargets && s.target ? { animationDelay: `${300 + (inkTargets.delay || 0)}ms` } : null}>{rb(s.t, nextWord(i))}</span>;
    return (
      <span key={i} class={cls + ' w-tap'} role="button" tabIndex={0} aria-label={`${s.t}: ${en}`}
        onClick={(e) => showGloss(e.currentTarget, lemma, en)}
        onKeyDown={(e) => { if (e.key === 'Enter') showGloss(e.currentTarget, lemma, en); }}>{rb(s.t, nextWord(i))}</span>
    );
  });
}

// Pick the most natural Swedish voice the iPad has: Premium > Enhanced > any sv-SE > any Swedish.
export function swedishVoices() {
  const vs = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
  return vs.filter((x) => x.lang && L.voiceMatch.test(x.lang.toLowerCase().replace('_', '-')));
}
let chosenVoice = '';
export function setVoiceName(n) { chosenVoice = n || ''; }
function bestVoice() {
  const sv = swedishVoices();
  if (chosenVoice) { const c = sv.find((v) => v.voiceURI === chosenVoice || v.name === chosenVoice); if (c) return c; }
  const score = (v) => (/premium/i.test(v.name) ? 30 : 0) + (/enhanced|förbättrad|förbättrat/i.test(v.name) ? 20 : 0)
    + (v.lang.toLowerCase().replace('_', '-') === L.bcp.toLowerCase() ? 5 : 0) + (L.voiceBoost.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
  return sv.sort((a, b) => score(b) - score(a))[0] || null;
}

let speakingId = 0;
const listeners = new Set();
const notify = () => listeners.forEach((f) => f(speakingId));

// Built-in natural voice: pre-recorded clips shipped with the app (work offline).
// Falls back to the iPad's own Swedish voice if a clip is missing.
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let player = null;
function getPlayer() {
  if (!player && typeof Audio !== 'undefined') { player = new Audio(); player.preload = 'auto'; }
  return player;
}
// iPhone/iPad on silent mode mute web audio. Declaring "playback" (like a music or
// language app) lets the voice play even when the silent switch is on.
function playbackSession() { try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {} }
if (typeof navigator !== 'undefined') playbackSession();
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', playbackSession, { capture: true });
  // iPad only lets audio play after a first touch: unlock the player on the first tap anywhere
  const unlock = () => { const p = getPlayer(); if (p && !p.src) { p.src = SILENT; p.play().then(() => p.pause()).catch(() => {}); } };
  document.addEventListener('pointerdown', unlock, { once: true, capture: true });
}

function systemSpeak(text, rate, id) {
  try {
    const synth = window.speechSynthesis;
    if (!synth || !text) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = L.bcp;
    u.rate = rate;
    const v = bestVoice();
    if (v) u.voice = v;
    speakingId = id; notify();
    u.onend = u.onerror = () => { if (speakingId === id) { speakingId = 0; notify(); } };
    synth.speak(u);
    return true;
  } catch (e) { return false; }
}

// Play several texts one after another (a whole story). Returns a stop function.
export function speakAll(texts, onStep, onEnd) {
  let k = 0, stopped = false;
  const next = () => {
    if (stopped) return;
    if (k >= texts.length) { onEnd && onEnd(); return; }
    onStep && onStep(k);
    const id = 9000 + k;
    speak(texts[k], 0.9, id);
    const p = getPlayer();
    if (p && !chosenVoice) { const prev = p.onended; p.onended = () => { prev && prev(); k++; setTimeout(next, 350); }; }
    else { k++; setTimeout(next, Math.max(1500, texts[k - 1].length * 70)); }
  };
  next();
  return () => { stopped = true; try { const p = getPlayer(); p && p.pause(); window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} };
}

export function speak(text, rate = 0.9, id = 0) {
  if (!text) return false;
  if (chosenVoice) return systemSpeak(text, rate, id);
  const p = getPlayer();
  if (!p) return systemSpeak(text, rate, id);
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
  p.pause();
  p.onended = p.onerror = null;
  p.src = audioUrl(L.code, audioKey(text));
  p.playbackRate = rate < 0.8 ? 0.72 : 1;
  try { p.preservesPitch = true; p.webkitPreservesPitch = true; } catch (e) {}
  speakingId = id; notify();
  const done = () => { if (speakingId === id) { speakingId = 0; notify(); } };
  p.onended = done;
  p.onerror = () => { p.onerror = null; systemSpeak(text, rate, id); };
  p.play().catch((e) => { if (e && e.name !== 'AbortError') systemSpeak(text, rate, id); });
  return true;
}

let nextId = 1;
// A small speaker button that reads a Swedish text aloud. Tap again while it plays to hear it slower.
export function SpeakBtn({ text, size = 44, label = 'Écouter' }) {
  const id = useRef(nextId++).current;
  const [playing, setPlaying] = useState(false);
  const slow = useRef(false);
  useEffect(() => { const f = (cur) => setPlaying(cur === id); listeners.add(f); return () => listeners.delete(f); }, []);
  if (typeof window === 'undefined') return null;
  const onClick = (e) => {
    e.preventDefault(); e.stopPropagation();
    slow.current = playing ? !slow.current : false;
    speak(text, slow.current ? 0.6 : 0.9, id);
  };
  const s = Math.round(size * 0.45);
  return (
    <button type="button" class={'speak-btn' + (playing ? ' playing' : '')} aria-label={`${label}: ${text}`} title="Écouter (touche encore pour ralentir)"
      onMouseDown={(e) => e.preventDefault()} onClick={onClick} style={{ width: `${size}px`, height: `${size}px` }}>
      <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
        <path class="w1" d="M15.5 9a4 4 0 0 1 0 6" /><path class="w2" d="M18 6.5a7.5 7.5 0 0 1 0 11" />
      </svg>
    </button>
  );
}

export function useSwedishVoice() {
  const [ok, setOk] = useState(null);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) { setOk(false); return; }
    const check = () => setOk(synth.getVoices().some((x) => x.lang && L.voiceMatch.test(x.lang.toLowerCase())));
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


/* The voice clips of the language being learnt are saved on the device in the background,
   so every sentence can be heard offline. Progress is shown in Settings. */
const audioListeners = new Set();
export let audioProgress = { done: 0, total: 0, running: false };
export function useAudioProgress() {
  const [p, setP] = useState(audioProgress);
  useEffect(() => { const f = (x) => setP({ ...x }); audioListeners.add(f); return () => audioListeners.delete(f); }, []);
  return p;
}
export async function prefetchAudio() {
  if (typeof caches === 'undefined' || audioProgress.running) return;
  const list = audioTexts(content, notes(), L.code === 'ru' ? alphabetTexts() : []);
  const flag = `lagom-audio-${L.code}`;
  audioProgress = { done: 0, total: list.length, running: true };
  try { if (Number(localStorage.getItem(flag)) === list.length) { audioProgress = { done: list.length, total: list.length, running: false }; return; } } catch (e) {}
  const cache = await caches.open('lagom-audio');
  let i = 0, fails = 0;
  const tell = () => audioListeners.forEach((f) => f(audioProgress));
  const worker = async () => {
    while (i < list.length) {
      const url = new URL(audioUrl(L.code, list[i++].k), location.href).href;
      try {
        if (!(await cache.match(url))) { const r = await fetch(url); if (r.ok) await cache.put(url, r); else fails++; }
      } catch (e) { fails++; }
      audioProgress.done++;
      if (audioProgress.done % 25 === 0) tell();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  audioProgress.running = false;
  tell();
  if (!fails) { try { localStorage.setItem(flag, String(list.length)); } catch (e) {} }
}

// Layout helpers
export const isPhone = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 700px)').matches;
export const isStandalone = () => (typeof navigator !== 'undefined' && navigator.standalone === true) || (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches);
export const isIOS = () => typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

// Shadowing: hear it slowly, say it aloud at the same time. Shown only when the setting is on.
export function Aloud({ text }) {
  if (!aloudOn() || !text) return null;
  return (
    <p class="aloud rise" lang="en">
      <button class="btn btn-ghost btn-small" onClick={() => speak(text, 0.7)}>{Icon.play} Slowly</button>
      <span>Dis-le à voix haute avec la voix, deux fois. Copie la mélodie, pas seulement les mots.</span>
    </p>
  );
}

// A daily reminder in the person's own calendar: works offline, no account, no server.
export function calendarReminder(time = '19:00', appName = 'Lagom', url = location.href.split('#')[0]) {
  const [h, m] = time.split(':');
  const d = new Date(); d.setDate(d.getDate() + (new Date().getHours() * 60 + new Date().getMinutes() >= +h * 60 + +m ? 1 : 0));
  const day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lagom//EN', 'BEGIN:VEVENT', `UID:lagom-daily-${stamp}@lagom`, `DTSTAMP:${stamp}`,
    `DTSTART:${day}T${h}${m}00`, `DTEND:${day}T${h}${String(+m + 15).padStart(2, '0')}00`, 'RRULE:FREQ=DAILY', `SUMMARY:${appName} · 15 minutes`, `DESCRIPTION:Ouvrir ${appName} : ${url}`,
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${appName}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href; a.download = 'lagom-reminder.ics';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(href); a.remove(); }, 4000);
}

// word kinds are stored in English in the content; shown in French
const KIND_FR = { noun: 'nom', verb: 'verbe', adjective: 'adjectif', adverb: 'adverbe', word: 'mot', pronoun: 'pronom', number: 'nombre', greeting: 'salutation', expression: 'expression', conjunction: 'conjonction', measure: 'classificateur', phrasal: 'verbe à particule', preposition: 'préposition', article: 'article', particle: 'particule', prefix: 'préfixe', interjection: 'interjection', phrase: 'locution' };
export function kindFr(k) {
  if (!k) return '';
  const [first, ...rest] = k.split(' ');
  let tail = rest.join(' ');
  if (first === 'phrasal' && tail.startsWith('verb')) tail = tail.slice(4).trim();
  tail = tail.replace('plural', 'pluriel').replace(/· m$/, '· masculin').replace(/· f$/, '· féminin').replace(/· n$/, '· neutre');
  return [KIND_FR[first] || first, tail].filter(Boolean).join(' ');
}

const TAG_FR = { sounds: 'sons', verbs: 'verbes', nouns: 'noms', adjectives: 'adjectifs', pronouns: 'pronoms', questions: 'questions', useful: 'utile', 'word order': 'ordre des mots', 'little words': 'petits mots', sentences: 'phrases', spelling: 'orthographe', cases: 'cas', numbers: 'nombres', time: 'le temps', linking: 'liaisons logiques', speaking: 'à l’oral', style: 'style', vocabulary: 'vocabulaire' };
export const tagFr = (t) => TAG_FR[t] || t;

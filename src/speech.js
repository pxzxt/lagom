// Speaking: the device's own speech recognition listens, and we compare what it heard with the sentence.
// Safari sends the audio to Apple to be recognised, so this needs an internet connection.
import { L } from './lang.js';

const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export const canRecognise = () => !!SR;
export const online = () => typeof navigator === 'undefined' || navigator.onLine !== false;
// speaking items are added to rounds only when they can actually work right now
export const speakingReady = (state) => canRecognise() && online() && state.settings.speaking !== false && !blocked;

let blocked = false; // microphone refused in this visit: stop offering until the app is reopened
export const blockSpeaking = () => { blocked = true; };
let pref = true;
export const setSpeakingPref = (v) => { pref = v !== false; };
export const micAvailable = () => canRecognise() && online() && pref && !blocked;

// Listen once. onPartial(text) gets the words as they come. Resolves to the list of things it may have heard.
export function recognise(onPartial) {
  let rec, done = false;
  const promise = new Promise((resolve, reject) => {
    if (!SR) { reject(new Error('unsupported')); return; }
    rec = new SR();
    rec.lang = L.bcp;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    let finals = [], last = '';
    rec.onresult = (e) => {
      let text = '';
      finals = [];
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        text += r[0].transcript;
        if (r.isFinal) for (let k = 0; k < r.length; k++) finals.push(r[k].transcript);
      }
      last = text;
      if (onPartial) onPartial(text);
    };
    rec.onerror = (e) => { if (!done) { done = true; reject(new Error(e.error || 'error')); } };
    rec.onend = () => { if (!done) { done = true; resolve(finals.length ? [last, ...finals] : last ? [last] : []); } };
    try { rec.start(); } catch (err) { done = true; reject(err); }
  });
  return { promise, stop: () => { try { rec && rec.stop(); } catch (e) {} } };
}

// ---------- comparing ----------
const DIGITS_ZH = '零一二三四五六七八九';
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ё/g, 'е');

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// targets: the sentence's words, in order. heard: what the recogniser returned.
// Returns { ok: [true/false per word], score 0–1, heard: best transcript }.
export function compare(targets, heard) {
  if (!heard || !heard.length) return { ok: targets.map(() => false), score: 0, heard: '' };
  let best = null;
  for (const h of heard) {
    const r = L.code === 'zh' ? compareZh(targets, h) : compareWords(targets, h);
    if (!best || r.score > best.score) best = { ...r, heard: h };
  }
  return best;
}

function compareWords(targets, h) {
  const toks = plain(h).split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  const used = new Set();
  const ok = targets.map((t) => {
    if (t === null) return null; // names: spelled many ways, never held against you
    const w = plain(t);
    if (w.includes(' ')) { // a multi-word expression: every part must be heard
      const ks = w.split(/\s+/).map((p) => toks.findIndex((x, i) => !used.has(i) && x === p));
      if (ks.every((k) => k >= 0)) { ks.forEach((k) => used.add(k)); return true; }
      return false;
    }
    let k = toks.findIndex((x, i) => !used.has(i) && x === w);
    if (k < 0 && w.length >= 4) k = toks.findIndex((x, i) => !used.has(i) && lev(x, w) <= (w.length >= 7 ? 2 : 1));
    if (k < 0 && /\d/.test(h) && targets.length > 1) return null; // numbers often come back as digits: don't count them against you
    if (k >= 0) { used.add(k); return true; }
    return false;
  });
  return score(ok);
}

function compareZh(targets, h) {
  const s = h.replace(/\d/g, (d) => DIGITS_ZH[+d]).replace(/[^\u3400-\u9fff]/g, '');
  const ok = targets.map((t) => {
    if (t === null) return null;
    if (s.includes(t)) return true;
    const chars = [...t];
    return chars.filter((c) => s.includes(c)).length / chars.length >= 0.5;
  });
  return score(ok);
}

function score(ok) {
  const counted = ok.filter((x) => x !== null);
  const n = counted.length || 1;
  return { ok: ok.map((x) => x !== false), score: counted.filter(Boolean).length / n };
}

export function speechErrorText(code) {
  if (code === 'not-allowed' || code === 'service-not-allowed') return 'The microphone isn’t allowed. On iPad: Settings › Safari › Microphone › Allow. Speaking is paused for now.';
  if (code === 'network') return 'Speaking needs an internet connection. Skipped for now.';
  if (code === 'no-speech') return 'I didn’t hear anything. Tap the microphone and speak after the beep.';
  if (code === 'audio-capture') return 'No microphone found.';
  return 'The microphone didn’t work this time.';
}

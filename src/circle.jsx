// Tâche 7 : Points Lagom + classement entre amis, sans serveur.
// Points de la semaine (lundi → dimanche, remise à zéro chaque lundi) : 1 point par minute d'activité finie ou de langue,
// +5 par activité finie, +10 par défi réel relevé, +1 par mot ou carte qui tient à J7 (stabilité ≥ 7 jours, revu ce jour-là).
// Plafond : 60 points par jour, quoi qu'il arrive : au-delà, on ne récompense pas l'excès (ligne rouge de night/RUN.md).
// Le cercle : un lien #ami=<code> contient le pseudo + les points de la semaine (+ un défi éventuel), encodé dans l'URL.
// Rien n'est envoyé par Lagom : c'est la personne qui partage le lien. Le cercle est stocké seulement sur l'appareil
// (`lagom-circle`), aucun événement n'est écrit. Optionnel (désactivable dans Moi), sous pseudo, jamais le vrai nom par défaut.
import { useState } from 'preact/hooks';
import { loadEvents, today, ymd, addDays, parseDay, track, challengeDone } from './life.js';
import { CHALLENGES } from './challenges.js';
import { LANGS } from './lang.js';
import INDEX from './know-index.json';

export const DAY_CAP = 60, WEEK_MAX = 7 * DAY_CAP;
const KEY = 'lagom-circle';
const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const loadCircle = () => ({ on: true, pseudo: '', friends: [], ...rd(KEY, {}) });
export const saveCircle = (c) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
export function mondayOf(d = today()) { const dow = (parseDay(d).getDay() + 6) % 7; return addDays(d, -dow); }

// points par jour de la semaine en cours (tableau de 7), plafonnés
export function weekPoints(d = today()) {
  const mon = mondayOf(d), days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const raw = Object.fromEntries(days.map((k) => [k, 0]));
  const start = parseDay(mon).getTime(), end = parseDay(addDays(mon, 7)).getTime();
  for (const e of loadEvents()) {
    if (e.t < start || e.t >= end) continue;
    const k = ymd(new Date(e.t));
    if (e.type === 'do') raw[k] += (e.min || 0) + 5;
    else if (e.type === 'challenge-done') raw[k] += 10;
  }
  const decks = [...Object.values(LANGS).map((l) => `${l.storeKey}-mirror`), ...INDEX.map((m) => `lagom-know-${m.id}-mirror`)];
  for (const key of decks) {
    const s = rd(key, null); if (!s) continue;
    for (const k of days) { const x = s.days?.[k]; if (x?.ms) raw[k] += Math.round(x.ms / 60000); }
    for (const c of Object.values(s.cards || {})) {
      if (!c?.last_review || c.last_review < start || c.last_review >= end || !(c.stability >= 7)) continue;
      raw[ymd(new Date(c.last_review))] += 1;
    }
  }
  return days.map((k) => Math.min(DAY_CAP, Math.max(0, Math.round(raw[k]))));
}
export const weekTotal = (d) => weekPoints(d).reduce((a, b) => a + b, 0);

// ---------- le code dans le lien ----------
const clean = (s) => String(s || '').replace(/[<>{}\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const b64 = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
export function makeCode({ pseudo, points, week, ch }) { return b64(JSON.stringify({ v: 1, p: clean(pseudo), x: points, w: week, ...(ch ? { c: ch } : {}) })); }
export function parseCode(code) {
  try {
    const o = JSON.parse(unb64(code));
    const p = clean(o.p), x = Math.round(+o.x), w = String(o.w || '');
    if (!p || !Number.isFinite(x) || x < 0 || !/^\d{4}-\d\d-\d\d$/.test(w)) return null;
    const c = typeof o.c === 'string' && CHALLENGES.some((y) => y.id === o.c) ? o.c : null;
    return { p, x: Math.min(WEEK_MAX, x), w, c };
  } catch { return null; }
}
export const parseAmi = (hash) => { const m = /^#ami=([A-Za-z0-9_-]{8,400})$/.exec(hash || ''); return m ? parseCode(m[1]) : null; };
export const amiLink = (code) => `${location.origin}${location.pathname}#ami=${code}`;

// ajoute ou met à jour un ami (par pseudo)
export function addFriend(f, c = loadCircle()) {
  const friends = c.friends.filter((x) => x.p.toLowerCase() !== f.p.toLowerCase());
  friends.push({ p: f.p, x: f.x, w: f.w, at: today() });
  const n = { ...c, friends }; saveCircle(n); return n;
}
// classement de la semaine : moi + les amis dont le dernier partage date de cette semaine
export function ranking(c = loadCircle(), me = weekTotal()) {
  const w = mondayOf();
  const rows = [{ p: c.pseudo || 'Toi', x: me, me: true }, ...c.friends.filter((f) => f.w === w).map((f) => ({ ...f }))];
  return rows.sort((a, b) => b.x - a.x || (a.me ? -1 : 1));
}

async function shareLink(text, url) {
  if (navigator.share) { try { await navigator.share({ title: 'Lagom', text, url }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied'; } catch { return 'shown'; }
}
const shortDate = (k) => { const x = parseDay(k); return `${x.getDate()}/${x.getMonth() + 1}`; };

// ---------- Moi : points, pseudo, cercle ----------
export function CircleBox() {
  const [c, setC] = useState(loadCircle);
  const [msg, setMsg] = useState(null);
  const pts = weekPoints(), me = pts.reduce((a, b) => a + b, 0);
  const upd = (patch) => { const n = { ...c, ...patch }; saveCircle(n); setC(n); };
  const share = async () => {
    const url = amiLink(makeCode({ pseudo: c.pseudo, points: me, week: mondayOf() }));
    const r = await shareLink(`${c.pseudo} a ${me} points Lagom cette semaine. Rejoins mon cercle :`, url);
    upd({ sent: today() });
    setMsg(r === 'shared' ? 'Lien envoyé.' : r === 'copied' ? 'Lien copié : colle-le dans un message.' : r === 'shown' ? url : null);
  };
  return (
    <section class="paper sh-box cc">
      <h2 class="sh-h2">Points Lagom et mon cercle</h2>
      <p class="cc-pts num"><strong>{me}</strong> point{me > 1 ? 's' : ''} cette semaine</p>
      <p class="sh-note">1 point par minute d’activité ou de langue, des bonus pour les activités finies, les défis relevés et les mots qui tiennent une semaine. Au plus {DAY_CAP} points par jour : au-delà, on ne compte plus. Remise à zéro chaque lundi.</p>
      <label class="cc-toggle"><input type="checkbox" checked={c.on} onChange={(e) => upd({ on: e.currentTarget.checked })} /> <span>Classement entre amis</span></label>
      {c.on && <>
        <label class="sh-field"><span>Ton pseudo (pas ton vrai nom si tu préfères)</span><input value={c.pseudo} maxLength={20} placeholder="ex. Lynx tranquille" onInput={(e) => upd({ pseudo: clean(e.currentTarget.value) })} /></label>
        <button class="btn btn-dark btn-small" disabled={!c.pseudo} onClick={share}>{c.sent ? 'Mettre à jour mes points' : 'Défier un ami'}</button>
        {msg && <p class="sh-note cc-msg" style="word-break:break-all">{msg}</p>}
        <p class="sh-note">Le lien contient seulement ton pseudo et tes points. Rien ne passe par un serveur : c’est toi qui l’envoies.</p>
        <Ranking c={c} me={me} onRemove={(p) => upd({ friends: c.friends.filter((f) => f.p !== p) })} />
      </>}
    </section>
  );
}

function Ranking({ c, me, onRemove }) {
  const rows = ranking(c, me), w = mondayOf();
  const old = c.friends.filter((f) => f.w !== w);
  if (!c.friends.length) return <p class="sh-note">Ton cercle est vide pour l’instant. Quand un ami t’envoie son lien, il apparaît ici.</p>;
  return (
    <div class="cc-rank">
      <h3 class="sh-label">Mon cercle · cette semaine</h3>
      <ol>{rows.map((r, i) => <li class={r.me ? 'me' : ''}><span class="num">{i + 1}</span><strong>{r.me ? `${r.p} (toi)` : r.p}</strong><em class="num">{r.x} pts</em>{!r.me && <small>{shortDate(r.at)}</small>}{onRemove && !r.me && <button class="link-btn" aria-label={`Retirer ${r.p}`} onClick={() => onRemove(r.p)}>×</button>}</li>)}</ol>
      {old.length > 0 && <p class="sh-note">Pas encore de nouvelles cette semaine : {old.map((f) => `${f.p} (${f.x} pts, partagé le ${shortDate(f.at)})`).join(', ')}.</p>}
    </div>
  );
}

// ---------- Maintenant : l'invitation reçue, et le cercle en bref ----------
const PENDING = 'lagom-ami';
export function CircleNow() {
  const [c, setC] = useState(loadCircle);
  const [inv, setInv] = useState(() => { try { return JSON.parse(sessionStorage.getItem(PENDING)); } catch { return null; } });
  const [step, setStep] = useState(1); // jauge du défi reçu : 1 = lien ouvert, 2 = accepté, 3 = relevé
  const drop = () => { try { sessionStorage.removeItem(PENDING); } catch {} setInv(null); };
  if (inv) {
    const ch = inv.c && CHALLENGES.find((x) => x.id === inv.c);
    const add = () => setC(addFriend(inv, { ...c, on: true }));
    const known = c.friends.some((f) => f.p.toLowerCase() === inv.p.toLowerCase() && f.x === inv.x && f.w === inv.w);
    return (
      <section class="paper sh-box cc-inv">
        {ch ? <>
          <p class="sh-kicker">Défi d’un ami</p>
          <p class="sh-challenge-t">{inv.p} te défie : {ch.t}</p>
          <div class="cc-gauge" role="progressbar" aria-valuemin="0" aria-valuemax="3" aria-valuenow={step} aria-label={`Étape ${step} sur 3`}><i style={`width:${(step / 3) * 100}%`} /></div>
          <p class="sh-note">{step === 1 ? 'Tu as déjà fait le premier pas : ouvrir le lien.' : step === 2 ? 'Accepté. Plus qu’à le faire.' : 'Relevé. Bravo.'}</p>
          <div class="sh-actions">
            {step === 1 && <button class="btn btn-dark btn-small" onClick={() => setStep(2)}>J’accepte</button>}
            {step === 2 && <button class="btn btn-dark btn-small" onClick={() => { if (!challengeDone(ch.id)) track('challenge-done', { id: ch.id, dom: ch.d, lv: ch.l }); setStep(3); }}>C’est fait</button>}
            {!known && <button class="btn btn-ghost btn-small" onClick={add}>Ajouter {inv.p} à mon cercle</button>}
            <button class="link-btn" onClick={drop}>{step === 3 || known ? 'Fermer' : 'Non merci'}</button>
          </div>
        </> : <>
          <p class="sh-kicker">Mon cercle</p>
          <p class="sh-mini"><strong>{inv.p}</strong> a <strong class="num">{inv.x}</strong> points Lagom cette semaine.</p>
          <div class="sh-actions">
            {known ? <p class="sh-note">{inv.p} est dans ton cercle.</p> : <button class="btn btn-dark btn-small" onClick={add}>Ajouter à mon cercle</button>}
            <button class="link-btn" onClick={drop}>{known ? 'Fermer' : 'Non merci'}</button>
          </div>
        </>}
      </section>
    );
  }
  if (!c.on || !c.friends.length) return null;
  const rows = ranking(c).slice(0, 4);
  return (
    <section class="paper sh-box cc-now">
      <p class="sh-kicker">Mon cercle · cette semaine</p>
      <ol class="cc-mini">{rows.map((r, i) => <li class={r.me ? 'me' : ''}><span class="num">{i + 1}</span><strong>{r.me ? 'Toi' : r.p}</strong><em class="num">{r.x} pts</em></li>)}</ol>
    </section>
  );
}

// partager le défi du jour : « <pseudo> te défie : … »
export function ShareChallenge({ ch }) {
  const [c] = useState(loadCircle);
  const [msg, setMsg] = useState(null);
  if (!c.on || !c.pseudo) return null;
  const go = async () => {
    const url = amiLink(makeCode({ pseudo: c.pseudo, points: weekTotal(), week: mondayOf(), ch: ch.id }));
    const r = await shareLink(`${c.pseudo} te défie : ${ch.text || ch.t}`, url);
    setMsg(r === 'copied' ? 'Lien copié.' : r === 'shown' ? url : r === 'shared' ? 'Défi envoyé.' : null);
  };
  return <><button class="link-btn" onClick={go}>Défier un ami</button>{msg && <span class="sh-note" style="word-break:break-all">{msg}</span>}</>;
}

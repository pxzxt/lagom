// Statistiques Lagom, envoyées à PostHog (région Europe, adresse IP supprimée côté PostHog).
// Deux niveaux :
//  · 'base' (par défaut, sans accord) : mesure d'audience anonyme seulement — ouvertures, écrans vus,
//    durée de visite, activités commencées / finies / passées (domaine et durée). C'est la limite légale
//    sans consentement (exemption « mesure d'audience »). Ne rien ajouter ici sans relire cette règle.
//  · 'yes' (après accord) : tout le reste — chaque champ des événements, temps de réponse, erreurs, raisons,
//    ressenti, réponses au profil, clics, contexte de l'appareil, moments de la journée.
//  · 'no' : rien du tout.
// Jamais, à aucun niveau : nom, texte libre tapé, zone du corps, douleur, argent.

const KEY = 'phc_ohHPoCHBe6eBKUEiW3bdEaNuWokebUvHLVuQpjs2ewEa'; // clé publique du projet (faite pour être dans le code)
const HOST = 'https://eu.i.posthog.com';
const VERSION = 2;
const K_CONSENT = 'lagom-stats';     // 'yes' | 'base' | 'no' (absent = 'base', bandeau pas encore vu)
const K_DEVICE = 'lagom-device';
const K_SENT = 'lagom-stats-sent';
const K_OPENS = 'lagom-stats-opens';
const K_SNAP = 'lagom-stats-snap';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

export const statsConsent = () => get(K_CONSENT);
const level = () => get(K_CONSENT) || 'base';
export function setStatsConsent(v) {
  const was = level();
  set(K_CONSENT, v);
  if (v !== 'no' && was === 'no') set(K_SENT, String(Date.now() - 1));
  if (v !== 'no') { send('stats_' + v); if (v === 'yes') { set(K_SENT, '0'); snapshot(true); } flush(); }
}

function device() {
  let d = get(K_DEVICE);
  if (!d) { d = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); set(K_DEVICE, d); }
  return d;
}

// mots et clés qui ne partent jamais
const BLOCK = /zone|corps|body|douleur|pain|bless|epaule|épaule|nuque|\bdos\b|trap[eè]z|omoplate|money|argent|salaire|revenu|budget|dette|euro|€|chf|\$|name|\bnom\b|pr[eé]nom|email|mail|phone|t[eé]l[eé]phone|text|note|perso|mood|humeur/i;
const okKey = (k) => !BLOCK.test(k);
const okVal = (v) => typeof v !== 'string' || (v.length <= 60 && !BLOCK.test(v));

// niveau détail : tous les champs simples, à plat, sous liste noire
function flatten(obj, pre = '', out = {}, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 2) return out;
  for (const [k, v] of Object.entries(obj)) {
    const key = pre ? `${pre}_${k}` : k;
    if (!okKey(k) || key.length > 40) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out, depth + 1);
    else if (Array.isArray(v)) { const a = v.filter((x) => typeof x === 'string' || typeof x === 'number').filter(okVal).slice(0, 20); if (a.length) out[key] = a; }
    else if (typeof v === 'number' && isFinite(v)) out[key] = v;
    else if (typeof v === 'boolean') out[key] = v;
    else if (typeof v === 'string' && okVal(v)) out[key] = v;
  }
  return out;
}

function clean(ev) {
  if (level() === 'yes') {
    const p = flatten(ev);
    delete p.t; delete p.type;
    if (ev.dom === 'corps' && p.id) { p.activity_kind = 'corps'; delete p.id; }
    else if (p.id) { p.activity = p.id; delete p.id; }
    return p;
  }
  // niveau base : seulement le domaine, la durée et fait / pas fait
  const src = { ...ev, ...(ev.act || {}), ...(ev.out || {}) };
  const p = {};
  if (typeof src.dom === 'string' && src.dom.length < 20) p.dom = src.dom;
  if (typeof src.min === 'number' && isFinite(src.min)) p.min = src.min;
  if (typeof src.done === 'boolean') p.done = src.done;
  return p;
}

const part = (h) => (h < 6 ? 'nuit' : h < 12 ? 'matin' : h < 14 ? 'midi' : h < 18 ? 'après-midi' : h < 22 ? 'soir' : 'nuit');

function base() {
  const p = {
    distinct_id: device(), $process_person_profile: false, $ip: null, app_version: VERSION,
    standalone: !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches),
    screen_kind: innerWidth < 700 ? 'phone' : 'tablet', level: level(),
  };
  if (level() === 'yes') {
    const d = new Date(), ua = navigator.userAgent;
    Object.assign(p, {
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone, locale: navigator.language,
      os: /iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'iPadOS' : /iPhone/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'macOS' : /Win/.test(ua) ? 'Windows' : 'autre',
      vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio, dark: matchMedia('(prefers-color-scheme: dark)').matches,
      hour: d.getHours(), weekday: d.getDay(), day_part: part(d.getHours()), online: navigator.onLine,
      opens: Number(get(K_OPENS) || 0),
    });
  }
  return p;
}

function post(batch) {
  if (!KEY || !batch.length) return;
  const body = JSON.stringify({ api_key: KEY, batch });
  try {
    if (navigator.sendBeacon && body.length < 60000) navigator.sendBeacon(`${HOST}/batch/`, new Blob([body], { type: 'text/plain' }));
    else fetch(`${HOST}/batch/`, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  } catch {}
}

export function send(event, props = {}, detailOnly = false) {
  const l = level();
  if (l === 'no' || (detailOnly && l !== 'yes')) return;
  post([{ event, properties: { ...base(), ...props }, timestamp: new Date().toISOString() }]);
}

export function flush() {
  if (level() === 'no' || !navigator.onLine) return;
  let evs = [];
  try { evs = JSON.parse(get('lagom-events') || '[]'); } catch {}
  const since = Number(get(K_SENT) || 0);
  const fresh = evs.filter((e) => e && typeof e.t === 'number' && e.t > since).slice(level() === 'yes' ? -400 : -200);
  if (!fresh.length) return;
  const b = base();
  for (let i = 0; i < fresh.length; i += 100) {
    post(fresh.slice(i, i + 100).map((e) => ({ event: String(e.type || 'event').slice(0, 40), properties: { ...b, ...clean(e) }, timestamp: new Date(e.t).toISOString() })));
  }
  set(K_SENT, String(fresh.at(-1).t));
}

// niveau détail : photo du profil et du volume de progrès, une fois par jour
function snapshot(force) {
  if (level() !== 'yes') return;
  const day = new Date().toISOString().slice(0, 10);
  if (!force && get(K_SNAP) === day) return;
  set(K_SNAP, day);
  let prof = {}; try { prof = JSON.parse(get('lagom-profile') || '{}'); } catch {}
  const progress = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!/-mirror$/.test(k)) continue;
      progress[k.replace(/-mirror$/, '').replace(/^lagom-?/, '').slice(0, 30) || 'sv'] = Math.round((get(k) || '').length / 100);
    }
  } catch {}
  let evs = []; try { evs = JSON.parse(get('lagom-events') || '[]'); } catch {}
  const first = evs[0]?.t;
  send('profile_snapshot', {
    ...flatten(prof, 'p'),
    events_total: evs.length, days_since_first: first ? Math.round((Date.now() - first) / 864e5) : 0,
    ...Object.fromEntries(Object.entries(progress).map(([k, v]) => [`progress_${k}`, v])),
  }, true);
}

// écrans (audience) et clics (détail)
let openedAt = Date.now(), screen = 'Maintenant', screenAt = Date.now();
function onClick(e) {
  const btn = e.target?.closest?.('button, a, [role="tab"]');
  if (!btn || btn.closest('.stats-banner')) return;
  const label = (btn.getAttribute('aria-label') || btn.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  if (btn.classList.contains('nav-item')) {
    send('screen_leave', { screen, seconds: Math.round((Date.now() - screenAt) / 1000) });
    screen = label || 'onglet'; screenAt = Date.now();
    send('screen_view', { screen });
    return;
  }
  if (level() === 'yes' && label && okVal(label)) {
    send('click', { label, screen, role: btn.getAttribute('role') || btn.tagName.toLowerCase(), cls: String(btn.className || '').split(' ')[0].slice(0, 30) }, true);
  }
}

// demande d'accord : après que Lagom a déjà servi (2e ouverture ou une activité finie), courte, deux choix égaux
function shouldAsk() {
  if (statsConsent() || !KEY) return false;
  let evs = []; try { evs = JSON.parse(get('lagom-events') || '[]'); } catch {}
  return Number(get(K_OPENS) || 0) >= 2 || evs.some((e) => e?.type === 'do' || e?.out?.done === true);
}
function banner() {
  if (!shouldAsk() || document.querySelector('.stats-banner')) return;
  const el = document.createElement('div');
  el.className = 'stats-banner';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Rendre Lagom plus juste');
  el.innerHTML = '<p><b>Lagom apprend de toi pour mieux te proposer.</b> Tu partages tes statistiques d’usage, anonymes ? <a href="./confidentialite.html" target="_blank" rel="noopener">En savoir plus</a></p><div><button data-a="base">Non</button><button data-a="yes">Oui, adapte Lagom</button></div>';
  el.addEventListener('click', (e) => {
    const a = e.target?.dataset?.a; if (!a) return;
    setStatsConsent(a); el.remove();
  });
  document.body.appendChild(el);
}

export function startTelemetry() {
  window.lagomTrack = (e, p) => send(e, p || {});
  set(K_OPENS, String(Number(get(K_OPENS) || 0) + 1));
  send('app_open');
  setTimeout(flush, 3000);
  setTimeout(() => snapshot(false), 5000);
  setTimeout(banner, 6000);
  setInterval(() => { flush(); banner(); }, 60000);
  document.addEventListener('click', onClick, true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      send('screen_leave', { screen, seconds: Math.round((Date.now() - screenAt) / 1000) });
      send('app_hide', { session_s: Math.round((Date.now() - openedAt) / 1000) });
      flush();
    } else { openedAt = Date.now(); screenAt = Date.now(); send('app_open'); }
  });
}

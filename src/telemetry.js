// Statistiques anonymes, seulement avec l'accord de la personne.
// Lit le journal local `lagom-events` (quel que soit son format), garde une liste blanche de champs
// et envoie les nouveaux événements à PostHog (région Europe). Aucun nom, aucun email,
// jamais de zone du corps, de douleur ni d'argent.

const KEY = 'phc_ohHPoCHBe6eBKUEiW3bdEaNuWokebUvHLVuQpjs2ewEa';                                  // clé publique du projet PostHog (faite pour être dans le code)
const HOST = 'https://eu.i.posthog.com';
const K_CONSENT = 'lagom-stats';                 // 'yes' = détail accepté · 'base' = minimum · 'no' = rien
// Deux niveaux : le minimum (mesure d'audience anonyme : ouvertures, activités commencées ou finies, domaine, durée)
// est compté par défaut, refusable dans Moi ; le détail (temps de réponse, erreurs, raisons, ressenti, réponses au profil)
// seulement après un « Oui ».
const K_DEVICE = 'lagom-device';
const K_SENT = 'lagom-stats-sent';               // horodatage du dernier événement envoyé

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

export const statsConsent = () => get(K_CONSENT);
const level = () => get(K_CONSENT) || 'base';
export function setStatsConsent(v) {
  const was = level();
  set(K_CONSENT, v);
  if (v !== 'no' && was === 'no') set(K_SENT, String(Date.now() - 1));
  if (v !== 'no') { send('stats_' + v); flush(); }
}

function device() {
  let d = get(K_DEVICE);
  if (!d) { d = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); set(K_DEVICE, d); }
  return d;
}

const NUM = ['min', 'rank', 'score', 'feeling', 'rt', 'n', 'of', 'done', 'confidence', 'free_min', 'energy'];
const TXT = ['dom', 'reason', 'choice', 'how', 'kind', 'lang', 'part', 'place', 'err_type', 'mood', 'skip', 'k', 'v'];
const BLOCK = /zone|corps|body|douleur|pain|epaule|épaule|nuque|dos|money|argent|salaire|budget|euro|chf/i;

function clean(ev) {
  const p = {};
  if (level() !== 'yes') {
    const src = { ...ev, ...(ev.act || {}), ...(ev.out || {}) };
    if (typeof src.dom === 'string' && src.dom.length < 20) p.dom = src.dom;
    if (typeof src.min === 'number' && isFinite(src.min)) p.min = src.min;
    if (typeof src.done === 'boolean') p.done = src.done;
    return p;
  }
  const src = { ...ev, ...(ev.ctx || {}), ...(ev.act || {}), ...(ev.out || {}) };
  for (const k of NUM) if (typeof src[k] === 'number' && isFinite(src[k])) p[k] = src[k];
  for (const k of TXT) if (typeof src[k] === 'string' && src[k].length < 40 && !BLOCK.test(src[k])) p[k] = src[k];
  if (typeof src.done === 'boolean') p.done = src.done;
  // l'identifiant d'activité n'est envoyé que hors du corps, et sans mot sensible
  if (typeof src.id === 'string' && src.dom !== 'corps' && !BLOCK.test(src.id) && src.id.length < 60) p.activity = src.id;
  return p;
}

function base() {
  return {
    distinct_id: device(), $process_person_profile: false, $ip: null,
    standalone: !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches),
    screen: innerWidth < 700 ? 'phone' : 'tablet', app_version: 1,
  };
}

function post(batch) {
  if (!KEY || !batch.length) return;
  const body = JSON.stringify({ api_key: KEY, batch });
  try {
    if (navigator.sendBeacon && body.length < 60000) navigator.sendBeacon(`${HOST}/batch/`, new Blob([body], { type: 'text/plain' }));
    else fetch(`${HOST}/batch/`, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
  } catch {}
}

export function send(event, props = {}) {
  if (level() === 'no') return;
  post([{ event, properties: { ...base(), ...props }, timestamp: new Date().toISOString() }]);
}

export function flush() {
  if (level() === 'no' || !navigator.onLine) return;
  let evs = [];
  try { evs = JSON.parse(get('lagom-events') || '[]'); } catch {}
  const since = Number(get(K_SENT) || 0);
  const fresh = evs.filter((e) => e && typeof e.t === 'number' && e.t > since).slice(-200);
  if (!fresh.length) return;
  const b = base();
  post(fresh.map((e) => ({ event: String(e.type || 'event').slice(0, 40), properties: { ...b, ...clean(e) }, timestamp: new Date(e.t).toISOString() })));
  set(K_SENT, String(fresh.at(-1).t));
}

// petit bandeau d'accord, une seule fois, sans toucher aux écrans de l'app
function banner() {
  if (statsConsent() || !KEY) return;
  const el = document.createElement('div');
  el.className = 'stats-banner';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Statistiques anonymes');
  el.innerHTML = '<p><b>Aider Lagom à mieux te proposer ?</b> Lagom compte déjà, sans savoir qui tu es, les ouvertures et les activités finies. Tu peux aussi partager le détail : temps de réponse, erreurs, ce qui te fait passer. Jamais ton nom, ton corps ni ton argent. Modifiable dans Moi.</p><div><button data-a="base">Juste le minimum</button><button data-a="yes" class="on">Oui, le détail</button></div>';
  el.addEventListener('click', (e) => {
    const a = e.target?.dataset?.a; if (!a) return;
    setStatsConsent(a); el.remove();
  });
  document.body.appendChild(el);
}

export function startTelemetry() {
  setTimeout(banner, 4000);
  send('app_open');
  setTimeout(flush, 3000);
  setInterval(flush, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { send('app_hide'); flush(); } });
}

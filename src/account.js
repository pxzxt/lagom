// Compte Lagom (Supabase, région Europe) : inscription par code reçu par email (ou SMS quand activé),
// proposée au premier lancement avec « Plus tard », redemandée au 3e jour. Sauvegarde et restauration des progrès.
// Écran autonome (DOM simple) pour ne pas toucher aux écrans de l'app.

const URL_ = 'https://mebxugaugmvytwtjogro.supabase.co';
const ANON = 'sb_publishable_13s5_toP7Wwffc8fw9OPQw_SLl4-ujS'; // clé publique du projet (faite pour être dans le code)
const EMAIL_READY = false;               // passer à true quand l'envoi d'emails (SMTP + modèle avec code) est branché
const PHONE_ON = false;                  // passer à true quand un fournisseur de SMS est branché dans Supabase
const K_ACC = 'lagom-account';
const K_LATER = 'lagom-account-later';   // date du « Plus tard »
const K_FIRST = 'lagom-first-open';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const del = (k) => { try { localStorage.removeItem(k); } catch {} };
const today = () => new Date().toISOString().slice(0, 10);

export const account = () => { try { return JSON.parse(get(K_ACC) || 'null'); } catch { return null; } };

async function api(path, body, token) {
  const r = await fetch(URL_ + path, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: ANON, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const txt = await r.text(); let data = null; try { data = JSON.parse(txt); } catch {}
  if (!r.ok) throw new Error(data?.msg || data?.error_description || data?.message || `Erreur ${r.status}`);
  return data;
}

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const toPhone = (s) => { const d = s.replace(/[\s.\-()]/g, ''); if (/^\+\d{8,15}$/.test(d)) return d; if (/^0\d{9}$/.test(d)) return '+33' + d.slice(1); return null; };

export const sendCode = (id) => api('/auth/v1/otp', isEmail(id) ? { email: id, create_user: true } : { phone: toPhone(id), create_user: true });
async function verify(id, code) {
  const s = await api('/auth/v1/verify', isEmail(id) ? { type: 'email', email: id, token: code } : { type: 'sms', phone: toPhone(id), token: code });
  const acc = { id: s.user?.id, email: s.user?.email || null, phone: s.user?.phone || null, access: s.access_token, refresh: s.refresh_token, exp: Date.now() + (s.expires_in || 3600) * 1000 };
  set(K_ACC, JSON.stringify(acc));
  return acc;
}
async function fresh() {
  const a = account(); if (!a) return null;
  if (Date.now() < a.exp - 60000) return a;
  const s = await api('/auth/v1/token?grant_type=refresh_token', { refresh_token: a.refresh });
  const n = { ...a, access: s.access_token, refresh: s.refresh_token, exp: Date.now() + (s.expires_in || 3600) * 1000 };
  set(K_ACC, JSON.stringify(n)); return n;
}
export function signOut() { del(K_ACC); }

// ---------- sauvegarde des progrès (table backups, une ligne par compte, protégée par RLS) ----------
function collect() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith('lagom') || k === K_ACC || k.startsWith('lagom-stats') || k === 'lagom-device') continue;
    out[k] = localStorage.getItem(k);
  }
  return out;
}
export async function backup() {
  const a = await fresh(); if (!a) return false;
  const r = await fetch(`${URL_}/rest/v1/backups?on_conflict=user_id`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${a.access}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ user_id: a.id, data: collect(), updated_at: new Date().toISOString() }),
  });
  if (r.ok) set('lagom-account-saved', new Date().toISOString());
  return r.ok;
}
async function restoreIfEmpty() {
  const a = await fresh(); if (!a) return false;
  const r = await fetch(`${URL_}/rest/v1/backups?select=data,updated_at&user_id=eq.${a.id}`, { headers: { apikey: ANON, Authorization: `Bearer ${a.access}` } });
  if (!r.ok) return false;
  const rows = await r.json(); const data = rows?.[0]?.data; if (!data) return false;
  const local = collect();
  const localSize = Object.values(local).join('').length, remoteSize = Object.values(data).join('').length;
  if (remoteSize <= localSize) return false;          // l'appareil a déjà plus de progrès : on ne remplace rien
  for (const [k, v] of Object.entries(data)) if (typeof v === 'string') localStorage.setItem(k, v);
  return true;
}

// ---------- écran d'inscription ----------
function shouldAsk() {
  if (!ANON || !EMAIL_READY || account()) return false;
  if (!get(K_FIRST)) set(K_FIRST, today());
  const later = get(K_LATER);
  if (!later) return true;                                            // premier lancement
  if (later === 'twice') return false;                                // déjà repoussé deux fois
  const days = (Date.parse(today()) - Date.parse(later)) / 864e5;
  return days >= 3;                                                   // 3 jours après « Plus tard »
}

export function openSignup(force = false) {
  if (!EMAIL_READY) return;
  if ((!force && !shouldAsk()) || document.querySelector('.acc-sheet')) return;
  const el = document.createElement('div');
  el.className = 'acc-sheet';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Créer ton compte Lagom');
  const ph = PHONE_ON ? ' ou ton numéro' : '';
  el.innerHTML = `<div class="acc-card">
    <h2>Garde tes progrès, sur tous tes appareils</h2>
    <p class="acc-sub">Ton email${ph}, un code à 6 chiffres, c'est tout. Pas de mot de passe.</p>
    <form class="acc-step1"><input class="acc-id" type="${PHONE_ON ? 'text' : 'email'}" inputmode="email" autocomplete="${PHONE_ON ? 'username' : 'email'}" placeholder="toi@exemple.com${PHONE_ON ? ' ou 06 12 34 56 78' : ''}" aria-label="Email${ph}" aria-describedby="acc-err" required>
      <button class="acc-go" type="submit">Recevoir mon code</button></form>
    <form class="acc-step2" hidden><p class="acc-sub acc-sent"></p><input class="acc-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" aria-label="Code reçu" aria-describedby="acc-err">
      <button class="acc-go" type="submit">Valider</button><button class="acc-link acc-back" type="button">Changer d'adresse</button></form>
    <p id="acc-err" class="acc-err" aria-live="polite"></p>
    <button class="acc-link acc-later" type="button">Plus tard</button>
  </div>`;
  const $ = (s) => el.querySelector(s);
  const err = (m) => { $('.acc-err').textContent = m || ''; };
  let id = '';
  $('.acc-id').addEventListener('input', () => err(''));
  $('.acc-code').addEventListener('input', () => err(''));
  $('.acc-later').addEventListener('click', () => { set(K_LATER, get(K_LATER) ? 'twice' : today()); window.lagomTrack?.('signup_later'); el.remove(); });
  $('.acc-back').addEventListener('click', () => { $('.acc-step2').hidden = true; $('.acc-step1').hidden = false; err(''); });
  $('.acc-step1').addEventListener('submit', async (e) => {
    e.preventDefault();
    id = $('.acc-id').value.trim();
    if (!isEmail(id) && !(PHONE_ON && toPhone(id))) return err(PHONE_ON ? 'Entre un email ou un numéro valide.' : 'Entre un email valide.');
    $('.acc-step1 .acc-go').disabled = true; err('');
    try {
      await sendCode(id);
      $('.acc-sent').textContent = `Code envoyé à ${id}. Regarde aussi dans les spams.`;
      $('.acc-step1').hidden = true; $('.acc-step2').hidden = false; $('.acc-code').focus();
    } catch (x) { err(/rate|limit/i.test(x.message) ? 'Trop de demandes pour l’instant, réessaie dans quelques minutes.' : 'Envoi impossible : ' + x.message); }
    $('.acc-step1 .acc-go').disabled = false;
  });
  $('.acc-step2').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('.acc-code').value.replace(/\D/g, '');
    if (code.length !== 6) return err('Le code fait 6 chiffres.');
    $('.acc-step2 .acc-go').disabled = true;
    try {
      await verify(id, code);
      window.lagomTrack?.('signup_done', { method: isEmail(id) ? 'email' : 'phone' });
      const restored = await restoreIfEmpty().catch(() => false);
      await backup().catch(() => {});
      el.querySelector('.acc-card').innerHTML = `<h2>C'est fait.</h2><p class="acc-sub">${restored ? 'Tes progrès sont revenus sur cet appareil.' : 'Tes progrès sont sauvegardés chaque jour.'}</p><button class="acc-go acc-ok" type="button">Continuer</button>`;
      el.querySelector('.acc-ok').addEventListener('click', () => (restored ? location.reload() : el.remove()));
    } catch (x) { err(/expired|invalid/i.test(x.message) ? 'Code incorrect ou expiré.' : 'Vérification impossible : ' + x.message); }
    const b = $('.acc-step2 .acc-go'); if (b) b.disabled = false;
  });
  document.body.appendChild(el);
  window.lagomTrack?.('signup_shown');
  setTimeout(() => $('.acc-id')?.focus(), 50);
}

export const accountReady = () => EMAIL_READY;

export function startAccount() {
  setTimeout(() => openSignup(false), 400);
  // sauvegarde : au plus une fois par jour, quand l'app passe en arrière-plan
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden' || !account()) return;
    const last = get('lagom-account-saved') || '';
    if (last.slice(0, 10) !== today()) backup().catch(() => {});
  });
}

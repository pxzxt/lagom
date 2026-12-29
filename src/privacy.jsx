// Tâche 14 : « Confidentialité » et « Rejoindre les testeurs » dans Moi.
// En langage simple : ce qui est stocké, où, ce qui part de l'appareil, et comment tout effacer.
// Aucun nouvel envoi : cet écran ne fait que lire l'appareil (et l'effacer si la personne le demande).
import { useState } from 'preact/hooks';
import { statsConsent } from './telemetry.js';
import { exportFile } from './backup.js';

// Adresse des testeurs : Tyvan la renseignera. Vide = le bouton reste grisé (pas de lien cassé).
export const TESTERS_EMAIL = ''; // TODO_EMAIL

// Ce qu'il y a sur l'appareil, rangé par thème (préfixes des clés locales).
const GROUPS = [
  ['Ton profil', 'prénom, heures de lever et coucher, objectifs, goûts, matériel, pays', /^lagom-(profile|name|perso|taste|lang$|ami)/],
  ['Tes progrès', 'mots, cartes de savoir, séances, parcours, Indice Lagom', /^lagom-(progress|know|training|index|do|league|circle|feed|bedtime|wonder$|weekcard|labo|bundles|duel|lindex|parcours)/],
  ['Ton agenda', 'tâches, plans « Quand… alors je… », rappels', /^lagom-(tasks|agenda|plan|reminder|rappel|every)/],
  ['Le journal de ce que tu fais', 'propositions vues, choix, réponses, ressentis : sert à mieux te proposer', /^lagom-(events|mood|peak|mrt|checkin|return|first-open|fresh|stop-seen|active)/],
];
function localKeys() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('lagom')) out.push([k, (localStorage.getItem(k) || '').length]); } } catch (e) {}
  return out;
}
const kb = (n) => (n < 1024 ? '< 1 ko' : n < 1024 * 1024 ? `${Math.round(n / 1024)} ko` : `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`);

// Effacement complet, demandé par la personne. La réponse « Rien » aux statistiques est gardée
// (sinon l'effacement remettrait le niveau par défaut sans qu'elle l'ait choisi).
export async function wipeDevice() {
  let keep = null;
  try { keep = localStorage.getItem('lagom-stats'); } catch (e) {}
  const keys = localKeys().map(([k]) => k);
  try { keys.forEach((k) => localStorage.removeItem(k)); if (keep === 'no') localStorage.setItem('lagom-stats', 'no'); } catch (e) {}
  try { await new Promise((ok) => { const r = indexedDB.deleteDatabase('keyval-store'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }); } catch (e) {}
  try { if (typeof caches !== 'undefined') await caches.delete('lagom-audio'); } catch (e) {}
  return keys.length;
}

function sentNow() {
  const v = statsConsent() || 'base';
  if (v === 'no') return 'Statistiques : tu as choisi « Rien ». Aucune statistique ne part.';
  if (v === 'yes') return 'Statistiques : tu as choisi « Le détail ». En plus du minimum, la façon dont tu apprends (temps de réponse, erreurs, raisons de passer) part, avec un numéro tiré au hasard.';
  return 'Statistiques : niveau « Le minimum ». Combien de fois tu ouvres Lagom, les onglets vus, ce que tu commences et finis (type d’activité et durée), avec un numéro tiré au hasard.';
}

export function PrivacyScreen({ back }) {
  const [step, setStep] = useState(0); // 0 rien, 1 confirmer, 2 effacé
  const [msg, setMsg] = useState('');
  const keys = localKeys();
  const groups = GROUPS.map(([name, what, re]) => { const ks = keys.filter(([k]) => re.test(k)); return { name, what, n: ks.length, size: ks.reduce((a, [, s]) => a + s, 0) }; });
  const total = keys.reduce((a, [, s]) => a + s, 0);
  let dev = '—'; try { dev = (localStorage.getItem('lagom-device') || '—').slice(0, 8); } catch (e) {}
  return (
    <main class="page sh-page rise pv">
      <button class="link-btn" onClick={back}>← Moi</button>
      <h1 class="sh-h1">Confidentialité</h1>
      <p class="sh-lead">Presque tout reste sur cet appareil. Voici ce qui est gardé, ce qui part, et comment tout effacer.</p>

      <section class="paper sh-box" id="pv-stocke">
        <h2 class="sh-h2">Ce qui est gardé ici</h2>
        <p class="sh-note" style="margin-top:0">Dans la mémoire de ton navigateur, sur cet appareil ({kb(total)} en tout). Personne d’autre n’y a accès.</p>
        <dl class="pv-list">
          {groups.map((g) => <div><dt>{g.name}</dt><dd>{g.what}{g.n ? ` · ${kb(g.size)}` : ' · rien pour l’instant'}</dd></div>)}
          <div><dt>Tes photos</dt><dd>celles des marches d’émerveillement, réduites, jamais envoyées</dd></div>
          <div><dt>Ton corps</dt><dd>les zones à ménager, tes douleurs et le contenu de tes séances restent ici. Les statistiques peuvent dire qu’une séance a eu lieu et combien de temps, jamais quelle zone</dd></div>
          <div><dt>Ton humeur</dt><dd>sert au moteur de propositions, ne quitte jamais l’appareil</dd></div>
        </dl>
      </section>

      <section class="paper sh-box" id="pv-part">
        <h2 class="sh-h2">Ce qui part de l’appareil</h2>
        <ul class="pv-ul">
          <li>{sentNow()} Tu changes ça dans Moi → Mon profil → Statistiques anonymes. Ton numéro anonyme : <span class="num">{dev}</span>.</li>
          <li>Images du module Art : elles viennent de Wikimedia Commons. Rien sur toi n’est envoyé, mais comme pour tout site, Wikimedia voit l’adresse de ta connexion.</li>
          <li>Jamais : ton prénom, ce que tu tapes, tes zones du corps, ton humeur, ton argent.</li>
          <li>Pas de compte pour l’instant : rien n’est sauvegardé sur un serveur.</li>
        </ul>
        <p class="sh-note"><a href="./confidentialite.html" target="_blank" rel="noopener">Le détail des statistiques</a></p>
      </section>

      <section class="paper sh-box" id="pv-effacer">
        <h2 class="sh-h2">Tout effacer</h2>
        <p class="sh-note" style="margin-top:0">Efface de cet appareil ton profil, tes progrès, ton agenda, ton journal, tes photos et les sons téléchargés. Si tu veux garder une copie, exporte d’abord tes progrès.</p>
        <p class="sh-note">Pour effacer aussi les statistiques déjà envoyées : note ton numéro anonyme <span class="num">{dev}</span> avant d’effacer, puis écris-nous{TESTERS_EMAIL ? <> à <a href={`mailto:${TESTERS_EMAIL}?subject=${encodeURIComponent('Effacer mes statistiques Lagom')}&body=${encodeURIComponent('Mon numéro anonyme : ' + dev)}`}>{TESTERS_EMAIL}</a></> : ' (l’adresse arrive bientôt)'}.</p>
        {step === 0 && <div class="sh-chips">
          <button class="chip" onClick={() => exportFile().then((n) => setMsg(`Copie créée (${n} éléments).`)).catch(() => setMsg('Export impossible.'))}>Exporter mes progrès d’abord</button>
          <button class="chip pv-danger" onClick={() => setStep(1)}>Tout effacer sur cet appareil</button>
        </div>}
        {step === 1 && <div class="jr-confirm" role="alertdialog" aria-label="Confirmer l’effacement complet">
          <p>Tu es sûr ? Tout ce que tu as fait dans Lagom sur cet appareil disparaît, et on ne pourra pas le récupérer sans ta copie.</p>
          <div class="sh-actions"><button class="btn btn-primary btn-small" onClick={async () => { const n = await wipeDevice(); setStep(2); setMsg(`${n} éléments effacés. Lagom redémarre…`); setTimeout(() => location.reload(), 1200); }}>Oui, tout effacer</button>
          <button class="btn btn-ghost btn-small" onClick={() => setStep(0)}>Non, garder</button></div>
        </div>}
        {msg && <p class="sh-note" aria-live="polite" style="margin:8px 0 0">{msg}</p>}
      </section>
    </main>
  );
}

export function TestersScreen({ back }) {
  const href = TESTERS_EMAIL ? `mailto:${TESTERS_EMAIL}?subject=${encodeURIComponent('Je veux tester Lagom sur iPhone')}&body=${encodeURIComponent('Bonjour,\n\nJe veux bien tester Lagom sur iPhone.\nMon modèle d’iPhone : \n\nMerci !')}` : null;
  return (
    <main class="page sh-page rise pv">
      <button class="link-btn" onClick={back}>← Moi</button>
      <h1 class="sh-h1">Rejoindre les testeurs</h1>
      <p class="sh-lead">Lagom arrive bientôt en vraie app iPhone. Tu peux l’essayer avant tout le monde.</p>
      <section class="paper sh-box">
        <h2 class="sh-h2">Comment ça se passe</h2>
        <ol class="pv-ul">
          <li>Tu nous écris avec le bouton ci-dessous : ton app d’emails s’ouvre, rien n’est envoyé sans toi.</li>
          <li>Quand l’essai ouvre, tu reçois une invitation TestFlight, l’app d’Apple pour tester les apps avant leur sortie.</li>
          <li>Tu gardes tes progrès : exporte-les ici (Moi → Mon profil → Tes données), puis importe le fichier dans l’app.</li>
          <li>Tu nous dis ce qui te plaît et ce qui coince. Tu peux arrêter quand tu veux.</li>
        </ol>
        <p class="sh-note">Cette page ne collecte rien : ton adresse, on ne la voit que si tu envoies l’email.</p>
        <div class="sh-actions" style="margin-top:12px">
          {href ? <a class="btn btn-primary" href={href}>Écrire pour tester</a> : <button class="btn btn-primary" disabled>Écrire pour tester</button>}
        </div>
        {!href && <p class="sh-note" style="margin:8px 0 0">L’adresse de contact arrive très bientôt.</p>}
      </section>
    </main>
  );
}

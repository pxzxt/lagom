import { render } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { startTelemetry } from './telemetry.js';
startTelemetry();
import { startAccount } from './account.js';
startAccount();

// Check for a new version on every launch and whenever the app comes back to the screen.
registerSW({
  immediate: true,
  onRegisteredSW(_url, r) {
    if (!r) return;
    const check = () => r.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 30 * 60 * 1000);
  },
});
import { setSpeakingPref } from './speech.js';
import { buildRound, buildPractice, buildCheck, nextStory, loadContent, content, buildTough, setHooks, buildTones, buildWriting } from './engine.js';
import { prefetchStrokes } from './zh-extra.jsx';
import { Dialogue } from './dialogue.jsx';
import { KnowledgeApp } from './knowledge.jsx';
import { parseDuel } from './play.jsx';
import { parseAmi } from './circle.jsx';
import KNOW_INDEX from './know-index.json';
const KNOW_IDS = KNOW_INDEX.map((m) => m.id);
import { TrainingApp } from './training.jsx';
import { Shell } from './shell.jsx';
import { loadProfile } from './life.js';
import { load, save, progressByLang, hasSwedishProgress } from './store.js';
import { Rail, Today, Stories, Words, Welcome, Path, LanguagePicker, Settings } from './screens.jsx';
import { Alphabet } from './alphabet.jsx';
import { isPhone } from './ui.jsx';
import { ALPHABET, learnedLetters } from './alphabet-ru.js';
import { setLearned, setPinyin } from './translit.js';
import { L, LANGS, savedLang, saveLang, useLangMeta } from './lang.js';
import { setStressShown, setAloud } from './accent.js';
import { Session, Story } from './session.jsx';
import { GlossLayer, Icon, setVoiceName, prefetchAudio } from './ui.jsx';

function App() {
  const [state, setStateRaw] = useState(null);
  const [route, setRoute] = useState('today');
  const [session, setSession] = useState(null);
  const [reading, setReading] = useState(null);
  const [talking, setTalking] = useState(null);
  const ref = useRef(null);
  const voice = true; // the built-in voice is always there
  const [round, setRound] = useState(0);
  const [abc, setAbc] = useState(null); // Russian alphabet part being learnt
  const open = (s) => { setSession(s); setRound((r) => r + 1); };

  useEffect(() => { load().then((s0) => { const pn = loadProfile().name; const s = !s0.settings.name && pn ? { ...s0, settings: { ...s0.settings, name: pn } } : s0; if (s !== s0) save(s); ref.current = s; setVoiceName(s.settings.voice); setStressShown(s.settings.stress !== false); setAloud(s.settings.aloud); setSpeakingPref(s.settings.speaking); setStateRaw(s); if (L.code === 'zh') prefetchStrokes(s.introduced);
    let auto = null; try { auto = sessionStorage.getItem('lagom-autostart'); sessionStorage.removeItem('lagom-autostart'); } catch (e) {}
    if (auto === 'round' && s.settings.name) open(buildRound(s, { voice: true }));
    if ((auto === 'quick3' || auto === 'quick5') && s.settings.name) open(buildRound(s, { voice: true, mini: auto === 'quick3' ? 3 : 5 }));
    if (auto === 'stories') setRoute('stories');
  }); }, []);
  const setState = (fn) => setStateRaw((s) => { const n = fn(s); ref.current = n; save(n); return n; });

  if (!state) return <div style="min-height:100vh;background:var(--wall)" />;

  if (!state.settings.name) {
    return <Welcome onDone={(name) => setState((s) => ({ ...s, settings: { ...s.settings, name } }))} />;
  }
  const learnUnit = (u) => {
    setState((s) => ({ ...s, focus: u }));
    const s2 = { ...ref.current, focus: u };
    open(buildRound(s2, { voice, extra: 10 }));
  };
  const check = (units, size) => open(buildCheck(ref.current, units, size));
  setLearned(L.code === 'ru' ? learnedLetters(state) : null);
  setHooks(state.hooks);
  setPinyin(L.code === 'zh' && state.settings.pinyin !== false ? content.pinyin || {} : null);
  if (abc !== null) {
    return <Alphabet key={abc} part={abc} onExit={() => setAbc(null)} onDone={(part, more) => {
      setState((s) => ({ ...s, alphabet: [...new Set([...(s.alphabet || []), ALPHABET[part].id])] }));
      if (more === 'letters' && part + 1 < ALPHABET.length) setAbc(part + 1);
      else { setAbc(null); if (more) open(buildRound(ref.current, { voice })); }
    }} />;
  }
  const alphabet = L.code === 'ru' && !state.alphabetSkipped ? { open: (p) => setAbc(p), skip: () => setState((s) => ({ ...s, alphabetSkipped: true })) } : null;
  if (session) {
    return <><Session key={round} state={state} setState={setState} session={session} pickStory={() => nextStory(ref.current)}
      onExit={() => { let ret = null; try { ret = sessionStorage.getItem('lagom-return'); sessionStorage.removeItem('lagom-return'); } catch (e) {} if (ret) { try { localStorage.setItem('lagom-view', 'shell'); sessionStorage.setItem('lagom-tab', ret); } catch (e) {} location.reload(); return; } const wasCheck = session.mode === 'check'; setSession(null); setRoute(wasCheck ? 'path' : 'today'); }}
      onNextRound={() => open(buildRound(ref.current, { voice }))}
      onPractice={() => open(buildPractice(ref.current, { voice }))}
      onLearnUnit={learnUnit} /><GlossLayer /></>;
  }
  if (talking) {
    const known = new Set(state.introduced);
    return (
      <div class="session">
        <header class="sbar"><button class="icon-btn" aria-label="Retour aux histoires" onClick={() => setTalking(null)}>{Icon.back}</button></header>
        <Dialogue key={talking.id} d={talking} known={known} onDone={() => { setState((s) => ({ ...s, dialoguesDone: [...new Set([...(s.dialoguesDone || []), talking.id])] })); setTalking(null); }} />
        <GlossLayer />
      </div>
    );
  }
  if (reading) {
    const known = new Set(state.introduced);
    return (
      <div class="session">
        <header class="sbar"><button class="icon-btn" aria-label="Retour aux histoires" onClick={() => setReading(null)}>{Icon.back}</button></header>
        <Story story={reading} known={known} doneLabel="Retour aux histoires" onDone={() => { setState((s) => ({ ...s, storiesRead: [...new Set([...s.storiesRead, reading.id])] })); setReading(null); }} />
        <GlossLayer />
      </div>
    );
  }
  return (
    <div class="shell">
      <Rail route={route} go={setRoute} />
      {route === 'today' && <Today state={state} setState={setState} go={setRoute} alphabet={alphabet} start={() => open(buildRound(state, { voice, short: isPhone() }))} startBusy={() => open(buildRound(state, { voice, busy: true }))} startExtra={() => open(buildRound(state, { voice, extra: 10 }))} practise={() => open(buildPractice(state, { voice }))} tough={() => open(buildTough(state))} tones={() => open(buildTones(state))} writing={() => open(buildWriting(state))} />}
      {route === 'lang' && <LanguagePicker current={L.code} progress={progressByLang(Object.values(LANGS))} onClose={() => setRoute('today')} />}
      {route === 'settings' && <Settings state={state} setState={setState} go={setRoute} />}
      {route === 'path' && <Path state={state} setState={setState} learnUnit={learnUnit} check={check} />}
      {route === 'stories' && <Stories state={state} read={setReading} talk={setTalking} />}
      {route === 'words' && <Words state={state} setState={setState} go={setRoute} practise={() => open(buildPractice(state, { voice }))} tough={() => open(buildTough(state))} />}
      <GlossLayer />
    </div>
  );
}

// Start-up: the shell (Maintenant, Journée, Apprendre, Corps, Moi) is home; a language screen opens only when asked
async function boot() {
  const root = document.getElementById('app');
  let code = savedLang();
  if (!code && hasSwedishProgress()) { code = 'sv'; saveLang('sv'); }
  let view = null; try { view = localStorage.getItem('lagom-view'); } catch (e) {}
  // lien de duel (A6) : #duel=<graine>-<module>-<score>, rien ne passe par un serveur
  const duel = parseDuel(location.hash);
  if (duel && KNOW_IDS.includes(duel.mod)) {
    try { sessionStorage.setItem('lagom-duel', JSON.stringify(duel)); sessionStorage.setItem('lagom-tab', 'learn'); sessionStorage.setItem('lagom-open-know', duel.mod); localStorage.setItem('lagom-view', 'shell'); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
    view = 'shell';
  }
  // lien d'ami (tâche 7) : #ami=<code> (pseudo + points + défi éventuel), rien ne passe par un serveur ; l'ajout au cercle se fait sur Maintenant
  const ami = parseAmi(location.hash);
  if (ami) {
    try { sessionStorage.setItem('lagom-ami', JSON.stringify(ami)); sessionStorage.setItem('lagom-tab', 'now'); localStorage.setItem('lagom-view', 'shell'); } catch (e) {}
    history.replaceState(null, '', location.pathname + location.search);
    view = 'shell';
  }
  // older installs opened a subject directly: bring them to the shell, on the right tab
  if (code && (code.startsWith('k:') || code.startsWith('t:'))) {
    try { if (code.startsWith('k:')) { sessionStorage.setItem('lagom-tab', 'learn'); sessionStorage.setItem('lagom-open-know', code.slice(2)); } else sessionStorage.setItem('lagom-tab', 'body'); localStorage.removeItem('lagom-lang'); localStorage.setItem('lagom-view', 'shell'); } catch (e) {}
    code = null; view = 'shell';
  }
  if (view !== 'lang' || !code || !LANGS[code]) {
    document.documentElement.lang = 'fr';
    render(<Shell />, root);
    return;
  }
  useLangMeta(code);
  document.documentElement.lang = 'en';
  await loadContent(code);
  render(<App />, root);
  // save this language's voice clips for offline use, once the app is on screen
  setTimeout(() => { if (navigator.onLine !== false) prefetchAudio(); }, 2500);
}
boot();

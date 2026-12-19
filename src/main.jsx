import { render } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';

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
import { buildRound, buildPractice, nextStory } from './engine.js';
import { load, save } from './store.js';
import { Rail, Today, Stories, Words, Welcome } from './screens.jsx';
import { Session, Story } from './session.jsx';
import { GlossLayer, Icon, useSwedishVoice, setVoiceName } from './ui.jsx';

function App() {
  const [state, setStateRaw] = useState(null);
  const [route, setRoute] = useState('today');
  const [session, setSession] = useState(null);
  const [reading, setReading] = useState(null);
  const ref = useRef(null);
  const voice = true; // the built-in voice is always there
  const [round, setRound] = useState(0);
  const open = (s) => { setSession(s); setRound((r) => r + 1); };

  useEffect(() => { load().then((s) => { ref.current = s; setVoiceName(s.settings.voice); setStateRaw(s); }); }, []);
  const setState = (fn) => setStateRaw((s) => { const n = fn(s); ref.current = n; save(n); return n; });

  if (!state) return <div style="min-height:100vh;background:var(--wall)" />;

  if (!state.settings.name) {
    return <Welcome onDone={(name) => setState((s) => ({ ...s, settings: { ...s.settings, name } }))} />;
  }
  if (session) {
    return <><Session key={round} state={state} setState={setState} session={session} pickStory={() => nextStory(ref.current)}
      onExit={() => { setSession(null); setRoute('today'); }}
      onNextRound={() => open(buildRound(ref.current, { voice }))}
      onPractice={() => open(buildPractice(ref.current, { voice }))} /><GlossLayer /></>;
  }
  if (reading) {
    const known = new Set(state.introduced);
    return (
      <div class="session">
        <header class="sbar"><button class="icon-btn" aria-label="Back to stories" onClick={() => setReading(null)}>{Icon.back}</button></header>
        <Story story={reading} known={known} doneLabel="Back to stories" onDone={() => { setState((s) => ({ ...s, storiesRead: [...new Set([...s.storiesRead, reading.id])] })); setReading(null); }} />
        <GlossLayer />
      </div>
    );
  }
  return (
    <div class="shell">
      <Rail route={route} go={setRoute} />
      {route === 'today' && <Today state={state} go={setRoute} start={() => open(buildRound(state, { voice }))} startExtra={() => open(buildRound(state, { voice, extra: 10 }))} practise={() => open(buildPractice(state, { voice }))} />}
      {route === 'stories' && <Stories state={state} read={setReading} />}
      {route === 'words' && <Words state={state} setState={setState} practise={() => open(buildPractice(state, { voice }))} />}
      <GlossLayer />
    </div>
  );
}

render(<App />, document.getElementById('app'));

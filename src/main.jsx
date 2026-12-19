import { render } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import './styles.css';
import { buildSession, nextStory, content } from './engine.js';
import { load, save } from './store.js';
import { Rail, Today, Stories, Words, Welcome } from './screens.jsx';
import { Session, Story } from './session.jsx';
import { GlossLayer, Icon } from './ui.jsx';

function App() {
  const [state, setStateRaw] = useState(null);
  const [route, setRoute] = useState('today');
  const [session, setSession] = useState(null);
  const [reading, setReading] = useState(null);
  const ref = useRef(null);

  useEffect(() => { load().then((s) => { ref.current = s; setStateRaw(s); }); }, []);
  const setState = (fn) => setStateRaw((s) => { const n = fn(s); ref.current = n; save(n); return n; });

  if (!state) return <div style="min-height:100vh;background:var(--wall)" />;

  if (!state.settings.name) {
    return <Welcome onDone={(name) => setState((s) => ({ ...s, settings: { ...s.settings, name } }))} />;
  }
  if (session) {
    return <><Session state={state} setState={setState} session={session} pickStory={() => nextStory(ref.current)} onExit={() => { setSession(null); setRoute('today'); }} /><GlossLayer /></>;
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
      {route === 'today' && <Today state={state} start={() => setSession(buildSession(state))} startExtra={() => setSession(buildSession(state, 4))} />}
      {route === 'stories' && <Stories state={state} read={setReading} />}
      {route === 'words' && <Words state={state} setState={setState} />}
      <GlossLayer />
    </div>
  );
}

render(<App />, document.getElementById('app'));

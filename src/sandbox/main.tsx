// The book sandbox page (npm run sandbox): a demo and scene builder on the real renderer. Left, the
// real film (Sandbox.tsx in @remotion/player) with the editing layer over it (stage.tsx): objects
// and the main object are moved, turned, resized and locked right on the scene. Run plays the
// switched-on parts in turn (the drawing, the pencil tricks, the page moves, a planned camera);
// Stop goes back to the still scene; Loop repeats. Clicking the scene never plays it. Right, every
// setting (panel.tsx). Save / Load keep scenes and sessions (scenes.tsx). Kept in localStorage.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {Player, type PlayerRef} from '@remotion/player';
import {renderStillOnWeb} from '@remotion/web-renderer';
import {Sandbox, SandboxTall} from '../book/Sandbox';
import {SANDBOX_DEFAULTS, sandboxSchema} from '../book/sandboxSchema';
import type {PropId} from '../book/props';
import {addObject, clone, entriesOf, infoOf, restackTo, toByHand, type P} from './model';
import {initialProps, load as loadSaved, save as persist, type Layout} from './state';
import {Panel, type Style} from './panel';
import {Stage} from './stage';
import {SaveLoad} from './scenes';
import {fromCode} from './code';
import {DEMOS_BY_SECTION} from './demoList';

const FPS = 30;
/** the transport's icons, drawn (a font's ▶ ■ ⟳ sit at different heights), centred with their label */
const Icon: React.FC<{name: 'play' | 'pause' | 'stop' | 'loop'}> = ({name}) => (
  <svg className="ico" viewBox="0 0 16 16" aria-hidden>
    {name === 'play' && <path d="M4.5 2.8v10.4l8.6-5.2z" fill="currentColor" />}
    {name === 'pause' && <><rect x="3.6" y="2.8" width="3" height="10.4" rx=".8" fill="currentColor" /><rect x="9.4" y="2.8" width="3" height="10.4" rx=".8" fill="currentColor" /></>}
    {name === 'stop' && <rect x="3.4" y="3.4" width="9.2" height="9.2" rx="1.4" fill="currentColor" />}
    {name === 'loop' && <><path d="M12.6 6.2A5 5 0 0 0 3.4 6.8M3.4 9.8a5 5 0 0 0 9.2.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12.9 2.9v3.6H9.3M3.1 13.1V9.5h3.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></>}
  </svg>
);
const copyText = async (s: string) => {
  try { await navigator.clipboard.writeText(s); return true; } catch {
    const t = document.createElement('textarea');
    t.value = s; document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
};
/** the new settings filled in by the schema (or the old ones, if the schema refuses the new ones) */
const checked = (next: P, prev: P): P => {
  const r = sandboxSchema.safeParse(next);
  if (!r.success) { console.warn('sandbox: settings refused', r.error.issues); return prev; }
  return r.data;
};
type Placed = Extract<P['desk']['objects'], {layout: 'by hand'}>['placed'][number];

/** keeps the page up when the film throws while rendering */
class Boundary extends React.Component<{children: React.ReactNode; resetKey: unknown}, {error: string | null}> {
  state = {error: null as string | null};
  static getDerivedStateFromError(e: Error) { return {error: e.message}; }
  componentDidUpdate(prev: {resetKey: unknown}) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({error: null}); }
  render() { return this.state.error ? <div className="player-error">The film failed: {this.state.error}</div> : this.props.children; }
}

const App: React.FC = () => {
  const saved = React.useMemo(loadSaved, []);
  const [p, setP] = React.useState<P>(initialProps);
  const [layout, setLayout] = React.useState<Layout>(saved.layout === 'tall' ? 'tall' : 'wide');
  const [style, setStyle] = React.useState<Style>((['dropdown', 'tiles', 'stepper'] as const).find((s) => s === saved.style) ?? 'dropdown');
  const [sceneLocked, setSceneLocked] = React.useState(!!saved.sceneLocked);
  const [selected, setSelected] = React.useState<number | 'main' | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const [loop, setLoop] = React.useState(false);
  const [frame, setFrame] = React.useState(0);
  const [toast, setToast] = React.useState('');
  const [dirty, setDirty] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const [shown, setShown] = React.useState<{label: string; error?: string} | null>(null);
  const [demoOn, setDemoOn] = React.useState<string | null>(null);
  const [reveal, setReveal] = React.useState(0);
  const pendingRun = React.useRef(false);
  const memory = React.useRef<Record<string, unknown>>({});
  const player = React.useRef<PlayerRef>(null);
  const info = React.useMemo(() => infoOf(p), [p]);
  const entries = React.useMemo(() => entriesOf(p, info), [p, info]);
  const total = Math.max(2, info.total);
  const say = (s: string) => { setToast(s); window.setTimeout(() => setToast(''), 2200); };

  React.useEffect(() => { persist({p, layout, style, sceneLocked}); }, [p, layout, style, sceneLocked]);

  /* ---- changing the settings ---- */
  const set = React.useCallback((f: (d: P) => void) => {
    setP((prev) => { const d = clone(prev); f(d); const next = checked(d, prev); return JSON.stringify(next) === JSON.stringify(prev) ? prev : next; });
    setDirty(true);
  }, []);
  /** one object changed: the desk goes "by hand" first (starting from exactly what lies there) */
  const editEntry = React.useCallback((i: number, f: (e: Placed) => void) => {
    setP((prev) => {
      const q = prev.desk.objects.layout === 'by hand' && !prev.desk.objects.named.length ? clone(prev) : toByHand(prev, infoOf(prev));
      const o = q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>;
      if (!o.placed[i]) return prev;
      f(o.placed[i]);
      return checked(q, prev);
    });
    setDirty(true);
  }, []);
  const removeEntry = (i: number) => {
    setP((prev) => {
      const q = prev.desk.objects.layout === 'by hand' && !prev.desk.objects.named.length ? clone(prev) : toByHand(prev, infoOf(prev));
      (q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>).placed.splice(i, 1);
      return checked(q, prev);
    });
    setSelected(null); setDirty(true);
  };
  /** one step up or down the drawing order (later lies on top) */
  const restack = (i: number, dir: 1 | -1) => {
    const to = restackTo(entries, i, dir);
    if (to < 0) { say(dir > 0 ? 'Already on top' : 'Already at the bottom'); return; }
    setP((prev) => {
      const q = prev.desk.objects.layout === 'by hand' && !prev.desk.objects.named.length ? clone(prev) : toByHand(prev, infoOf(prev));
      const list = (q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>).placed;
      const [it] = list.splice(i, 1);
      list.splice(to, 0, it);
      return checked(q, prev);
    });
    setSelected(to); setDirty(true);
  };
  const addEntry = (id: PropId) => {
    setP((prev) => checked(addObject(prev, infoOf(prev), id), prev));
    setDirty(true); say(`Added: ${id.replace(/-/g, ' ')}`);
  };
  const cleanTable = () => {
    setP((prev) => {
      const q = toByHand(prev, infoOf(prev));
      (q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>).placed.forEach((x) => { x.hidden = true; });
      return checked(q, prev);
    });
    setSelected(null); setDirty(true); say('Clean table: everything hidden (switch any back on)');
  };
  const deskOwn = () => { set((d) => { d.desk.objects = {layout: "desk's own"}; }); setSelected(null); };
  const setMain = (f: (m: P['mainPlace']) => void) => set((d) => f(d.mainPlace));
  const loadP = (q: P, o: {layout?: Layout; sceneLocked?: boolean; label?: string} = {}) => {
    stop(); setP(q); if (o.layout) setLayout(o.layout); if (o.sceneLocked !== undefined) setSceneLocked(o.sceneLocked);
    setSelected(null); setDirty(false);
    if (o.label) document.title = `Book sandbox · ${o.label}`;
  };

  /* ---- a section's demo: its settings put in, then played from the start once the film is rebuilt ---- */
  const playDemo = (apply: (d: P) => void, label: string) => {
    stop(); setSelected(null);
    set((d) => apply(d));
    setDemoOn(label); pendingRun.current = true;
    say(`Demo: ${label}`);
  };

  /* ---- Run, Stop, Loop ---- */
  const run = () => { setSelected(null); const pl = player.current; if (!pl) return; pl.pause(); pl.seekTo(0); setFrame(0); window.setTimeout(() => player.current?.play(), 30); };
  const stop = () => { const pl = player.current; pl?.pause(); pl?.seekTo(0); setFrame(0); setPlaying(false); };
  React.useEffect(() => {
    const pl = player.current;
    if (!pl) return;
    const onFrame = (e: {detail: {frame: number}}) => setFrame(e.detail.frame);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    // played to the end without Loop: back to the still scene
    const onEnd = () => { setPlaying(false); pl.seekTo(0); setFrame(0); };
    pl.addEventListener('frameupdate', onFrame);
    pl.addEventListener('play', onPlay);
    pl.addEventListener('pause', onPause);
    pl.addEventListener('ended', onEnd);
    return () => { pl.removeEventListener('frameupdate', onFrame); pl.removeEventListener('play', onPlay); pl.removeEventListener('pause', onPause); pl.removeEventListener('ended', onEnd); };
  }, [layout]);
  // a change while stopped shows the still scene; while running, the film plays on from where it is
  React.useEffect(() => {
    if (!playing) { player.current?.seekTo(0); setFrame(0); } else if (frame > total - 1) player.current?.seekTo(0);
    if (pendingRun.current) { pendingRun.current = false; window.setTimeout(run, 60); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info]);

  // what Run plays, in order, and what is playing now
  const steps = [
    'Drawing',
    ...(['eraser', 'highlighter', 'wash', 'scribble'] as const).some((k) => p.pencilTricks[k].on) ? ['Pencil tricks'] : [],
    ...(p.pageMoves.moves.length ? [`Page moves (${p.pageMoves.moves.length})`] : []),
    ...(p.camera.mode === 'planned' ? ['Camera'] : []),
  ];
  const now = info.markers.filter((m) => m.group !== 'camera' && m.group !== 'ambient' && frame >= m.start && frame <= m.end).map((m) => m.label).pop();

  /* ---- a scene opened by URL: #scene=<name> (scenes/<name>.json) or #code=ps1:... ---- */
  React.useEffect(() => {
    const open = async () => {
      const h = decodeURIComponent(location.hash.slice(1));
      const m = /^(scene|code)=(.+)$/.exec(h);
      if (!m) return;
      if (m[1] === 'scene') {
        try {
          const r = await fetch(`/api/scenes/${encodeURIComponent(m[2])}`);
          const v = await r.json();
          const parsed = r.ok ? sandboxSchema.safeParse(v.settings) : null;
          if (!parsed?.success) { setShown({label: m[2], error: r.ok ? 'its settings do not fit the sandbox' : 'no such scene in scenes/'}); return; }
          loadP(parsed.data, {layout: v.layout === 'tall' ? 'tall' : 'wide', label: m[2]});
          setShown({label: `${m[2]}${v.proposedBy === 'agent' ? ' (proposed)' : ''}`});
        } catch { setShown({label: m[2], error: 'the dev server does not answer'}); }
      } else {
        const r = fromCode(m[2]);
        if ('error' in r) { setShown({label: 'from a code', error: r.error}); return; }
        loadP(r.p, {label: 'from a code'}); setShown({label: 'from a code'});
      }
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- More: report, frame, settings, reset ---- */
  const saveFrame = async () => {
    say('Rendering the frame…');
    try {
      const tall = layout === 'tall';
      const res = await renderStillOnWeb({
        composition: {id: tall ? 'SandboxTall' : 'Sandbox', component: tall ? SandboxTall : Sandbox, width: tall ? 1080 : 1920, height: tall ? 1920 : 1080, fps: FPS, durationInFrames: total} as never,
        frame, inputProps: p as never, licenseKey: 'free-license', logLevel: 'error',
      } as never);
      const url = await res.url({format: 'png'});
      const a = document.createElement('a');
      a.href = url; a.download = `sandbox-${tall ? '9x16' : '16x9'}-frame-${frame}.png`; a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      say('Frame saved');
    } catch (e) { say(`Could not save the frame: ${(e as Error).message}`); }
  };
  const report = () => JSON.stringify({layout: layout === 'tall' ? '9:16' : '16:9', frame, ofFrames: total,
    happeningAtThisFrame: info.markers.filter((m) => frame >= m.start && frame <= m.end).map((m) => m.label), settings: p}, null, 2);

  // hooks for headless checks
  React.useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__state = () => ({p, frame, total, layout, playing, selected, sceneLocked, entries});
    w.__setProps = (q: unknown) => setP(checked(q as P, p));
    w.__run = run; w.__stop = stop;
  });

  const tall = layout === 'tall';
  const panelProps = {p, set, style, setStyle, entries, selected, select: setSelected, editEntry, removeEntry, addEntry, restack, cleanTable, deskOwn, sceneLocked, memory,
    demos: DEMOS_BY_SECTION, playDemo, reveal, demoOn: demoOn && Object.values(DEMOS_BY_SECTION).flat().find((d) => d?.label === demoOn)?.id};
  return (
    <div className="app">
      <header className="top">
        <h1>Book sandbox</h1>
        <div className="transport">
          {/* Run from the start; while playing, Pause; once paused, Resume from the same frame */}
          {playing ? <button className="btn primary ib" onClick={() => player.current?.pause()}><Icon name="pause" />Pause</button>
            : frame > 0 ? <button className="btn primary ib" onClick={() => player.current?.play()}><Icon name="play" />Resume</button>
            : <button className="btn primary ib" onClick={run}><Icon name="play" />Run</button>}
          <button className="btn ib" onClick={stop} disabled={!playing && frame === 0}><Icon name="stop" />Stop</button>
          <button className={`btn toggle ib ${loop ? 'on' : ''}`} onClick={() => setLoop(!loop)} title="Repeat until stopped"><Icon name="loop" />Loop</button>
          <span className="now">{playing ? <>Playing <b>{now ?? 'the scene'}</b></> : frame > 0 ? <>Paused at <b>{now ?? `frame ${frame}`}</b> · Stop goes back to the start</> : <>Still · Run plays: {steps.join(' → ')}</>}</span>
        </div>
        <span className="spacer" />
        <div className="seg layout-seg" role="radiogroup" aria-label="Picture">
          <button className={!tall ? 'on' : ''} role="radio" aria-checked={!tall} onClick={() => setLayout('wide')}>16:9</button>
          <button className={tall ? 'on' : ''} role="radio" aria-checked={tall} onClick={() => { setLayout('tall'); setSelected(null); }}>9:16</button>
        </div>
        <button className={`btn toggle ${sceneLocked ? 'on' : ''}`} onClick={() => { setSceneLocked(!sceneLocked); setSelected(null); }} title="Nothing on the scene can be moved, turned or resized">{sceneLocked ? '🔒 Scene locked' : '🔓 Lock scene'}</button>
        <SaveLoad p={p} layout={layout} sceneLocked={sceneLocked} dirty={dirty} load={loadP} say={say} copy={copyText} />
        <span className="more">
          <button className="btn" onClick={() => setMore(!more)} aria-expanded={more}>More ▾</button>
          {more && <div className="menu" onClick={() => setMore(false)}>
            <button onClick={async () => say((await copyText(report())) ? 'Report copied: settings, frame and layout' : 'Could not copy')}>Copy report</button>
            <button onClick={async () => say((await copyText(JSON.stringify(p, null, 2))) ? 'Settings copied' : 'Could not copy')}>Copy settings</button>
            <button onClick={saveFrame}>Save frame as PNG</button>
            <button className="danger" onClick={() => { loadP(clone(SANDBOX_DEFAULTS)); say('Everything back to the defaults'); }}>Reset all</button>
          </div>}
        </span>
      </header>
      {shown && (
        <div className={`scene-banner ${shown.error ? 'bad' : ''}`}>
          {shown.error ? <span>Could not open scene <b>{shown.label}</b>: {shown.error}.</span> : <span>Showing scene: <b>{shown.label}</b></span>}
          <button className="btn" onClick={() => { history.replaceState(null, '', location.pathname); setShown(null); }}>OK</button>
        </div>
      )}
      {info.error && <div className="error">The renderer refused these settings: {info.error}. Showing the defaults.</div>}
      <main className="cols">
        <section className="left">
          <div className={`stage-wrap ${tall ? 'tall' : 'wide'}`}>
            <div className={`stage-clip ${sceneLocked ? 'locked' : ''}`} style={{aspectRatio: tall ? '9 / 16' : '16 / 9'}}>
              <Boundary resetKey={p}><Player key={layout} ref={player} component={tall ? SandboxTall : Sandbox} inputProps={p} durationInFrames={total} fps={FPS}
                compositionWidth={tall ? 1080 : 1920} compositionHeight={tall ? 1920 : 1080} style={{width: '100%', height: '100%'}}
                loop={loop} clickToPlay={false} doubleClickToFullscreen={false} controls={false} spaceKeyToPlayOrPause={false} acknowledgeRemotionLicense
                errorFallback={({error}) => <div className="player-error">The film failed at this frame: {error.message}</div>} /></Boundary>
              {!tall && <Stage info={info} p={p} entries={entries} selected={selected} select={setSelected} editEntry={editEntry} removeEntry={removeEntry} restack={restack} setMain={setMain} showSettings={() => setReveal((n) => n + 1)} set={set}
                sceneLocked={sceneLocked} enabled={!playing && frame === 0} />}
            </div>
          </div>
          <p className="muted hint">{tall ? 'The 9:16 picture is for watching; switch to 16:9 to arrange the scene.'
            : playing || frame > 0 ? 'Stop to arrange the scene.' : 'Drag to move (the main object too) · drag just outside a corner to turn (Shift: 15° steps) · corner squares resize · ▼ ▲ in the middle send back / bring forward, 🔒 locks · arrows nudge · +/− size · [ ] back / forward · L lock · Delete removes · Esc lets go'}</p>
        </section>
        <Panel {...panelProps} />
      </main>
      {toast && <div className="toast show" role="status">{toast}</div>}
    </div>
  );
};

// reload when the bundle is rebuilt (npm run sandbox watches src/)
try { new EventSource('/events').onmessage = () => location.reload(); } catch { /* no server events */ }
createRoot(document.getElementById('root')!).render(<App />);

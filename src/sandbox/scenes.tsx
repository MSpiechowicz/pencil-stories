// Save and Load. Save: to scenes/<name>.json through the dev server (a configured look a film can
// use: "scene: <name>"), as a session file on this computer (every setting, the picture's layout
// and the scene lock, to load again later), or as a one-line scene code. Load: the scenes in
// scenes/ (the ready-made ones first), a session or scene file from this computer, or a pasted code.
// A scene file is {name, savedAt, layout, atmosphere, preset?, proposedBy?, description?, settings};
// a session file is {kind: 'pencil-sandbox-session', version: 1, savedAt, layout, sceneLocked, settings}.
import React from 'react';
import {sandboxSchema} from '../book/sandboxSchema';
import type {P} from './model';
import {fromCode, sceneCode, settingsFrom} from './code';
import type {Layout} from './state';

type Listed = {name: string; savedAt: string | null; layout: Layout | null; atmosphere?: boolean; proposedBy?: string; preset?: boolean; description?: string; broken?: boolean};
const api = async (path: string, init?: RequestInit) => {
  const r = await fetch(`/api/scenes${path}`, init);
  const v = await r.json().catch(() => ({}));
  return {status: r.status, v};
};
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const tidy = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export type Session = {kind: 'pencil-sandbox-session'; version: 1; savedAt: string; layout: Layout; sceneLocked: boolean; settings: P};

type Props = {
  p: P; layout: Layout; sceneLocked: boolean; dirty: boolean;
  load: (p: P, o?: {layout?: Layout; sceneLocked?: boolean; label?: string}) => void;
  say: (s: string) => void; copy: (s: string) => Promise<boolean>;
};

export const SaveLoad: React.FC<Props> = ({p, layout, sceneLocked, dirty, load, say, copy}) => {
  const [open, setOpen] = React.useState<null | 'save' | 'load'>(null);
  const [name, setName] = React.useState('');
  const [atmo, setAtmo] = React.useState(false);
  const [msg, setMsg] = React.useState<{text: string; tone: 'ok' | 'err'} | null>(null);
  const [confirm, setConfirm] = React.useState<string | null>(null);
  const [list, setList] = React.useState<Listed[] | null>(null);
  const [code, setCode] = React.useState('');
  const file = React.useRef<HTMLInputElement>(null);
  const close = () => { setOpen(null); setMsg(null); setConfirm(null); setCode(''); };
  const refresh = async () => { try { const r = await api(''); setList(r.status === 200 ? r.v : []); } catch { setList([]); setMsg({text: 'The dev server does not answer.', tone: 'err'}); } };
  React.useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  /* ---- save ---- */
  const saveScene = async (overwrite = false) => {
    const n = tidy(name);
    if (!NAME.test(n)) { setMsg({text: 'Give it a short name: letters, numbers and dashes.', tone: 'err'}); return; }
    try {
      const r = await api(`/${n}${overwrite ? '?overwrite=1' : ''}`, {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({layout, atmosphere: atmo, settings: p})});
      if (r.status === 200 && r.v.exists) { setConfirm(n); setMsg({text: `A scene called "${n}" exists. Replace it?`, tone: 'err'}); return; }
      if (r.status !== 200) { setMsg({text: r.v.error ?? 'Could not save.', tone: 'err'}); return; }
      setConfirm(null); setName(n);
      say(`Saved as scenes/${n}.json`);
      setMsg({text: `Saved as scenes/${n}.json. A film can use it: scene: ${n}`, tone: 'ok'});
    } catch { setMsg({text: 'The dev server does not answer.', tone: 'err'}); }
  };
  const saveFile = () => {
    const n = tidy(name) || 'sandbox-session';
    const s: Session = {kind: 'pencil-sandbox-session', version: 1, savedAt: new Date().toISOString(), layout, sceneLocked, settings: p};
    const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2) + '\n'], {type: 'application/json'}));
    const a = document.createElement('a');
    a.href = url; a.download = `${n}.json`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    say(`Session saved as ${n}.json`);
  };

  /* ---- load ---- */
  const loadScene = async (n: string) => {
    const r = await api(`/${n}`);
    const parsed = r.status === 200 ? sandboxSchema.safeParse(r.v.settings) : null;
    if (!parsed?.success) { setMsg({text: `Scene "${n}" could not be read.`, tone: 'err'}); return; }
    load(parsed.data, {layout: r.v.layout === 'tall' ? 'tall' : 'wide', label: n});
    say(`Loaded ${n}`);
    close();
  };
  const del = async (n: string) => {
    if (confirm !== `del:${n}`) { setConfirm(`del:${n}`); return; }
    await api(`/${n}`, {method: 'DELETE'});
    setConfirm(null); say(`Scene "${n}" deleted`); refresh();
  };
  const loadFile = async (f: File) => {
    try {
      const text = await f.text();
      const v = JSON.parse(text);
      if (v && v.kind === 'pencil-sandbox-session') {
        const r = sandboxSchema.safeParse(v.settings);
        if (!r.success) { setMsg({text: `${f.name}: its settings do not fit the sandbox.`, tone: 'err'}); return; }
        load(r.data, {layout: v.layout === 'tall' ? 'tall' : 'wide', sceneLocked: !!v.sceneLocked, label: f.name.replace(/\.json$/, '')});
      } else {
        const r = settingsFrom(text);
        if ('error' in r) { setMsg({text: `${f.name}: ${r.error}`, tone: 'err'}); return; }
        load(r.p, {layout: r.layout, label: f.name.replace(/\.json$/, '')});
      }
      say(`Loaded ${f.name}`);
      close();
    } catch { setMsg({text: `${f.name} is not a sandbox file.`, tone: 'err'}); }
  };
  const presets = (list ?? []).filter((s) => s.preset), mine = (list ?? []).filter((s) => !s.preset);
  const row = (s: Listed) => (
    <div className="scenerow" key={s.name}>
      <button className="scene-open" disabled={s.broken} onClick={() => loadScene(s.name)}>
        <span className="sn">{s.name}</span>
        <span className="sd">{s.proposedBy === 'agent' ? 'proposed · ' : ''}{s.layout === 'tall' ? '9:16' : '16:9'}{s.atmosphere ? ' · with atmosphere' : ''}{s.savedAt && !s.preset ? ` · ${new Date(s.savedAt).toLocaleString()}` : ''}{s.broken ? ' · damaged' : ''}</span>
        {s.description && <span className="muted">{s.description}</span>}
      </button>
      {!s.preset && <button className="btn sm danger" onClick={() => del(s.name)}>{confirm === `del:${s.name}` ? 'Really delete?' : 'Delete'}</button>}
    </div>
  );

  return <>
    <button className="btn" onClick={() => { setOpen('load'); setMsg(null); refresh(); }}>📂 Load</button>
    <button className="btn" onClick={() => { setOpen('save'); setMsg(null); }}>💾 Save</button>
    {open && <div className="savebox show" onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className={`savecard ${open === 'load' ? 'opencard' : ''}`} role="dialog" aria-label={open === 'save' ? 'Save' : 'Load'}>
        {open === 'save' && <>
          <b>Save</b>
          <p className="muted">Give it a name. <b>Save</b> keeps it in <code>scenes/</code>, for a film to use (the desk, its objects, the main object, cover and paper; moves, camera and effects are chosen per film). <b>Save as file…</b> keeps the whole session on this computer, to load again.</p>
          <input className="name" autoFocus placeholder="e.g. kitchen-night" value={name} spellCheck={false}
            onChange={(e) => { setName(e.target.value); setConfirm(null); setMsg(null); }} onKeyDown={(e) => { if (e.key === 'Enter') saveScene(); }} aria-label="Name" />
          {name && tidy(name) !== name && <p className="muted">Saved as <b>{tidy(name) || '…'}</b></p>}
          <label className="chk"><input type="checkbox" checked={atmo} onChange={(e) => setAtmo(e.target.checked)} /> Also fix the atmosphere (light, window, rain, storm, steam, tea light) for films</label>
          <div className="row-end">
            <button className="btn" onClick={async () => setMsg({text: (await copy(sceneCode(p, atmo))) ? 'Scene code copied.' : 'Could not copy.', tone: 'ok'})}>Copy scene code</button>
            <span style={{flex: 1}} />
            <button className="btn" onClick={saveFile}>Save as file…</button>
            {confirm && !confirm.startsWith('del:') ? <button className="btn danger" onClick={() => saveScene(true)}>Replace it</button> : <button className="btn primary" onClick={() => saveScene()}>Save</button>}
          </div>
        </>}
        {open === 'load' && <>
          <b>Load</b>
          {list === null ? <p className="muted">Loading…</p> : <div className="scenelist">
            {presets.length > 0 && <div className="ogroup">Ready-made</div>}
            {presets.map(row)}
            <div className="ogroup">Saved</div>
            {mine.length ? mine.map(row) : <p className="muted">None yet. Save keeps the current scene.</p>}
          </div>}
          {dirty && <p className="warn">You have changes that aren't saved. Loading replaces them.</p>}
          <div className="pop-row">
            <input className="name code" placeholder="Paste a ps1:… scene code" value={code} onChange={(e) => { setCode(e.target.value); setMsg(null); }} aria-label="Scene code" />
            <button className="btn" disabled={!code.trim()} onClick={() => { const r = fromCode(code); if ('error' in r) setMsg({text: r.error, tone: 'err'}); else { load(r.p, {label: 'from a code'}); say('Scene code loaded'); close(); } }}>Load code</button>
          </div>
          <div className="row-end">
            <button className="btn" onClick={() => file.current?.click()}>From a file…</button>
            <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) loadFile(f); }} />
            <span style={{flex: 1}} /><button className="btn" onClick={close}>Close</button>
          </div>
        </>}
        {msg && <p className={`pop-msg ${msg.tone}`}>{msg.text}</p>}
        {open === 'save' && <div className="row-end"><button className="btn" onClick={close}>Close</button></div>}
      </div>
    </div>}
  </>;
};

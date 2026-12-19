// The settings panel: every setting of the sandbox schema (sandboxSchema.ts), read from the schema
// itself (zod's JSON Schema), so nothing the sandbox can do is ever left out of it. Sections in a
// column, each with its on/off switch where the setting has one and a one-line summary; long
// sections split into named groups; a search box; choices shown as dropdowns, tiles or a stepper.
// The desk's objects are edited here and on the scene (stage.tsx). The approved mockup A.
import React from 'react';
import {z} from 'zod';
import {sandboxSchema} from '../book/sandboxSchema';
import {planksOf, DESK_DEFS, type DeskName} from '../book/desk';
import {DESK_TOPS} from '../book/deskTops';
import {PROP_LIBRARY, type PropId} from '../book/props';
import {clone, labelOf, type Entry, type P} from './model';
import {LINKS} from './links';
import {Picker} from './picker';

/* ---------------- the schema, as JSON Schema ---------------- */

type JS = {type?: string; enum?: string[]; const?: unknown; default?: unknown; description?: string; minimum?: number; maximum?: number; multipleOf?: number;
  properties?: Record<string, JS>; items?: JS; oneOf?: JS[]; anyOf?: JS[]; $ref?: string};
const ROOT = z.toJSONSchema(sandboxSchema, {io: 'input', unrepresentable: 'any'}) as JS & {$defs?: Record<string, JS>};
const deref = (n?: JS): JS => {
  if (!n) return {};
  if (n.$ref) return ROOT.$defs?.[n.$ref.split('/').pop()!] ?? {};
  // an optional field may come as anyOf [it, null]
  if (n.anyOf && !n.oneOf) { const real = n.anyOf.find((x) => x.type !== 'null'); if (real) return {...deref(real), description: n.description ?? real.description, default: n.default ?? real.default}; }
  return n;
};
const discOf = (n: JS) => { const o = deref(n.oneOf?.[0]).properties ?? {}; return Object.keys(o).find((k) => 'const' in o[k]); };
const isUnion = (n: JS) => !!n.oneOf && !!discOf(n);
const constsOf = (n: JS, d: string) => n.oneOf!.map((o) => String(deref(o).properties![d].const));
const variantOf = (n: JS, d: string, v: unknown) => deref(n.oneOf!.find((o) => deref(o).properties![d].const === v) ?? n.oneOf![0]);
/** the settings a node starts with: its default, or built from its parts */
export const defaultsOf = (n0: JS): unknown => {
  const n = deref(n0);
  if (n.default !== undefined) return clone(n.default);
  if (isUnion(n)) return defaultsOf(n.oneOf![0]);
  if ('const' in n) return n.const;
  if (n.type === 'object') { const o: Record<string, unknown> = {}; for (const [k, c] of Object.entries(n.properties ?? {})) { const d = defaultsOf(c); if (d !== undefined) o[k] = d; } return o; }
  if (n.type === 'array') return [];
  if (n.enum) return n.enum[0];
  return undefined;
};
const countFields = (): number => {
  let c = 0;
  const w = (n?: JS) => { const d = deref(n); if (['number', 'integer', 'boolean', 'string'].includes(d.type ?? '') || d.enum) c++;
    Object.values(d.properties ?? {}).forEach(w); d.oneOf?.forEach(w); if (d.items) w(d.items); };
  w(ROOT);
  return c;
};
const FIELD_COUNT = countFields();

/* ---------------- values by path ---------------- */

type Path = (string | number)[];
const get = (o: unknown, path: Path) => path.reduce<unknown>((v, k) => (v == null ? v : (v as Record<string | number, unknown>)[k]), o);
const setIn = (o: unknown, path: Path, v: unknown) => {
  let t = o as Record<string | number, unknown>;
  for (const k of path.slice(0, -1)) { if (t[k] == null) t[k] = {}; t = t[k] as Record<string | number, unknown>; }
  t[path[path.length - 1]] = v;
};
const words = (k: string | number) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()).replace(/\bX\b/, 'x').replace(/\bY\b/, 'y');

/* ---------------- the sections and their groups ---------------- */

type SecId = keyof P;
export const SECTIONS: {id: SecId; label: string; icon: string; always?: boolean; plays?: boolean}[] = [
  {id: 'mainObject', label: 'Main object', icon: '📓', always: true},
  {id: 'drawing', label: 'Drawing', icon: '✏️', always: true, plays: true},
  {id: 'pencilTricks', label: 'Pencil tricks', icon: '🖍️', plays: true},
  {id: 'pageMoves', label: 'Page moves', icon: '📖', plays: true},
  {id: 'camera', label: 'Camera', icon: '🎥', always: true, plays: true},
  {id: 'light', label: 'Light', icon: '💡'},
  {id: 'desk', label: 'Desk', icon: '🪵', always: true},
  {id: 'ambient', label: 'Ambient', icon: '🌧️'},
];
/** long sections in named groups (a key not listed lands in "Other", so nothing is lost); a group
 *  named after its section is drawn without a card, first */
const GROUPS: Partial<Record<SecId, [string, string[]][]>> = {
  drawing: [['Character', ['character', 'expression', 'pose', 'child', 'size', 'mirror', 'headOnly', 'inkColour', 'lineWeight', 'drawingSpeed']], ['Hand', ['shakiness', 'shakinessAtEnd']], ['Speech', ['speech']], ['Objects', ['objects']],
    ['Look & clothes', ['hair', 'glasses', 'tie', 'tieColour', 'coat', 'skirt', 'staffBadge']],
    ['Placement', ['characterPage', 'characterX', 'characterY', 'rightPageFirst']],
    ['Handwriting', ['handwriting', 'handwritingSize', 'handwritingColour', 'handwritingWeight', 'handwritingTilt', 'handwritingX', 'handwritingY', 'handwritingCentred', 'moreLines']],
    ['Companions', ['companions']],
    ['Tool', ['tool', 'toolSize']], ['Paint', ['paint', 'paintLine', 'brushWidth', 'brushTaper', 'brushPressure', 'bristles', 'dryBrush', 'paintOpacity', 'paintEdge', 'impasto', 'paintFills', 'paintSeed']]],
  pageMoves: [['Moves', ['moves']], ['Timing', ['firstPage', 'holdAfterDrawing', 'pauseBeforeDrawing', 'endFrames']], ['End card', ['endCard']]],
  pencilTricks: [['Tricks', ['eraser', 'highlighter', 'wash', 'scribble']], ['Where', ['onPage']]],
  ambient: [['Effects', ['steam', 'shavings', 'window', 'storm', 'teaLight', 'moth']], ['Changes during the film', ['change', 'moreChanges']]],
  desk: [['Desk', ['desk']], ['Top surface', ['top']], ['9:16 picture', ['tallObjects']], ['Sketches', ['sketchSmudges', 'sketchCreased']], ['Spills', ['coffeeSpill', 'waxSpill', 'waxSeed']],
    ['Desk things', ['glassesFrame', 'glassesPose', 'envelopeStamp', 'envelopeAddress', 'envelopeSeal', 'keysCount', 'keysFob', 'plantKind', 'plantPot', 'moneyCoins', 'moneyNote', 'moneyCurrency',
      'postcardSide', 'postcardPicture', 'calculatorReceipt', 'calculatorDisplay', 'exerciseCover', 'exerciseOpen', 'exercisePaper', 'exerciseGrade', 'exerciseScale', 'matchboxBox', 'matchboxBurnt', 'hourglassSand', 'hourglassAmount']],
    ['Baby', ['ultrasoundFrames', 'ultrasoundCurl', 'testLines', 'sockKind', 'sockColour', 'pacifierColour', 'rattleKind', 'bottleMilk', 'bandColour', 'onesieColour', 'onesiePrint', 'hatColour', 'toyKind']]],
};
/** each section's own line icon (24 units, drawn in the text colour): one clear shape per section */
const SEC_ICON: Partial<Record<SecId, string>> = {
  // an open book
  mainObject: 'M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5M12 6.5C14 5 17 4.6 20.5 5v13c-3.5-.4-6.5 0-8.5 1.5M12 6.5v13',
  // a stick figure
  drawing: 'M12 7.5a2.6 2.6 0 1 0 0-.01M12 10.2v5.3M12 12l-3.6 2.4M12 12l3.6 2.4M12 15.5l-2.8 4.5M12 15.5l2.8 4.5',
  // a magic wand with sparkles
  pencilTricks: 'M4.5 19.5l10-10M13 8l3 3M17.5 3.5v3M16 5h3M20 9.5v2M19 10.5h2M10 3.5v2M9 4.5h2',
  // a page with its corner turning over
  pageMoves: 'M6 3.5h8.5l3.5 3.5v13.5H6zM14.5 3.5V7H18M9 11h6M9 14h6M9 17h3.5',
  // a video camera
  camera: 'M3.5 7.5h11v9h-11zM14.5 10.5l5-2.8v8.6l-5-2.8',
  // a lamp
  light: 'M9 4h6l2.5 6.5h-11zM12 10.5V18M8.5 20h7M12 14.5',
  // a table
  desk: 'M3 8.5h18M4.5 8.5v11M19.5 8.5v11M4.5 13h15',
  // a rain cloud
  ambient: 'M7 14.5a3.5 3.5 0 0 1 .5-7 4.6 4.6 0 0 1 8.8 1.4A3 3 0 0 1 17 14.5zM8.5 17.5l-1 2M12 17.5l-1 2M15.5 17.5l-1 2',
};
const SecIcon: React.FC<{id: SecId}> = ({id}) => (
  <svg className="secico" viewBox="0 0 24 24" aria-hidden><path d={SEC_ICON[id]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const TRICKS = ['eraser', 'highlighter', 'wash', 'scribble'] as const;
const AMB = ['steam', 'shavings', 'window', 'storm', 'teaLight', 'moth'] as const;

/* ---------------- pictures and swatches for tiles ---------------- */

const KIND_PIC: Record<string, string> = {notebook: 'notebook', 'loose sheets': 'loose-sheets', 'one-page pad': 'one-page-pad', 'two-page sketchbook': 'two-page-sketchbook', 'art book': 'art-book', canvas: 'canvas'};
const SW: Record<string, string> = {ink: '#3a3f47', red: '#c0392b', brown: '#6b4630', teal: '#2f6c70', navy: '#2a3646', lilac: '#8a66a8', oxblood: '#7c2b28', forest: '#2f553a', black: '#26221f',
  kraft: '#8a6a45', green: '#3f5a45', grey: '#6d6f72', mustard: '#c9a24a', day: '#fff6dc', lamp: '#ffb25c', night: '#24325e', low: '#c98a4a', dawn: '#ffb6a0'};
/** the picture or swatch a choice's tile or stepper shows (null: none) */
const pic = (path: Path, v: string, p: P): React.ReactNode => {
  const key = path.join('.');
  if (key === 'mainObject.kind' && KIND_PIC[v]) return <img src={`/sandbox-thumbs/${KIND_PIC[v]}.png`} alt="" />;
  if (key === 'desk.desk') return <svg viewBox="-1297 -70 700 394" dangerouslySetInnerHTML={{__html: planksOf(v as DeskName)}} />;
  if (key === 'desk.top.texture' && DESK_TOPS[v]) return <svg viewBox="-1297 -70 700 394" dangerouslySetInnerHTML={{__html: DESK_TOPS[v].defs(DESK_TOPS[v].defaultPalette) + DESK_TOPS[v].svg(DESK_TOPS[v].defaultPalette)}} />;
  if (key === 'desk.top.colour') {
    const t = DESK_TOPS[(p.desk.top as {texture: string}).texture];
    if (t) return <svg viewBox="-1297 -70 700 394" dangerouslySetInnerHTML={{__html: t.defs(v) + t.svg(v)}} />;
  }
  if (SW[v] && /colou?r|ink|mood|cover/i.test(key)) return <i className="swatch" style={{background: SW[v]}} />;
  return null;
};

/* ---------------- one choice, one row ---------------- */

type ChoiceProps = {path: Path; opts: string[]; cur: string; style: Style; p: P; pick: (v: string) => void};
const Choice: React.FC<ChoiceProps> = ({path, opts, cur, style, p, pick}) => {
  if (style === 'dropdown') return <select className="dd" value={cur} onChange={(e) => pick(e.target.value)}>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</select>;
  if (style === 'stepper') {
    const i = Math.max(0, opts.indexOf(cur));
    return <div className="step"><button onClick={() => pick(opts[(i - 1 + opts.length) % opts.length])} aria-label="previous">‹</button>
      <span>{pic(path, cur, p)}{cur}</span><small>{i + 1}/{opts.length}</small>
      <button onClick={() => pick(opts[(i + 1) % opts.length])} aria-label="next">›</button></div>;
  }
  const big = ['mainObject.kind', 'desk.desk', 'desk.top.texture', 'desk.top.colour'].includes(path.join('.'));
  const pics = opts.map((o) => pic(path, o, p)), any = pics.some((x) => x !== null);
  // every tile in a group the same size: one without a picture gets an empty slot when the others have one
  return <div className={`tiles ${big ? 'big' : any ? 'pics' : 'plain'}`}>{opts.map((o, i) => (
    <button key={o} className={`tile ${o === cur ? 'on' : ''}`} onClick={() => pick(o)}>
      {any && (pics[i] ?? <i className="swatch none" />)}<span>{o}</span></button>))}</div>;
};
/** names that read better than the setting's own (and never repeat their section's name) */
const LABELS: Record<string, string> = {
  'desk.desk': 'Type', 'desk.top': 'Material', 'desk.top.texture': 'Material', 'desk.badgePhoto': 'Badge photo', 'desk.tallObjects': 'Objects', 'desk.sketchSmudges': 'Smudges', 'desk.sketchCreased': 'Creases', 'mainObject.kind': 'Kind', 'camera.mode': 'Mode', 'light.light': 'Mood light',
  'desk.objects.layout': 'Layout', 'drawing.drawingSpeed': 'Speed', 'drawing.shakiness': 'Shakiness', 'drawing.shakinessAtEnd': 'At the last move',
  // never the name of the group they sit in
  'drawing.character': 'Who', 'drawing.handwriting': 'Text', 'drawing.tool': 'Kind', 'drawing.toolSize': 'Size', 'drawing.paint': 'Kind', 'drawing.paintLine': 'Line colour', 'drawing.paintSeed': 'Seed', 'drawing.paintFills': 'Fills', 'drawing.paintOpacity': 'Opacity', 'drawing.paintEdge': 'Edge', 'drawing.brushWidth': 'Width', 'drawing.brushTaper': 'Taper', 'drawing.brushPressure': 'Pressure',
};
const SECTION_WORDS: Record<string, string> = {mainObject: 'main object', drawing: 'drawing', pencilTricks: 'pencil tricks', pageMoves: 'page moves', camera: 'camera', light: 'light', desk: 'desk', ambient: 'ambient'};
/** a field's label: its own name in words, renamed where it would echo its section (Desk inside Desk) */
const labelFor = (path: Path, key: string | number) => {
  const named = path.filter((x) => typeof x === 'string').join('.');
  if (LABELS[named]) return LABELS[named];
  const w = words(key);
  const sec = SECTION_WORDS[String(path[0])];
  return sec && w.toLowerCase() === sec ? 'Type' : w;
};
/** one setting: its label on the left, its control on the right, everywhere (`wide` is kept only so callers read as before) */
const Row: React.FC<{label: string; n: JS; wide?: boolean; children: React.ReactNode}> = ({label, n, children}) => (
  <div className="field" title={n.description ?? ''}><span>{label}{n.description && <i className="q">?</i>}</span>{children}</div>
);

/* ---------------- the panel ---------------- */

export type Style = 'dropdown' | 'tiles' | 'stepper';
export type PanelProps = {
  p: P; set: (f: (d: P) => void) => void;
  style: Style; setStyle: (s: Style) => void;
  entries: Entry[]; selected: number | 'main' | null; select: (s: number | 'main' | null) => void;
  /** edit one object (the desk goes "by hand" first if it is not) */
  editEntry: (i: number, f: (e: {x: number; y: number; turnDegrees: number; size?: number; hidden?: boolean; locked?: boolean}) => void) => void;
  removeEntry: (i: number) => void; addEntry: (id: PropId) => void;
  /** one step up (+1, on top of the next it overlaps) or down (-1) the drawing order */
  restack: (i: number, dir: 1 | -1) => void;
  cleanTable: () => void; deskOwn: () => void;
  sceneLocked: boolean;
  /** the remembered settings of a section switched off, to give back when it is switched on */
  memory: React.MutableRefObject<Record<string, unknown>>;
  /** each section's one-click demos (demos.ts), and playing one: its settings put in, then Run */
  demos?: Partial<Record<SecId, {id: string; label: string; note: string; apply: (d: P) => void}[]>>;
  playDemo?: (apply: (d: P) => void, label: string) => void;
  /** the demo last played (its id), shown as picked */
  demoOn?: string | null;
  /** a count that, when it goes up, scrolls the selected thing's settings into view (right-click → Settings) */
  reveal?: number;
};

export const Panel: React.FC<PanelProps> = (props) => {
  const {p, set, style, setStyle} = props;
  const [q, setQ] = React.useState('');
  const Q = q.trim().toLowerCase();
  const [open, setOpen] = React.useState<Set<string>>(() => new Set(['desk']));
  const [gOpen, setGOpen] = React.useState<Record<string, boolean>>({});
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  React.useEffect(() => { if (props.selected !== null) setOpen((s) => new Set([...s, props.selected === 'main' ? 'mainObject' : 'desk'])); }, [props.selected]);
  React.useEffect(() => {
    if (!props.reveal) return;
    setOpen((s) => new Set([...s, props.selected === 'main' ? 'mainObject' : 'desk']));
    window.setTimeout(() => document.querySelector(props.selected === 'main' ? '.placecard' : '.insp')?.scrollIntoView({block: 'center', behavior: 'smooth'}), 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.reveal]);

  const hit = (key: string | number, n: JS) => !Q || `${words(key)} ${key} ${n.description ?? ''}`.toLowerCase().includes(Q);
  const change = (path: Path, v: unknown) => set((d) => setIn(d, path, v));
  /** a union's choice: switch to that variant's own defaults */
  const choose = (path: Path, n: JS | null, v: string) => set((d) => {
    if (n && isUnion(n)) setIn(d, path.slice(0, -1), defaultsOf(variantOf(n, discOf(n)!, v)));
    else setIn(d, path, v);
    // a desk's type brings that whole desk in: its own wood (no other top over it) and its own objects
    if (path.join('.') === 'desk.desk') { d.desk.top = {texture: "desk's own wood"}; d.desk.objects = {layout: "desk's own"}; }
  });

  const render = (n0: JS, path: Path, key: string | number, depth: number): React.ReactNode => {
    const n = deref(n0);
    const cur = get(p, path);
    if (isUnion(n)) {
      const d = discOf(n)!, opts = constsOf(n, d), val = String((cur as Record<string, unknown>)?.[d] ?? opts[0]);
      const variant = variantOf(n, d, val);
      const inner = Object.entries(variant.properties ?? {}).filter(([k]) => k !== d).map(([k, c]) => render(c, [...path, k], k, depth + 1)).filter(Boolean);
      const label = path.length === 1 || key === d || typeof key === 'number' ? labelFor([...path, d], d) : labelFor(path, key);
      const head = hit(key, n) || hit(d, n) ? <Row label={label} n={n} wide><Choice path={[...path, d]} opts={opts} cur={val} style={style} p={p} pick={(v) => choose([...path, d], n, v)} /></Row> : null;
      if (!head && !inner.length) return null;
      return <div className="uni" key={path.join('.')}>{head}{inner.length > 0 && <div className="nest">{inner}</div>}</div>;
    }
    if (n.type === 'object') {
      const props = Object.entries(n.properties ?? {});
      const hasOn = deref(n.properties?.on).type === 'boolean';
      const inner = props.filter(([k]) => !hasOn || k !== 'on').map(([k, c]) => render(c, [...path, k], k, depth + 1)).filter(Boolean);
      if (!inner.length && !hit(key, n)) return null;
      if (hasOn) {
        const on = !!(cur as {on?: boolean})?.on;
        return <div className={`sub ${on ? '' : 'off'}`} key={path.join('.')}>
          <div className="sub-h"><b>{labelFor(path, key)}</b><span className="muted">{deref(n.properties!.on).description ?? ''}</span>
            <input type="checkbox" className="sw" checked={on} onChange={(e) => change([...path, 'on'], e.target.checked)} /></div>
          {(on || Q) && <div className="sub-b">{inner}</div>}</div>;
      }
      return <details className="grp" key={path.join('.')} open={depth < 3 || !!Q}><summary>{labelFor(path, key)} <span className="muted">{props.length} settings</span></summary>{inner}</details>;
    }
    if (n.type === 'array') {
      const it = deref(n.items), list = (cur as unknown[]) ?? [];
      if (it.enum) {
        if (!hit(key, n)) return null;
        return <Row label={labelFor(path, key)} n={n} wide key={path.join('.')}><div className="tags">
          {(list as string[]).map((v, i) => <span className="tag" key={v + i}>{v}<button onClick={() => set((d) => { (get(d, path) as unknown[]).splice(i, 1); })} aria-label={`remove ${v}`}>✕</button></span>)}
          <Picker small placeholder="+ add (type to find)" onPick={(v) => set((d) => { (get(d, path) as unknown[]).push(v); })}
            groups={[{items: (it.enum as string[]).filter((v) => !(list as string[]).includes(v)).map((v) => ({value: v, label: v}))}]} /></div></Row>;
      }
      const items = list.map((v, i) => {
        const lab = isUnion(it) ? (v as Record<string, unknown>)[discOf(it)!] : (v as Record<string, unknown>).text ?? (v as Record<string, unknown>).character ?? `#${i + 1}`;
        const inner = render(it, [...path, i], i, depth + 2);
        if (Q && !inner) return null;
        return <details className="item" key={i} open={list.length === 1 || !!Q}><summary><b>{i + 1}.</b> {String(lab)}
          <button className="x" onClick={(e) => { e.preventDefault(); set((d) => { (get(d, path) as unknown[]).splice(i, 1); }); }} title="remove">✕</button></summary>{inner}</details>;
      }).filter(Boolean);
      if (Q && !items.length && !hit(key, n)) return null;
      return <div className="arr" key={path.join('.')}><div className="arr-h"><b>{labelFor(path, key)}</b><span className="muted">{list.length}</span>
        <button className="btn sm" onClick={() => set((d) => { (get(d, path) as unknown[]).push(defaultsOf(it)); })}>+ Add</button></div>{items}</div>;
    }
    if (!hit(key, n)) return null;
    const k = path.join('.');
    if (n.enum) return <Row label={labelFor(path, key)} n={n} wide={style === 'tiles' && n.enum.length > 3} key={k}><Choice path={path} opts={n.enum} cur={String(cur ?? n.default ?? n.enum[0])} style={style} p={p} pick={(v) => choose(path, null, v)} /></Row>;
    if (n.type === 'boolean') return <Row label={labelFor(path, key)} n={n} key={k}><input type="checkbox" className="sw" checked={!!cur} onChange={(e) => change(path, e.target.checked)} /></Row>;
    if (n.type === 'number' || n.type === 'integer') {
      const v = Number(cur ?? n.default ?? n.minimum ?? 0);
      return <Row label={labelFor(path, key)} n={n} key={k}><div className="sl">
        <input type="range" min={n.minimum ?? 0} max={n.maximum ?? 100} step={n.multipleOf ?? 1} value={v} onChange={(e) => change(path, Number(e.target.value))} />
        <input className="nb" type="number" step={n.multipleOf ?? 1} min={n.minimum} max={n.maximum} value={v} onChange={(e) => { const x = Number(e.target.value); if (Number.isFinite(x)) change(path, Math.min(n.maximum ?? x, Math.max(n.minimum ?? x, x))); }} /></div></Row>;
    }
    const v = String(cur ?? n.default ?? '');
    if (/^#[0-9a-f]{6}$/i.test(v)) return <Row label={labelFor(path, key)} n={n} key={k}><input type="color" value={v} onChange={(e) => change(path, e.target.value)} /></Row>;
    return <Row label={labelFor(path, key)} n={n} key={k}><input className="txt" value={v} onChange={(e) => change(path, e.target.value)} /></Row>;
  };

  /** a section's own fields, in its groups */
  const grouped = (sec: SecId, entries: [string, JS][], one: (e: [string, JS]) => React.ReactNode) => {
    const plan = GROUPS[sec];
    if (!plan) return entries.map(one);
    const used = new Set(plan.flatMap((g) => g[1]));
    const groups: [string, [string, JS][]][] = [...plan.map(([name, keys]) => [name, entries.filter(([k]) => keys.includes(k)).sort((a, b) => keys.indexOf(a[0]) - keys.indexOf(b[0]))] as [string, [string, JS][]]),
      ['Other', entries.filter(([k]) => !used.has(k))] as [string, [string, JS][]]].filter((g) => g[1].length);
    const secLabel = SECTIONS.find((s) => s.id === sec)!.label;
    return groups.map(([name, list], i) => {
      const inner = list.map(one).filter(Boolean);
      if (!inner.length) return null;
      // a group named after its section: its rows, first, without a card (no "Desk" inside "Desk");
      // a group that is one list or card of its own name (Moves, Companions, End card): that alone
      if (name === secLabel || (list.length === 1 && words(list[0][0]).toLowerCase() === name.toLowerCase())) return <div className="plain-group" key={name}>{inner}</div>;
      const id = `${sec}:${name}`;
      const op = !!Q || (gOpen[id] ?? (i === 0 || id === 'desk:Top surface'));
      return <details className="gcard" key={name} open={op} onToggle={(e) => { const o = (e.target as HTMLDetailsElement).open; if (o !== op) setGOpen((g) => ({...g, [id]: o})); }}>
        <summary><span>{name}</span><small>{list.length}</small></summary><div className="gbody">{inner}</div></details>;
    });
  };

  /* the section switches: each the real setting where there is one */
  const isOn = (id: SecId) => {
    const v = p[id] as Record<string, unknown>;
    if (id === 'light') return (v as P['light']).light !== 'none';
    if (id === 'pencilTricks') return TRICKS.some((k) => (v[k] as {on: boolean}).on);
    if (id === 'ambient') return AMB.some((k) => (v[k] as {on: boolean}).on);
    if (id === 'pageMoves') return (v as P['pageMoves']).moves.length > 0;
    return true;
  };
  const turn = (id: SecId, on: boolean) => set((d) => {
    const mem = props.memory.current;
    if (id === 'light') { if (on) d.light = (mem.light as P['light']) ?? (defaultsOf(deref(ROOT.properties!.light).oneOf![1]) as P['light']); else { mem.light = clone(d.light); d.light = {light: 'none'}; } }
    if (id === 'pageMoves') { if (on) d.pageMoves.moves = (mem.moves as P['pageMoves']['moves']) ?? [defaultsOf(deref(deref(deref(ROOT.properties!.pageMoves).properties!.moves).items)) as P['pageMoves']['moves'][number]]; else { mem.moves = clone(d.pageMoves.moves); d.pageMoves.moves = []; } }
    if (id === 'pencilTricks' || id === 'ambient') {
      const ks = (id === 'ambient' ? AMB : TRICKS) as readonly string[];
      const g = d[id] as unknown as Record<string, {on: boolean}>;
      if (on) ((mem[id] as string[]) ?? [ks[0]]).forEach((k) => (g[k].on = true));
      else { mem[id] = ks.filter((k) => g[k].on); ks.forEach((k) => (g[k].on = false)); }
    }
  });
  const summary = (id: SecId): string => {
    const v = p[id] as Record<string, unknown>;
    switch (id) {
      case 'mainObject': return `${p.mainObject.kind}${p.mainPlace.size !== 1 ? ` · ${Math.round(p.mainPlace.size * 100)}%` : ''}`;
      case 'drawing': return `${p.drawing.character} · ${p.drawing.pose}`;
      case 'pencilTricks': return TRICKS.filter((k) => (v[k] as {on: boolean}).on).join(', ') || 'off';
      case 'pageMoves': return `${p.pageMoves.moves.length} move${p.pageMoves.moves.length === 1 ? '' : 's'}`;
      case 'camera': return `${p.camera.mode}${p.framing.zoom !== 1 ? ` · ${p.framing.zoom}×` : ''}`;
      case 'light': return p.light.light === 'none' ? 'off' : (p.light as {look: {mood: string}}).look.mood;
      case 'desk': return `${p.desk.desk}${p.desk.top.texture !== "desk's own wood" ? ` · ${p.desk.top.texture}` : ''} · ${props.entries.filter((e) => !e.hidden).length} objects`;
      case 'ambient': return AMB.filter((k) => (v[k] as {on: boolean}).on).join(', ') || 'off';
    }
    return '';
  };

  /* the extra rows a section has beyond its schema node */
  const mainExtra = () => {
    if (Q && !'size position place lock bigger smaller move'.includes(Q)) return null;
    const m = p.mainPlace, locked = m.locked || props.sceneLocked, hl = props.selected === 'main';
    return <div className={`placecard ${hl ? 'hl' : ''}`}>
      <div className="field"><span>Size</span><div className="sl">
        <input type="range" min={50} max={130} value={Math.round(m.size * 100)} disabled={locked} onChange={(e) => set((d) => { d.mainPlace.size = Number(e.target.value) / 100; })} />
        <output>{Math.round(m.size * 100)}%</output></div></div>
      <div className="field"><span>Position</span><div className="sl"><span className="muted">x</span>
        <input className="nb" type="number" step={10} value={m.x} disabled={locked} onChange={(e) => set((d) => { d.mainPlace.x = Math.max(-700, Math.min(700, Number(e.target.value) || 0)); })} />
        <span className="muted">y</span><input className="nb" type="number" step={10} value={m.y} disabled={locked} onChange={(e) => set((d) => { d.mainPlace.y = Math.max(-400, Math.min(400, Number(e.target.value) || 0)); })} />
        <button className="btn sm" disabled={locked} onClick={() => set((d) => { d.mainPlace.x = 0; d.mainPlace.y = 0; d.mainPlace.size = 1; })}>Centre</button></div></div>
      <label className="field sw-row"><span>Lock in place</span><input type="checkbox" className="sw" checked={m.locked} onChange={(e) => set((d) => { d.mainPlace.locked = e.target.checked; })} /></label>
      <p className="muted hint">Or drag the {p.mainObject.kind} on the scene to move it, and its corners to resize it.</p></div>;
  };
  const cameraExtra = () => {
    const n = deref(ROOT.properties!.framing);
    const rows = Object.entries(n.properties ?? {}).map(([k, c]) => render(c, ['framing', k], k, 2)).filter(Boolean);
    if (!rows.length) return null;
    return <div className="gcard-static"><div className="gtitle">Framing <small>how much of the desk the picture shows</small></div>{rows}</div>;
  };
  const deskObjects = () => {
    const sel = typeof props.selected === 'number' ? props.entries.find((e) => e.i === props.selected) : undefined;
    const groups = (['Sheets', 'Objects'] as const).map((g) => {
      const list = props.entries.filter((e) => (ITEM_KIND.get(e.id) === 'sheet') === (g === 'Sheets'));
      if (!list.length) return null;
      return <React.Fragment key={g}><div className="ogroup">{g} <span className="muted">{list.filter((e) => !e.hidden).length}/{list.length} on{p.desk.objects.layout === 'by hand' ? ' · lower in the list lies on top' : ''}</span></div>
        {list.map((e) => <ObjRow key={e.i} e={e} sel={props.selected === e.i} locked={e.locked || props.sceneLocked} {...props} />)}</React.Fragment>;
    });
    return <>
      <div className="tablebtns"><button className="btn" onClick={props.cleanTable}>🧹 Clean table</button><button className="btn" onClick={props.deskOwn}>↺ Desk's own layout</button></div>
      {sel && <div className="insp"><div className="insp-h"><b>{labelOf(sel.id)}</b><span>
        <button className={`btn sm lkb ${sel.locked ? 'on' : ''}`} onClick={() => props.editEntry(sel.i, (x) => { x.locked = !sel.locked; })}>{sel.locked ? '🔒 Locked' : '🔓 Lock'}</button>{' '}
        <button className="btn sm" disabled={sel.locked || props.sceneLocked} onClick={() => props.removeEntry(sel.i)}>Remove</button></span></div>
        <div className="field"><span>Turn</span><div className="sl"><input type="range" min={-180} max={180} value={sel.rot} disabled={sel.locked || props.sceneLocked} onChange={(ev) => props.editEntry(sel.i, (x) => { x.turnDegrees = Number(ev.target.value); })} /><output>{sel.rot}°</output></div></div>
        <div className="field"><span>Size</span><div className="sl"><input type="range" min={30} max={300} value={Math.round(sel.size * 100)} disabled={sel.locked || props.sceneLocked} onChange={(ev) => props.editEntry(sel.i, (x) => { x.size = Number(ev.target.value) / 100; })} /><output>{Math.round(sel.size * 100)}%</output></div></div>
        <div className="field"><span>Position</span><span className="muted">x {Math.round(sel.x)} · y {Math.round(sel.y)} (drag it on the scene)</span></div>
        {/* what belongs to this object (links.ts: the same list as its right-click menu) */}
        {(LINKS[sel.id] ?? []).map((l) => <label key={l.label} className="field sw-row"><span>{l.label}</span>
          <input type="checkbox" className="sw" checked={l.get(p)} onChange={(e) => set((d) => l.set(d, e.target.checked))} /></label>)}
        {sel.id === 'candle' && p.desk.waxSpill && <div className="field"><span>How the wax lies</span><div className="sl"><input type="range" min={1} max={99} value={p.desk.waxSeed} onChange={(e) => set((d) => { d.desk.waxSeed = Number(e.target.value); })} /><output>{p.desk.waxSeed}</output></div></div>}
        <div className="field"><span>Order</span><div className="sl"><button className="btn sm" disabled={props.sceneLocked} onClick={() => props.restack(sel.i, -1)}>▼ Send back</button>
          <button className="btn sm" disabled={props.sceneLocked} onClick={() => props.restack(sel.i, 1)}>▲ Bring forward</button></div></div></div>}
      {groups}
      <Picker placeholder="+ Add object… (type to find)" onPick={(v) => props.addEntry(v as PropId)}
        groups={(['own', 'sheets', 'other'] as const).map((g) => ({label: g === 'own' ? `From the ${p.desk.desk} desk` : g === 'sheets' ? 'Sheets' : 'From other desks',
          items: PROP_LIBRARY.filter((it) => (g === 'sheets' ? it.kind === 'sheet' : it.kind !== 'sheet' && (g === 'own') === it.desks.includes(p.desk.desk)))
            .map((it) => ({value: it.id, label: labelOf(it.id)}))}))} />
    </>;
  };
  const deskBody = () => {
    const n = deref(ROOT.properties!.desk);
    const on = deref(n.properties!.objects), d = discOf(on)!, lay = p.desk.objects.layout;
    const variant = variantOf(on, d, lay);
    const badge = render(n.properties!.badgePhoto, ['desk', 'badgePhoto'], 'badgePhoto', 2);
    const extra = Object.entries(variant.properties ?? {}).filter(([k]) => k !== d && k !== 'placed').map(([k, c]) => render(c, ['desk', 'objects', k], k, 2)).filter(Boolean);
    const objs = <>
      {!Q && <Row label="Layout" n={on} wide><Choice path={['desk', 'objects', d]} opts={constsOf(on, d)} cur={lay} style={style} p={p} pick={(v) => choose(['desk', 'objects', d], on, v)} /></Row>}
      {extra.length > 0 && <div className="nest">{extra}</div>}
      {!Q && (lay === 'shuffled' ? <p className="muted hint">Shuffled: the seed deals the desk's objects. Drag one on the scene, or pick "by hand", to place them yourself.</p> : deskObjects())}
      {badge}
    </>;
    const id = 'desk:Objects', op = !!Q || (gOpen[id] ?? true);
    const rest = grouped('desk', Object.entries(n.properties!).filter(([k]) => k !== 'objects' && k !== 'badgePhoto'), ([k, c]) => render(c, ['desk', k], k, 2));
    // the desk's own choice first, then its objects, then the spills
    return <>{rest[0]}{rest[1]}
      <details className="gcard" open={op} onToggle={(e) => { const o = (e.target as HTMLDetailsElement).open; if (o !== op) setGOpen((g) => ({...g, [id]: o})); }}>
        <summary><span>Objects</span><small>{props.entries.filter((e) => !e.hidden).length} on</small></summary><div className="gbody">{objs}</div></details>
      {rest.slice(2)}</>;
  };

  return (
    <aside className="panel" id="panel">
      <div id="tools">
        <input id="find" placeholder="Find a setting… (e.g. rain, tie, seed)" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="style"><span className="muted">Choices as</span>
          {(['dropdown', 'tiles', 'stepper'] as const).map((s) => <button key={s} className={s === style ? 'on' : ''} onClick={() => setStyle(s)}>{s}</button>)}</div>
        <p className="muted count">{FIELD_COUNT} settings</p>
      </div>
      <div id="sections">
        {SECTIONS.map((s) => {
          const n = deref(ROOT.properties![s.id]);
          const body = s.id === 'desk' ? deskBody()
            : isUnion(n) ? render(n, [s.id], s.id, 0)
            : grouped(s.id, Object.entries(n.properties ?? {}), ([k, c]) => render(c, [s.id, k], k, 2));
          const list = props.demos?.[s.id] ?? [];
          const demoRow = list.length > 0 && !Q ? <div className="demos"><span className="demos-h">Demos</span>
            {list.map((d, j) => <button key={d.id} className={`demo ${props.demoOn === d.id ? 'on' : ''}`} title={d.note} onClick={() => props.playDemo?.(d.apply, d.label)}><i>{j + 1}</i>{d.label}</button>)}</div> : null;
          const extra = <>{demoRow}{s.id === 'mainObject' ? mainExtra() : s.id === 'camera' ? cameraExtra() : null}</>;
          const empty = !extra && (!body || (Array.isArray(body) && !body.some(Boolean)));
          if (Q && empty) return null;
          const op = open.has(s.id) || !!Q;
          return <div key={s.id} className={`sec ${op ? 'open' : ''} ${isOn(s.id) ? '' : 'off'}`}>
            <div className="sec-h" onClick={(e) => { if (!(e.target as HTMLElement).matches('input')) toggle(s.id); }}>
              <span className="chev">▸</span><SecIcon id={s.id} /><span className="name">{s.label}</span><span className="sum">{summary(s.id)}</span>
              {/* fixed slots, so every header lines up: plays on Run, then the switch or "always" */}
              <span className="plays" title={s.plays ? 'Plays on Run' : undefined}>{s.plays ? <svg viewBox="0 0 16 16" aria-label="plays on Run">
                {/* a clapperboard: this part plays when the scene runs */}
                <path d="M2.5 7h11v6.2a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8z" fill="currentColor" />
                <path d="M2.3 6.4l10.6-2.9-.6-2.1L1.7 4.3z" fill="currentColor" />
                <path d="M4.4 3.8l1.6 1.9M7.4 3l1.6 1.9M10.4 2.2l1.6 1.9" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" /></svg> : null}</span>
              <span className="ctl">{s.always ? <span className="always" title="always in the scene">always</span>
                : <input type="checkbox" className="sw" checked={isOn(s.id)} onChange={(e) => turn(s.id, e.target.checked)} aria-label={`${s.label} on or off`} />}</span>
            </div>
            {op && <div className="sec-b">{extra}{body}</div>}
          </div>;
        })}
      </div>
      <svg width="0" height="0" style={{position: 'absolute'}} aria-hidden dangerouslySetInnerHTML={{__html: DESK_DEFS}} />
    </aside>
  );
};

const ITEM_KIND = new Map(PROP_LIBRARY.map((i) => [i.id as string, i.kind]));

const ObjRow: React.FC<PanelProps & {e: Entry; sel: boolean; locked: boolean}> = ({e, sel, locked, select, editEntry, removeEntry}) => (
  <div className={`obj ${sel ? 'sel' : ''} ${e.hidden ? 'off' : ''}`} onClick={(ev) => { if (!(ev.target as HTMLElement).closest('input,button')) select(e.i); }}>
    <input type="checkbox" className="eye" checked={!e.hidden} title={e.hidden ? 'show it' : 'hide it'} onChange={(ev) => editEntry(e.i, (x) => { x.hidden = !ev.target.checked; })} />
    <button className={`lk ${e.locked ? 'on' : ''}`} title={e.locked ? 'locked: click to unlock' : 'lock it in place'} onClick={() => editEntry(e.i, (x) => { x.locked = !e.locked; })}>{e.locked ? '🔒' : '🔓'}</button>
    <span className="oname">{labelOf(e.id)}</span>
    <span className="muted num">{Math.round(e.rot)}°{e.size !== 1 ? ` · ${Math.round(e.size * 100)}%` : ''}</span>
    <button className="x" title="remove" disabled={locked} onClick={() => removeEntry(e.i)}>✕</button>
  </div>
);

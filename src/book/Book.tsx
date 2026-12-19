// Renders a story as an open leather journal on a walnut desk: the pencil draws on the two facing
// pages, and pages turn forward (and back) three ways:
// - 'peel': one sheet (or a block) folding over from its corner, with a highlight along the fold
//   and a soft shadow on the page underneath;
// - 'riffle': a fast flip-through, many sheets fanning over the spine one after another;
// - 'bulk': one thick block of pages swinging over the spine.
// Light comes from the top left; everything casts its shadow down and to the right. Nothing ever
// switches on or off in one frame: a sheet lying flat looks exactly like the page under it, the
// stacks change thickness gradually, and their sheet edges fade in and out.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {handOff, pencilAt, type Slot} from '../pencil/draw';
import {INK, PAPER} from '../pencil/art';
import {HAND_FONT} from '../pencil/fonts';
import {PaintCtx, Strokes} from '../pencil/Journey';
import {brushInk} from '../pencil/paint';
import {ToolAt, ToolCtx, type Tool} from './tool';
import {fxTip} from '../pencil/FxLayer';
import {Tools} from '../pencil/Tools';
import {shakeAt} from '../pencil/effects';
import {stateAt, tearOf, type Camera, type Schedule, type Side, type Tear, type Turn} from './timeline';
import {VH0, VW0, blur, frameView, isPlaced, placeTransform, placeView, wideCameraFor, type Framing} from './camera';
import {fanSheet, polyD, riffleProgress, stackProgress, swingEase, turnEase, turnGeometry} from './turn';
import {VIGNETTE, shadowAt} from './desk';
import {deskTone, sceneSVG, type SceneSettings} from './theme';
import {SHADOW0, moodTrackFor, type Light, type LightAt} from './mood';
import {AMBIENT_DEFS, ambientAir, ambientDesk, ambientDither, ambientFor, ambientLight, ambientTop, pageFlapOn, pageFlapSVG, type Ambient} from './ambient';
import {DITHER} from './cloud';
import {PAGE_FLAP_IDS} from './draught';
import {awayTransform, lean, piecePath, stubPath, tearLine, tearState, tearX} from './tear';
import {STACK, pagesOf, surfaceOf, type Pages} from './surface';
import {SURFACE_DEFS, SurfaceScene} from './Surfaces';

export const PW = 1000; // page width (book units)
export const PH = 1300; // page height
const RULE = '#c9d7ea';

/** 'ruled': notebook rules and a red margin; 'margin': plain paper with only the red margin;
 *  'plain': clean sketchbook paper; 'grid': squared paper; 'dots': a dot grid */
export type PaperStyle = 'ruled' | 'margin' | 'plain' | 'grid' | 'dots';
/** `voice`: narration files under public/<dir>/<id>.wav, placed where the schedule put them;
 *  `outroLine` is spoken with the closing card. `sheets`: sheets in the whole book (the page stacks'
 *  full thickness); by default a little more than the story ever has on the left. */
export type BookFilm = {S: Schedule; spreads: number; outro: number; total: number; paper?: PaperStyle; sheets?: number;
  voice?: {dir: string; outroLine?: string; frames?: Record<string, number>};
  /** score under public/, starting at frame 0, at one steady level under the narration */
  music?: string;
  /** the light on the desk (mood.ts Light): its look and where it comes from, from frame 0; steps
   *  may change it. Without it, and without any step's, no mood layers and the shadows as always. */
  light?: Light;
  /** how much of the desk the picture shows, over any camera (camera.ts Framing); nothing set: as always */
  framing?: Framing;
  /** the tool that draws: the pencil (as always) or a fine brush, and its size (tool.tsx) */
  tool?: Tool;
  /** the 16:9 layout's planned camera, film-wide (steps may override it, see timeline.ts Camera);
   *  without it, and without any step's, the wide layout is one locked frame */
  camera?: Camera;
  /** ambient life on the desk (ambient.ts Ambient): steam, shavings, window light with rain and
   *  lightning, a burning tea light, a moth; steps may change it. Without it, and without any
   *  step's, nothing of it is drawn. */
  ambient?: Ambient}
  /** the scene, film-wide (theme.ts, props.ts): `desk`, `cover` {color, type, band, ribbon}, and
   *  what lies on the desk: `props` (an explicit list), `propSeed` (a seeded shuffle), `propsOn` /
   *  `propsOff`, `propOptions` ({badge}). Nothing set: the walnut desk and brown leather journal.
   *  `surface` (surface.ts): draw on loose sheets, a wire pad, a sketchbook, an art book or a canvas
   *  instead of the journal (pass the same surface to `schedule`, so a canvas wipe gets its length). */
  & SceneSettings;
const PaperCtx = React.createContext<PaperStyle>('ruled');
/** how far the light has turned every shadow from the default down-right (radians; 0 = as always) */
const ShadowCtx = React.createContext(0);

/** Raw SVG text (the desk, the boards: fixed drawings built once) inside the scene. */
const Raw: React.FC<{svg: string}> = ({svg}) => <g dangerouslySetInnerHTML={{__html: svg}} />;
// The fixed drawings (desk, props, boards, band, ribbon) for the film's scene settings, with their
// shadows turned by the light's turn (radians; 0 without mood lighting): theme.ts `sceneSVG`, built
// once as text per look and turn (the planks, the costly part, are reused).

/**
 * The mood over the whole scene (in scene space, so it turns and zooms with the camera like the
 * vignette): a multiply colour pool from the light, stretched along its aim (1.7 x 0.8), a screen
 * glow, and a desaturation layer. The outro card stays above it, on the screen.
 */
const MoodLayers: React.FC<{l: LightAt; view?: {x0: number; y0: number; x1: number; y1: number}}> = ({l, view}) => {
  const aim = `rotate(${l.a.toFixed(4)} ${l.x.toFixed(4)} ${l.y.toFixed(4)}) translate(${l.x.toFixed(4)} ${l.y.toFixed(4)}) scale(1.7 0.8) translate(${(-l.x).toFixed(4)} ${(-l.y).toFixed(4)})`;
  // the desk's whole area, and further wherever the picture sees past it (a tall frame pulled back):
  // the light must lie over everything in view, or the desk beyond stays lit at night
  const x0 = Math.min(-2400, view?.x0 ?? 0), y0 = Math.min(-1000, view?.y0 ?? 0);
  const x1 = Math.max(2400, view?.x1 ?? 0), y1 = Math.max(2400, view?.y1 ?? 0);
  const big = {x: x0, y: y0, width: x1 - x0, height: y1 - y0};
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id="mood-mul" gradientUnits="userSpaceOnUse" cx={l.x} cy={l.y} r={l.r} gradientTransform={aim}>
          <stop offset={0} stopColor={l.c0} /><stop offset={1} stopColor={l.c1} />
        </radialGradient>
        <radialGradient id="mood-glow" gradientUnits="userSpaceOnUse" cx={l.x} cy={l.y} r={1900} gradientTransform={aim}>
          <stop offset={0} stopColor={l.g} stopOpacity={l.ga} /><stop offset={1} stopColor={l.g} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect {...big} fill="url(#mood-mul)" style={{mixBlendMode: 'multiply'}} />
      <rect {...big} fill="url(#mood-glow)" style={{mixBlendMode: 'screen'}} />
      <rect {...big} fill="#808080" opacity={l.d} style={{mixBlendMode: 'saturation'}} />
    </g>
  );
};

/**
 * The paper of one page in its own coordinates (0..PW, 0..PH): ruled, squared, dotted or plain,
 * grained, on ruled and margin paper a red margin near its OUTER edge (never against the spine),
 * and a little shade towards the outer edge
 * where the page curves down. It is part of the page, so it turns with it.
 */
const Paper: React.FC<{side: Side}> = ({side}) => {
  const style = React.useContext(PaperCtx);
  return (
    <>
      <rect width={PW} height={PH} fill={style === 'ruled' ? 'url(#rules)' : style === 'grid' ? 'url(#paper-grid)' : PAPER} />
      {/* the dot grid fills the page but for an even 75-unit margin: the first and last dots sit clear
          of the spine's shade, the outer edge's curl, the top and the foot */}
      {style === 'dots' && <rect x={50} y={50} width={PW - 100} height={PH - 100} fill="url(#paper-dots)" />}
      <rect width={PW} height={PH} fill="url(#grain)" opacity={0.06} style={{mixBlendMode: 'multiply'}} />
      {(style === 'ruled' || style === 'margin') && <rect x={side === 'left' ? 96 : PW - 99} width={3} height={PH} fill="#e3989b" opacity={0.85} />}
      <rect width={PW} height={PH} fill={side === 'left' ? 'url(#dk-curlL)' : 'url(#dk-curlR)'} />
    </>
  );
};

const pageX = (side: Side) => (side === 'left' ? -PW : 0);

/** A torn page's edge: a faint shadow where it lies on the page below, then rough fibres only a
 *  little lighter than the paper. sx: +1 right page, -1 left; down to yMax (as far as the rip ran). */
const TornEdge: React.FC<{sx: number; dx?: number; yMax?: number}> = ({sx, dx = 0, yMax = PH}) => {
  const turn = React.useContext(ShadowCtx);
  const line = tearLine(sx, dx, yMax);
  if (!line) return null;
  const [ox, oy] = shadowAt(sx * 1.6, 1.2, turn);
  return (
    <>
      <path d={line} fill="none" stroke="#3a2a1a" strokeWidth={1.6} opacity={0.14} transform={`translate(${ox} ${oy})`} />
      <path d={line} fill="none" stroke="#f4efe4" strokeWidth={2.2} strokeLinejoin="round" opacity={0.55} />
      <path d={tearLine(sx, dx, yMax, true)} fill="none" stroke="#ddd4c2" strokeWidth={0.9} opacity={0.6} />
    </>
  );
};

/** The stub of a page torn out: a ragged strip of paper by the spine, in book coordinates. */
const Stub: React.FC<{side: Side; id: string; under?: number; frame?: number; slots?: Slot[]; edge?: number}> = ({side, id, under = 0, frame = 0, slots = [], edge = PH}) => {
  const sx = side === 'left' ? -1 : 1;
  return (
    <>
      <clipPath id={`stub-${id}`}><path d={stubPath(sx, under)} /></clipPath>
      <g clipPath={`url(#stub-${id})`}>
        <g transform={`translate(${pageX(side)} 0)`}>
          <Paper side={side} />
          <Strokes frame={frame} slots={slots} idPrefix={`stub${id}`} />
        </g>
      </g>
      <TornEdge sx={sx} yMax={edge} />
    </>
  );
};

/** where the drawing tool's point is this frame (book units): told to the tool layer, which draws
 *  it over the whole main object (tool.tsx) */
const ToolPoint: React.FC<{x: number; y: number}> = ({x, y}) => {
  const c = React.useContext(ToolCtx);
  if (c) c.pts.push({x, y});
  return null;
};
/** the paint a film's tool lays the drawings down in, if it paints */
const paintOn = (tool?: Tool) => (tool?.kind === 'brush' && tool.paint ? tool.paint : null);

/** the drawing tool wherever the pages put it this frame, over the pages (rendered after them) */
const ToolLayer: React.FC<{c: {pts: {x: number; y: number}[]}; tool?: Tool; turn: number}> = ({c, tool, turn}) => (
  <>{c.pts.map((pt, i) => <ToolAt key={i} x={pt.x} y={pt.y} tool={tool} turn={turn} {...(paintOn(tool) ? {ink: brushInk(paintOn(tool)!)} : {})} />)}</>
);

/** One page with everything drawn on it up to `frame`, placed at its slot in the open book.
 *  `stub`: a page torn out before it left its stub lying on this page. */
const Page: React.FC<{side: Side; slots: Slot[]; frame: number; id: string; pencil?: boolean; stub?: boolean; gid?: string}> = ({side, slots, frame, id, pencil, stub, gid}) => {
  const pt = pencil && slots.length ? pencilAt(slots, frame, {x: PW + 420 - pageX(side), y: PH + 260}, fxTip(slots)) : null;
  return (
    <>
      {/* (`gid`: a name for the page's paper and drawing, for a draught's lifted corner to copy) */}
      <g id={gid} transform={`translate(${pageX(side)} 0)`}>
        <Paper side={side} />
        <Strokes frame={frame} slots={slots} idPrefix={id} turn={React.useContext(ShadowCtx)} />
      </g>
      {stub && <Stub side={side} id={id} />}
      {pt && <ToolPoint x={pt.x + pageX(side)} y={pt.y} />}
    </>
  );
};

/* ---------------- the page stacks ---------------- */

/** a stack's edge thickness for the sheets lying on that side (surface.ts STACK) */
const stackT = (sheets: number, total: number) =>
  STACK.min + STACK.block * (STACK.from + STACK.span * Math.min(1, Math.max(0, sheets / Math.max(1, total))));
const T0 = 5; // at the spine the binding pinches both stacks to the same thin edge

/** The outline of the page block under one page: pinched at the spine, curving out to its own
 *  thickness, the outer corner rounded. */
const blockShape = (side: Side, t: number) => {
  const out = side === 'left' ? -1 : 1;
  const xo = out * PW;
  return `M0 0 L${xo} 0 L${xo + out * t} ${t * 0.5} L${xo + out * t} ${PH} A${t} ${t} 0 0 ${out > 0 ? 1 : 0} ${xo} ${PH + t} ` +
    `L${xo * 0.3} ${PH + t} C${xo * 0.14} ${PH + t} ${xo * 0.06} ${PH + T0} 0 ${PH + T0} Z`;
};

/**
 * The page block under one open page: an even sliver of sheet edges along the outer side and the
 * bottom. One sheet edge every 3 units of thickness, the deepest fading in as the stack grows, so a
 * stack never gains or loses a line in one frame.
 */
const Block: React.FC<{side: Side; t: number}> = ({side, t}) => {
  const out = side === 'left' ? -1 : 1;
  const xo = out * PW;
  const rim = (k: number) => {
    const k0 = (T0 * k) / t;
    return `M0 ${PH + k0} C${xo * 0.06} ${PH + k0} ${xo * 0.14} ${PH + k} ${xo * 0.3} ${PH + k} ` +
      `L${xo} ${PH + k} A${k} ${k} 0 0 ${out > 0 ? 0 : 1} ${xo + out * k} ${PH} L${xo + out * k} ${k * 0.5 + 6}`;
  };
  const lines: React.ReactNode[] = [];
  for (let k = 3; k < t; k += 3) {
    lines.push(<path key={k} d={rim(k)} fill="none" stroke="#cbbfa4" strokeWidth={1.4} opacity={0.85 * Math.min(1, (t - k) / 3)} />);
  }
  return (
    <>
      <path d={blockShape(side, t)} fill="#e7e0cf" />
      {lines}
    </>
  );
};

/** The pages stand above the boards: the two stacks' own outlines, offset down-right and blurred. */
const StackShadow: React.FC<{tl: number; tr: number}> = ({tl, tr}) => (
  <g transform={`translate(${shadowAt(8, 12, React.useContext(ShadowCtx)).join(' ')})`} opacity={0.55} filter="url(#dk-cast)">
    <path d={blockShape('left', tl)} fill="#120a05" />
    <path d={blockShape('right', tr)} fill="#120a05" />
  </g>
);

/** Sheets lying on the left at frame f: during a turn they move across with it, gradually. */
const sheetsAt = (S: Schedule, f: number) => {
  const st = stateAt(S, f);
  if (st.turn) {
    const tr = st.turn;
    return tr.fromSheets + (tr.toSheets - tr.fromSheets) * stackProgress(tr.kind, st.p, tr.sheets);
  }
  let n = S.arrivals[0].sheets;
  for (const a of S.arrivals) if (a.at <= f) n = a.sheets;
  return n;
};

/* ---------------- riffle and bulk ---------------- */

/** what lies on a sheet's face: the drawings of one page, or nothing (a blank sheet) */
type Face = {slots: Slot[]; id: string; stub?: boolean} | null;

/**
 * One sheet swinging about the spine at angle th. Its face is drawn with the same Page as the page
 * under it, so lying flat it is pixel for pixel that page; the gutter shade fades in as it lies
 * down, its own fold shading, edge line and cast shadow fade in as it stands up. `inner`: a sheet
 * inside a block, toned so the block's thickness shows as a band of sheet edges.
 */
const SwingSheet: React.FC<{th: number; id: string; frame: number; right: Face; left: Face; inner?: boolean}> = ({th, id, frame, right, left, inner}) => {
  const g = fanSheet(th, PW, PH);
  const cast = shadowAt(16 * g.sn, 20 * g.sn, React.useContext(ShadowCtx));
  const face = g.side === 'right' ? right : left;
  const flat = Math.abs(g.c) ** 3;
  const edge = Math.min(1, g.steep * 4);
  const ex = g.ex || 1;
  return (
    <>
      {g.steep > 0.005 && (
        <path d={`M0 0 L${ex * 0.9} ${-30 * g.sn} L${ex * 0.9} ${PH + 30 * g.sn} L0 ${PH}Z`} fill="#2a1c10" opacity={0.22 * g.steep}
          transform={`translate(${cast[0]} ${cast[1]})`} filter="url(#dk-castWide)" />
      )}
      <defs>
        <clipPath id={`sw-${id}`}><path d={g.d} /></clipPath>
        <linearGradient id={`swf-${id}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={ex} y2={0}>
          <stop offset={0} stopColor="#000" stopOpacity={0.4 * g.steep} />
          <stop offset={0.45} stopColor="#000" stopOpacity={0.12 * g.steep} />
          <stop offset={0.8} stopColor="#fff" stopOpacity={0.18 * g.steep} />
          <stop offset={1} stopColor="#000" stopOpacity={0.25 * g.steep} />
        </linearGradient>
      </defs>
      <g clipPath={`url(#sw-${id})`}>
        <g transform={g.content}>
          <Page side={g.side} slots={face?.slots ?? []} frame={frame} id={`${id}${face?.id ?? ''}`} stub={face?.stub} />
        </g>
        <rect x={-330} y={-200} width={660} height={PH + 400} fill="url(#dk-spineU)" opacity={flat} />
        <path d={g.d} fill={`url(#swf-${id})`} />
        {inner && <path d={g.d} fill="#d9cfb8" opacity={0.5 * g.steep} />}
      </g>
      <path d={`M${g.ex} ${g.top} L${g.ex} ${g.bot}`} stroke="#bfb293" strokeWidth={2.2} opacity={edge} />
    </>
  );
};

/** the sheets of a riffle or a block, drawn so the ones nearest upright lie on top of their side */
const drawOrder = <T extends {th: number}>(list: T[]) => [
  ...list.filter((x) => Math.cos(x.th) >= 0).sort((a, b) => a.th - b.th),
  ...list.filter((x) => Math.cos(x.th) < 0).sort((a, b) => b.th - a.th),
];

const BLOCK_LAYERS = 9;

/**
 * A riffle or a bulk turn in progress. The first sheet to lift carries the page it lifts from; the
 * last to land carries the page it lands as; the sheets between are blank. Under them: on the side
 * they leave, the next blank sheet until the last has lifted, then the new spread's page; on the
 * side they land on, the old page until the first lands, then blank backs, then the new page.
 */
const SwingTurn: React.FC<{tr: Turn; p: number; frame: number; get: (s: number, side: Side) => Slot[]; stub: (s: number, side: Side) => boolean; total: number}> = ({tr, p, frame, get, stub, total}) => {
  const dep: Side = tr.dir > 0 ? 'right' : 'left';
  const arr: Side = tr.dir > 0 ? 'left' : 'right';
  const n = tr.kind === 'riffle' ? tr.sheets : 1;
  const us = tr.kind === 'riffle' ? riffleProgress(p, n) : [p];
  const lifted = us.filter((u) => u > 0).length;
  const landed = us.filter((u) => u >= 1).length;
  const depBase = lifted >= n ? get(tr.to, dep) : lifted === 0 ? get(tr.from, dep) : [];
  const arrBase = landed === 0 ? get(tr.from, arr) : landed >= n ? get(tr.to, arr) : [];
  const fromFace: Face = {slots: get(tr.from, dep), id: `f${tr.from}`, stub: stub(tr.from, dep)};
  const toFace: Face = {slots: get(tr.to, arr), id: `t${tr.to}`, stub: stub(tr.to, arr)};
  type Item = {th: number; id: string; right: Face; left: Face; inner?: boolean};
  const items: Item[] = [];
  us.forEach((u, i) => {
    if (u <= 0 || u >= 1) return;
    const e = swingEase(u);
    const th = (tr.dir > 0 ? e : 1 - e) * Math.PI;
    const departing = i === 0 ? fromFace : null;
    const arriving = i === n - 1 ? toFace : null;
    items.push({th, id: `s${i}`, right: dep === 'right' ? departing : arriving, left: dep === 'left' ? departing : arriving});
  });
  let sheets: React.ReactNode;
  if (tr.kind === 'bulk' && items.length) {
    // the block's sheets fan by a tiny angle beyond its top sheet, towards the flatter side, so its
    // thickness shows as a band of edges in the air and collapses to nothing lying on a stack; the
    // top sheet is drawn last, over its own block
    const top = items[0];
    const spread = (Math.abs(tr.toSheets - tr.fromSheets) / Math.max(1, total)) * 0.09 * Math.sin(top.th);
    const away = top.th < Math.PI / 2 ? -1 : 1;
    const inner: Item[] = [];
    for (let i = BLOCK_LAYERS - 1; i >= 1; i--) inner.push({th: top.th + (away * spread * i) / (BLOCK_LAYERS - 1), id: `b${i}`, right: null, left: null, inner: true});
    sheets = (
      <>
        {drawOrder(inner).map((x) => <SwingSheet key={x.id} {...x} frame={frame} />)}
        <SwingSheet key="top" {...top} frame={frame} />
      </>
    );
  } else {
    sheets = drawOrder(items).map((x) => <SwingSheet key={x.id} {...x} frame={frame} />);
  }
  return (
    <>
      <Page side={dep} slots={depBase} frame={frame} id={`d${tr.from}`} stub={lifted >= n ? stub(tr.to, dep) : lifted === 0 && stub(tr.from, dep)} />
      <Page side={arr} slots={arrBase} frame={frame} id={`a${tr.from}`} stub={landed >= n ? stub(tr.to, arr) : landed === 0 && stub(tr.from, arr)} />
      <SpineShade line={false} />
      {sheets}
    </>
  );
};

/* ---------------- tearing a page out ---------------- */

/** what was drawn on the torn sheet: since the page's previous tear (if any), before this one */
const tornSlots = (S: Schedule, tear: Tear) => {
  const prev = tearOf(S, tear.spread, tear.side, tear.start - 1);
  return (S.pages[tear.spread]?.[tear.side] ?? []).filter((x) => x.start < tear.start && (!prev || x.start >= prev.start));
};

/** Under the gutter shade: the facing page, the page revealed under the torn one, and the stub. */
const TearUnder: React.FC<{tear: Tear; frame: number; S: Schedule; get: (s: number, side: Side) => Slot[]; stub: (s: number, side: Side) => boolean}> = ({tear, frame, S, get, stub}) => {
  const other: Side = tear.side === 'left' ? 'right' : 'left';
  const {r, away} = tearState((frame - tear.start) / (tear.end - tear.start));
  return (
    <>
      <Page side={other} slots={get(tear.spread, other)} frame={frame} id={`tu${tear.spread}${other[0]}`} stub={stub(tear.spread, other)} />
      <Page side={tear.side} slots={get(tear.spread, tear.side)} frame={frame} id={`tr${tear.spread}${tear.side[0]}`} />
      {/* the stub reaches a little under the piece, so the page looks whole until it rips */}
      <Stub side={tear.side} id={`tearing${tear.start}`} under={6} frame={frame} slots={tornSlots(S, tear)} edge={away > 0 ? PH : r * PH} />
    </>
  );
};

/**
 * Over the gutter shade: the torn piece. While the rip runs down, the loose top swings about the
 * rip front and the still-attached part leans with the pull, strip by strip about its own point on
 * the tear line (so it stays attached), strongly just below the front, not at all at the bottom.
 * Then the free page slides off the book. One shadow throughout: the piece's own outline, cut a
 * blur's width below the front (never at it), growing softer, darker and further as it lifts.
 */
const TearPiece: React.FC<{tear: Tear; frame: number; S: Schedule}> = ({tear, frame, S}) => {
  const sx = tear.side === 'left' ? -1 : 1;
  const {r, away, swing, k} = tearState((frame - tear.start) / (tear.end - tear.start));
  const slots = tornSlots(S, tear);
  const turn = React.useContext(ShadowCtx);
  const py = r * PH;
  const px = sx * tearX(py);
  const outline = piecePath(sx);
  const id = `tp${tear.start}`;
  const body = (key: string) => (
    <>
      <clipPath id={`${id}-pc-${key}`}><path d={outline} /></clipPath>
      <g clipPath={`url(#${id}-pc-${key})`}>
        <Page side={tear.side} slots={slots} frame={frame} id={`${id}${key}`} />
        <rect x={-330} y={0} width={660} height={PH} fill="url(#dk-spineU)" opacity={1 - k} />
      </g>
      <TornEdge sx={sx} dx={1.5} yMax={away > 0 ? PH : py} />
    </>
  );
  const shadow = (tf: string, strength: number) => {
    const [ox, oy] = shadowAt(sx * (4 + 26 * k), 6 + 34 * k, turn);
    return <path d={outline} fill="#1a1008" opacity={(0.25 + 0.15 * k) * strength} filter={`url(#${id}-blur)`}
      transform={`${tf} translate(${ox.toFixed(3)} ${oy.toFixed(3)})`} />;
  };
  let parts: React.ReactNode;
  if (away <= 0) {
    const rot = `rotate(${(sx * swing).toFixed(4)} ${px.toFixed(2)} ${py.toFixed(2)})`;
    const strips: React.ReactNode[] = [];
    if (py < PH) {
      const N = 48;
      const h = PH / N;
      // bottom strips first: each strip above leans a little more and lies over the one below
      for (let i = N - 1; i >= 0; i--) {
        const y0 = i * h;
        const y1 = y0 + h;
        if (y1 <= py) continue;
        const ya = Math.max(y0, py);
        const yc = (ya + y1) / 2;
        strips.push(
          <g key={i} transform={`rotate(${(sx * lean(yc, py, swing)).toFixed(4)} ${(sx * tearX(yc)).toFixed(2)} ${yc.toFixed(2)})`}>
            <clipPath id={`${id}-rg-s${i}`}><rect x={-PW - 10} y={ya} width={2 * PW + 20} height={y1 - ya + 1.2} /></clipPath>
            <g clipPath={`url(#${id}-rg-s${i})`}>{body(`b${i}`)}</g>
          </g>,
        );
      }
    }
    parts = (
      <>
        {r > 0 && (
          <g transform={rot}>
            <clipPath id={`${id}-rg-sh`}><rect x={-PW - 200} y={-200} width={2 * PW + 400} height={py + 400} /></clipPath>
            <g clipPath={`url(#${id}-rg-sh)`}>{shadow('', r)}</g>
          </g>
        )}
        {strips}
        {r > 0 && (
          <g transform={rot}>
            <clipPath id={`${id}-rg-up`}><rect x={-PW - 60} y={-200} width={2 * PW + 120} height={py + 200} /></clipPath>
            <g clipPath={`url(#${id}-rg-up)`}>{body('up')}</g>
          </g>
        )}
      </>
    );
  } else {
    const tf = awayTransform(sx, swing, away);
    parts = (
      <>
        {shadow(tf, 1)}
        <g transform={tf}>{body('away')}</g>
      </>
    );
  }
  return (
    <>
      <defs>
        <filter id={`${id}-blur`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={4 + 18 * k} /></filter>
      </defs>
      {parts}
    </>
  );
};

/* ---------------- the vertical (Shorts / Reels) camera ---------------- */
const PAGE_VIEW = PW + 90; // width of the view on one page (a little paper either side)
const SPREAD_VIEW = 2 * PW + 150; // the whole open book
/** the desk top is drawn over y DESK_Y0..DESK_Y1 (desk.ts, deskTops.ts); beyond that it is mirrored */
const DESK_Y0 = -1000, DESK_Y1 = 2400;
/** the mirrored copies are folded a little inside the edge, under the desk, so the textures' soft
 *  filtered borders lie over the copy rather than the bare background */
const MIRROR_TUCK = 40;
/**
 * For each frame: the view's centre x and width. On a page the pencil is drawing (or about to
 * draw) the camera frames that page; while pages turn it pulls back to the whole spread; the path
 * is smoothed so it glides, never jumps.
 */
const tallCamera = (S: Schedule, total: number, pages?: Pages) => {
  // a surface other than the notebook: each side's page where that surface puts it
  const pageCx = (side: Side) => (pages ? pages[side].x + pages[side].s * PW / 2 : side === 'left' ? -PW / 2 : PW / 2);
  const pageView = pages ? pages.left.s * PW + 90 : PAGE_VIEW;
  const cx: number[] = [];
  const w: number[] = [];
  let lastSide: Side = 'left';
  for (let f = 0; f < total; f++) {
    const st = stateAt(S, Math.min(f, S.end));
    if (st.turn || f >= S.end) {
      cx.push(0);
      w.push(SPREAD_VIEW);
      continue;
    }
    const pg = S.pages[st.spread];
    // a page being torn out: frame it from just before the rip, and stay on it afterwards until
    // something new is drawn (the drawing after a tear goes onto the page it revealed; strokes
    // made before the tear must not pull the camera back across the spread)
    let since = -Infinity;
    let tornSide: Side | null = null;
    for (const t of S.tears) if (t.spread === st.spread && f >= t.start - 25 && t.start > since) { since = t.start; tornSide = t.side; }
    // the side of the latest stroke begun (looking slightly ahead, so the camera arrives first)
    let best = -Infinity;
    for (const side of ['left', 'right'] as const) {
      for (const sl of pg?.[side] ?? []) if (sl.start >= since && sl.start <= f + 20 && sl.start > best) { best = sl.start; lastSide = side; }
    }
    if (tornSide && best === -Infinity) {
      lastSide = tornSide;
      cx.push(pageCx(tornSide));
      w.push(pageView);
      continue;
    }
    // nothing begun yet on this spread: frame the page the pencil will start on (not the page the
    // camera happened to be on before the turn, which would show an empty page, then pan across)
    if (best === -Infinity) {
      let first = Infinity;
      for (const side of ['left', 'right'] as const) {
        for (const sl of pg?.[side] ?? []) if (sl.start > f && sl.start < first) { first = sl.start; lastSide = side; }
      }
    }
    cx.push(pageCx(lastSide));
    w.push(pageView);
  }
  // no ping-pong: a stay on one page shorter than MIN_STAY between stays on the other page (the
  // action hopping across the spread) is shown as the whole spread instead, merged with its
  // neighbours, so the camera pulls back once rather than panning left-right-left
  const MIN_STAY = 140;
  for (let pass = 0; pass < 4; pass++) {
    const runs: {a: number; b: number; v: number}[] = [];
    for (let f = 0; f < cx.length; f++) {
      const v = w[f] > pageView + 1 ? 0 : Math.sign(cx[f]);
      if (runs.length && runs[runs.length - 1].v === v) runs[runs.length - 1].b = f + 1;
      else runs.push({a: f, b: f + 1, v});
    }
    let changed = false;
    for (let i = 1; i < runs.length - 1; i++) {
      const r = runs[i];
      // a short stay on one page with the other page (or the whole spread) on either side
      if (r.v !== 0 && r.b - r.a < MIN_STAY && (runs[i - 1].v !== r.v || runs[i + 1].v !== r.v) && (runs[i - 1].v === -r.v || runs[i + 1].v === -r.v || runs[i - 1].v === 0 && runs[i + 1].v === 0)) {
        for (let f = r.a; f < r.b; f++) { cx[f] = 0; w[f] = SPREAD_VIEW; }
        changed = true;
      }
    }
    if (!changed) break;
  }
  return {cx: blur(blur(blur(cx, 10), 10), 10), w: blur(blur(blur(w, 10), 10), 10)};
};
export const tallCameraFor = (S: Schedule, total: number, pages?: Pages) => tallCamera(S, total, pages);
const CAMERAS = new WeakMap<Schedule, ReturnType<typeof tallCamera>>();
/** the same for a surface other than the notebook, per schedule and surface */
const SURF_CAMERAS = new WeakMap<Schedule, Map<string, ReturnType<typeof tallCamera>>>();

export type BookLayout = 'wide' | 'tall';

/** Music level: one steady level under the whole film (no ducking under the voice, which only
 *  makes the music pump), faded out over the last two seconds. */
const MUSIC_LEVEL = 0.6;
const musicVolume = (film: BookFilm, f: number) =>
  MUSIC_LEVEL * interpolate(f, [film.total - 60, film.total - 2], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** sheets in the whole book: the film's own count, or a little more than the story ever turns */
const bookSheets = (film: BookFilm) => film.sheets ?? film.S.maxSheets + Math.max(4, Math.round(film.S.maxSheets * 0.25));

export const Book: React.FC<{film: BookFilm; outroText?: {title: string; sub?: string}; layout?: BookLayout}> = ({film, outroText, layout = 'wide'}) => {
  const {width: screenW, height: screenH} = useVideoConfig();
  const frame = useCurrentFrame();
  const {S} = film;
  // what the film draws on: null for the notebook (everything below as always)
  const surf = surfaceOf(film.surface);
  const surfPages = surf ? pagesOf(surf) : undefined;
  const f = Math.min(frame, S.end);
  const st = stateAt(S, f);
  // a page shows only what was drawn since it was last torn out; a stub lies on it afterwards
  const get = (spread: number, side: Side) => {
    const t = tearOf(S, spread, side, f);
    const sl = S.pages[spread]?.[side] ?? [];
    return t ? sl.filter((x) => x.start >= t.start) : sl;
  };
  const stub = (spread: number, side: Side) => {
    const t = tearOf(S, spread, side, f);
    return !!t && f >= t.end;
  };
  const tr = st.turn;
  const peel = tr && tr.kind === 'peel' ? tr : null;
  const geo = peel ? turnGeometry(turnEase(st.p), peel.dir, PW, PH) : null;
  // turn shading fades in as the sheet lifts and out as it lands, and the spine shadow on top of
  // the book fades the opposite way, so nothing pops on the first or last frame of a turn
  const k = peel && geo ? Math.min(1, 3 * Math.sin(Math.PI * Math.min(1, Math.max(0, st.p)))) : 0;
  // how high the turning sheet still stands as it comes down to land (1 until it passes upright,
  // then down to 0 lying flat): the shadow it throws on the page it uncovers and the light on its
  // bend go with it, and the gutter's shade comes onto it
  const up = peel && geo ? (st.p < 0.5 ? 1 : Math.sin(Math.PI * Math.min(1, turnEase(st.p))) ** 0.7) : 0;

  // view: the open book centred on a 16:9 desk
  let cy = PH / 2 + 10;
  let VW = VW0;
  let VH = VH0;
  let vx = 0;
  // the wide camera's tilt: the scene turns about the view's centre (the vignette with it, as it
  // zooms with the scene in the tall layout; the outro card stays on the screen, and the camera is
  // back in the locked frame before the outro begins)
  let roll = 0;
  const wide = layout === 'wide' ? wideCameraFor(S, film.total, film.camera, surfPages) : null;
  if (wide) {
    const i = Math.min(frame, wide.cx.length - 1);
    // a main object moved or resized: the camera's push-ins follow it (the whole-desk frame stays)
    const v = placeView({cx: wide.cx[i], cy: wide.cy[i], w: wide.w[i]}, film.place, false);
    VW = v.w;
    VH = (VW * VH0) / VW0;
    vx = v.cx;
    cy = v.cy;
    roll = wide.roll[i];
  }
  if (layout === 'tall') {
    let cam: ReturnType<typeof tallCamera>;
    if (surfPages) {
      if (!SURF_CAMERAS.has(S)) SURF_CAMERAS.set(S, new Map());
      const m = SURF_CAMERAS.get(S)!;
      const key = `${film.total}|${JSON.stringify(surfPages)}`;
      if (!m.has(key)) m.set(key, tallCamera(S, film.total, surfPages));
      cam = m.get(key)!;
    } else {
      if (!CAMERAS.has(S)) CAMERAS.set(S, tallCamera(S, film.total));
      cam = CAMERAS.get(S)!;
    }
    const i = Math.min(frame, cam.cx.length - 1);
    // the tall camera is always on the pages: it follows a moved or resized main object
    const v = placeView({cx: cam.cx[i], cy, w: cam.w[i]}, film.place, true);
    VW = v.w;
    VH = (VW * screenH) / screenW;
    vx = v.cx;
    cy = v.cy;
  }

  // the film's framing: zoomed out to show more of the desk, or in, and shifted
  if (film.framing) {
    const v = frameView({cx: vx, cy, w: VW}, film.framing);
    VH = (VH * v.w) / VW;
    VW = v.w; vx = v.cx; cy = v.cy;
  }

  // the light: its look this frame and how far it turns the shadows (none: everything as always)
  const moods = moodTrackFor(S, film.total, film.light);
  // ambient life (null without any): a burning tea light takes the light over
  // the 9:16 picture lays the desk's objects above and below the main object (theme.ts); the effects
  // that follow them (steam, shavings, a phone) follow them there
  const sceneFilm = React.useMemo(() => (layout === 'tall' ? {...film, tall: true} : film), [film, layout]);
  const amb = ambientFor(sceneFilm);
  const light0 = moods ? moods[Math.min(frame, moods.length - 1)] : null;
  const light = amb ? ambientLight(amb, frame, light0) : light0;
  const turn = light ? light.turn : 0;
  const dither = amb ? ambientDither(amb, frame, light) : 0;
  // the desk, its props, the cover, band and ribbon for this film, with their shadows from the light
  // (a phone with story beats and a mug with coffee are drawn every frame by ambient.ts, so they are left out
  // of the desk)
  const live = amb ? [...(amb.beats.length ? amb.phones.map((p) => p.id) : []), ...(amb.coffee ? ['mug'] : [])] : [];
  const scene = sceneSVG(live.length ? {...sceneFilm, liveProps: live} : sceneFilm, turn);
  const placeTf = isPlaced(film.place) ? placeTransform(film.place) : undefined;
  // where the pages put the drawing tool this frame (collected as they render, drawn after them)
  const tools: {pts: {x: number; y: number}[]} = {pts: []};
  // a brush in paint lays every drawing down in paint (pencil/paint.ts); one object per film, so the
  // strokes' memo holds
  const paintKey = JSON.stringify(paintOn(film.tool) ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const paint = React.useMemo(() => paintOn(film.tool), [paintKey]);
  // the folded flap's shadow is a centred blur under the default light; a moved light pushes it
  // away from itself by the difference
  const flapShift = turn ? `translate(${14 * (Math.cos(SHADOW0 + turn) - Math.cos(SHADOW0))} ${14 * (Math.sin(SHADOW0 + turn) - Math.sin(SHADOW0))})` : undefined;

  // the page stacks: sheets on the left and right, moving across gradually during any turn
  const total = surf?.pages ?? bookSheets(film);
  const left = sheetsAt(S, f);
  const tl = stackT(left, total);
  const tR = stackT(total - left, total);

  // what lies where
  const a = st.spread;
  const tearing = tr ? null : S.tears.find((t) => t.spread === a && f >= t.start && f < t.end) ?? null;
  // a draught lifting the right page's outer corner (never over a turn, a tear or another surface)
  const pageLift = !!amb && !tr && !tearing && !surf && pageFlapOn(amb, f);
  let base: React.ReactNode;
  if (tearing) {
    base = <TearUnder tear={tearing} frame={f} S={S} get={get} stub={stub} />;
  } else if (tr && !peel) {
    base = <SwingTurn tr={tr} p={st.p} frame={f} get={get} stub={stub} total={total} />;
  } else if (!peel || !geo) {
    base = (
      <>
        {/* one pencil for both pages: across a short pause from one page to the other it glides
            between them (draw.ts handOff); otherwise each page places its own */}
        {(() => {
          const ho = handOff([{slots: get(a, 'left'), map: (p) => ({x: p.x + pageX('left'), y: p.y})}, {slots: get(a, 'right'), map: (p) => ({x: p.x + pageX('right'), y: p.y})}], f);
          return <>
            <Page side="left" slots={get(a, 'left')} frame={f} id={`s${a}l`} pencil={!ho} stub={stub(a, 'left')} />
            <Page side="right" slots={get(a, 'right')} frame={f} id={`s${a}r`} pencil={!ho} stub={stub(a, 'right')} gid={pageLift ? PAGE_FLAP_IDS.page : undefined} />
            {ho && <ToolPoint x={ho.x} y={ho.y} />}
          </>;
        })()}
      </>
    );
  } else {
    const fwd = peel.dir === 1;
    const still: Side = fwd ? 'left' : 'right'; // the page that does not move
    const moving: Side = fwd ? 'right' : 'left';
    const backSide: Side = fwd ? 'left' : 'right'; // where the sheet's back ends up
    base = (
      <>
        <Page side={still} slots={get(peel.from, still)} frame={f} id={`s${peel.from}${still[0]}`} stub={stub(peel.from, still)} />
        {/* revealed underneath: the next spread's page on the moving side */}
        <Page side={moving} slots={get(peel.to, moving)} frame={f} id={`s${peel.to}${moving[0]}u`} stub={stub(peel.to, moving)} />
        {/* shadow of the lifted sheet on the revealed page */}
        <path d={polyD(geo.flat.length ? sheetRect(moving) : [])} fill="url(#under-shadow)" clipPath="url(#reveal-clip)" opacity={k * up} />
        <clipPath id="reveal-clip"><path d={polyD(sheetRect(moving))} /></clipPath>
        {/* the part of the sheet still flat */}
        <clipPath id="flat-clip"><path d={polyD(geo.flat)} /></clipPath>
        <g clipPath="url(#flat-clip)">
          <Page side={moving} slots={get(peel.from, moving)} frame={f} id={`s${peel.from}${moving[0]}`} stub={stub(peel.from, moving)} />
        </g>
        {/* under the flap; together with the fading one on top it adds up to the usual shadow */}
        <SpineShade opacity={k} />
        {/* the folded flap: its back is the next spread's page on the other side */}
        <path d={polyD(geo.flap)} fill="#000" opacity={(peel.pages > 1 ? 0.34 : 0.22) * Math.max(k * up, 0)} filter="url(#flap-shadow)" transform={flapShift} />
        {/* a block of pages turned together: its thickness shows as stacked sheet edges under the flap */}
        {peel.pages > 1 && Array.from({length: Math.min(8, peel.pages + 2)}, (_, i) => {
          const o = (Math.min(8, peel.pages + 2) - i) * 3.2;
          return <path key={i} d={polyD(geo.flap)} transform={`translate(${-geo.n.x * o} ${-geo.n.y * o + o * 0.35})`}
            fill={i % 2 ? '#efeadd' : '#e4ddcc'} stroke="#cbbfa4" strokeWidth={1.4} opacity={k} />;
        })}
        <clipPath id="flap-clip"><path d={polyD(geo.flap)} /></clipPath>
        <g clipPath="url(#flap-clip)">
          <g transform={geo.backMatrix}>
            <Page side={backSide} slots={get(peel.to, backSide)} frame={f} id={`s${peel.to}${backSide[0]}b`} stub={stub(peel.to, backSide)} />
          </g>
          <path d={polyD(geo.flap)} fill="url(#flap-shade)" opacity={k} />
          {/* the gutter's shade comes onto the sheet as it lands (the page it uncovers has it all
              along), so no step in tone runs down the fold */}
          <SpineShade opacity={k * (1 - up)} line={false} />
        </g>
        <defs>
          {/* the lifted sheet's shadow on the page it uncovers: as wide and as dark as the sheet is
              high, so it melts into the gutter shade as the sheet lands; it starts a little below
              its darkest at the fold, so the fold never reads as a drawn line */}
          <linearGradient id="under-shadow" gradientUnits="userSpaceOnUse"
            x1={geo.fold.x} y1={geo.fold.y} x2={geo.fold.x + geo.n.x * (110 + 150 * up)} y2={geo.fold.y + geo.n.y * (110 + 150 * up)}>
            <stop offset="0" stopColor="#000" stopOpacity={0.07} />
            <stop offset="0.12" stopColor="#000" stopOpacity={0.2} />
            <stop offset="0.4" stopColor="#000" stopOpacity={0.08} />
            <stop offset="1" stopColor="#000" stopOpacity={0} />
          </linearGradient>
          {/* the turning sheet's curve: a soft shade into the fold, then the light catching the bend
              (both as strong as the sheet is high, so a landing sheet is just paper) */}
          <linearGradient id="flap-shade" gradientUnits="userSpaceOnUse"
            x1={geo.fold.x} y1={geo.fold.y} x2={geo.fold.x - geo.n.x * 600} y2={geo.fold.y - geo.n.y * 600}>
            <stop offset="0" stopColor="#000" stopOpacity={0.12 * up} />
            <stop offset="0.04" stopColor="#000" stopOpacity={0.04 * up} />
            <stop offset="0.1" stopColor="#fff" stopOpacity={0.28 * up} />
            <stop offset="0.3" stopColor="#fff" stopOpacity={0.05 * up} />
            <stop offset="1" stopColor="#000" stopOpacity={0.08 * up} />
          </linearGradient>
        </defs>
      </>
    );
  }

  // a scribble with `shake` shakes the whole frame while it lasts (0 otherwise)
  const shake = tr ? {x: 0, y: 0} : shakeAt([...get(a, 'left'), ...get(a, 'right')], f);
  const outroIn = interpolate(frame, [S.end, S.end + 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const subIn = interpolate(frame, [S.end + 45, S.end + 75], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <PaperCtx.Provider value={film.paper ?? 'ruled'}>
    <ShadowCtx.Provider value={turn}>
    <AbsoluteFill
      style={{
        background: deskTone(film),
        scale: 1.004
      }}
    >
      <svg viewBox={`${vx - VW / 2 + shake.x} ${cy - VH / 2 + shake.y} ${VW} ${VH}`} width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <defs>
          <pattern id="rules" width={PW} height={72} patternUnits="userSpaceOnUse" y={14}>
            <rect width={PW} height={72} fill={PAPER} />
            <rect y={70} width={PW} height={2} fill={RULE} />
          </pattern>
          {/* squared and dotted paper: a 50-unit grid in the rules' blue, lines and dots */}
          {film.paper === 'grid' && (
            <pattern id="paper-grid" width={50} height={50} patternUnits="userSpaceOnUse" x={0} y={25}>
              <rect width={50} height={50} fill={PAPER} /><path d="M0 0 H50 M0 0 V50" stroke="#bcd0e6" strokeWidth={2} />
            </pattern>
          )}
          {film.paper === 'dots' && (
            <pattern id="paper-dots" width={50} height={50} patternUnits="userSpaceOnUse" x={0} y={0}>
              {/* the squared paper's spacing and blue, big enough to stay even when the page is drawn small */}
              <circle cx={25} cy={25} r={3.6} fill="#bccde2" />
            </pattern>
          )}
          <pattern id="grain" width={512} height={512} patternUnits="userSpaceOnUse">
            <image href={staticFile('paper-grain.png')} width={512} height={512} />
          </pattern>
          <filter id="flap-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={18} />
          </filter>
          <linearGradient id="spine" x1="0" x2="1">
            {SPINE_SHADOW.map(([o, a], i) => <stop key={i} offset={o} stopColor={SPINE_TONE} stopOpacity={a} />)}
          </linearGradient>
        </defs>
        <defs dangerouslySetInnerHTML={{__html: scene.defs}} />
        {amb && <defs dangerouslySetInnerHTML={{__html: AMBIENT_DEFS}} />}
        {surf && <defs dangerouslySetInnerHTML={{__html: SURFACE_DEFS}} />}
        <g transform={roll ? `rotate(${(-roll).toFixed(5)} ${vx.toFixed(4)} ${cy.toFixed(4)})` : undefined}>
        {/* the desk top beyond its drawn edges (y -1000..2400), mirrored at each edge so the planks
            run on without a seam: only where the picture reaches that far (a tall frame pulled back) */}
        {cy - VH / 2 < DESK_Y0 && <g transform={`matrix(1 0 0 -1 0 ${2 * (DESK_Y0 + MIRROR_TUCK)})`}><Raw svg={scene.top} /></g>}
        {cy + VH / 2 > DESK_Y1 && <g transform={`matrix(1 0 0 -1 0 ${2 * (DESK_Y1 - MIRROR_TUCK)})`}><Raw svg={scene.top} /></g>}
        {/* the desk and its props */}
        <Raw svg={scene.desk} />
        {/* the main object goes where it lies and as big as it is (as always, unless moved or resized):
            first the book's shadow on the desk, the two boards and the band's ends */}
        <g transform={placeTf}><Raw svg={scene.book} /></g>
        {/* the shavings, the tea light's flame, the watch's hands and a buzzing phone lie on the desk, under the pages */}
        {amb && <Raw svg={ambientDesk(amb, frame, turn, film.propOptions)} />}
        <PaintCtx.Provider value={paint}>
        <ToolCtx.Provider value={tools}>
        <g transform={placeTf}>
        {/* another surface draws itself where the notebook lies */}
        {surf ? <SurfaceScene S={S} surface={surf} frame={f} turn={turn} paper={film.paper ?? 'ruled'} left={left} total={total} get={get} stub={stub} /> : <>
        {/* the pages stand above the boards; the ribbon comes out from between them */}
        <StackShadow tl={tl} tr={tR} />
        <Raw svg={scene.ribbon} />
        <Block side="left" t={tl} />
        <Block side="right" t={tR} />
        {base}
        {!tr && <SpineShade />}
        {/* a draught lifts the page's outer corner: its drawing and paper copied, the next page under it */}
        {pageLift && <><defs><g id={PAGE_FLAP_IDS.under}><Paper side="right" /></g></defs><Raw svg={pageFlapSVG(amb!, f, turn)} /></>}
        {/* the eraser and the marker of the pencil's tricks, over both pages */}
        {!tr && <Tools pages={[{slots: get(a, 'left'), dx: -PW}, {slots: get(a, 'right'), dx: 0}]} frame={f} turn={turn} offY={PH + 560} />}
        {tearing && <TearPiece tear={tearing} frame={f} S={S} />}
        {peel && k < 1 && <SpineShade opacity={1 - k} />}
        {/* the binding line stays on top of riffling sheets: they are bound there */}
        {tr && !peel && <rect x={-1} y={0} width={2} height={PH} fill={SPINE_TONE} opacity={0.45} />}
        </>}
        {/* the drawing tool, over everything of the main object: no page can cover it */}
        <ToolLayer c={tools} tool={film.tool} turn={turn} />
        </g>
        </ToolCtx.Provider>
        </PaintCtx.Provider>
        {/* steam and the moth are in the air, over the pages */}
        {amb && <Raw svg={ambientAir(amb, frame, turn)} />}
        {/* the desk's edge darkening: over the drawn desk, stretched further wherever a tall
            frame sees past it (so it never lies across the desk as a band; it grows with the view,
            so nothing jumps) */}
        {cy - VH / 2 >= DESK_Y0 && cy + VH / 2 <= DESK_Y1 ? <Raw svg={VIGNETTE} /> : (() => {
          const y0 = Math.min(DESK_Y0, cy - VH / 2), y1 = Math.max(DESK_Y1, cy + VH / 2);
          return <rect x={-2400} y={y0} width={4800} height={y1 - y0} fill="url(#dk-vignette)" pointerEvents="none" />;
        })()}
        {light && <MoodLayers l={light} view={{x0: vx - VW, y0: cy - VH, x1: vx + VW, y1: cy + VH}} />}
        {/* the window's light, the rain on its glass, lightning, and the grain under a tea light */}
        {amb && <Raw svg={ambientTop(amb, frame, light, viewBox(vx, cy, VW, VH, roll))} />}
        </g>
      </svg>
      {/* a cloud's shade or the lamp's dip is soft and wide: a fine grain (a static noise picture, one pixel
          to a pixel, never a filter's noise) breaks up the steps of colour that would show as rings */}
      {dither > 0 && <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: `url(${staticFile(DITHER.file)}) repeat`,
        backgroundSize: `${DITHER.size}px ${DITHER.size}px`, imageRendering: 'pixelated', mixBlendMode: 'overlay', opacity: DITHER.opacity * dither}} />}
      {outroText && (
        <>
          <AbsoluteFill style={{background: `rgba(20,18,17,${0.75 * outroIn})`}} />
          <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 40}}>
            <div style={{fontFamily: HAND_FONT, fontWeight: 700, fontSize: Math.min(screenW, screenH) * 0.16, color: PAPER, opacity: outroIn,
              transform: `translateY(${(1 - outroIn) * 30}px)`}}>{outroText.title}</div>
            {outroText.sub && (
              <div style={{fontFamily: HAND_FONT, fontWeight: 500, fontSize: Math.min(screenW, screenH) * 0.053, color: '#f2c36b', opacity: subIn, textAlign: 'center'}}>
                {outroText.sub}
              </div>
            )}
          </AbsoluteFill>
        </>
      )}
      {film.voice && S.lines.map((l) => (
        <Sequence key={l.id} from={l.start} layout="none">
          <Audio src={staticFile(`${film.voice!.dir}/${l.id}.wav`)} />
        </Sequence>
      ))}
      {film.music && <Audio src={staticFile(film.music)} volume={(f) => musicVolume(film, f)} />}
      {film.voice?.outroLine && (
        <Sequence from={S.end + 34} layout="none">
          <Audio src={staticFile(`${film.voice.dir}/${film.voice.outroLine}.wav`)} />
        </Sequence>
      )}
    </AbsoluteFill>
    </ShadowCtx.Provider>
    </PaperCtx.Provider>
  );
};

/** the part of the scene in the frame, as an upright box round the (possibly tilted) view, a
 *  little larger */
const viewBox = (cx: number, cy: number, w: number, h: number, roll: number) => {
  const a = (Math.abs(roll) * Math.PI) / 180;
  const W = (w * Math.cos(a) + h * Math.sin(a)) * 1.04 + 40, H = (w * Math.sin(a) + h * Math.cos(a)) * 1.04 + 40;
  return {x: cx - W / 2, y: cy - H / 2, w: W, h: H};
};

const sheetRect = (side: Side) => {
  const x0 = pageX(side);
  return [{x: x0, y: 0}, {x: x0 + PW, y: 0}, {x: x0 + PW, y: PH}, {x: x0, y: PH}];
};

/**
 * The gutter, as in a photographed open book: each page curves gently down towards the binding,
 * so a very wide, very light shade spans the inner third of the page; only the last few
 * millimetres darken, and the pages meet in one crisp thin line. Neutral warm grey, low opacity,
 * many stops: it reads as the paper turning away from the light, never as a dirty band.
 */
const SPINE_W = 330; // half width of the gutter, book units (a third of the page)
const SPINE_TONE = '#5b5046';
const SPINE_SHADOW: [number, number][] = Array.from({length: 61}, (_, i) => {
  const t = i / 60;
  const d = Math.abs(t - 0.5) * 2; // 0 at the binding, 1 at the gutter edge
  // a long soft curve plus a short steep fall-off right at the binding
  return [t, 0.1 * (1 - d) ** 2 + 0.16 * Math.exp(-d / 0.045)];
});
const SpineShade: React.FC<{opacity?: number; line?: boolean}> = ({opacity = 1, line = true}) => (
  <g opacity={opacity}>
    <rect x={-SPINE_W} y={0} width={2 * SPINE_W} height={PH} fill="url(#spine)" />
    {line && <rect x={-1} y={0} width={2} height={PH} fill={SPINE_TONE} opacity={0.45} />}
  </g>
);

export {INK};

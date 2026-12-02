// The surfaces other than the notebook (surface.ts), drawn by Book.tsx in the notebook's place:
// loose sheets, a top-bound wire pad, a sketchbook open flat with its wire down the middle, a large
// art book, a stretched canvas. Ported from the approved mockup (scripts/mockups/template.html,
// buildSurfaces); where the notebook already does better (sheets that curl as they swing, page
// stacks that thin and thicken as pages turn, shadows that follow the mood light) these do the same.
//
// Every move is the step's own (timeline.ts): a plain turn, a flip-through, a bulk turn and a tear,
// forward and back. On a one-page surface a move back is the same move forward played backwards,
// so the last sheet off comes back first. Every shadow is offset with desk.ts shadowAt by the
// light's turn, outside any turn of its own object; nothing appears or goes in one frame: a sheet
// lying flat under another throws no shadow of its own, shadows come in as things lift and go as
// they land, and the deepest sheet of a pile fades as it is covered.
import React from 'react';
import type {Slot} from '../pencil/draw';
import {handOff, pencilAt} from '../pencil/draw';
import {PAPER} from '../pencil/art';
import {Strokes} from '../pencil/Journey';
import {ToolCtx} from './tool';
import {fxTip} from '../pencil/FxLayer';
import {Tools} from '../pencil/Tools';
import {shadowAt} from './desk';
import {stateAt, tearOf, type Schedule, type Side, type Tear, type Turn} from './timeline';
import {riffleProgress, swingEase, turnEase} from './turn';
import {STACK, SURFACE_COLORS, pagesOf, singlePage, wipeOf, type Place, type Surface, type SurfaceTexture, type Wipe} from './surface';
import type {PaperStyle} from './Book';

const PW = 1000;
const PH = 1300;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => { const c = clamp(t); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const n3 = (v: number) => v.toFixed(3);
const tr = (v: [number, number]) => `translate(${n3(v[0])} ${n3(v[1])})`;
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** stack edge thickness, as the notebook's (Book.tsx stackT): the thin block split between the two
 *  sides by how far through it the film is, never all on one side */
const stackT = (sheets: number, total: number) => STACK.min + STACK.block * (STACK.from + STACK.span * clamp(sheets / Math.max(1, total)));
/** a ragged torn edge from (x0, y0), `len` long, running down (vertical) or across */
const ragged = (x0: number, y0: number, len: number, vertical: boolean, amp = 1) => {
  let d = '';
  for (let k = 0; k <= len; k += 26) {
    const w = amp * (5 + 7 * Math.abs(Math.sin(k * 0.37)) + 4 * Math.sin(k * 0.11) + (amp > 1 ? 3 * Math.sin(k * 1.3) : 0));
    d += vertical ? ` L${(x0 + w).toFixed(1)} ${y0 + k}` : ` L${x0 + k} ${(y0 + w).toFixed(1)}`;
  }
  return d;
};
const reversePts = (d: string) => d.split(' L').filter(Boolean).reverse().map((q) => ` L${q}`).join('');

/** what Book.tsx hands a surface for one frame */
export type SurfaceProps = {
  S: Schedule; surface: Surface; frame: number; turn: number; paper: PaperStyle;
  /** sheets lying turned (the notebook's left stack) and in the whole block */
  left: number; total: number;
  get: (spread: number, side: Side) => Slot[]; stub: (spread: number, side: Side) => boolean;
};

/* ---------------- shared definitions ---------------- */

/** the patterns, gradients and filters of the surfaces (the desk's own, dk-*, are there too) */
export const SURFACE_DEFS = `
  <linearGradient id="sf-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#9aa1a9"/><stop offset="1" stop-color="#5f666e"/></linearGradient>
  <linearGradient id="sf-metalH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#9aa1a9"/><stop offset="1" stop-color="#5f666e"/></linearGradient>
  <linearGradient id="sf-metalV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3f5"/><stop offset=".5" stop-color="#9aa1a9"/><stop offset="1" stop-color="#5f666e"/></linearGradient>
  <pattern id="sf-tx-linen" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 3 H13 M0 9.5 H13" stroke="#fff" stroke-opacity=".3" stroke-width="2.4"/><path d="M3 0 V13 M9.5 0 V13" stroke="#000" stroke-opacity=".34" stroke-width="2.4"/></pattern>
  <pattern id="sf-tx-pebble" width="26" height="24" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="5" fill="#000" fill-opacity=".26"/><circle cx="19" cy="18" r="5.6" fill="#000" fill-opacity=".22"/><circle cx="4.6" cy="4.6" r="2.2" fill="#fff" fill-opacity=".24"/><circle cx="17.6" cy="16.6" r="2.4" fill="#fff" fill-opacity=".2"/></pattern>
  <pattern id="sf-chamois" width="22" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.6" fill="#8f6c3a" fill-opacity=".35"/><circle cx="16" cy="14" r="1.8" fill="#8f6c3a" fill-opacity=".3"/><circle cx="12" cy="4" r="1.1" fill="#fff" fill-opacity=".25"/><circle cx="3" cy="15" r="1.2" fill="#fff" fill-opacity=".2"/></pattern>
  <linearGradient id="sf-roll" x1="0" x2="1"><stop offset="0" stop-color="#cfcbbf"/><stop offset=".4" stop-color="#fbfaf6"/><stop offset=".7" stop-color="#ece9e0"/><stop offset="1" stop-color="#bdb8aa"/></linearGradient>
  <filter id="sf-goo" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="13" result="b"/><feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" result="g"/><feDropShadow in="g" dx="0" dy="0" stdDeviation="1.6" flood-color="#4fa9db"/></filter>
  <radialGradient id="sf-water"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".7" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <filter id="sf-lift" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="sf-sil" x="-30%" y="-30%" width="160%" height="160%"><feColorMatrix in="SourceAlpha" values="0 0 0 0 .08  0 0 0 0 .05  0 0 0 0 .02  0 0 0 .5 0"/><feGaussianBlur stdDeviation="7"/></filter>
  <linearGradient id="sf-curl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".05"/><stop offset=".74" stop-color="#fff" stop-opacity=".35"/><stop offset=".92" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  <pattern id="sf-weave" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#efe8d8"/><path d="M0 2 H9 M0 6.5 H9" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/><path d="M2 0 V9 M6.5 0 V9" stroke="#b9ab8c" stroke-opacity=".35" stroke-width="1.6"/></pattern>`;

/* ---------------- paper and ink ---------------- */

/** One page of paper in its own units (0..w, 0..h, the drawing's 1000 x 1300 at `ox`): the film's
 *  paper style, grain, the red margin of ruled and margin paper (by the outer edge on a two-page
 *  book, on the left of a single sheet), and on a book a faint shade towards the outer edge. */
const Paper: React.FC<{style: PaperStyle; side?: Side; book?: boolean}> = ({style, side, book}) => (
  <>
    <rect width={PW} height={PH} fill={style === 'ruled' ? 'url(#rules)' : style === 'grid' ? 'url(#paper-grid)' : PAPER} />
    {style === 'dots' && <rect x={50} y={50} width={PW - 100} height={PH - 100} fill="url(#paper-dots)" />}
    <rect width={PW} height={PH} fill="url(#grain)" opacity={0.06} style={{mixBlendMode: 'multiply'}} />
    {(style === 'ruled' || style === 'margin') && <rect x={book && side === 'right' ? PW - 99 : 96} width={3} height={PH} fill="#e3989b" opacity={0.85} />}
    {book && <rect width={PW} height={PH} fill={side === 'left' ? 'url(#dk-curlL)' : 'url(#dk-curlR)'} opacity={0.6} />}
  </>
);

/** the drawing on a page (its own units) up to `frame`, with the pencil and the pencil's tools
 *  when it is the page being drawn on; `turn`: the light's turn as seen in this page's frame */
/** `pencil`: where this page lies (its units to book units), when it is the page being drawn on;
 *  `toBook`: that mapping exactly, when the page lies otherwise (turned, or further down) */
/** the drawing tool at a point in book units, told straight to the tool layer (a hand-off between pages) */
const ToolHere: React.FC<{x: number; y: number}> = ({x, y}) => {
  const tools = React.useContext(ToolCtx);
  if (tools) tools.pts.push({x, y});
  return null;
};
const Ink: React.FC<{slots: Slot[]; frame: number; id: string; turn: number; pencil?: Place; tilt?: number; toBook?: (x: number, y: number) => {x: number; y: number}}> = ({slots, frame, id, turn, pencil, tilt = 0, toBook}) => {
  // the pencil rests off the paper where the notebook's does (book units 1420, 1560)
  const off = pencil ? {x: (1420 - pencil.x) / pencil.s, y: (1560 - pencil.y) / pencil.s} : {x: 0, y: 0};
  const pt = pencil && slots.length ? pencilAt(slots, frame, off, fxTip(slots)) : null;
  const t = turn - tilt;
  // the tool itself is drawn over the whole main object (Book.tsx ToolLayer): only say where
  const tools = React.useContext(ToolCtx);
  if (pt && pencil && tools) tools.pts.push(toBook ? toBook(pt.x, pt.y) : {x: pencil.x + pencil.s * pt.x, y: pencil.y + pencil.s * pt.y});
  return (
    <>
      <Strokes frame={frame} slots={slots} idPrefix={id} turn={t} />
      {pencil && <Tools pages={[{slots, dx: 0}]} frame={frame} turn={t} offY={PH + 560} />}
    </>
  );
};

/** a spread's left and right drawings as one page (one-page surfaces), in drawing order */
const MERGED = new WeakMap<Slot[], WeakMap<Slot[], Slot[]>>();
const merged = (a: Slot[], b: Slot[]) => {
  if (!b.length) return a;
  if (!a.length) return b;
  if (!MERGED.has(a)) MERGED.set(a, new WeakMap());
  const m = MERGED.get(a)!;
  if (!m.has(b)) m.set(b, [...a, ...b].sort((x, y) => x.start - y.start));
  return m.get(b)!;
};
const EMPTY: Slot[] = [];
const pageSlots = (S: Schedule, spread: number) => merged(S.pages[spread]?.left ?? EMPTY, S.pages[spread]?.right ?? EMPTY);
/** the latest tear of a spread (either side) begun by frame f */
const tearAt = (S: Schedule, spread: number, f: number) => {
  const a = tearOf(S, spread, 'left', f), b = tearOf(S, spread, 'right', f);
  return !a ? b : !b ? a : a.start > b.start ? a : b;
};
/** a one-page surface's page at frame f: what was drawn on it since it was last torn off */
const oneSlots = (S: Schedule, spread: number, f: number) => {
  const all = pageSlots(S, spread);
  const t = tearAt(S, spread, f);
  return t ? all.filter((x) => x.start >= t.start) : all;
};
/** one side of a canvas drawn across its whole width: a wipe of either side clears both */
const sideSlots = (S: Schedule, spread: number, side: Side, f: number) => {
  const all = S.pages[spread]?.[side] ?? EMPTY;
  const t = tearAt(S, spread, f);
  return t ? all.filter((x) => x.start >= t.start) : all;
};
/** what was on a one-page surface's sheet when it was torn (since the tear before, if any) */
const tornOne = (S: Schedule, t: Tear) => {
  const prev = tearAt(S, t.spread, t.start - 1);
  return pageSlots(S, t.spread).filter((x) => x.start < t.start && (!prev || x.start >= prev.start));
};

/** A move in progress on a one-page surface, as a move forward: from, to, its kind, how many sheets
 *  and the progress. A move back is the same move forward from where it ends, played backwards. */
type Fwd = {from: number; to: number; kind: Turn['kind']; n: number; q: number; back: boolean; t: Turn};
const forward = (t: Turn, p: number): Fwd => ({
  from: t.dir > 0 ? t.from : t.to, to: t.dir > 0 ? t.to : t.from, kind: t.kind === 'peel' && t.pages > 1 ? 'bulk' : t.kind,
  n: t.kind === 'riffle' ? t.sheets : t.kind === 'bulk' || t.pages > 1 ? 5 : 1, q: t.dir > 0 ? p : 1 - p, back: t.dir < 0, t,
});
const tearNow = (S: Schedule, f: number, spread: number) => S.tears.find((t) => t.spread === spread && f >= t.start && f < t.end) ?? null;

/* ---------------- boards ---------------- */

/** a board's colour and surface: its own (`own`, `ownTx`) or the film's; leather is the films' own
 *  leather (desk.ts dk-leather, dk-pores) with a stitched edge `stitch` in from its outline */
const Board: React.FC<{d: string; surface: Surface; own: string; ownTx: SurfaceTexture; stitch?: string}> = ({d, surface, own, ownTx, stitch}) => {
  const c = surface.cover?.color && surface.cover.color !== 'own' ? SURFACE_COLORS[surface.cover.color] : own;
  const tx = surface.cover?.texture && surface.cover.texture !== 'own' ? surface.cover.texture : ownTx;
  return (
    <>
      <path d={d} fill={c} />
      {tx === 'card' && <path d={d} fill="url(#grain)" opacity={0.12} />}
      {tx === 'linen' && <path d={d} fill="url(#sf-tx-linen)" />}
      {tx === 'pebbled' && <path d={d} fill="url(#sf-tx-pebble)" />}
      {tx === 'leather' && (
        <>
          <path d={d} fill="#fff" filter="url(#dk-leather)" />
          <path d={d} fill="#fff" filter="url(#dk-pores)" />
          {stitch && <path d={stitch} fill="none" stroke="#f3e2c0" strokeOpacity={0.6} strokeWidth={2.4} strokeDasharray="13 9" />}
        </>
      )}
    </>
  );
};
const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y}Z`;

/* ================= 1. loose sheets ================= */

/**
 * The two piles, followed through the film's moves: `work` the pile being drawn on (top first; the
 * blank sheets below the known ones are `fresh`, fresh + 1, ...), `done` the finished pile (bottom
 * first), what spread each sheet carries, and how each finished sheet was laid ('deal' one by one,
 * 'wad' carried across keeping its angle).
 */
type Piles = {work: number[]; done: number[]; fresh: number; neg: number; carries: Map<number, number>; laid: Map<number, 'deal' | 'wad'>};
/** one move of the piles: `pre` the piles it starts from as a move forward (the moving sheets on
 *  top of the working pile; for a move back, where it ends), `post` the piles after it */
type PileMove = {at: number; end: number; pre: Piles; post: Piles; moving: number[]; kind: 'deal' | 'riffle' | 'wad' | 'tear'; back: boolean; tear?: Tear};
const START = (S: Schedule): Piles => ({work: [0], done: [], fresh: 1, neg: -1, carries: new Map([[0, S.arrivals[0].spread]]), laid: new Map()});
const PILES = new WeakMap<Schedule, PileMove[]>();
const clone = (p: Piles): Piles => ({work: [...p.work], done: [...p.done], fresh: p.fresh, neg: p.neg, carries: new Map(p.carries), laid: new Map(p.laid)});
/** (exported for scripts/check-book-surfaces.ts) */
export const pileMoves = (S: Schedule): PileMove[] => {
  if (PILES.has(S)) return PILES.get(S)!;
  const st: Piles = START(S);
  const evs = [...S.turns.map((t) => ({at: t.start, t, tear: undefined as Tear | undefined})), ...S.tears.map((x) => ({at: x.start, t: undefined as Turn | undefined, tear: x}))].sort((a, b) => a.at - b.at);
  const out: PileMove[] = [];
  const take = (p: Piles, m: number) => { while (p.work.length < m + 1) p.work.push(p.fresh++); return p.work.splice(0, m); };
  for (const ev of evs) {
    if (ev.tear) {
      const pre = clone(st);
      const moving = take(st, 1);
      st.carries.set(st.work[0], ev.tear.spread);
      out.push({at: ev.tear.start, end: ev.tear.end, pre, post: clone(st), moving, kind: 'tear', back: false, tear: ev.tear});
      continue;
    }
    const t = ev.t!;
    const fw = forward(t, 0);
    const kind = fw.kind === 'riffle' ? 'riffle' : fw.kind === 'bulk' ? 'wad' : 'deal';
    const m = fw.n;
    if (t.dir > 0) {
      const pre = clone(st);
      const moving = take(st, m);
      // the sheets carry the spreads they stand for: the first the one being left, the last the one
      // before the arrival, any between the skipped ones
      moving.forEach((id, i) => { if (i > 0) { const s = i === m - 1 ? t.to - 1 : t.from + i; if (s > t.from && s < t.to && !st.carries.has(id)) st.carries.set(id, s); } });
      if (kind === 'wad') st.done.push(...[...moving].reverse()); else st.done.push(...moving);
      moving.forEach((id) => st.laid.set(id, kind === 'wad' ? 'wad' : 'deal'));
      st.carries.set(st.work[0], t.to);
      out.push({at: t.start, end: t.end, pre, post: clone(st), moving, kind, back: false});
    } else {
      // back: the top of the finished pile comes back, played as the forward move from where it ends;
      // only as many sheets as lie there (one is made up only when the pile is empty, for a film
      // that starts part way in and goes back)
      const popped = st.done.splice(Math.max(0, st.done.length - m));
      if (!popped.length) { popped.push(st.neg); st.laid.set(st.neg--, 'deal'); }
      const moving = kind === 'wad' ? popped.reverse() : popped;
      st.work.unshift(...moving);
      st.carries.set(st.work[0], t.to);
      out.push({at: t.start, end: t.end, pre: clone(st), post: clone(st), moving, kind, back: true});
    }
  }
  PILES.set(S, out);
  return out;
};

type Pose = {x: number; y: number; rot: number};
/** where a sheet lies on the pile being drawn on: its own small angle and offset */
const workPose = (id: number, lie: number): Pose => {
  const r = seeded(((id * 7919 + 104729) % 2147483646 + 2147483646) % 2147483646 + 1);
  r();
  const a = (id % 2 === 0 ? -1 : 1) * (0.8 + 1.2 * r());
  return {x: (r() - 0.5) * 26, y: 660 + (r() - 0.5) * 22, rot: lie * a};
};
const PILE_X = 1300;
/** where a finished sheet lies on the pile at the picture's edge: dealt, at its own angle turned a
 *  little more the way it went; carried in a wad, keeping the angle it lay at */
const donePose = (id: number, lie: number, side: number, how: 'deal' | 'wad'): Pose => {
  const w = workPose(id, lie);
  if (how === 'wad') return {x: w.x + side * PILE_X, y: w.y, rot: w.rot + side * 3};
  const r = seeded(((id * 104723 + 7) % 2147483646 + 2147483646) % 2147483646 + 1);
  r();
  return {x: side * PILE_X + (r() - 0.5) * 40, y: 660 + (r() - 0.5) * 30, rot: w.rot + side * (2.2 + 1.6 * r())};
};
const SHEET = `M0 0 H${PW} V${PH} H0Z`;

/** one loose sheet where it lies: its two shadows (strength `str`, lifted `lift`), the paper, the drawing */
const LooseSheet: React.FC<{pose: Pose; lift?: number; str: number; opacity?: number; turn: number; style: PaperStyle; children?: React.ReactNode; clip?: string; id: string; rip?: number; ripD?: string; local?: string;
  /** draw only its shadows, or only the sheet (two halves of a torn sheet: both shadows first) */
  part?: 'shadow' | 'sheet'}> = ({pose, lift = 0, str, opacity = 1, turn, style, children, clip, id, rip = 0, ripD, local = '', part}) => {
  const T = `translate(${n3(pose.x)} ${n3(pose.y)}) rotate(${n3(pose.rot)}) scale(${n3(1 + 0.025 * lift)}) translate(-500 -650)${local}`;
  const outline = clip ?? SHEET;
  return (
    <g opacity={opacity < 1 ? n3(opacity) : undefined}>
      {str > 0.001 && part !== 'sheet' && (
        <>
          <g transform={tr(shadowAt(4 + 8 * lift, 6 + 12 * lift, turn))}><path d={outline} transform={T} fill="#1a1008" opacity={n3(0.3 * str * (1 - 0.5 * lift))} filter="url(#dk-cast)" /></g>
          <g transform={tr(shadowAt(9 + 30 * lift, 14 + 42 * lift, turn))}><path d={outline} transform={T} fill="#1a1008" opacity={n3((0.24 + 0.1 * lift) * str)} filter="url(#dk-paperShadow)" /></g>
        </>
      )}
      {part !== 'shadow' && <g transform={T}>
        {clip && <clipPath id={`${id}-c`}><path d={clip} /></clipPath>}
        <g clipPath={clip ? `url(#${id}-c)` : undefined}>
          <Paper style={style} />
          {children}
          {clip && <path d={SHEET} fill="none" stroke="#d6d0c0" strokeWidth={2.4} />}
        </g>
        {!clip && <path d={SHEET} fill="none" stroke="#d6d0c0" strokeWidth={1.2} />}
        {ripD && rip > 0 && (
          <>
            <path d={ripD} fill="none" stroke="#3a2a1a" strokeWidth={1.4} opacity={n3(0.12 * rip)} transform={tr(shadowAt(1.2, 1.4, turn - (pose.rot * Math.PI) / 180))} />
            <path d={ripD} fill="none" stroke="#cfc8b6" strokeWidth={2.2} strokeLinejoin="round" opacity={n3(rip)} />
          </>
        )}
      </g>}
    </g>
  );
};

/** the two halves of a sheet torn down the middle ('down') or across */
const cutLine = (cut: 'down' | 'across') => {
  let mid = '';
  if (cut === 'down') for (let y = -20; y <= 1320; y += 20) mid += ` L${(500 + 16 * Math.sin(y / 37) + 9 * Math.sin(y / 13)).toFixed(1)} ${y}`;
  else for (let x = -20; x <= 1020; x += 20) mid += ` L${x} ${(650 + 16 * Math.sin(x / 37) + 9 * Math.sin(x / 13)).toFixed(1)}`;
  return mid;
};
const halfClip = (cut: 'down' | 'across', sd: number) => {
  const mid = cutLine(cut);
  return cut === 'down' ? `M${sd < 0 ? -30 : 1030} -20${mid} L${sd < 0 ? -30 : 1030} 1320Z` : `M-30 ${sd < 0 ? -30 : 1330}${mid} L1030 ${sd < 0 ? -30 : 1330}Z`;
};
/** the half's own outline: the sheet's edge cut back along the rip */
const halfOutline = (cut: 'down' | 'across', sd: number) => {
  const pts = cutLine(cut).split(' L').filter(Boolean).map((q) => q.split(' ').map(Number) as [number, number]);
  const inside = cut === 'down' ? pts.filter(([, y]) => y > 0 && y < PH) : pts.filter(([x]) => x > 0 && x < PW);
  const rip = inside.map(([x, y]) => ` L${x} ${y}`).join('');
  const e = (v: number) => (cut === 'down' ? 500 + 16 * Math.sin(v / 37) + 9 * Math.sin(v / 13) : 650 + 16 * Math.sin(v / 37) + 9 * Math.sin(v / 13));
  if (cut === 'down') {
    const ripD = `M${e(0).toFixed(1)} 0${rip} L${e(PH).toFixed(1)} ${PH}`;
    return {ripD, d: sd < 0 ? `M0 0 ${ripD.slice(1).replace(/^/, 'L')} L0 ${PH}Z` : `M${PW} 0 ${ripD.slice(1).replace(/^/, 'L')} L${PW} ${PH}Z`};
  }
  const ripD = `M0 ${e(0).toFixed(1)}${rip} L${PW} ${e(PW).toFixed(1)}`;
  return {ripD, d: sd < 0 ? `M0 0 ${ripD.slice(1).replace(/^/, 'L')} L${PW} 0Z` : `M0 ${PH} ${ripD.slice(1).replace(/^/, 'L')} L${PW} ${PH}Z`};
};

const LooseSheets: React.FC<SurfaceProps> = ({S, surface, frame: f, turn, paper}) => {
  const lie = surface.lie === 'straight' ? 0 : 1;
  const side = surface.pile === 'left' ? -1 : 1;
  const moves = pileMoves(S);
  const cur = moves.find((m) => f >= m.at && f < m.end) ?? null;
  // at rest: the piles as the last finished move left them
  const last = cur ? null : [...moves].reverse().find((m) => m.end <= f);
  const base = cur ? cur.pre : last ? last.post : START(S);
  const st = stateAt(S, f);
  const q = cur ? (cur.back ? 1 - (f - cur.at) / (cur.end - cur.at) : (f - cur.at) / (cur.end - cur.at)) : 0;
  const moving = cur ? cur.moving : [];
  const m = moving.length;
  // each moving sheet's progress: one by one (each well on its way before the next comes off, so no
  // sheet passes under another), or all together
  const kOf = (i: number) => {
    if (!cur || cur.kind === 'tear') return 0;
    if (cur.kind === 'riffle' && m > 1) { const span = 1 / (1 + (m - 1) * 0.72); return ease(clamp((q - i * 0.72 * span) / span)); }
    return ease(q);
  };
  const ks = moving.map((_, i) => kOf(i));
  // the spreads the sheets carry, as they are once the move is over (so a sheet shows the same
  // drawing in the air as where it lands)
  const carries = cur ? cur.post.carries : base.carries;
  const content = (id: number, key: string, pencil = false, tilt = 0, pose?: Pose) => {
    const s = carries.get(id);
    if (s === undefined) return null;
    const toBook = pose ? (x: number, y: number) => { const a = (pose.rot * Math.PI) / 180, dx = x - 500, dy = y - 650; return {x: pose.x + dx * Math.cos(a) - dy * Math.sin(a), y: pose.y + dx * Math.sin(a) + dy * Math.cos(a)}; } : undefined;
    return <Ink slots={oneSlots(S, s, f)} frame={f} id={key} turn={turn} tilt={tilt} pencil={pencil ? {x: -500, y: 10, s: 1} : undefined} toBook={toBook} />;
  };
  const strOf = (dc: number) => 0.6 * lie + (1 - 0.6 * lie) * clamp(1 - dc);
  const out: React.ReactNode[] = [];
  // the finished pile: its top sheets, the deepest fading as sheets land on it
  const landing = ks.reduce((a, k) => a + k, 0);
  const done = base.done;
  for (let d = Math.min(done.length - 1, 6); d >= 0; d--) {
    const id = done[done.length - 1 - d];
    const dc = d + (cur && cur.kind !== 'tear' ? landing : 0);
    const op = clamp(5.5 - dc);
    if (op <= 0) continue;
    out.push(<LooseSheet key={`d${id}`} id={`lsd${id}`} pose={donePose(id, lie, side, base.laid.get(id) ?? 'deal')} str={strOf(dc)} opacity={op} turn={turn} style={paper}>
      {dc < 1.5 ? content(id, `lsd${id}`, false, (donePose(id, lie, side, base.laid.get(id) ?? 'deal').rot * Math.PI) / 180) : null}
    </LooseSheet>);
  }
  // the pile being drawn on, below the sheets that move
  const lifting = cur && cur.kind !== 'tear' ? ks.reduce((a, k) => a + (1 - k), 0) : cur?.kind === 'tear' ? 1 - ease(seg(q, 0.32, 1)) : 0;
  const under = base.work.slice(m);
  const workAt = (j: number) => under[j] ?? base.fresh + (j - under.length);
  for (let j = 6; j >= 0; j--) {
    const id = workAt(j);
    const dc = j + lifting;
    const op = clamp(5.5 - dc);
    if (op <= 0) continue;
    const pose = workPose(id, lie);
    const top = !cur && j === 0 && st.turn === null;
    out.push(<LooseSheet key={`w${id}`} id={`lsw${id}`} pose={pose} str={strOf(dc)} opacity={op} turn={turn} style={paper}>
      {dc < 1.5 ? content(id, `lsw${id}`, top, (pose.rot * Math.PI) / 180, pose) : null}
    </LooseSheet>);
  }
  if (cur && cur.kind !== 'tear') {
    // the sheets on their way: lifted a little as they go, landing one on top of the one before; a
    // wad keeps its order, its top sheet drawn last. Sheets of a flip-through that have not set off
    // yet still lie in the pile, the deepest first, under those that have.
    const idx = moving.map((_, i) => i);
    const order = cur.kind === 'wad' ? idx.map((i) => m - 1 - i)
      : [...idx.filter((i) => ks[i] <= 0).reverse(), ...idx.filter((i) => ks[i] > 0)];
    for (const i of order) {
      const id = moving[i];
      const k = ks[i];
      const a = workPose(id, lie);
      const b = donePose(id, lie, side, cur.back ? base.laid.get(id) ?? 'deal' : cur.kind === 'wad' ? 'wad' : 'deal');
      const lift = Math.sin(Math.PI * k);
      const pose = {x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - 70 * lift, rot: lerp(a.rot, b.rot, k)};
      // its shadow: as it lay before it moved (under the sheets above it), full in the air, and as it
      // lies once landed (under the sheets that land after it)
      const before = ks.slice(0, i).reduce((s, x) => s + (1 - x), 0);
      // (dealt, the sheets after it land on it; a wad lands as it lay, the ones above it still above)
      const after = cur.kind === 'wad' ? ks.slice(0, i).reduce((s, x) => s + x, 0) : ks.slice(i + 1).reduce((s, x) => s + x, 0);
      const air = Math.min(clamp(k * 6), clamp((1 - k) * 6));
      const wadIn = cur.kind === 'wad' ? (i === m - 1 ? air : 0) : air;
      const str = Math.max(cur.kind === 'wad' ? strOf(i) : 0, k < 0.5 ? strOf(before) : strOf(after), wadIn);
      out.push(<LooseSheet key={`m${id}`} id={`lsm${id}`} pose={pose} lift={lift} str={str} turn={turn} style={paper}>
        {i === 0 || i === m - 1 || carries.has(id) ? content(id, `lsm${id}`, false, (pose.rot * Math.PI) / 180) : null}
      </LooseSheet>);
    }
  }
  if (cur && cur.kind === 'tear') {
    // ripped in two, each half with its own shadow and a ragged edge, thrown off the desk
    const cut = cur.tear!.cut ?? surface.cut ?? 'down';
    const id = moving[0];
    const pose = workPose(id, lie);
    const e1 = ease(seg(q, 0, 0.32)), e2 = ease(seg(q, 0.32, 1));
    const rip = seg(q, 0, 0.12);
    const torn = tornOne(S, cur.tear!);
    for (const part of ['shadow', 'sheet'] as const) for (const sd of [-1, 1]) {
      const {d, ripD} = halfOutline(cut, sd);
      const local = cut === 'down'
        ? ` translate(500 1300) translate(${n3(sd * 1500 * e2)} ${n3(-70 * e2)}) rotate(${n3(sd * (2.4 * e1 + 13 * e2))}) translate(-500 -1300)`
        : ` translate(0 650) translate(${n3(sd * 260 * e2)} ${n3(sd * 1500 * e2)}) rotate(${n3(sd * (2.4 * e1 + 11 * e2))}) translate(0 -650)`;
      out.push(<LooseSheet key={`t${part}${sd}`} part={part} id={`lst${cur.at}${sd}`} pose={pose} lift={Math.sin(Math.PI * e2) * 0.6 + 0.3 * e1 * (1 - e2)} str={1} turn={turn} style={paper} clip={d} rip={rip} ripD={ripD} local={local}>
        <Ink slots={torn} frame={f} id={`lst${cur.at}${sd}i`} turn={turn} />
      </LooseSheet>);
    }
  }
  return <>{out}</>;
};

/* ================= 2. the one-page pad (wire at the top) ================= */

const PAD_TEAR = 96;
/** a pad page's outline as it rises over the wire (c = cos, s = sin of its angle): the free edge
 *  comes up towards the camera, so it widens and bows; torn: cut ragged below the wire */
const padOutline = (c: number, s: number, torn: boolean) => {
  const y0 = -14 + 14 * c, yb = -14 + 1314 * c, w = 26 * s, bow = 64 * s;
  return (torn ? `M0 ${PAD_TEAR + 16}${ragged(0, PAD_TEAR, PW, false)} L${PW} ${PAD_TEAR + 16}` : `M0 ${n3(y0)} L${PW} ${n3(y0)}`) +
    ` L${n3(PW + w)} ${n3(yb)} Q500 ${n3(yb + bow)} ${n3(-w)} ${n3(yb)} Z`;
};
const PAD_STUB = `M0 0 L${PW} 0 L${PW} ${PAD_TEAR + 16}${reversePts(ragged(0, PAD_TEAR, PW, false))}Z`;

/** one pad page at angle th (0 lying on the pad, PI turned over the wire, lying above it) */
const PadPage: React.FC<{th: number; front: React.ReactNode; id: string; turn: number; cast: number; torn?: boolean; lift?: number; stub?: React.ReactNode; local?: string;
  /** false: only its shadow (where a page will lie); `rip`: how far the torn edge's line has come in */
  sheet?: boolean; rip?: number}> = ({th, front, id, turn, cast, torn = false, lift = 0, stub, local, sheet = true, rip = 1}) => {
  const c0 = Math.cos(th), s = Math.sin(th), c = Math.abs(c0) < 2e-3 ? 2e-3 : c0;
  const d = padOutline(c, s, torn);
  const y0 = -14 + 14 * c, yb = -14 + 1314 * c;
  // its shadow on what lies under it: the hinge end stays by the wire, the free end runs out with
  // the page's height (and further for a torn page lifting off)
  const w = 26 * s;
  const [fx, fy] = shadowAt(7 + 300 * s + 110 * lift, 10 + 380 * s + 140 * lift, turn);
  const [hx, hy] = shadowAt(7 + 110 * lift, 10 + 140 * lift, turn);
  const ht = torn ? PAD_TEAR : y0;
  const sh = `M${n3(hx)} ${n3(ht + hy)} L${n3(PW + hx)} ${n3(ht + hy)} L${n3(PW + w + fx)} ${n3(yb + fy)} Q${n3(500 + fx)} ${n3(yb + 64 * s + fy)} ${n3(-w + fx)} ${n3(yb + fy)} Z`;
  const ya = y0, yz = yb + 64 * s, t0 = Math.min(ya, yz) - 2, hh = Math.abs(yz - ya) + 4;
  // a torn page's outline: its sides and foot drawn as always, the ragged top coming in with the rip
  const rim = torn ? `M${PW} ${PAD_TEAR + 16}${d.slice(d.indexOf(` L${n3(PW + w)}`)).replace(/ Z$/, '')} L0 ${PAD_TEAR + 16}` : d;
  const rippedTop = torn ? `M0 ${PAD_TEAR + 16}${ragged(0, PAD_TEAR, PW, false)} L${PW} ${PAD_TEAR + 16}` : '';
  return (
    <g transform={local}>
      {cast > 0.001 && <path d={sh} fill="#140c06" opacity={n3(cast)} filter="url(#sf-lift)" />}
      {sheet && <>
      <path d={d} fill={c > 0 ? PAPER : '#e6dfce'} />
      <path d={rim} fill="none" stroke="#c9c2b0" strokeWidth={1.6} />
      {torn && rip > 0 && <path d={rippedTop} fill="none" stroke="#c9c2b0" strokeWidth={1.6} opacity={n3(rip)} />}
      <clipPath id={`${id}-c`}><path d={d} /></clipPath>
      <g clipPath={`url(#${id}-c)`}>
        <g transform={`translate(0 -14) scale(1 ${c.toFixed(5)}) translate(0 14)`}>
          {c > 0 ? <>{front}{stub}</> : <rect width={PW} height={PH} fill="#e6dfce" />}
        </g>
        {/* the shading covers the whole lifted outline, hinge to the bowed free edge */}
        {s > 0.001 && <rect x={-60} y={n3(t0)} width={PW + 120} height={n3(hh)} fill="#000" opacity={n3(0.07 * s)} />}
        {s > 0.001 && <rect x={-60} y={n3(t0)} width={PW + 120} height={n3(hh)} fill="url(#sf-curl)" opacity={n3(s)} />}
      </g>
      </>}
    </g>
  );
};

const Pad: React.FC<SurfaceProps> = ({S, surface, frame: f, turn, paper, left, total}) => {
  const place = pagesOf(surface).left;
  const st = stateAt(S, f);
  const a = st.spread;
  const tearing = st.turn ? null : tearNow(S, f, a);
  const fw = st.turn ? forward(st.turn, st.p) : null;
  const pageArt = (spread: number | null, key: string, pencil = false) => (
    <>
      <Paper style={paper} />
      {spread !== null && <Ink slots={oneSlots(S, spread, f)} frame={f} id={key} turn={turn} pencil={pencil ? place : undefined} />}
    </>
  );
  // the strip a torn page left in the wire, as part of its page (it lies over the page below it and
  // goes over the wire with it)
  const stubOf = (spread: number | null, key: string) => {
    if (spread === null) return null;
    const t = tearAt(S, spread, f);
    if (!t || f < t.end) return null;
    return <StripPad id={key} turn={turn} paper={paper}><Ink slots={tornOne(S, t)} frame={f} id={`${key}i`} turn={turn} /></StripPad>;
  };
  // pages lying turned over the wire (the notebook's left stack): one shows, lying above the pad
  const turned = left;
  const remaining = Math.max(0, total - left);
  const t = 3 + 9 * clamp(remaining / Math.max(1, total));
  const board = rrect(-34, -78, PW + 68, PH + 112, 12);
  const pages: React.ReactNode[] = [];
  let baseSpread: number | null = a;
  if (fw) {
    const n = fw.n;
    const us = fw.kind === 'riffle' ? Array.from({length: n}, (_, i) => clamp((fw.q - (n > 1 ? (i / (n - 1)) * 0.62 : 0)) / 0.38)) : fw.kind === 'bulk' ? Array.from({length: n}, (_, i) => clamp(fw.q * 1.02 - i * 0.004)) : [fw.q];
    const ths = us.map((u) => Math.PI * (fw.kind === 'peel' ? turnEase(u) : ease(u)));
    const lifted = us.filter((u) => u > 0).length;
    baseSpread = lifted >= n ? fw.to : null;
    const list = ths.map((th, i) => ({th, i})).filter((x) => x.i === 0 || (x.th > 0 && x.th < Math.PI));
    // still on the pad: the one that leaves first lies on top; over the wire: the last to land does
    const order = [...list.filter((x) => x.th < Math.PI / 2).sort((p, q) => q.i - p.i), ...list.filter((x) => x.th >= Math.PI / 2).sort((p, q) => p.i - q.i)];
    for (const {th, i} of order) {
      const s = Math.sin(th);
      // a page throws its shadow only while it is in the air; a block throws one, from its bottom page
      const cast = fw.kind === 'bulk' && i !== n - 1 ? 0 : 0.34 * clamp(s * 6);
      const carry = i === 0 ? fw.from : null;
      pages.push(<PadPage key={`p${i}`} id={`pd${fw.t.start}-${i}`} th={th} turn={turn} cast={cast} front={pageArt(carry, `pd${fw.t.start}-${i}i`)} stub={stubOf(carry, `pd${fw.t.start}-${i}s`)} />);
    }
  }
  // the turned page lying above the wire, there once a page has gone over; its contact shadow comes
  // in as the first page lands there (the sheets turned, counted as they move across)
  const turnedAlpha = clamp(turned);
  const lyingAbove = (fw ? fw.t.dir > 0 ? fw.t.fromSheets : fw.t.toSheets : turned) >= 1 - 1e-6;
  return (
    <g transform={`translate(${place.x} ${place.y}) scale(${place.s})`}>
      <g transform={tr(shadowAt(12, 18, turn))}><path d={board} fill="#1a1008" opacity={0.5} filter="url(#dk-paperShadow)" /></g>
      <Board d={board} surface={surface} own="#8a6a45" ownTx="card" stitch={`${rrect(-22, -66, PW + 44, PH + 88, 7)} M-22 -17 H${PW + 22}`} />
      <rect x={-34} y={-78} width={PW + 68} height={74} rx={12} fill="#000" opacity={0.2} />
      <rect x={-34} y={-8} width={PW + 68} height={5} fill="#000" opacity={0.22} />
      {/* the pages still in the pad: their edges step out at the right and the foot, thinning as pages go over */}
      <PadBlock t={t} turn={turn} />
      {/* the top of the pad's own contact shadow, under whatever page lies there */}
      <g transform={tr(shadowAt(7, 10, turn))}><rect y={0} width={PW} height={PH} fill="#140c06" opacity={0.3} filter="url(#dk-cast)" /></g>
      {turnedAlpha > 0 && <PadPage th={Math.PI} id="pdabove" turn={turn} cast={0.34 * turnedAlpha} front={null} sheet={lyingAbove} />}
      {tearing ? (
        <PadTear tear={tearing} f={f} S={S} turn={turn} paper={paper} pageArt={pageArt} />
      ) : (
        <PadPage th={0} id={`pdbase${a}`} turn={turn} cast={0} front={pageArt(baseSpread, `pdb${a}`, !fw)} stub={stubOf(baseSpread, `pdb${a}s`)} />
      )}
      {pages}
      <PadWire turn={turn} />
    </g>
  );
};

/** the edges of the pages left in the pad, one every 3 units of thickness, the deepest fading in;
 *  each sheet lies a little further down and right than the one above it, so the block steps out
 *  alike at its top right and its bottom left */
const PAD_DX = 0.6, PAD_DY = 1;
const PadBlock: React.FC<{t: number; turn: number}> = ({t, turn}) => {
  const lines: React.ReactNode[] = [];
  for (let k = 3; k < t; k += 3) {
    lines.push(<path key={k} d={`M${n3(PW + k * PAD_DX)} ${n3(k * PAD_DY)} V${n3(PH + k * PAD_DY)} H${n3(k * PAD_DX)}`} fill="none" stroke="#cbc4b1" strokeWidth={1.2} opacity={n3(0.9 * clamp((t - k) / 3))} />);
  }
  const outline = `M0 0 H${PW} L${n3(PW + t * PAD_DX)} ${n3(t * PAD_DY)} V${n3(PH + t * PAD_DY)} H${n3(t * PAD_DX)} L0 ${PH}Z`;
  return (
    <>
      <g transform={tr(shadowAt(5, 8, turn))}><path d={outline} fill="#140c06" opacity={0.35} filter="url(#dk-cast)" /></g>
      <path d={outline} fill="#e9e3d4" />
      {lines}
    </>
  );
};

/** the strip of a torn page left in the wire: its own shadow on the page under it, the same paper */
const StripPad: React.FC<{id: string; turn: number; paper: PaperStyle; children?: React.ReactNode; alpha?: number}> = ({id, turn, paper, children, alpha = 1}) => (
  <>
    <g transform={tr(shadowAt(5, 8, turn))}><path d={PAD_STUB} fill="#140c06" opacity={n3(0.45 * alpha)} filter="url(#dk-cast)" /></g>
    <clipPath id={`${id}-c`}><path d={PAD_STUB} /></clipPath>
    <g clipPath={`url(#${id}-c)`}><Paper style={paper} />{children}</g>
    <path d={PAD_STUB} fill="none" stroke="#c9c2b0" strokeWidth={1.6} opacity={n3(alpha)} />
  </>
);

const PadTear: React.FC<{tear: Tear; f: number; S: Schedule; turn: number; paper: PaperStyle; pageArt: (s: number | null, k: string) => React.ReactNode}> = ({tear, f, S, turn, paper, pageArt}) => {
  const p = (f - tear.start) / (tear.end - tear.start);
  // it rips along the holes, lifts, then drops away off the desk
  const e1 = ease(seg(p, 0, 0.35)), e2 = ease(seg(p, 0.35, 1));
  const torn = tornOne(S, tear);
  const id = `pdt${tear.start}`;
  const local = `translate(${n3(-260 * e2)} ${n3(46 * e1 + 1750 * e2)}) rotate(${n3(-3 * e1 - 12 * e2)})`;
  return (
    <>
      <PadPage th={0} id={`${id}u`} turn={turn} cast={0} front={pageArt(tear.spread, `${id}ui`)} />
      {p > 0 && <StripPad id={`${id}s`} turn={turn} paper={paper} alpha={seg(p, 0, 0.1)}><Ink slots={torn} frame={f} id={`${id}si`} turn={turn} /></StripPad>}
      <PadPage th={0} id={`${id}p`} turn={turn} torn={p > 0} rip={seg(p, 0, 0.1)} lift={e1 + 0.6 * Math.sin(Math.PI * e2)} cast={(0.34 + 0.16 * e1) * seg(p, 0, 0.1)} local={local}
        front={<><Paper style={paper} /><Ink slots={torn} frame={f} id={`${id}pi`} turn={turn} /></>} />
    </>
  );
};

/** the wire along the top: each loop's shadow on the paper, the punched hole, the loop */
const PadWire: React.FC<{turn: number}> = ({turn}) => {
  const [sx, sy] = shadowAt(5, 10, turn);
  let holes = '', wires = '', shadows = '';
  for (let i = 0; i < 21; i++) {
    const x = 28 + i * 47.2;
    shadows += `<rect x="${n3(x - 8 + sx)}" y="${n3(-56 + sy)}" width="16" height="84" rx="8"/>`;
    holes += `<ellipse cx="${n3(x)}" cy="24" rx="9" ry="10" fill="#33261a"/>`;
    wires += `<rect x="${n3(x - 8)}" y="-56" width="16" height="84" rx="8" fill="url(#sf-metal)"/><rect x="${n3(x - 6)}" y="-52" width="4" height="76" rx="2" fill="#fff" opacity=".45"/><rect x="${n3(x + 4)}" y="-52" width="3" height="76" rx="1.5" fill="#000" opacity=".22"/>`;
  }
  return <g dangerouslySetInnerHTML={{__html: `${holes}<g fill="#120a05" opacity=".4" filter="url(#dk-cast)">${shadows}</g>${wires}`}} />;
};

/* ================= 3, 4. two pages open flat: the sketchbook and the art book ================= */

/** one of the two-page books in its own units: each page `pw` wide from the spine, `y0`..`y0 + ph`,
 *  the drawing (1000 x 1300) `inset` in from the spine; placed in the scene at `at` */
type Book2 = {pw: number; y0: number; ph: number; inset: number; at: Place; rings: boolean; frame: boolean; fill: string;
  cover: {x: number; y: number; w: number; h: number; r: number}; own: string; ownTx: SurfaceTexture; tear: number};
const BOOKS: Record<'sketchbook' | 'artbook', Book2> = {
  sketchbook: {pw: 1000, y0: 0, ph: 1300, inset: 0, at: {x: 0, y: 30, s: 1}, rings: true, frame: false, fill: PAPER,
    cover: {x: -1034, y: -30, w: 2068, h: 1364, r: 12}, own: '#26221f', ownTx: 'card', tear: 84},
  artbook: {pw: 1130, y0: -70, ph: 1440, inset: 60, at: {x: 0, y: 60, s: 0.9}, rings: false, frame: true, fill: '#fdfcf9',
    cover: {x: -1180, y: -112, w: 2360, h: 1524, r: 8}, own: '#1f1d1c', ownTx: 'linen', tear: 84},
};

/** a page of a two-page book, in book units (right page x 0..pw, left -pw..0): its paper, the
 *  plate's frame and the drawing, and the strip of an earlier tear lying on it */
type Face = {spread: number; side: Side} | null;

/** A leaf swinging about the spine at th (0 lying on the right, PI on the left). It curls like the
 *  notebook's sheets (turn.ts fanSheet) but stays within the book's height. */
const leafGeo = (th: number, B: Book2) => {
  const c = Math.cos(th), sn = Math.sin(th), ex = B.pw * c;
  const lift = 36 * sn;
  const top = B.y0 - lift * 0.6, bot = B.y0 + B.ph + lift * 0.4;
  const k1x = ex * 0.15 + Math.sign(c || 1) * 120 * sn * (B.pw / PW), k2x = ex * 0.7;
  const d = `M0 ${B.y0} C${n3(k1x)} ${n3(B.y0 + (top - B.y0) * 0.3)} ${n3(k2x)} ${n3(top)} ${n3(ex)} ${n3(top)} L${n3(ex)} ${n3(bot)} C${n3(k2x)} ${n3(bot)} ${n3(k1x)} ${n3(B.y0 + B.ph + (bot - B.y0 - B.ph) * 0.3)} 0 ${B.y0 + B.ph} Z`;
  const content = `translate(0 ${n3(top)}) scale(${Math.abs(c).toFixed(5)} ${((bot - top) / B.ph).toFixed(5)}) translate(0 ${-B.y0})`;
  return {d, c, sn, ex, top, bot, content, steep: 1 - Math.abs(c), side: (c >= 0 ? 'right' : 'left') as Side};
};

const TwoPage: React.FC<SurfaceProps & {kind: 'sketchbook' | 'artbook'}> = ({S, surface, frame: f, turn, paper, left, total, get, stub, kind}) => {
  const B = BOOKS[kind];
  const st = stateAt(S, f);
  const a = st.spread;
  const tl = stackT(left, total), tR = stackT(total - left, total);
  /** the page art of one face (book units), with its stub; `pencil` on the page being drawn */
  const art = (face: Face, side: Side, key: string, pencil = false) => {
    const sx = side === 'left' ? -1 : 1;
    const x0 = sx < 0 ? -B.pw : 0;
    const dx = sx < 0 ? -B.inset - PW : B.inset;
    const slots = face ? get(face.spread, side) : EMPTY;
    const plate = {x: B.at.x + B.at.s * dx, y: B.at.y, s: B.at.s};
    return (
      <>
        <rect x={x0} y={B.y0} width={B.pw} height={B.ph} fill={B.fill} />
        <rect x={x0} y={B.y0} width={B.pw} height={B.ph} fill="url(#grain)" opacity={0.06} style={{mixBlendMode: 'multiply'}} />
        <g transform={`translate(${dx} 0)`}>
          <Paper style={paper} side={side} book={!B.frame} />
          <Ink slots={slots} frame={f} id={key} turn={turn} pencil={pencil ? plate : undefined} />
        </g>
        {B.frame && <rect x={dx} y={0} width={PW} height={PH} fill="none" stroke="#d9d4c8" strokeWidth={2} />}
        {face && stub(face.spread, side) && <BookStub B={B} side={side} id={`${key}st`} turn={turn} art={(k) => strip(face.spread, side, k)} />}
      </>
    );
  };
  // what the torn page carried, for the strip it leaves (its art clipped to the strip)
  const strip = (spread: number, side: Side, key: string) => {
    const t = tearOf(S, spread, side, f);
    if (!t) return null;
    const prev = tearOf(S, spread, side, t.start - 1);
    const slots = (S.pages[spread]?.[side] ?? []).filter((x) => x.start < t.start && (!prev || x.start >= prev.start));
    return <PageArt B={B} side={side} paper={paper} slots={slots} f={f} id={key} turn={turn} />;
  };
  const tearing = st.turn ? null : S.tears.find((t) => t.spread === a && f >= t.start && f < t.end) ?? null;
  let body: React.ReactNode;
  if (st.turn) body = <TwoTurn B={B} t={st.turn} p={st.p} f={f} art={art} turn={turn} total={total} />;
  else if (tearing) {
    const other: Side = tearing.side === 'left' ? 'right' : 'left';
    body = (
      <>
        {art({spread: a, side: other}, other, `tb${a}${other[0]}`)}
        {art({spread: a, side: tearing.side}, tearing.side, `tb${a}${tearing.side[0]}u`)}
        <BookTear B={B} tear={tearing} f={f} turn={turn} paper={paper} S={S} part="stub" />
      </>
    );
  } else {
    // one pencil for both pages across a short pause (draw.ts handOff), else each page its own
    const plateOf = (side: Side) => { const dx = side === 'left' ? -B.inset - PW : B.inset; return {x: B.at.x + B.at.s * dx, y: B.at.y, s: B.at.s}; };
    const ho = handOff((['left', 'right'] as Side[]).map((sd) => { const pl = plateOf(sd); return {slots: get(a, sd), map: (p: {x: number; y: number}) => ({x: pl.x + pl.s * p.x, y: pl.y + pl.s * p.y})}; }), f);
    body = <>{art({spread: a, side: 'left'}, 'left', `tb${a}l`, !ho)}{art({spread: a, side: 'right'}, 'right', `tb${a}r`, !ho)}{ho && <ToolHere x={ho.x} y={ho.y} />}</>;
  }
  const cov = B.cover;
  const coverD = rrect(cov.x, cov.y, cov.w, cov.h, cov.r);
  return (
    <g transform={`translate(${B.at.x} ${B.at.y}) scale(${B.at.s})`}>
      <g transform={tr(shadowAt(14, 21, turn))}><path d={coverD} fill="#1a1008" opacity={0.52} filter="url(#dk-paperShadow)" /></g>
      <Board d={coverD} surface={surface} own={B.own} ownTx={B.ownTx} stitch={rrect(cov.x + 11, cov.y + 11, cov.w - 22, cov.h - 22, 6)} />
      <BookStacks B={B} tl={tl} tr={tR} turn={turn} />
      {body}
      {/* the gutter: the pages dip gently into the binding (no line while sheets swing through it) */}
      <rect x={-330} y={B.y0} width={660} height={B.ph} fill="url(#dk-spineU)" />
      {!st.turn && <rect x={-1} y={B.y0} width={2} height={B.ph} fill="#5b5046" opacity={0.45} />}
      {st.turn && <SwingSheets B={B} t={st.turn} p={st.p} f={f} art={art} turn={turn} total={total} />}
      {/* the binding line stays over the sheets swinging through it, as at rest */}
      {st.turn && <rect x={-1} y={B.y0} width={2} height={B.ph} fill="#5b5046" opacity={0.45} />}
      {tearing && <BookTear B={B} tear={tearing} f={f} turn={turn} paper={paper} S={S} part="piece" />}
      {B.rings && <Rings turn={turn} />}
    </g>
  );
};

/** a page's art on its own, for a strip of it (book units, clipped by the caller) */
const PageArt: React.FC<{B: Book2; side: Side; paper: PaperStyle; slots: Slot[]; f: number; id: string; turn: number}> = ({B, side, paper, slots, f, id, turn}) => {
  const sx = side === 'left' ? -1 : 1;
  const dx = sx < 0 ? -B.inset - PW : B.inset;
  return (
    <>
      <rect x={sx < 0 ? -B.pw : 0} y={B.y0} width={B.pw} height={B.ph} fill={B.fill} />
      <rect x={sx < 0 ? -B.pw : 0} y={B.y0} width={B.pw} height={B.ph} fill="url(#grain)" opacity={0.06} style={{mixBlendMode: 'multiply'}} />
      <g transform={`translate(${dx} 0)`}><Paper style={paper} side={side} book={!B.frame} /><Ink slots={slots} frame={f} id={id} turn={turn} /></g>
      {B.frame && <rect x={dx} y={0} width={PW} height={PH} fill="none" stroke="#d9d4c8" strokeWidth={2} />}
    </>
  );
};

/** the strip a torn page leaves by the spine: ragged, square at top and foot, its shadow kept on the page */
const stubD = (B: Book2, sx: number) => {
  const T = B.tear;
  const r = ragged(T, B.y0, B.ph, true, 2.4);
  const d = `M0 ${B.y0} L${T + 20} ${B.y0}${r} L${T + 20} ${B.y0 + B.ph} L0 ${B.y0 + B.ph}Z`;
  return sx > 0 ? d : mirrorX(d);
};
const pieceD = (B: Book2, sx: number) => {
  const T = B.tear;
  const d = `M${B.pw + 80} ${B.y0 - 30} L${T + 20} ${B.y0 - 30}${ragged(T, B.y0, B.ph, true, 2.4)} L${T + 20} ${B.y0 + B.ph + 30} L${B.pw + 80} ${B.y0 + B.ph + 30}Z`;
  return sx > 0 ? d : mirrorX(d);
};
const ripD = (B: Book2, sx: number) => {
  const d = `M${B.tear + 20} ${B.y0}${ragged(B.tear, B.y0, B.ph, true, 2.4)} L${B.tear + 20} ${B.y0 + B.ph}`;
  return sx > 0 ? d : mirrorX(d);
};
/** a path mirrored about the spine (x -> -x) */
const mirrorX = (d: string) => d.replace(/([MLHQC ])\s*(-?[\d.]+)(\s+-?[\d.]+)?/g, (m0, cmd: string, x: string, y?: string) => (cmd === 'H' ? `H${-Number(x)}` : y !== undefined ? `${cmd}${-Number(x)}${y}` : m0));

const BookStub: React.FC<{B: Book2; side: Side; id: string; turn: number; art: (k: string) => React.ReactNode; alpha?: number}> = ({B, side, id, turn, art, alpha = 1}) => {
  const sx = side === 'left' ? -1 : 1;
  const d = stubD(B, sx);
  return (
    <>
      <clipPath id={`${id}-p`}><rect x={sx < 0 ? -B.pw : 0} y={B.y0} width={B.pw} height={B.ph} /></clipPath>
      <g clipPath={`url(#${id}-p)`}><g transform={tr(shadowAt(7, 2, turn))}><path d={d} fill="#140c06" opacity={n3(0.5 * alpha)} filter="url(#dk-cast)" /></g></g>
      <clipPath id={`${id}-s`}><path d={d} /></clipPath>
      <g clipPath={`url(#${id}-s)`}>{art(`${id}a`)}</g>
      <path d={ripD(B, sx)} fill="none" stroke="#c9c2b0" strokeWidth={1.6} opacity={n3(alpha)} />
    </>
  );
};

/** tearing a page out: whole until the tear starts; then the strip stays, the page comes away along
 *  the same ragged line with its own shadow, lifts and slides off the desk */
const BookTear: React.FC<{B: Book2; tear: Tear; f: number; turn: number; paper: PaperStyle; S: Schedule; part: 'stub' | 'piece'}> = ({B, tear, f, turn, paper, S, part}) => {
  const p = (f - tear.start) / (tear.end - tear.start);
  const sx = tear.side === 'left' ? -1 : 1;
  const e1 = ease(seg(p, 0, 0.35)), e2 = ease(seg(p, 0.35, 1));
  const prev = tearOf(S, tear.spread, tear.side, tear.start - 1);
  const slots = (S.pages[tear.spread]?.[tear.side] ?? []).filter((x) => x.start < tear.start && (!prev || x.start >= prev.start));
  const id = `bt${tear.start}`;
  const piece = pieceD(B, sx);
  const local = `translate(${n3(sx * (46 * e1 + 1750 * e2))} ${n3(-60 * e2)}) rotate(${n3(sx * (2.5 * e1 + 11 * e2))} 0 ${B.y0 + B.ph})`;
  const k = e1 * (1 - e2) + e2;
  const fade = seg(p, 0, 0.1);
  // the strip lies in the gutter, under its shade; the piece comes away over it
  // (on the tear's first frame the page is still whole: the strip and the piece lie exactly as it
  // did, the strip's edge and shadow not yet there)
  if (part === 'stub') return <BookStub B={B} side={tear.side} id={`${id}s`} turn={turn} alpha={fade} art={(kk) => <PageArt B={B} side={tear.side} paper={paper} slots={slots} f={f} id={kk} turn={turn} />} />;
  return (
    <>
      <clipPath id={`${id}-c`}><path d={piece} /></clipPath>
      <filter id={`${id}-b`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={n3(5 + 10 * k)} /></filter>
      <g transform={tr(shadowAt(sx * (6 + 14 * k), 9 + 22 * k, turn))}>
        <g transform={local}><g clipPath={`url(#${id}-c)`}><rect x={sx < 0 ? -B.pw : 0} y={B.y0} width={B.pw} height={B.ph} fill="#140c06" opacity={n3((0.32 + 0.12 * k) * fade)} filter={`url(#${id}-b)`} /></g></g>
      </g>
      <g transform={local}>
        <g clipPath={`url(#${id}-c)`}>
          <PageArt B={B} side={tear.side} paper={paper} slots={slots} f={f} id={`${id}p`} turn={turn} />
          {/* the gutter's shade it carried, going as it lifts off the book */}
          <rect x={-330} y={B.y0} width={660} height={B.ph} fill="url(#dk-spineU)" opacity={n3(1 - k)} />
        </g>
        <path d={ripD(B, sx)} fill="none" stroke="#c9c2b0" strokeWidth={1.6} opacity={n3(fade)} />
      </g>
    </>
  );
};

/** the page blocks under the open spread: their edges step out at the outer side and the foot, one
 *  every 3 units of thickness, the deepest fading in, both blocks meeting at the spine */
const BookStacks: React.FC<{B: Book2; tl: number; tr: number; turn: number}> = ({B, tl, tr: tR, turn}) => {
  // as on the notebook (Book.tsx blockShape): at the binding both stacks are pinched to the same thin
  // edge, and each runs out to its full thickness over the inner third of the page in a soft curve,
  // so the thicker stack never steps out at the spine
  const T0 = 5;
  const bot = B.y0 + B.ph;
  const block = (sx: number, t: number) => {
    const t0 = Math.min(T0, t), xo = sx * B.pw;
    return `M0 ${B.y0} H${xo} L${n3(sx * (B.pw + t))} ${n3(B.y0 + t)} V${n3(bot + t)} H${n3(xo * 0.3)} ` +
      `C${n3(xo * 0.14)} ${n3(bot + t)} ${n3(xo * 0.06)} ${n3(bot + t0)} 0 ${n3(bot + t0)}Z`;
  };
  const lines = (sx: number, t: number) => {
    const out: React.ReactNode[] = [];
    const xo = sx * B.pw;
    for (let k = 3; k < t; k += 3) {
      const k0 = (Math.min(T0, t) * k) / t;
      out.push(<path key={`${sx}${k}`} d={`M0 ${n3(bot + k0)} C${n3(xo * 0.06)} ${n3(bot + k0)} ${n3(xo * 0.14)} ${n3(bot + k)} ${n3(xo * 0.3)} ${n3(bot + k)} H${n3(sx * (B.pw + k))} V${n3(B.y0 + k)}`}
        fill="none" stroke="#c4bca8" strokeWidth={1.2} opacity={n3(0.9 * clamp((t - k) / 3))} />);
    }
    return out;
  };
  return (
    <>
      <g transform={tr(shadowAt(6, 9, turn))} opacity={0.45}><path d={block(-1, tl)} fill="#140c06" filter="url(#dk-cast)" /><path d={block(1, tR)} fill="#140c06" filter="url(#dk-cast)" /></g>
      <path d={block(-1, tl)} fill="#e9e3d4" />
      <path d={block(1, tR)} fill="#e9e3d4" />
      {lines(-1, tl)}{lines(1, tR)}
    </>
  );
};

type ArtFn = (face: Face, side: Side, key: string, pencil?: boolean) => React.ReactNode;
/** the moving parts of a turn: how far each sheet has swung, which faces they carry */
const swingItems = (t: Turn, p: number) => {
  const dep: Side = t.dir > 0 ? 'right' : 'left';
  const arr: Side = t.dir > 0 ? 'left' : 'right';
  const n = t.kind === 'riffle' ? t.sheets : 1;
  const us = t.kind === 'riffle' ? riffleProgress(p, n) : [t.kind === 'peel' ? turnEase(p) : p];
  const lifted = us.filter((u) => u > 0).length;
  const landed = us.filter((u) => u >= 1).length;
  const items: {th: number; i: number; right: Face; left: Face}[] = [];
  us.forEach((u, i) => {
    if (u <= 0 || u >= 1) return;
    const e = t.kind === 'peel' ? u : swingEase(u);
    const th = (t.dir > 0 ? e : 1 - e) * Math.PI;
    const departing: Face = i === 0 ? {spread: t.from, side: dep} : null;
    const arriving: Face = i === n - 1 ? {spread: t.to, side: arr} : null;
    items.push({th, i, right: dep === 'right' ? departing : arriving, left: dep === 'left' ? departing : arriving});
  });
  return {dep, arr, n, lifted, landed, items};
};
/** under the swinging sheets: on the side they leave, a blank sheet until the last has lifted, then
 *  the new spread's page; on the side they land on, the old page until the first lands, then blank
 *  backs, then the new page (as the notebook's SwingTurn) */
const TwoTurn: React.FC<{B: Book2; t: Turn; p: number; f: number; art: ArtFn; turn: number; total: number}> = ({t, p, art}) => {
  const {dep, arr, n, lifted, landed} = swingItems(t, p);
  const depFace: Face = lifted >= n ? {spread: t.to, side: dep} : lifted === 0 ? {spread: t.from, side: dep} : null;
  const arrFace: Face = landed === 0 ? {spread: t.from, side: arr} : landed >= n ? {spread: t.to, side: arr} : null;
  return <>{art(depFace, dep, `tt${t.start}d`)}{art(arrFace, arr, `tt${t.start}a`)}</>;
};

const BLOCK_LAYERS = 9;
/** the sheets in the air, over the gutter: the ones nearest upright on top of their side */
const SwingSheets: React.FC<{B: Book2; t: Turn; p: number; f: number; art: ArtFn; turn: number; total: number}> = ({B, t, p, art, turn, total}) => {
  const {items} = swingItems(t, p);
  type It = {th: number; id: string; right: Face; left: Face; inner?: boolean; cast: boolean};
  const list: It[] = items.map((x) => ({th: x.th, id: `s${x.i}`, right: x.right, left: x.left, cast: true}));
  const order = (l: It[]) => [...l.filter((x) => Math.cos(x.th) >= 0).sort((a, b) => a.th - b.th), ...l.filter((x) => Math.cos(x.th) < 0).sort((a, b) => b.th - a.th)];
  let drawn: It[];
  if (t.kind === 'bulk' && list.length) {
    // the block turns as one: its sheets a hair apart towards the flatter side so its thickness shows
    // as a band of edges, one shadow (the top sheet's), no shadow of each sheet's own
    const top = list[0];
    const spread = (Math.abs(t.toSheets - t.fromSheets) / Math.max(1, total)) * 0.09 * Math.sin(top.th);
    const away = top.th < Math.PI / 2 ? -1 : 1;
    const inner: It[] = [];
    for (let i = BLOCK_LAYERS - 1; i >= 1; i--) inner.push({th: top.th + (away * spread * i) / (BLOCK_LAYERS - 1), id: `b${i}`, right: null, left: null, inner: true, cast: false});
    drawn = [...order(inner), top];
  } else drawn = order(list);
  return <>{drawn.map((x) => <Leaf key={x.id} B={B} {...x} id={`${t.start}${x.id}`} art={art} turn={turn} />)}</>;
};

/** one leaf in the air: its face drawn as the page it lies on, so lying flat it is that page; the
 *  shading and edge line come in as it stands up, and its soft shadow with them */
const Leaf: React.FC<{B: Book2; th: number; id: string; right: Face; left: Face; inner?: boolean; cast: boolean; art: ArtFn; turn: number}> = ({B, th, id, right, left, inner, cast, art, turn}) => {
  const g = leafGeo(th, B);
  const face = g.side === 'right' ? right : left;
  const flat = Math.abs(g.c) ** 3;
  const ex = g.ex || 1;
  const c = shadowAt(16 * g.sn, 20 * g.sn, turn);
  return (
    <>
      {cast && g.steep > 0.005 && (
        <path d={`M0 ${B.y0} L${n3(ex * 0.9)} ${B.y0} L${n3(ex * 0.9)} ${B.y0 + B.ph} L0 ${B.y0 + B.ph}Z`} fill="#2a1c10" opacity={n3(0.2 * g.steep)}
          transform={tr(c)} filter="url(#dk-castWide)" />
      )}
      <defs>
        <clipPath id={`lf-${id}`}><path d={g.d} /></clipPath>
        <linearGradient id={`lff-${id}`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={ex} y2={0}>
          <stop offset={0} stopColor="#000" stopOpacity={0.34 * g.steep} />
          <stop offset={0.45} stopColor="#000" stopOpacity={0.1 * g.steep} />
          <stop offset={0.8} stopColor="#fff" stopOpacity={0.18 * g.steep} />
          <stop offset={1} stopColor="#000" stopOpacity={0.22 * g.steep} />
        </linearGradient>
      </defs>
      <g clipPath={`url(#lf-${id})`}>
        <g transform={g.content}>{art(face, g.side, `lf${id}`)}</g>
        <rect x={-330} y={B.y0 - 60} width={660} height={B.ph + 120} fill="url(#dk-spineU)" opacity={n3(flat)} />
        <path d={g.d} fill={`url(#lff-${id})`} />
        {inner && <path d={g.d} fill="#d9cfb8" opacity={n3(0.5 * g.steep)} />}
      </g>
      <path d={`M${n3(g.ex)} ${n3(g.top)} L${n3(g.ex)} ${n3(g.bot)}`} stroke="#bfb293" strokeWidth={2.2} opacity={n3(Math.min(1, g.steep * 4))} />
    </>
  );
};

/** the wire down the middle: each loop's shadow on the paper, its two punched holes, the loop */
const Rings: React.FC<{turn: number}> = ({turn}) => {
  const [sx, sy] = shadowAt(6, 9, turn);
  let holes = '', wires = '', shadows = '';
  for (let i = 0; i < 19; i++) {
    const y = 34 + i * 68.4;
    shadows += `<rect x="${n3(-30 + sx)}" y="${n3(y + sy)}" width="60" height="16" rx="8"/>`;
    holes += `<ellipse cx="-27" cy="${n3(y + 8)}" rx="10" ry="9" fill="#33261a"/><ellipse cx="27" cy="${n3(y + 8)}" rx="10" ry="9" fill="#33261a"/>`;
    wires += `<rect x="-30" y="${n3(y)}" width="60" height="16" rx="8" fill="url(#sf-metalV)"/><rect x="-26" y="${n3(y + 2)}" width="52" height="4" rx="2" fill="#fff" opacity=".5"/><rect x="-26" y="${n3(y + 11.5)}" width="52" height="3" rx="1.5" fill="#000" opacity=".25"/>`;
  }
  return <g dangerouslySetInnerHTML={{__html: `${holes}<g fill="#120a05" opacity=".45" filter="url(#dk-cast)">${shadows}</g>${wires}`}} />;
};

/* ================= 5. the canvas ================= */

const CW = 900; // half the canvas's width
const CH = 1200;
const DX = 11, DY = 15; // the stretcher's depth, seen a little from the top left
const CANVAS_SIDES = (() => {
  let staples = '';
  for (let x = -820; x <= 840; x += 166) staples += `<path d="M${x + DX * 0.45} ${CH + DY * 0.45} h11"/>`;
  for (let y = 90; y <= 1130; y += 148) staples += `<path d="M${CW + DX * 0.45} ${y + DY * 0.45} v11"/>`;
  return `<path d="M${-CW} ${CH} H${CW} L${CW + DX} ${CH + DY} H${-CW + DX} Z" fill="#9b8c6c"/><path d="M${-CW} ${CH} H${CW} L${CW + DX} ${CH + DY} H${-CW + DX} Z" fill="url(#sf-weave)" opacity=".35"/>
    <path d="M${CW} 0 V${CH} L${CW + DX} ${CH + DY} V${DY} Z" fill="#b4a584"/><path d="M${CW} 0 V${CH} L${CW + DX} ${CH + DY} V${DY} Z" fill="url(#sf-weave)" opacity=".35"/>
    <path d="M${CW} ${CH} L${CW + DX} ${CH + DY}" stroke="#7d7054" stroke-width="1.4"/>
    <g stroke="#d9dde0" stroke-width="2" stroke-linecap="round" fill="none">${staples}</g>`;
})();
const CANVAS_FACE = `<rect x="${-CW}" y="0" width="${2 * CW}" height="${CH}" fill="url(#sf-weave)"/><path d="M${-CW + 1} ${CH - 1} V1 H${CW - 1}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M${-CW} ${CH} H${CW} V0" fill="none" stroke="#8d8062" stroke-opacity=".7" stroke-width="1.4"/>`;

/** one canvas, slid `dx` across: its shadow, the stretcher's sides, the face and the drawing */
const OneCanvas: React.FC<{dx: number; turn: number; children?: React.ReactNode}> = ({dx, turn, children}) => (
  <g transform={dx ? `translate(${n3(dx)} 0)` : undefined}>
    <g transform={tr(shadowAt(DX + 16, DY + 22, turn))}><rect x={-CW} y={0} width={2 * CW} height={CH} fill="#1a1008" opacity={0.5} filter="url(#dk-paperShadow)" /></g>
    <g transform={tr(shadowAt(3, 4, turn))}><rect x={-CW} y={0} width={2 * CW + DX} height={CH + DY} fill="#1a1008" opacity={0.35} filter="url(#dk-cast)" /></g>
    <g dangerouslySetInnerHTML={{__html: CANVAS_SIDES + CANVAS_FACE}} />
    {children}
  </g>
);

/** water thrown at the canvas: three broad pools landing one after another, each a lobed shape of
 *  melted discs with drips that end in beads and loose drops beyond, pale flat blue with white
 *  glints, nearly opaque; nothing reaches the canvas's edge (built once, seeded as in the mockup) */
const PUDDLES = (() => {
  let sd = 41;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const f = (v: number) => v.toFixed(1);
  for (let i = 0; i < 20; i++) rnd();
  return [[-480, 335], [480, 335], [30, 845]].map(([bx, by], i) => {
    const cx = bx + (rnd() - 0.5) * 80, cy = by + (rnd() - 0.5) * 50, R = 180 + rnd() * 35;
    const fits = (x: number, y: number, r: number) => cx + x - r > -852 && cx + x + r < 852 && cy + y - r > 48 && cy + y + r < 1152;
    let discs = '', glints = '', drops = '';
    for (let k = 0; k < 6; k++) { const an = rnd() * 6.3, d = R * 0.42 * rnd(); discs += `<circle cx="${f(d * Math.cos(an) * 1.25)}" cy="${f(d * Math.sin(an))}" r="${f(R * (0.55 + rnd() * 0.22))}"/>`; }
    const n = 17, turn = rnd() * 6.3;
    for (let k = 0; k < n; k++) {
      const th = turn + (k + (rnd() - 0.5) * 0.8) * (Math.PI * 2 / n), c = Math.cos(th), sn = Math.sin(th), rim = R * (0.86 + rnd() * 0.22), r = R * (0.1 + rnd() * rnd() * 0.3), sx = 1.22;
      if (!fits(rim * c * sx, rim * sn, r + 14)) continue;
      discs += `<circle cx="${f(rim * c * sx)}" cy="${f(rim * sn)}" r="${f(r)}"/>`;
      if (r > R * 0.2) { const a0 = th - 0.95, a1 = th - 0.1, gr = r * 0.62, gx = rim * c * sx, gy = rim * sn;
        glints += `<path d="M${f(gx + gr * Math.cos(a0))} ${f(gy + gr * Math.sin(a0))} A${f(gr)} ${f(gr)} 0 0 1 ${f(gx + gr * Math.cos(a1))} ${f(gy + gr * Math.sin(a1))}"/>`; }
      const len = R * (0.34 + rnd() * 0.4), bead = R * (0.085 + rnd() * 0.07);
      if (rnd() < 0.42 && fits((rim + r * 0.5 + len) * c * sx, (rim + r * 0.5 + len) * sn, bead + 14)) {
        for (let q = 1; q <= 3; q++) discs += `<circle cx="${f((rim + r * 0.5 + len * q / 4) * c * sx)}" cy="${f((rim + r * 0.5 + len * q / 4) * sn)}" r="${f(bead * 0.62)}"/>`;
        discs += `<circle cx="${f((rim + r * 0.5 + len) * c * sx)}" cy="${f((rim + r * 0.5 + len) * sn)}" r="${f(bead)}"/>`;
        glints += `<circle cx="${f((rim + r * 0.5 + len) * c * sx - bead * 0.3)}" cy="${f((rim + r * 0.5 + len) * sn - bead * 0.3)}" r="${f(bead * 0.2)}" fill="#fff" stroke="none"/>`;
      }
      const far = R * (1.5 + rnd() * 0.5), dr = R * (0.035 + rnd() * 0.045);
      if (rnd() < 0.3 && fits(far * c * sx, far * sn, dr * 3)) { const deg = Math.atan2(sn, c * sx) * 180 / Math.PI;
        drops += `<path transform="translate(${f(far * c * sx)} ${f(far * sn)}) rotate(${f(deg)})" d="M${f(-2.2 * dr)} 0 C${f(-0.8 * dr)} ${f(-0.9 * dr)} ${f(dr)} ${f(-1.1 * dr)} ${f(dr)} 0 C${f(dr)} ${f(1.1 * dr)} ${f(-0.8 * dr)} ${f(0.9 * dr)} ${f(-2.2 * dr)} 0Z"/>`; }
    }
    const svg = `<g opacity=".96"><g fill="#a9def6" filter="url(#sf-goo)">${discs}</g><g fill="#a9def6" stroke="#5fb4e2" stroke-width="1.6">${drops}</g>
      <ellipse cx="${f(-R * 0.1)}" cy="${f(-R * 0.08)}" rx="${f(R * 0.72)}" ry="${f(R * 0.5)}" fill="url(#sf-water)"/>
      <g fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="5" stroke-linecap="round">${glints}</g>
      <ellipse cx="${f(R * 0.12)}" cy="${f(-R * 0.3)}" rx="${f(R * 0.1)}" ry="${f(R * 0.045)}" fill="#fff" fill-opacity=".7" transform="rotate(-18 ${f(R * 0.12)} ${f(-R * 0.3)})"/></g>`;
    return {svg, cx, cy, at: i * 0.22};
  });
})();

/** the cleaners, each as wide as a pass (400 tall at scale 1), facing +x, without shadows (they get
 *  one from their outline, cast away from the light) */
const CLOTH = 'M-146 -204 C-60 -224 62 -216 152 -198 C170 -80 162 72 152 206 C62 224 -72 216 -152 202 C-168 60 -162 -92 -146 -204Z';
const SPONGE_PORES = [[-35, -126, 10.2, 4.4], [7, -48, 5.5, 7], [-91, -24, 5.6, 4.5], [-15, 118, 6, 5.3], [25, 161, 9.6, 6.4], [93, -163, 11.9, 5.7], [-70, -138, 7.5, 8.9], [-63, 29, 10.1, 6.2], [9, -157, 5.5, 5.2], [35, -26, 7.5, 7.5], [-9, -72, 11.4, 8.2], [-50, 27, 9.2, 9.3], [45, -76, 12.8, 4.7], [-16, 93, 6.2, 6.9], [-90, 61, 11.1, 7.4], [74, -67, 10.6, 7.6], [16, -16, 11.7, 9.7], [-5, 59, 5.5, 8.2], [29, 178, 11.6, 5.7], [-22, 61, 5.2, 6.8], [-73, -91, 8.1, 9.2], [-82, -18, 9.4, 9.3], [63, 131, 7.2, 6.5], [-28, 138, 12.7, 4.9], [-63, -96, 6.9, 6.9], [17, -85, 5, 6.5], [-26, 24, 12.6, 8.1], [3, 42, 10.4, 4.3], [78, 101, 12, 8.8], [-21, -36, 5.8, 7.8], [-86, -156, 6.7, 5], [-31, -161, 5, 4.9], [-78, -49, 5.2, 9.2]];
const lines = (x0: number, y0: number, y1: number, step: number, len: (i: number) => number, stroke: string, op: number) => {
  let s = `<g stroke="${stroke}" stroke-width="1.5" opacity="${op}" fill="none">`;
  for (let y = y0, i = 0; y <= y1; y += step, i++) s += `<path d="M${x0} ${y} H${x0 + len(i)}"/>`;
  return s + '</g>';
};
const CLEANERS: Record<string, string> = {
  chamois: `<path d="${CLOTH}" fill="#c9a26a"/><path d="${CLOTH}" fill="url(#sf-chamois)"/>
    <path d="M-152 -36 C-40 -72 60 -8 154 -52" fill="none" stroke="#9c7741" stroke-width="5" opacity=".55"/><path d="M-150 -30 C-40 -66 60 -2 154 -46" fill="none" stroke="#f1d9a8" stroke-width="3" opacity=".5"/>
    <path d="M-156 96 C-60 70 40 122 152 92" fill="none" stroke="#9c7741" stroke-width="4" opacity=".4"/>
    <path d="${CLOTH}" fill="none" stroke="#8f6c3a" stroke-width="2.2"/><path d="M-128 -186 C-58 -202 60 -196 134 -180 C150 -76 144 70 134 188 C58 204 -66 198 -134 184 C-148 56 -144 -86 -128 -186Z" fill="none" stroke="#f3e2c0" stroke-opacity=".6" stroke-width="2" stroke-dasharray="11 8"/>`,
  sponge: `<rect x="-122" y="-202" width="244" height="404" rx="30" fill="#e9bd3f"/><rect x="-116" y="-198" width="232" height="390" rx="26" fill="#f6d564"/><g fill="#d8a92f" fill-opacity=".75">${SPONGE_PORES.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('')}</g>
    <rect x="-116" y="-198" width="232" height="390" rx="26" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/><rect x="-122" y="-202" width="244" height="404" rx="30" fill="none" stroke="#b98d1f" stroke-width="2"/>`,
  squeegee: `<rect x="-150" y="-24" width="196" height="48" rx="16" fill="#c8402f"/><rect x="-146" y="-18" width="186" height="12" rx="6" fill="#fff" opacity=".3"/><path d="M34 -30 H58 V30 H34 Z" fill="#8f2b1f"/>
    <rect x="52" y="-206" width="30" height="412" rx="6" fill="url(#sf-metalH)"/><rect x="56" y="-202" width="6" height="404" rx="3" fill="#fff" opacity=".5"/><rect x="78" y="-208" width="22" height="416" rx="4" fill="#26262a"/><rect x="94" y="-208" width="6" height="416" rx="3" fill="#4a4a50"/>`,
  brush: `<path d="M-150 -30 C-150 -44 -128 -46 -96 -50 L-8 -72 V72 L-96 50 C-128 46 -150 44 -150 30 Z" fill="#b98144"/><path d="M-144 -24 C-120 -34 -80 -40 -12 -60" fill="none" stroke="#e2b780" stroke-width="5" opacity=".6"/><circle cx="-128" cy="0" r="9" fill="#6b4520"/>
    <rect x="-12" y="-188" width="42" height="376" rx="5" fill="url(#sf-metalH)"/><path d="M-4 -188 V188 M22 -188 V188" stroke="#5f666e" stroke-width="1.6" opacity=".7"/>
    <path d="M28 -182 H140 Q152 -182 150 -170 L150 170 Q152 182 140 182 H28 Z" fill="#ead9b6"/>${lines(24, -176, 175, 9, (i) => 105 + 21 * Math.abs(Math.sin(i * 2.1)), '#b79f70', 0.75)}<path d="M28 -182 H140 Q152 -182 150 -170 L150 170 Q152 182 140 182 H28 Z" fill="none" stroke="#9c855a" stroke-width="2"/>`,
  roller: `<path d="M80 -204 V-226 H-58 V-6" fill="none" stroke="#7d848c" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="M80 -204 V-226 H-58 V-6" fill="none" stroke="#dfe3e7" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="-152" y="-26" width="112" height="52" rx="18" fill="#2f6fb0"/><rect x="-146" y="-20" width="100" height="12" rx="6" fill="#fff" opacity=".3"/>
    <rect x="26" y="-204" width="110" height="408" rx="26" fill="url(#sf-roll)"/>${lines(34, -190, 188, 14, (i) => 42 + 48 * Math.abs(Math.sin(i * 1.7 + 0.4)), '#cfcabd', 0.7)}<rect x="26" y="-204" width="110" height="408" rx="26" fill="none" stroke="#a9a493" stroke-width="2"/>`,
};

/**
 * The cleaner's way over the canvas for these settings: passes across (bands stacked top to bottom)
 * or up and down (bands side by side), there and back, starting from the chosen side; the first
 * and last points are well off the canvas, so it comes in from out of the picture and leaves it.
 */
const WAYS = new Map<string, ReturnType<typeof makeWay>>();
const makeWay = (w: Required<Wipe>) => {
  const N = {large: 2, medium: 3, small: 4}[w.size];
  const across = w.from === 'left' || w.from === 'right';
  const A = across ? [-CW, CW] : [0, CH], Bn = across ? [0, CH] : [-CW, CW];
  // the cleaner is the same size whichever way it runs: sized for N passes across, and up and down
  // it takes as many columns as that size needs to cover the width
  const scale = CH / N / 400, n = across ? N : Math.ceil((2 * CW) / (400 * scale) - 0.01), band = (Bn[1] - Bn[0]) / n;
  let dir = w.from === 'right' || w.from === 'bottom' ? -1 : 1;
  const order = [...Array(n).keys()];
  if (w.begins === 'far') order.reverse();
  const pts: [number, number][] = [], bands: {k: number; dir: number; seg: number}[] = [];
  const end = (d: number, m: number) => (d > 0 ? A[1] + m : A[0] - m);
  order.forEach((k, i) => {
    const c = Bn[0] + band * (k + 0.5);
    pts.push([i ? end(-dir, 230) : end(-dir, 700), c], [i === n - 1 ? end(dir, 700) : end(dir, 230), c]);
    bands.push({k, dir, seg: pts.length - 2});
    dir = -dir;
  });
  const xy = pts.map(([al, c]) => (across ? [al, c] : [c, al]));
  const len = xy.slice(1).map((q, i) => Math.hypot(q[0] - xy[i][0], q[1] - xy[i][1]));
  return {across, A, Bn, band, bands, xy, len, total: len.reduce((x, y) => x + y, 0), scale};
};
const wayOf = (w: Required<Wipe>) => {
  const key = `${w.from}|${w.begins}|${w.size}`;
  if (!WAYS.has(key)) WAYS.set(key, makeWay(w));
  return WAYS.get(key)!;
};

/** the wipe at progress q: where the cleaner is, how it is turned, and the wiped area as rectangles */
const wipeAt = (w: Required<Wipe>, q: number) => {
  const W = wayOf(w);
  const scrubbed = w.style === 'scrub';
  let d = q * W.total, x = W.xy[0][0], y = W.xy[0][1];
  // scrubbed by hand: along each pass the cleaner goes forward, a little back and on again (one or
  // two unhurried back-strokes, different every pass) and drifts a little off the line; the wiped
  // area follows the furthest it has been
  const scrub = (i: number, t: number) => {
    if (!scrubbed || i % 2) return t;
    const A0 = 0.085 + 0.035 * Math.abs(Math.sin(i * 2.7 + 1)), fq = 1.4 + 0.7 * Math.abs(Math.sin(i * 1.3 + 0.4));
    return t + A0 * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * fq * t + i * 1.9);
  };
  const at: number[] = [], front: number[] = [];
  let face = 1;
  W.len.forEach((len, i) => {
    const t = clamp(d / len);
    d -= len;
    at[i] = t;
    if (t > 0 && i % 2 === 0) face = W.bands[i / 2].dir;
    if (t > 0) {
      const tt = scrub(i, t), sway = scrubbed && i % 2 === 0 ? 20 * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * 0.9 * t + i) : 0;
      x = lerp(W.xy[i][0], W.xy[i + 1][0], tt) + (W.across ? 0 : sway);
      y = lerp(W.xy[i][1], W.xy[i + 1][1], tt) + (W.across ? sway : 0);
    }
    let fr = t;
    if (scrubbed && i % 2 === 0) { fr = 0; for (let k = 0; k <= 24; k++) fr = Math.max(fr, scrub(i, (t * k) / 24)); }
    front[i] = fr;
  });
  const rects: [number, number, number, number][] = [];
  for (const bd of W.bands) {
    if (!(at[bd.seg] > 0)) continue;
    const ax = W.across ? 0 : 1;
    const pos = clamp(lerp(W.xy[bd.seg][ax], W.xy[bd.seg + 1][ax], front[bd.seg]), W.A[0], W.A[1]);
    const a0 = bd.dir > 0 ? W.A[0] : pos, a1 = bd.dir > 0 ? pos : W.A[1];
    const c0 = W.Bn[0] + W.band * bd.k - (scrubbed ? 26 : 2), c1 = c0 + W.band + (scrubbed ? 52 : 4);
    rects.push(W.across ? [a0, c0, a1 - a0, c1 - c0] : [c0, a0 - 10, c1 - c0, a1 - a0 + 20]);
  }
  const rot = (W.across ? 0 : 90) + (scrubbed ? 6 * Math.sin(q * 11) + 2.5 * Math.sin(q * 5.3 + 1) : 5 * Math.sin(q * 9));
  return {x, y, rot, sx: face * W.scale, s: W.scale, rects};
};

const Canvas: React.FC<SurfaceProps> = ({S, surface, frame: f, turn}) => {
  const spreadMode = surface.drawing === 'spread';
  const P = pagesOf(surface);
  const st = stateAt(S, f);
  const a = st.spread;
  // the drawing on a canvas (relative to the canvas, which lies 60 down: the whole body is moved
  // back down by 60 below, so in book units, where the tool layer draws, a point is at place.y + s * y)
  const ink = (spread: number | null, key: string, pencil = false, slotsOf?: (side: Side) => Slot[], blur?: string) => {
    if (spread === null && !slotsOf) return null;
    const oneAs = (side: Side, place: Place, withPencil: boolean) => {
      const slots = slotsOf ? slotsOf(side) : spreadMode ? sideSlots(S, spread!, side, f) : oneSlots(S, spread!, f);
      return (
        <g key={side} transform={`translate(${place.x} ${place.y - 60}) scale(${place.s})`} filter={blur}>
          <Ink slots={slots} frame={f} id={`${key}${side[0]}`} turn={turn} pencil={withPencil ? place : undefined} toBook={(x, y) => ({x: place.x + place.s * x, y: place.y + place.s * y})} />
        </g>
      );
    };
    const one = (side: Side, place: Place) => oneAs(side, place, pencil);
    const oneNo = (side: Side, place: Place) => oneAs(side, place, false);
    if (!spreadMode) return one('left', P.left);
    // one pencil for both halves across a short pause (draw.ts handOff)
    const ho = pencil && spread !== null && !slotsOf ? handOff((['left', 'right'] as Side[]).map((sd) => { const pl = P[sd];
      return {slots: sideSlots(S, spread, sd, f), map: (p: {x: number; y: number}) => ({x: pl.x + pl.s * p.x, y: pl.y + pl.s * p.y})}; }), f) : undefined;
    if (ho) return <>{oneNo('left', P.left)}{oneNo('right', P.right)}<ToolHere x={ho.x} y={ho.y} /></>;
    return <>{one('left', P.left)}{one('right', P.right)}</>;
  };
  const tearing = st.turn ? null : tearNow(S, f, a);
  let body: React.ReactNode;
  if (st.turn) {
    // a plain change (and a flip-through or a bulk turn, which a canvas has no pages for): the
    // finished canvas slides out and a fresh one slides in; going back, the other way
    const fw = forward(st.turn, st.p);
    const e = ease(fw.q);
    body = (
      <>
        <OneCanvas dx={2800 * (1 - e)} turn={turn}>{ink(fw.to, `cv${fw.t.start}b`)}</OneCanvas>
        <OneCanvas dx={-2800 * e} turn={turn}>{ink(fw.from, `cv${fw.t.start}a`)}</OneCanvas>
      </>
    );
  } else if (tearing) {
    const w = wipeOf({...surface.wipe, ...tearing.wipe});
    const p = (f - tearing.start) / (tearing.end - tearing.start);
    const SPL = w.style === 'scrub' ? 0.2 : 0.24;
    const ws = w.water ? seg(p, 0, SPL) : 0, q = w.water ? seg(p, SPL, 1) : p;
    const id = `cw${tearing.start}`;
    // what was there before the wipe, on both sides
    const prev = (side: Side) => {
      if (!spreadMode) return tornOne(S, tearing);
      const t0 = tearAt(S, a, tearing.start - 1);
      return (S.pages[a]?.[side] ?? []).filter((x) => x.start < tearing.start && (!t0 || x.start >= t0.start));
    };
    const wipe = wipeAt(w, q);
    const T = `translate(${n3(wipe.x)} ${n3(wipe.y)}) rotate(${n3(wipe.rot)}) scale(${n3(wipe.sx)} ${n3(wipe.s)})`;
    const show = q > 0 && q < 1;
    const blurS = 2.4 * ease(ws);
    body = (
      <OneCanvas dx={0} turn={turn}>
        {blurS > 0.01 && <filter id={`${id}-bl`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={n3(blurS)} /></filter>}
        {/* wherever the cleaner has been the drawing and the water are gone: masked out, so the
            canvas itself is never drawn twice and looks the same once the wipe is over */}
        <mask id={`${id}-w`} maskUnits="userSpaceOnUse" x={-CW - 40} y={-40} width={2 * CW + 80} height={CH + 80}>
          <rect x={-CW - 40} y={-40} width={2 * CW + 80} height={CH + 80} fill="#fff" />
          {wipe.rects.map(([x, y, ww, hh], i) => <rect key={i} x={n3(x)} y={n3(y)} width={n3(Math.max(0, ww))} height={n3(Math.max(0, hh))} fill="#000" />)}
        </mask>
        <g mask={`url(#${id}-w)`}>
          {ink(a, `${id}o`, false, prev, blurS > 0.01 ? `url(#${id}-bl)` : undefined)}
          {w.water && PUDDLES.map((P0, i) => {
            const u = clamp((ws - P0.at) / 0.34);
            if (u <= 0) return null;
            // out fast, a little past, and back
            const k = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
            return <g key={i} transform={`translate(${P0.cx.toFixed(1)} ${P0.cy.toFixed(1)}) scale(${(0.12 + 0.88 * k).toFixed(4)})`} opacity={n3(clamp(u * 3))} dangerouslySetInnerHTML={{__html: P0.svg}} />;
          })}
        </g>
        {ink(a, `${id}n`)}
        {show && (
          <>
            <g transform={tr(shadowAt(10, 14, turn))}><g transform={T} filter="url(#sf-sil)" dangerouslySetInnerHTML={{__html: CLEANERS[w.cleaner]}} /></g>
            <g transform={T} dangerouslySetInnerHTML={{__html: CLEANERS[w.cleaner]}} />
          </>
        )}
      </OneCanvas>
    );
  } else body = <OneCanvas dx={0} turn={turn}>{ink(a, `cv${a}`, true)}</OneCanvas>;
  return <g transform="translate(0 60)">{body}</g>;
};

/* ---------------- the surface ---------------- */

/** the film's surface at this frame, in book units, where the notebook would be */
export const SurfaceScene: React.FC<SurfaceProps> = (p) => {
  switch (p.surface.kind) {
    case 'sheets': return <LooseSheets {...p} />;
    case 'pad': return <Pad {...p} />;
    case 'sketchbook': return <TwoPage {...p} kind="sketchbook" />;
    case 'artbook': return <TwoPage {...p} kind="artbook" />;
    case 'canvas': return <Canvas {...p} />;
    default: return null;
  }
};
export {singlePage};

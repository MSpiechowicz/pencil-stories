// Four more things the pencil can do, as drawable items (pure, no React): `erase` (the desk eraser
// rubs earlier drawing out), `highlight` (a marker sweeps over part of a text line), `wash`
// (watercolour bleeds into a closed shape) and `scribble` (an angry zigzag and one hard slash).
// Ported from the approved mockup (scripts/mockups/template.html, buildTricks: scrub, setRub, wash,
// placeWash, stepA..stepD) at real timings. Each is one slot in the pencil's schedule: it takes its
// `frames`, the pencil waits for it (stepping off the paper for the eraser, the marker and the
// wash), and narration marks work as on any item. Everything is a pure function of the frame and
// the item's seed; every move eases in and out from rest and everything fades, nothing pops.
// Rendering: FxLayer.tsx (on the page) and Tools.tsx (the eraser and the marker over the book).
import {getBoundingBox, getLength, getPointAtLength} from '@remotion/paths';
import type {DrawItem, Pt, Slot} from './draw';

/** what an effect works on: earlier items on the same page by their `mark` (one or several), or an
 *  area of the page {x, y, w, h} (everything drawn before that touches it) */
export type Target = string | string[] | {x: number; y: number; w: number; h: number};

/** The desk eraser comes in, rubs the target out and leaves; the pencil can then draw over the spot.
 *  What it rubbed is gone for good (the last specks go with its final strokes). */
export type Erase = {
  target: Target;
  /** 'chaotic' (default): short back-and-forth scrubs in patches at changing angles, jumping about
   *  in no order, a different run for every `seed`; 'rows': tidy row-by-row rubbing */
  pattern?: 'chaotic' | 'rows';
  /** default 4 */
  seed?: number;
  /** a faint ghost of what was there and a graphite smudge (default true); false: clean paper */
  trace?: boolean;
  /** rubber crumbs, each appearing as the eraser first passes near it (default true) */
  crumbs?: boolean;
  /** frames from the eraser gliding in to it gone again (default 140) */
  frames?: number;
};

/** A marker sweeps over (part of) an earlier text line, multiplied so the ink stays readable. */
export type Highlight = {
  /** the `mark` of the text line */
  target: string;
  /** the part to mark: a piece of the line's text (its first occurrence) or [from, to) character
   *  indices. Default: the whole line. */
  part?: string | [number, number];
  /** marker ink, default yellow '#ffe14d' (green '#a5e86c', pink '#ff9ec4', blue '#8fd4ff',
   *  orange '#ffb65c' as in the mockup; any colour works) */
  color?: string;
  /** frames from the marker gliding in to it gone again (default 60) */
  frames?: number;
};

/** Watercolour bleeds into a closed shape: fast at first, then slowing, pigment settling darker at
 *  the edge, a little uneven. It lies under the pencil lines. */
export type Wash = {
  /** the shape: the `mark` of an earlier closed path, or its own path */
  target: string | {d: string};
  /** default '#f4b53f' */
  color?: string;
  /** where the water starts (default 'left'); 'random' picks a spot from the seed */
  from?: 'left' | 'right' | 'top' | 'bottom' | 'centre' | 'random';
  /** the bleed pattern (default: from the shape, so two washes never spread alike) */
  seed?: number;
  /** pigment strength, default 0.5 */
  opacity?: number;
  /** let the paint stray a little over the outline (a displaced, softened edge). Default false. */
  rough?: boolean;
  /** frames the water takes to spread and settle (default 100) */
  frames?: number;
};

/** An angry zigzag over the target with a heavier, trembling line, graphite dust, one hard slash. */
export type Scribble = {
  target: Target;
  /** shake the whole frame while scribbling (default false) */
  shake?: boolean;
  /** default 5 */
  seed?: number;
  /** default the item's `color`, else ink */
  color?: string;
  /** frames for the zigzag and the slash (default 56) */
  frames?: number;
};

export type FxKind = 'erase' | 'highlight' | 'wash' | 'scribble';
export const FX_FRAMES: Record<FxKind, number> = {erase: 140, highlight: 60, wash: 100, scribble: 56};
export const fxKind = (it: DrawItem): FxKind | null =>
  it.erase ? 'erase' : it.highlight ? 'highlight' : it.wash ? 'wash' : it.scribble ? 'scribble' : null;
/** effects done by something other than the pencil: the pencil steps off the paper for them */
export const isTool = (it: DrawItem) => !!(it.erase || it.highlight || it.wash);
export const hasFx = (slots: Slot[]) => slots.some((s) => fxKind(s.item));

/* ---------------- small helpers ---------------- */

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
/** 0 to 1 with zero speed at both ends */
export const smooth = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const ease = (t: number) => { const c = clamp01(t); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; }; // as draw.ts ease
const mix = (a: Pt, b: Pt, t: number): Pt => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t});
/** the mockup's seeded generator (seed 4 runs exactly as the mockup's chaotic 1) */
export const rng = (seed: number) => {
  let s = Math.floor(Math.abs(seed)) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const hash = (str: string) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483647; return h; };
/** a hand's wobble: two sines, amplitude `a`, `w` radians per second at 30 fps */
export const wob = (f: number, w: number, a: number) => a * (Math.sin((f * w) / 30) * 0.6 + Math.sin((f * w * 1.7) / 30 + 1) * 0.4);
const f1 = (v: number) => v.toFixed(1);
/** a colour part way to another (hex #rrggbb) */
export const tint = (c: string, to: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(c) || !/^#[0-9a-f]{6}$/i.test(to)) return c;
  const [a, b] = [p(c), p(to)];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

/* ---------------- what covers what ---------------- */

export type Box = {x0: number; y0: number; x1: number; y1: number};
const union = (a: Box | null, b: Box | null): Box | null =>
  !a ? b : !b ? a : {x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1)};
const grow = (b: Box, p: number): Box => ({x0: b.x0 - p, y0: b.y0 - p, x1: b.x1 + p, y1: b.y1 + p});
const meets = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** width of a piece of an item's handwriting; the renderer measures the real font, the planner
 *  (which only needs it for the camera) uses the average advance (draw.ts CHAR_W) */
export type Measure = ((s: string, it: DrawItem) => number) & {/** every width so far came from the loaded font */ stable?: () => boolean};
export const approxWidth: Measure = (s, it) => s.length * (it.size ?? 56) * 0.43;

const textX0 = (it: DrawItem, m: Measure) => (it.center ? it.x! - m(it.text!, it) / 2 : it.x!);
/** a box turned with a tilted line of text (around its pivot) */
const turnBox = (b: Box, it: DrawItem): Box => {
  if (!it.rot) return b;
  const px = it.pivot?.x ?? it.x!;
  const py = it.pivot?.y ?? it.y!;
  const a = (it.rot * Math.PI) / 180;
  const pts = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].map(([x, y]) =>
    ({x: px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), y: py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)}));
  return {x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y))};
};
const PATH_BOX = new Map<string, Box>();
const pathBox = (d: string): Box => {
  let b = PATH_BOX.get(d);
  if (!b) { const r = getBoundingBox(d); b = {x0: r.x1, y0: r.y1, x1: r.x2, y1: r.y2}; PATH_BOX.set(d, b); }
  return b;
};
/** the ink of a drawn item (text: ascenders to descenders; a path: its line width included) */
const inkBox = (it: DrawItem, m: Measure): Box | null => {
  if (it.text !== undefined) {
    const size = it.size ?? 56;
    const x0 = textX0(it, m);
    return turnBox({x0: x0 - 6, y0: it.y! - size * 0.92, x1: x0 + m(it.text, it) + 8, y1: it.y! + size * 0.42}, it);
  }
  if (it.d) return grow(pathBox(it.d), (it.tube ?? it.w ?? 6.5) / 2 + 2);
  return null;
};

/* ---------------- each effect's shape ---------------- */

/** the eraser's run: a polyline it follows, one eased stroke per segment (it slows to a stop at
 *  every turn, as a rubbing hand does), with time spent on a segment growing with its length */
export type Rub = {d: string; pts: Pt[]; len: number[]; t: number[]; total: number};
const rubOf = (pts: Pt[]): Rub => {
  const len = [0];
  const w = [0];
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    len.push(len[i - 1] + l);
    w.push(w[i - 1] + l + 40);
  }
  const W = w[w.length - 1] || 1;
  return {d: pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p.x)} ${f1(p.y)}`).join(' '), pts, len, t: w.map((v) => v / W), total: len[len.length - 1]};
};
/** where the eraser is at u (0..1 of the rubbing time) and how much of the run it has rubbed */
export const rubAt = (r: Rub, u: number): Pt & {len: number} => {
  const c = clamp01(u);
  let k = 0;
  while (k < r.t.length - 2 && r.t[k + 1] <= c) k++;
  const span = r.t[k + 1] - r.t[k];
  const e = ease(span > 0 ? (c - r.t[k]) / span : 1);
  const p = mix(r.pts[k], r.pts[k + 1] ?? r.pts[k], e);
  return {...p, len: r.len[k] + ((r.len[k + 1] ?? r.len[k]) - r.len[k]) * e};
};
/** the mockup's `scrub`, over any box: patches on a grid, visited in a random order, each 2-4
 *  back-and-forth strokes at its own angle */
const scrubPts = (b: Box, seed: number): Pt[] => {
  const q = rng(seed);
  const W = b.x1 - b.x0;
  const H = b.y1 - b.y0;
  const nx = Math.max(1, Math.round(W / 136));
  const ny = Math.max(1, Math.round(H / 58));
  const sx = W / nx;
  const sy = H / ny;
  const cells: [number, number, number][] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) cells.push([q(), b.x0 + (i + 0.5) * sx + (q() - 0.5) * sx * 0.41, b.y0 + (j + 0.5) * sy + (q() - 0.5) * sy * 0.38]);
  cells.sort((a, c) => a[0] - c[0]);
  const pts: Pt[] = [];
  for (const [, cx, cy] of cells) {
    const ang = (q() - 0.5) * 1.3;
    const n = 2 + Math.floor(q() * 3);
    const half = Math.max(40, (0.46 + 0.29 * q()) * sx);
    for (let k = 0; k < n; k++) {
      const sgn = k % 2 ? 1 : -1;
      pts.push({x: cx + Math.cos(ang) * half * sgn + (q() - 0.5) * 18, y: cy + Math.sin(ang) * half * sgn + (k - (n - 1) / 2) * 15 + (q() - 0.5) * 10});
    }
  }
  return pts;
};
/** tidy rows, left to right and back down to the next (the mockup's ROWS) */
const rowPts = (b: Box, seed: number): Pt[] => {
  const q = rng(seed);
  const H = b.y1 - b.y0;
  const rows = Math.max(2, Math.ceil((H - 20) / 30));
  const pts: Pt[] = [];
  for (let r = 0; r < rows; r++) {
    const y = H <= 44 ? (b.y0 + b.y1) / 2 : b.y0 + 22 + ((H - 44) * r) / (rows - 1);
    pts.push({x: b.x0 + 6 + (q() - 0.5) * 12, y: y + 7}, {x: b.x1 - 6 + (q() - 0.5) * 12, y: y - 7});
  }
  return pts;
};

/** rubber crumbs: dust, small curls and a few thick rolls, white-grey and a little of the ink they
 *  rubbed out; `at` = when (0..1 of the rubbing) the eraser first passes near */
export type Crumb = {x: number; y: number; r?: number; d?: string; sw: number; col: string; big: boolean; at: number};
const crumbsOf = (b: Box, rub: Rub, seed: number, ink: string): Crumb[] => {
  const rr = rng(seed * 131 + 77);
  const W = b.x1 - b.x0;
  const H = b.y1 - b.y0;
  const tones = ['#cfcac1', '#a9a59e', '#8e8a86', '#b9b5ae', tint(ink, '#fbfaf6', 0.45)];
  const samples = Array.from({length: 240}, (_, k) => rubAt(rub, k / 239));
  const n = Math.min(140, Math.max(10, Math.round((54 * W) / 520)));
  return Array.from({length: n}, () => {
    const ax = b.x0 + rr() * W;
    const ay = b.y0 + rr() * H;
    const kind = rr();
    const x = ax + (rr() - 0.5) * 60;
    const y = ay + 30 + rr() * 60;
    const col = tones[Math.floor(rr() * tones.length)];
    const k = samples.findIndex((p) => Math.hypot(p.x - ax, p.y - ay) < 75);
    const at = k < 0 ? 0.95 : k / 239;
    if (kind < 0.55) return {x, y, r: 1 + rr() * 1.8, sw: 0, col, big: false, at};
    const big = kind > 0.9;
    const len = big ? 18 + rr() * 12 : 8 + rr() * 10;
    const t = rr() * 6.283;
    const bend = (rr() - 0.5) * 12;
    const d = `M${f1(x)} ${f1(y)} q${f1(Math.cos(t) * len * 0.5 - Math.sin(t) * bend)} ${f1(Math.sin(t) * len * 0.5 + Math.cos(t) * bend)} ${f1(Math.cos(t) * len)} ${f1(Math.sin(t) * len)}`;
    return {x, y, d, sw: big ? 4.5 + rr() * 2 : 2 + rr() * 1.6, col, big, at};
  });
};

/** the zigzag (a polyline) and the slash (one cubic) of a scribble, and its graphite dust */
export type Scrawl = {zig: Rub; slash: [Pt, Pt, Pt, Pt]; slashD: string; slashLen: number; dust: {x: number; y: number; r: number; at: number}[]};
const scrawlOf = (b: Box, seed: number): Scrawl => {
  const q = rng(seed);
  const W = b.x1 - b.x0;
  const H = b.y1 - b.y0;
  const n = Math.max(6, Math.round(W / 15.3));
  const jx = Math.min(46, (W / n) * 3);
  const pts: Pt[] = [{x: b.x0 - 8, y: b.y0 + H * 0.23}];
  for (let i = 1; i <= n; i++) pts.push({x: b.x0 + (i / n) * W + (q() - 0.5) * jx, y: i % 2 ? b.y1 + 6 - q() * 0.22 * H : b.y0 - 6 + q() * 0.22 * H});
  const zig = rubOf(pts);
  // the pencil runs the zigzag at an even pace (the eased start and end are the whole stroke's)
  zig.t = zig.len.map((l) => l / (zig.total || 1));
  const slash: [Pt, Pt, Pt, Pt] = [{x: b.x0 - 30, y: b.y1 - 6}, {x: b.x0 + 0.29 * W, y: b.y1 - 0.37 * H}, {x: b.x0 + 0.63 * W, y: b.y0 + 0.43 * H}, {x: b.x1 + 36, y: b.y0 + 18}];
  const slashD = `M${f1(slash[0].x)} ${f1(slash[0].y)} C${slash.slice(1).map((p) => `${f1(p.x)} ${f1(p.y)}`).join(' ')}`;
  const nd = Math.min(80, Math.max(8, Math.round((30 * W) / 520)));
  const dust = Array.from({length: nd}, () => {
    const x = b.x0 + q() * W;
    return {x, y: b.y1 + 5 + q() * 60, r: 1 + q() * 2.2, at: (x - b.x0) / W};
  });
  return {zig, slash, slashD, slashLen: getLength(slashD), dust};
};
export const bezier = ([a, b, c, d]: [Pt, Pt, Pt, Pt], t: number): Pt => {
  const u = 1 - t;
  return {x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y};
};

/** a wash: its shape, where the water starts, how far it must spread, its noise seed */
export type WashGeo = {d: string; bb: Box; o: Pt; R: number; seed: number};
const washOf = (d: string, w: Wash): WashGeo => {
  const bb = pathBox(d);
  const seed = w.seed ?? (hash(d) % 900) + 1;
  const q = rng(seed * 7 + 3);
  const mx = (bb.x0 + bb.x1) / 2;
  const my = (bb.y0 + bb.y1) / 2;
  const from = w.from ?? 'left';
  const o: Pt = from === 'left' ? {x: bb.x0, y: my} : from === 'right' ? {x: bb.x1, y: my} : from === 'top' ? {x: mx, y: bb.y0}
    : from === 'bottom' ? {x: mx, y: bb.y1} : from === 'centre' ? {x: mx, y: my}
    : {x: bb.x0 + (bb.x1 - bb.x0) * (0.15 + 0.7 * q()), y: bb.y0 + (bb.y1 - bb.y0) * (0.15 + 0.7 * q())};
  // far enough to reach the furthest corner, with room for the wobbly edge
  const R = Math.max(...[[bb.x0, bb.y0], [bb.x1, bb.y0], [bb.x0, bb.y1], [bb.x1, bb.y1]].map(([x, y]) => Math.hypot(x - o.x, y - o.y))) + 130;
  return {d, bb, o, R, seed};
};
/** how far the water has spread at k (0..1 of its frames): fastest a quarter of the way in, then
 *  slowing for a long time; zero speed at both ends */
export const spread = (k: number) => { const c = clamp01(k); return 1 - (1 - c) ** 4 * (1 + 4 * c); };

/** the marker's stroke over a part of a line (the mockup's slight arc), in the line's own frame */
export type Mark = {a: Pt; c: Pt; b: Pt; d: string; w: number; len: number};
const markOf = (it: DrawItem, part: Highlight['part'], m: Measure): Mark => {
  const text = it.text ?? '';
  const size = it.size ?? 56;
  let [from, to] = [0, text.length];
  if (typeof part === 'string') { const i = text.indexOf(part); if (i >= 0) [from, to] = [i, i + part.length]; }
  else if (part) [from, to] = [Math.max(0, part[0]), Math.min(text.length, part[1])];
  const x0 = textX0(it, m);
  const k = size / 82;
  const hx0 = x0 + m(text.slice(0, from), it) - 14 * k;
  const hx1 = x0 + m(text.slice(0, to), it) + 16 * k;
  const a = {x: hx0, y: it.y! - 0.29 * size};
  const c = {x: (hx0 + hx1) / 2, y: it.y! - 0.41 * size};
  const b = {x: hx1, y: it.y! - 0.32 * size};
  const d = `M${a.x.toFixed(2)} ${a.y.toFixed(2)} Q${c.x.toFixed(2)} ${c.y.toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  return {a, c, b, d, w: 0.95 * size, len: getLength(d)};
};
export const quad = (h: Mark, t: number): Pt => {
  const u = 1 - t;
  return {x: u * u * h.a.x + 2 * u * t * h.c.x + t * t * h.b.x, y: u * u * h.a.y + 2 * u * t * h.c.y + t * t * h.b.y};
};

/* ---------------- resolving targets ---------------- */

/** one item on a page as the effects see it: its box, and the marks it answers to (its own; for an
 *  effect also the marks it works on, so rubbing a word out takes its highlight with it) */
type Entry = {item: DrawItem; box: Box | null; marks: string[]};
const targetOf = (it: DrawItem): Target | {d: string} | undefined => it.erase?.target ?? it.highlight?.target ?? it.wash?.target ?? it.scribble?.target;
const marksOf = (t: Target | {d: string} | undefined): string[] => (typeof t === 'string' ? [t] : Array.isArray(t) ? t : []);
const isArea = (t: unknown): t is {x: number; y: number; w: number; h: number} => typeof t === 'object' && t !== null && !Array.isArray(t) && 'w' in t;

export type Fx =
  | {kind: 'erase'; box: Box; hits: number[]; rub: Rub; crumbs: Crumb[]; o: Erase}
  | {kind: 'scribble'; box: Box; hits: number[]; scr: Scrawl; o: Scribble}
  | {kind: 'highlight'; box: Box; hits: number[]; mk: Mark; host: DrawItem; o: Highlight}
  | {kind: 'wash'; box: Box; hits: number[]; wg: WashGeo; o: Wash};

const GEO = new Map<string, unknown>();
const cached = <T>(key: string, make: () => T): T => {
  if (!GEO.has(key)) { if (GEO.size > 400) GEO.delete(GEO.keys().next().value!); GEO.set(key, make()); }
  return GEO.get(key) as T;
};
const boxKey = (b: Box) => [b.x0, b.y0, b.x1, b.y1].map((v) => v.toFixed(2)).join(',');

/** what an effect item does to the entries before it on its page (null: its target is not there) */
const resolve = (it: DrawItem, pool: Entry[], m: Measure): Fx | null => {
  const t = targetOf(it);
  if (it.erase || it.scribble) {
    let box: Box | null = null;
    const hits: number[] = [];
    if (isArea(t)) {
      box = {x0: t.x, y0: t.y, x1: t.x + t.w, y1: t.y + t.h};
      pool.forEach((e, j) => { if (e.box && meets(e.box, box!)) hits.push(j); });
    } else {
      const ms = marksOf(t);
      pool.forEach((e, j) => {
        if (!e.marks.some((k) => ms.includes(k))) return;
        hits.push(j);
        if (e.item.mark && ms.includes(e.item.mark)) box = union(box, e.box);
      });
    }
    if (!box) return null;
    if (it.erase) {
      const o = it.erase;
      const seed = o.seed ?? 4;
      const ink = pool[hits[0]]?.item.color ?? '#2f3338';
      const b = box as Box;
      const rub = cached(`rub|${boxKey(b)}|${o.pattern}|${seed}`, () => rubOf(o.pattern === 'rows' ? rowPts(b, seed) : scrubPts(b, seed)));
      const crumbs = o.crumbs === false ? [] : cached(`crumbs|${boxKey(b)}|${o.pattern}|${seed}|${ink}`, () => crumbsOf(b, rub, seed, ink));
      return {kind: 'erase', box: b, hits, rub, crumbs, o};
    }
    const o = it.scribble!;
    const b = box as Box;
    return {kind: 'scribble', box: grow(b, 40), hits, scr: cached(`scr|${boxKey(b)}|${o.seed ?? 5}`, () => scrawlOf(b, o.seed ?? 5)), o};
  }
  if (it.highlight) {
    const j = pool.map((e, i) => (e.item.mark === it.highlight!.target && e.item.text !== undefined ? i : -1)).filter((i) => i >= 0).pop();
    if (j === undefined) return null;
    const host = pool[j].item;
    const mk = markOf(host, it.highlight.part, m);
    const box = turnBox({x0: mk.a.x, y0: mk.c.y - mk.w / 2, x1: mk.b.x, y1: mk.a.y + mk.w / 2}, host);
    return {kind: 'highlight', box, hits: [j], mk, host, o: it.highlight};
  }
  if (it.wash) {
    let d: string | undefined;
    const hits: number[] = [];
    if (typeof t === 'string') {
      const j = pool.map((e, i) => (e.item.mark === t && e.item.d ? i : -1)).filter((i) => i >= 0).pop();
      if (j === undefined) return null;
      d = pool[j].item.d;
      hits.push(j);
    } else d = (t as {d: string}).d;
    const w = it.wash;
    const wg = cached(`wash|${d}|${w.from}|${w.seed}`, () => washOf(d!, w));
    return {kind: 'wash', box: wg.bb, hits, wg, o: w};
  }
  return null;
};
const entryOf = (it: DrawItem, fx: Fx | null, m: Measure): Entry =>
  ({item: it, box: fx ? fx.box : inkBox(it, m), marks: [...(it.mark ? [it.mark] : []), ...(fx ? marksOf(targetOf(it)) : [])]});

/**
 * Every effect on a page (a list of slots in drawing order), each against the slots before it.
 * `hits` are indices into `slots`. Cached for a page list that does not change (the schedule's own).
 */
const PAGES = new WeakMap<Slot[], Map<Slot, Fx>>();
export const resolvePage = (slots: Slot[], m: Measure): Map<Slot, Fx> => {
  let out = PAGES.get(slots);
  if (out) return out;
  out = new Map();
  const pool: Entry[] = [];
  for (const s of slots) {
    const fx = fxKind(s.item) ? resolve(s.item, pool, m) : null;
    if (fx) out.set(s, fx);
    pool.push(entryOf(s.item, fx, m));
  }
  // only keep it when every width came from the loaded font (see FxLayer.tsx measure)
  if (m.stable?.()) PAGES.set(slots, out);
  return out;
};

/** For the planner: the effect against the items before it on its page; throws when the target is
 *  missing (a typo in a mark would otherwise just do nothing). p0/p1: what the camera frames. */
export const planFx = (it: DrawItem, before: DrawItem[]): {p0: Pt; p1: Pt; frames: number} => {
  const pool: Entry[] = [];
  for (const b of before) pool.push(entryOf(b, fxKind(b) ? resolve(b, pool, approxWidth) : null, approxWidth));
  const fx = resolve(it, pool, approxWidth);
  const kind = fxKind(it)!;
  if (!fx) throw new Error(`${kind}: no earlier item on this page matches its target ${JSON.stringify(targetOf(it))}`);
  const b = fx.box;
  const my = (b.y0 + b.y1) / 2;
  const frames = (it.erase?.frames ?? it.highlight?.frames ?? it.wash?.frames ?? it.scribble?.frames) ?? FX_FRAMES[kind];
  if (fx.kind === 'scribble') return {p0: fx.scr.zig.pts[0], p1: fx.scr.slash[3], frames};
  return {p0: {x: b.x0, y: my}, p1: {x: b.x1, y: my}, frames};
};

/* ---------------- poses over time ---------------- */

/** the parts of an effect's frames: tool in, work, tool out */
export const phases = (fx: Fx, F: number) => {
  if (fx.kind === 'erase') { const io = Math.min(22, F * 0.18); return {io, work: F - 2 * io}; }
  if (fx.kind === 'highlight') { const io = Math.min(18, F * 0.27); return {io, work: F - 2 * io}; }
  return {io: 0, work: F};
};

/** where a tool is: position on the page, its turn (degrees), how high it is off the paper (0..1)
 *  and its opacity; null when it is not out */
export type Pose = {x: number; y: number; rot: number; lift: number; opacity: number};
const glide = (t: number, F: number, io: number, a: Pt, b: Pt, off: Pt, rotWork: (u: number) => number, rotAir: number, at: (u: number) => Pt): Pose | null => {
  if (t < 0 || t >= F) return null;
  const work = F - 2 * io;
  if (t < io) {
    const k = ease(t / io);
    const p = mix(off, a, k);
    return {...p, rot: rotAir + (rotWork(0) - rotAir) * k, lift: 1 - k, opacity: smooth(t / (io * 0.6))};
  }
  if (t < io + work) { const u = (t - io) / work; return {...at(u), rot: rotWork(u), lift: 0, opacity: 1}; }
  const k = ease((t - io - work) / io);
  const p = mix(b, off, k);
  return {...p, rot: rotWork(1) + (rotAir - rotWork(1)) * k, lift: k, opacity: 1 - smooth(seg(t, F - io * 0.6, F - 1))};
};
/** the eraser: its rubbing end on the run, turned -16 degrees and rocking a little while it rubs */
export const eraserPose = (fx: Fx & {kind: 'erase'}, s: Slot, f: number, off: Pt): Pose | null => {
  const F = s.end - s.start;
  const {io} = phases(fx, F);
  const t = f - s.start;
  const env = (u: number) => smooth(seg(u, 0, 0.08)) * (1 - smooth(seg(u, 0.92, 1)));
  return glide(t, F, io, rubAt(fx.rub, 0), rubAt(fx.rub, 1), off, (u) => -16 + env(u) * wob(t, 26, 5), -30, (u) => rubAt(fx.rub, u));
};
/** the marker: its tip along the stroke */
export const markerPose = (fx: Fx & {kind: 'highlight'}, s: Slot, f: number, off: Pt): Pose | null => {
  const F = s.end - s.start;
  const {io} = phases(fx, F);
  return glide(f - s.start, F, io, fx.mk.a, fx.mk.b, off, () => -58, -48, (u) => quad(fx.mk, ease(u)));
};
/** how much of a highlight is laid down at frame f (0..1) */
export const markAt = (fx: Fx & {kind: 'highlight'}, s: Slot, f: number) => {
  const {io, work} = phases(fx, s.end - s.start);
  return ease((f - s.start - io) / work);
};
/** how far the rubbing is at frame f (0..1 of its time) */
export const rubU = (fx: Fx & {kind: 'erase'}, s: Slot, f: number) => {
  const {io, work} = phases(fx, s.end - s.start);
  return clamp01((f - s.start - io) / work);
};

/** a scribble at frame f: zigzag progress, slash progress, and the pencil tip (trembling) */
export const scribbleAt = (fx: Fx & {kind: 'scribble'}, s: Slot, f: number) => {
  const F = s.end - s.start;
  const t = f - s.start;
  const zp = ease(seg(t, 0, 0.7 * F));
  const sp = ease(seg(t, 0.84 * F, F));
  const env = Math.sin(Math.PI * zp) ** 2;
  let tip: Pt;
  if (t < 0.7 * F) {
    const p = rubAt(fx.scr.zig, zp);
    tip = {x: p.x + wob(t, 90, 5) * env, y: p.y + wob(t, 70, 5) * env};
  } else if (t < 0.84 * F) tip = mix(rubAt(fx.scr.zig, 1), fx.scr.slash[0], ease(seg(t, 0.7 * F, 0.84 * F)));
  else tip = bezier(fx.scr.slash, sp);
  return {zp, sp, tip, env};
};

/** the whole frame's shake while a scribble with `shake` is under way on these slots (book units);
 *  it swells and dies away with the zigzag */
export const shakeAt = (slots: Slot[], f: number): Pt => {
  for (const s of slots) {
    if (!s.item.scribble?.shake || f < s.start || f >= s.end) continue;
    const F = s.end - s.start;
    const env = Math.sin(Math.PI * ease(seg(f - s.start, 0, 0.84 * F))) ** 2;
    return {x: wob(f, 61, 5) * env, y: wob(f, 47, 4) * env};
  }
  return {x: 0, y: 0};
};

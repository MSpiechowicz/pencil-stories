// Paint: the drawings laid down by a brush instead of a pencil. Every line of a drawing (the same
// DrawItem paths the pencil follows, in the same order and at the same speed) becomes a brush
// stroke: a ribbon whose width swells with the hand's pressure and thins to a point where the brush
// lands and lifts, with bristle streaks along it and dry-brush strands where the paint runs out.
// Shapes with a fill are painted in with the brush too, in strokes across them.
//
// Three paints, each a set of defaults that every setting below can change:
// - 'watercolour': see-through, so strokes that cross go darker; pigment collects at the edges
//   (a darker rim), a faint bloom round each stroke, no visible bristles;
// - 'gouache': opaque and matt, soft bristle streaks, a little dry brush at the end of long strokes;
// - 'oil': opaque and thick, strong bristle ridges, and the paint stands up off the canvas: a light
//   edge on the side towards the light (top left) and a dark one on the far side.
//
// Everything is a pure function of the stroke, the frame and the settings (seeded noise, no
// randomness): a stroke half drawn is exactly the first half of the finished stroke, so nothing
// changes shape when the brush lifts, and every frame renders the same every time.
import {getLength, getPointAtLength, getSubpaths, getTangentAtLength} from '@remotion/paths';
import {INK, RED} from './art';

export type PaintStyle = 'watercolour' | 'gouache' | 'oil';
/** what the drawings' pencil grey becomes in paint (the other colours stay as drawn) */
export type PaintLine = 'as drawn' | 'umber' | 'indigo' | 'ivory black' | 'sepia';
export type Paint = {
  style?: PaintStyle;
  /** how wide the brush is against the pencil line (1: as wide as the pencil's) */
  width?: number;
  /** 0..1: how pointed the strokes' ends are (0: round ends, 1: long points) */
  taper?: number;
  /** 0..1: how much the width swells and thins along a stroke */
  pressure?: number;
  /** 0..1: how many bristle streaks show in a stroke */
  bristles?: number;
  /** 0..1: how soon the brush runs dry on a long stroke and breaks into strands */
  dryness?: number;
  /** 0..1: how thickly the paint covers (watercolour is see-through by nature) */
  opacity?: number;
  /** 0..1: watercolour's darker rim where the pigment collects */
  edge?: number;
  /** 0..1: oil's ridges: the light and dark edges of paint standing off the canvas */
  impasto?: number;
  /** what the pencil grey lines become */
  line?: PaintLine;
  /** filled shapes: painted in strokes across ('brushed') or laid flat */
  fills?: 'brushed' | 'flat';
  /** another pattern of the same strokes */
  seed?: number;
};

type Full = Required<Paint>;
const STYLES: Record<PaintStyle, Omit<Full, 'style' | 'line' | 'fills' | 'seed'>> = {
  watercolour: {width: 2.2, taper: 0.7, pressure: 0.35, bristles: 0.1, dryness: 0.15, opacity: 0.75, edge: 0.6, impasto: 0},
  gouache: {width: 2.0, taper: 0.55, pressure: 0.3, bristles: 0.5, dryness: 0.3, opacity: 0.96, edge: 0.15, impasto: 0.25},
  oil: {width: 2.5, taper: 0.4, pressure: 0.25, bristles: 0.8, dryness: 0.4, opacity: 1, edge: 0, impasto: 0.75},
};
/** the settings with every missing one taken from its paint's defaults */
export const paintOf = (p: Paint): Full => {
  const style = p.style ?? 'gouache';
  const d = STYLES[style];
  const pick = <K extends keyof typeof d>(k: K) => (p[k] ?? d[k]) as number;
  return {style, line: p.line ?? 'umber', fills: p.fills ?? 'brushed', seed: p.seed ?? 1,
    width: pick('width'), taper: pick('taper'), pressure: pick('pressure'), bristles: pick('bristles'), dryness: pick('dryness'),
    opacity: pick('opacity'), edge: pick('edge'), impasto: pick('impasto')};
};

/* ---------------- colour ---------------- */

const LINES: Record<Exclude<PaintLine, 'as drawn'>, string> = {umber: '#3b2a1f', indigo: '#283657', 'ivory black': '#26262a', sepia: '#5a3d28'};
/** a drawn colour as paint: the pencil grey becomes the chosen line colour; the pencil's red a warmer cadmium */
export const paintColour = (c: string | undefined, P: Full) => {
  const col = (c ?? INK).toLowerCase();
  if (col === INK && P.line !== 'as drawn') return LINES[P.line];
  if (col === RED) return '#c8372d';
  return col;
};
const hex = (c: string): [number, number, number] | null => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((x) => x + x).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
/** `c` mixed towards white (k > 0) or black (k < 0) */
export const shade = (c: string, k: number) => {
  const v = hex(c);
  if (!v) return c;
  const t = k > 0 ? 255 : 0, a = Math.abs(k);
  return '#' + v.map((x) => Math.round(x + (t - x) * a).toString(16).padStart(2, '0')).join('');
};

/* ---------------- seeded noise ---------------- */

const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const hash = (a: number, b: number) => {
  let h = Math.imul(a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b), 0xc2b2ae35);
  h ^= h >>> 15;
  return ((h >>> 0) % 100000) / 100000;
};
/** smooth noise in -1..1 along a stroke (`at` in path units, `period` how far apart its swells are) */
const noise = (seed: number, at: number, period: number) => {
  const u = at / period, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f);
  return (hash(seed, i) * (1 - s) + hash(seed, i + 1) * s) * 2 - 1;
};

/* ---------------- a path, sampled ---------------- */

type Sample = {x: number; y: number; nx: number; ny: number; at: number};
type Piece = {pts: Sample[]; a: number; b: number; closed: boolean};
const STEP = 3;
const SAMPLED = new Map<string, Piece[]>();
/** the path's pieces (M...M...), each as points every few units with the normal there, and where
 *  each starts and ends along the whole path (the pencil goes through them in order) */
const sampled = (d: string): Piece[] => {
  let out = SAMPLED.get(d);
  if (out) return out;
  out = [];
  let at = 0;
  for (const sd of getSubpaths(d)) {
    const len = getLength(sd);
    const n = Math.max(2, Math.ceil(len / STEP) + 1);
    const pts: Sample[] = [];
    for (let i = 0; i < n; i++) {
      const l = (len * i) / (n - 1);
      // a point the path cannot give (it happens on some arcs) is left out, never put at 0, 0
      const p = getPointAtLength(sd, l);
      if (!p || !isFinite(p.x) || !isFinite(p.y)) continue;
      const t = getTangentAtLength(sd, l) ?? {x: 1, y: 0};
      const tl = Math.hypot(t.x, t.y) || 1;
      pts.push({x: p.x, y: p.y, nx: -t.y / tl, ny: t.x / tl, at: l});
    }
    if (pts.length < 2) { at += len; continue; }
    const first = pts[0], last = pts[pts.length - 1];
    out.push({pts, a: at, b: at + len, closed: /z\s*$/i.test(sd.trim()) || (len > 20 && Math.hypot(first.x - last.x, first.y - last.y) < 1.5)});
    at += len;
  }
  if (SAMPLED.size > 4000) SAMPLED.clear();
  SAMPLED.set(d, out);
  return out;
};

/* ---------------- one brush stroke ---------------- */

const f1 = (v: number) => v.toFixed(1);
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** a stroke's half width at `at` along its `len`: pointed ends, the hand's pressure, never wider
 *  than the stroke is long (a dot stays a dot) */
const halfWidth = (P: Full, W: number, len: number, at: number, seed: number, closed: boolean) => {
  // small details (an eye, a mouth) take a fine tip, not the full brush
  const w = Math.min(W, Math.max(2, len * (closed ? 0.14 : 0.3))) / 2;
  const press = 1 + P.pressure * 0.55 * noise(seed, at, 46) + P.pressure * 0.18 * noise(seed + 7, at, 13);
  if (closed) return w * press;
  const lead = Math.min(len * 0.22, w * (1 + 5 * P.taper));
  const tail = Math.min(len * 0.38, w * (1.5 + 9 * P.taper));
  const k0 = lead > 0 ? smooth(at / lead) : 1, k1 = tail > 0 ? smooth((len - at) / tail) : 1;
  // a heavy line (a table leg, a frame: the item's w 5 and up) ends blunt, not in a spike; fine
  // details keep their pointed ends
  const floor = W >= 5 * P.width ? Math.max(0.7, 0.42 * (1 - P.taper)) : 0.42 * (1 - P.taper);
  return w * press * (floor + (1 - floor) * Math.min(k0, k1));
};

/** where a long stroke runs dry: the body ends there and only bristle strands go on. Never on a
 *  closed outline (a table's board, a frame): its last side would fade to strands and look missing */
const dryFrom = (P: Full, W: number, len: number, seed: number, closed = false) => {
  const reach = 260 + 1400 * (1 - P.dryness) + 200 * hash(seed, 99);
  return closed || P.dryness <= 0 || len < reach ? len : Math.max(len * 0.7, reach);
};

/** the outline of the ribbon over the samples `pts` (already cut where the brush is), with a round
 *  head at its end; `hw` per sample; `off` shifts it across the stroke (in half widths) */
const ribbon = (pts: Sample[], hw: number[], off = 0, scale = 1) => {
  const L: string[] = [], R: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], h = hw[i] * scale, c = off * hw[i];
    L.push(`${f1(p.x + p.nx * (c + h))} ${f1(p.y + p.ny * (c + h))}`);
    R.push(`${f1(p.x + p.nx * (c - h))} ${f1(p.y + p.ny * (c - h))}`);
  }
  const he = hw[hw.length - 1] * scale, hs = hw[0] * scale;
  // round ends: an arc from one side to the other at the head and at the tail
  return `M${L[0]} L${L.join(' L')} A${f1(he)} ${f1(he)} 0 0 1 ${R[R.length - 1]} L${R.slice().reverse().join(' L')} A${f1(hs)} ${f1(hs)} 0 0 1 ${L[0]}Z`;
};
/** one line along the samples, `off` half widths across */
const strand = (pts: Sample[], hw: number[], off: number) =>
  'M' + pts.map((p, i) => `${f1(p.x + p.nx * off * hw[i])} ${f1(p.y + p.ny * off * hw[i])}`).join(' L');

/** the brush strokes of one path piece drawn up to `upTo` (its own length units) */
const pieceSVG = (pc: Piece, upTo: number, W: number, colour: string, P: Full, seed: number): string => {
  const len = pc.b - pc.a;
  if (upTo <= 0 || !pc.pts.length) return '';
  const all = pc.pts;
  const n = all.findIndex((s) => s.at > upTo);
  const pts = n < 0 ? all : all.slice(0, Math.max(2, n));
  const hw = pts.map((s) => halfWidth(P, W, len, s.at, seed, pc.closed));
  const dry = dryFrom(P, W, len, seed, pc.closed);
  const body = pts.filter((s) => s.at <= dry);
  const bodyHw = hw.slice(0, body.length);
  const dark = shade(colour, -0.32), light = shade(colour, 0.38);
  let svg = '';
  if (body.length >= 2) {
    if (P.style === 'watercolour') {
      // a faint bloom round the stroke, the stroke, and the pigment gathered at its rim
      svg += `<path d="${ribbon(body, bodyHw, 0, 1.18)}" fill="${colour}" opacity="0.22"/>`;
      svg += `<path d="${ribbon(body, bodyHw)}" fill="${colour}"/>`;
      if (P.edge > 0) svg += `<path d="${ribbon(body, bodyHw, 0, 0.94)}" fill="none" stroke="${dark}" stroke-width="${f1(Math.max(1, W * 0.07))}" stroke-opacity="${(P.edge * 0.55).toFixed(2)}" stroke-linejoin="round"/>`;
    } else {
      svg += `<path d="${ribbon(body, bodyHw)}" fill="${colour}"/>`;
    }
  }
  // bristle streaks: thin lines along the stroke, lighter and darker, each ending on its own
  const k = Math.round(P.bristles * 9) + (body.length < pts.length ? 4 : 0);
  for (let j = 0; j < k; j++) {
    const off = (hash(seed, 300 + j) * 2 - 1) * 0.82;
    const end = j < Math.round(P.bristles * 9) ? len * (0.55 + 0.45 * hash(seed, 400 + j)) : len;
    const from = len * 0.12 * hash(seed, 500 + j);
    const sp = pts.filter((s) => s.at >= from && s.at <= end);
    if (sp.length < 2) continue;
    const dryStrand = j >= Math.round(P.bristles * 9);
    const col = dryStrand ? colour : j % 2 ? light : dark;
    const sw = dryStrand ? Math.max(1.2, W * 0.13) : Math.max(0.8, W * 0.06);
    const op = dryStrand ? 0.9 : P.style === 'oil' ? 0.5 : 0.32;
    // a dry strand only shows past where the body ended; a streak inside the body all along
    const use = dryStrand ? sp.filter((s) => s.at > dry - 4) : sp;
    if (use.length < 2) continue;
    svg += `<path d="${strand(use, use.map((s) => halfWidth(P, W, len, s.at, seed, pc.closed)), off)}" fill="none" stroke="${col}" stroke-width="${f1(sw)}" stroke-opacity="${op}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  // oil: the paint stands off the canvas: light on the edge facing the light (top left), dark on the other
  if (P.impasto > 0 && body.length >= 2 && P.style !== 'watercolour') {
    // which side of the stroke faces up-left: taken from the whole stroke's middle, never from the part
    // drawn so far, so the light and dark edges never swap sides while the brush moves
    const mid = all[Math.floor(all.length / 2)];
    const s = mid.nx * -1 + mid.ny * -1 >= 0 ? 1 : -1;
    svg += `<path d="${strand(body, bodyHw, 0.7 * s)}" fill="none" stroke="${shade(colour, 0.55)}" stroke-width="${f1(Math.max(1, W * 0.1))}" stroke-opacity="${(0.55 * P.impasto).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += `<path d="${strand(body, bodyHw, -0.8 * s)}" fill="none" stroke="${shade(colour, -0.5)}" stroke-width="${f1(Math.max(1, W * 0.09))}" stroke-opacity="${(0.45 * P.impasto).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return svg;
};

/* ---------------- what Journey.tsx draws ---------------- */

const DONE = new Map<string, string>();
/**
 * The brush strokes of path `d` as far as the brush has gone (`p` 0..1 of its length), as SVG
 * markup: each piece of the path a stroke of its own, in order. `w`: the pencil line's width,
 * `color`: its colour as drawn.
 */
export const paintedPath = (d: string, p: number, w: number, color: string | undefined, paint: Paint): string => {
  const P = paintOf(paint);
  const key = p >= 1 ? `${d}|${w}|${color}|${JSON.stringify(P)}` : '';
  if (key) { const hit = DONE.get(key); if (hit !== undefined) return hit; }
  const pieces = sampled(d);
  const total = pieces.length ? pieces[pieces.length - 1].b : 0;
  const at = p * total;
  const colour = paintColour(color, P);
  const W = w * P.width;
  const seed = hashStr(d) ^ Math.imul(P.seed, 2654435761);
  let svg = '';
  pieces.forEach((pc, i) => { if (at > pc.a) svg += pieceSVG(pc, Math.min(at, pc.b) - pc.a, W, colour, P, (seed + i * 977) >>> 0); });
  const out = `<g opacity="${P.opacity.toFixed(2)}">${svg}</g>`;
  if (key) { if (DONE.size > 3000) DONE.clear(); DONE.set(key, out); }
  return out;
};

/**
 * A shape's fill painted in: the colour laid on (lighter and see-through for watercolour), and for
 * 'brushed' fills, strokes across it in one slant with a little colour change between them, all
 * kept inside the shape (`clipId` names its clip path, drawn by the caller). `k` 0..1: how far in
 * the fill is (it fades in after the outline closes, as the pencil's fills do).
 */
export const paintedFill = (d: string, fill: string, k: number, clipId: string, paint: Paint, fillOpacity = 1): string => {
  if (k <= 0) return '';
  const P = paintOf(paint);
  const colour = paintColour(fill, P);
  const wc = P.style === 'watercolour';
  // gouache and oil cover: nothing drawn under a filled shape shows through it
  const op = (wc ? 0.55 : 1) * fillOpacity * k;
  let svg = `<clipPath id="${clipId}"><path d="${d}"/></clipPath><g clip-path="url(#${clipId})" opacity="${op.toFixed(3)}">`;
  svg += `<path d="${d}" fill="${colour}"/>`;
  if (P.fills === 'brushed') {
    const pieces = sampled(d);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const pc of pieces) for (const s of pc.pts) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y); }
    const seed = hashStr(d) ^ P.seed;
    const gap = Math.max(8, 7 * P.width);
    const span = (x1 - x0) + (y1 - y0);
    // strokes slanting up to the right, as a right hand lays them, across the whole shape
    for (let j = 0, t = -span * 0.5; t < span && j < 160; j++, t += gap) {
      const c = shade(colour, (hash(seed, j) - 0.5) * (wc ? 0.16 : 0.22));
      const ax = x0 + t, ay = y1, bx = ax + (y1 - y0) * 0.7, by = y0;
      const wob = (hash(seed, j + 50) - 0.5) * gap * 0.6;
      svg += `<path d="M${f1(ax + wob)} ${f1(ay)} L${f1(bx - wob)} ${f1(by)}" stroke="${c}" stroke-width="${f1(gap * 1.25)}" stroke-opacity="${wc ? 0.35 : 0.5}" stroke-linecap="round" fill="none"/>`;
    }
  }
  // watercolour: the pigment pools at the shape's edge
  if (wc && P.edge > 0) svg += `<path d="${d}" fill="none" stroke="${shade(colour, -0.28)}" stroke-width="${f1(Math.max(2, 3 * P.width))}" stroke-opacity="${(0.5 * P.edge).toFixed(2)}"/>`;
  return svg + '</g>';
};

/** the brush's wet tip colour for these settings */
export const brushInk = (paint: Paint) => paintColour(INK, paintOf(paint));
// The planned camera of the 16:9 book layout (pure, no React), ported from the approved mockup
// (scripts/mockups/template.html, buildCamera). It pushes in on the page being drawn as the pencil
// starts, follows the pencil down the page a little ahead of it, glides across the spine when the
// drawing moves to the facing page, and pulls back to the locked whole-desk frame before every
// turn, riffle, block, tear and the outro, so those play exactly as without a camera.
// One target per frame (page centre x, the pencil's line y, a width), smoothed with three box blurs
// like the tall camera, then given its character: arc, tilt and drift, all scaled by how far in
// the camera is, so everything fades to level and still as it pulls back. Book units as Book.tsx.
import {stateAt, tearOf, type Camera, type Schedule, type Side} from './timeline';
import type {Slot} from '../pencil/draw';
import type {Pages} from './surface';

const PH = 1300;
/** the locked frame: the open book centred on a 16:9 desk */
export const VW0 = (1460 * 16) / 9;
export const VH0 = 1460;
export const CY = PH / 2 + 10;
const PAGE_CX = 520; // centre of a page's view: a little outward of the page's middle (+-500)
const W_TEXT_BIG = 1480; // 'auto' zoom: a big handwritten line (size >= 80)
const W_TEXT = 1660; // a handwritten line
const W_DRAW = 1960; // a drawing
const SPEED = {slow: 26, normal: 16, fast: 9} as const; // the smoothing width, frames at 30 fps
const MIN_IN = 40; // frames: a shorter chance to push in between two pull-backs is skipped
const DEFAULTS: Required<Omit<Camera, 'focus'>> = {zoom: 'auto', angle: 1.5, speed: 'normal', arc: 1, drift: 1, lead: 10, throughTears: false};

/** Box blur with edge clamping. */
export const blur = (a: number[], r: number) => a.map((_, i) => {
  let sum = 0;
  for (let k = -r; k <= r; k++) sum += a[Math.min(a.length - 1, Math.max(0, i + k))];
  return sum / (2 * r + 1);
});
/** three box blurs: a quadratic B-spline, so a step becomes a move that starts and ends at rest */
const sm = (a: number[], r: number) => (r < 1 ? a.slice() : blur(blur(blur(a, r), r), r));

/**
 * |x| kept within L without a corner: unchanged up to a knee below L, then easing towards L
 * (never reaching it). A hard clamp would stop the camera dead against the desk's edge, a jolt in
 * speed; this bends it to rest.
 */
const soft = (x: number, L: number) => {
  if (L <= 0) return 0;
  const kn = (L * 80) / (L + 80); // about 80 units, never more than L
  const a = Math.abs(x);
  if (a <= L - kn) return x;
  return Math.sign(x) * (L - kn + kn * (1 - Math.exp(-(a - (L - kn)) / kn)));
};

export type WideCam = {cx: number[]; cy: number[]; w: number[]; roll: number[]};

/** the drawing on one spread, both pages, in drawing order */
const spreadSlots = (S: Schedule, spread: number) =>
  (['left', 'right'] as const).flatMap((side) => (S.pages[spread]?.[side] ?? []).map((sl) => ({sl, side}))).sort((a, b) => a.sl.start - b.sl.start);

/**
 * Per frame: the view's centre (cx, cy), width w (height w * VH0 / VW0) and tilt in degrees
 * (the scene turns by -roll about the centre). Null when neither the film nor any step sets a
 * camera: the wide layout then keeps its locked frame untouched.
 */
/** `pages`: where each side's drawing lies on a surface other than the notebook (surface.ts
 *  pagesOf); the camera then frames that page's middle and follows the pencil down it in scene
 *  units. Without it, the notebook's two pages as always. */
export const wideCamera = (S: Schedule, total: number, film?: Camera, pages?: Pages): WideCam | null => {
  if (!film && !S.cams.length) return null;
  const cxOf = (side: Side) => (pages ? pages[side].x + pages[side].s * 500 : side === 'left' ? -PAGE_CX : PAGE_CX);
  const yOf = (side: Side, y: number) => (pages ? pages[side].y + pages[side].s * y : y);
  // the settings at each frame: the step's over the film's over the defaults; null = no camera
  const set: (Required<Omit<Camera, 'focus'>> & Pick<Camera, 'focus'> | null)[] = [];
  for (let f = 0; f < total; f++) {
    let step: Camera | undefined;
    for (const c of S.cams) if (f >= c.start && f < c.end) step = c.camera;
    set.push(!film && !step ? null : {...DEFAULTS, ...film, ...step});
  }
  const used = [...new Set(set.map((s) => (s ?? DEFAULTS).speed))];
  const R = (sp: keyof typeof SPEED) => SPEED[sp];
  const RW = (sp: keyof typeof SPEED) => Math.round(SPEED[sp] * 1.4); // zooms take a little longer
  const rMax = Math.max(...used.map(RW));
  // the smoothed path at a frame depends on the targets 3 radii either side (radii of the speeds
  // blended in there, which reach 3 * rMax): the whole-book target holds that far around a turn,
  // a tear and the outro, so they play in exactly the locked frame (the camera leaves it as they
  // end and is back in it as they begin). Measured locally, so one slow step does not lengthen
  // every pull-back in the film.
  const padAt = (a: number, b: number) => {
    let r = 0;
    for (let f = Math.max(0, a - 3 * rMax); f < Math.min(total, b + 3 * rMax); f++) r = Math.max(r, RW((set[f] ?? DEFAULTS).speed));
    return 3 * r;
  };
  const out: boolean[] = set.map((s) => !s);
  const block = (a: number, b: number) => {
    const pad = padAt(a, b);
    for (let f = Math.max(0, a - pad); f < Math.min(total, b + pad); f++) out[f] = true;
  };
  for (const t of S.turns) block(t.start, t.end);
  if (!film?.throughTears) for (const t of S.tears) block(t.start, t.end);
  // the film opens in the locked frame and pushes in from rest as the pencil gets going
  block(0, 1);
  block(S.end, total);

  const SL = new Map<number, ReturnType<typeof spreadSlots>>();
  const tx: number[] = [];
  const tp: number[] = []; // the page's own centre before the fit: which page, for the tilt
  const ty: number[] = [];
  const tw: number[] = [];
  const width = (s: NonNullable<(typeof set)[number]>, sl: Slot | null) => {
    if (s.zoom !== 'auto') return Math.min(VW0, VW0 / Math.max(1, s.zoom));
    if (!sl || sl.item.text === undefined) return W_DRAW;
    return (sl.item.size ?? 56) >= 80 ? W_TEXT_BIG : W_TEXT;
  };
  for (let f = 0; f < total; f++) {
    const s = set[f];
    let hit: {x: number; y: number; w: number} | null = null;
    if (!out[f] && s) {
      const spread = stateAt(S, f).spread;
      if (!SL.has(spread)) SL.set(spread, spreadSlots(S, spread));
      // this visit only: the drawing up to the next turn (a later visit's strokes are not "next")
      const until = S.turns.find((t) => t.start > f)?.start ?? Infinity;
      const ahead = f + s.lead;
      const live = SL.get(spread)!.filter(({sl, side}) => sl.start < until && sl.start >= (tearOf(S, spread, side, ahead)?.start ?? -Infinity));
      const focus = s.focus;
      if (focus && 'mark' in focus) {
        const m = live.filter(({sl}) => sl.item.mark === focus.mark).pop();
        if (m) hit = {x: cxOf(m.side), y: yOf(m.side, (m.sl.p0.y + m.sl.p1.y) / 2), w: width(s, m.sl)};
      } else if (focus) {
        const sx = focus.side === 'left' ? -1 : 1;
        const x = pages ? (focus.x === undefined ? cxOf(focus.side) : pages[focus.side].x + pages[focus.side].s * focus.x)
          : focus.x === undefined ? sx * PAGE_CX : focus.x - (sx < 0 ? 1000 : 0);
        hit = {x, y: yOf(focus.side, focus.y), w: width(s, null)};
      }
      if (!focus || (!hit && 'mark' in focus)) {
        // the part being drawn `lead` frames ahead, or the next; after the last, stay on the last
        const cur = live.find(({sl}) => sl.end >= ahead) ?? live[live.length - 1];
        if (cur) hit = {x: cxOf(cur.side), y: yOf(cur.side, (cur.sl.p0.y + cur.sl.p1.y) / 2), w: width(s, cur.sl)};
      }
    }
    tp.push(hit ? hit.x : 0);
    if (hit && s) {
      // keep the target where its view fits on the desk (room for the settled tilt and the drift),
      // so the smoothing eases into the edge; the limits after smoothing are then only a safety net
      // (left alone, they hold a held view back and let it go all at once as a glide starts)
      const h = (hit.w * VH0) / VW0;
      const tilt = Math.sin((Math.abs(s.angle) * 1.2 * Math.PI) / 180);
      const lx = Math.max(0, (VW0 - hit.w - h * tilt) / 2 - 18 * s.drift - 10);
      const ly = Math.max(0, (VH0 - h - hit.w * tilt) / 2 - 12 * s.drift - 10);
      hit.x = Math.min(lx, Math.max(-lx, hit.x));
      hit.y = CY + Math.min(ly, Math.max(-ly, hit.y - CY));
    }
    if (!hit) out[f] = true;
    tx.push(hit ? hit.x : 0);
    ty.push(hit ? hit.y : CY);
    tw.push(hit ? hit.w : VW0);
  }
  // no half-hearted bob: a stretch in shorter than MIN_IN would only nod towards the page
  for (let a = 0; a < total; ) {
    if (out[a]) { a++; continue; }
    let b = a;
    while (b < total && !out[b]) b++;
    if (b - a < MIN_IN) for (let f = a; f < b; f++) { out[f] = true; tx[f] = 0; tp[f] = 0; ty[f] = CY; tw[f] = VW0; }
    a = b;
  }

  // smooth each speed's own path and blend them by where each speed is set (the weights smoothed
  // too), so a step changing the speed changes how moves feel, never where the camera is
  let cx = new Array(total).fill(0);
  let cy = new Array(total).fill(0);
  let w = new Array(total).fill(0);
  let base = new Array(total).fill(0);
  for (const sp of used) {
    const wt = sm(set.map((s) => ((s ?? DEFAULTS).speed === sp ? 1 : 0)), rMax);
    const [x, y, ww] = [sm(tx, R(sp)), sm(ty, R(sp)), sm(tw, RW(sp))];
    cx = cx.map((v, i) => v + wt[i] * x[i]);
    cy = cy.map((v, i) => v + wt[i] * y[i]);
    w = w.map((v, i) => v + wt[i] * ww[i]);
    const p = sm(tp, R(sp));
    base = base.map((v, i) => v + wt[i] * p[i]);
  }
  const param = (k: 'angle' | 'arc' | 'drift') => sm(set.map((s) => (s ?? DEFAULTS)[k]), rMax);
  const angle = param('angle');
  const arc = param('arc');
  const drift = param('drift');
  // "how far in": 0 in the locked frame, 1 at the closest the film ever goes
  const wIn = Math.min(W_TEXT_BIG, ...tw);
  // the tilt and the travel are read from the page-to-page path as in the mockup (+-1 on a
  // page), not from the fitted centre, which moves less on a wide view
  const vel = base.map((_, i) => (base[Math.min(total - 1, i + 1)] - base[Math.max(0, i - 1)]) * 15); // units per second
  // how much the camera is travelling sideways; the mockup's clamp at 650 u/s is a corner in time,
  // so it is rounded off with a short blur
  const kTravel = blur(blur(vel.map((v) => Math.min(1, Math.abs(v) / 650)), 3), 3);
  const roll: number[] = [];
  for (let i = 0; i < total; i++) {
    const t = i / 30;
    const z = Math.min(1, Math.max(0, (VW0 - w[i]) / (VW0 - wIn)));
    if (z < 1e-9) { cx[i] = 0; cy[i] = CY; w[i] = VW0; roll.push(0); continue; } // exactly the locked frame
    const k = kTravel[i];
    // arc: while travelling the camera breathes out and dips, so the path bows instead of sliding on
    // a rail (the breath eased to at most half the room left before the locked frame's width)
    const W = w[i] + soft(0.1 * w[i] * k * z * arc[i], 0.5 * (VW0 - w[i]));
    cy[i] += 80 * k * z * arc[i];
    // angle: the tilt the frame settles at on a page (mirrored on the facing page), leaning a little
    // further into each move
    let r = (base[i] / PAGE_CX + (vel[i] / 650) * 0.7) * angle[i] * z;
    // drift: a slow float so a held frame is never dead still
    cx[i] += 18 * Math.sin((t * 2 * Math.PI) / 9.1) * z * drift[i];
    cy[i] += 12 * Math.sin((t * 2 * Math.PI) / 6.7 + 1) * z * drift[i];
    r += 0.4 * Math.sin((t * 2 * Math.PI) / 11.3 + 2) * z * drift[i];
    // never more desk than the locked frame shows: the tilt (to half of what would still fit,
    // leaving the centre room), then the centre, each eased against its limit, never cut off
    const H = (W * VH0) / VW0;
    const D = Math.hypot(W, H);
    const phi = Math.atan2(H, W);
    const aMax = Math.max(0, Math.min(Math.asin(Math.min(1, VH0 / D)) - phi, phi - Math.acos(Math.min(1, VW0 / D))));
    const a = (soft((r * Math.PI) / 180, aMax * 0.5) * 180) / Math.PI;
    const ar = Math.sqrt(((a * Math.PI) / 180) ** 2 + 1e-12); // |a| without a corner at level
    const ex = (W * Math.cos(ar) + H * Math.sin(ar)) / 2;
    const ey = (W * Math.sin(ar) + H * Math.cos(ar)) / 2;
    cx[i] = soft(cx[i], VW0 / 2 - ex);
    cy[i] = CY + soft(cy[i] - CY, VH0 / 2 - ey);
    w[i] = W;
    roll.push(a);
  }
  return {cx, cy, w, roll};
};

const CACHE = new WeakMap<Schedule, Map<string, WideCam | null>>();
/** wideCamera, computed once per schedule, length and settings */
export const wideCameraFor = (S: Schedule, total: number, film?: Camera, pages?: Pages) => {
  if (!CACHE.has(S)) CACHE.set(S, new Map());
  const m = CACHE.get(S)!;
  const key = `${total}|${JSON.stringify(film ?? null)}${pages ? `|${JSON.stringify(pages)}` : ''}`;
  if (!m.has(key)) m.set(key, wideCamera(S, total, film, pages));
  return m.get(key)!;
};

/* ---------------- the main object moved and resized on the desk ---------------- */

/** where the main object lies (book units) and how big it is, about its middle; nothing set: as always */
export type Place = {x: number; y: number; size: number};
/** the point it is moved and resized about: the middle of the open book */
export const PLACE_C = {x: 0, y: PH / 2};
export const isPlaced = (p?: Partial<Place> | null): p is Place => !!p && (!!p.x || !!p.y || (p.size !== undefined && p.size !== 1));
/** a point of the main object's own drawing, where it lies on the desk */
export const placePoint = (p: Place, x: number, y: number) => ({x: p.x + PLACE_C.x + (x - PLACE_C.x) * p.size, y: p.y + PLACE_C.y + (y - PLACE_C.y) * p.size});
/** the SVG transform that lays the main object's drawing there */
export const placeTransform = (p: Place) => `translate(${p.x + PLACE_C.x} ${p.y + PLACE_C.y}) scale(${p.size}) translate(${-PLACE_C.x} ${-PLACE_C.y})`;
/**
 * A view moved with the main object. `full`: the view is always on the pages (the tall camera), so
 * it follows the main object completely; otherwise (the wide camera) only as far as it is pushed in
 * from the whole-desk frame, which stays as it is, so the locked frame and every pull-back still
 * show the desk as laid out.
 */
export const placeView = (v: {cx: number; cy: number; w: number}, p: Place | undefined, full: boolean) => {
  if (!isPlaced(p)) return v;
  const t = placePoint(p, v.cx, v.cy);
  const k = full ? 1 : Math.max(0, Math.min(1, (VW0 - v.w) / (VW0 * 0.3)));
  return {cx: v.cx + (t.x - v.cx) * k, cy: v.cy + (t.y - v.cy) * k, w: v.w * (1 + (p.size - 1) * k)};
};

/* ---------------- the framing: how much of the desk the picture shows ---------------- */

/** the whole film's framing over any camera: `zoom` below 1 shows more of the desk, above 1 less;
 *  `x`, `y` shift the picture across and down (book units) */
export type Framing = {zoom: number; x: number; y: number};
export const isFramed = (f?: Partial<Framing> | null): f is Framing => !!f && ((f.zoom !== undefined && f.zoom !== 1) || !!f.x || !!f.y);
export const frameView = <V extends {cx: number; cy: number; w: number}>(v: V, f: Framing | undefined): V =>
  isFramed(f) ? {...v, cx: v.cx + f.x, cy: v.cy + f.y, w: v.w / f.zoom} : v;

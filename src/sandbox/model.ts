// What the sandbox page knows about the film its settings build: the frame ranges of every move,
// trick and effect (for "Play this" and the markers on the scrub bar), what lies on the desk, and the
// edits of the desk objects by hand. Everything is read from the real code (Sandbox.tsx sandboxFilm,
// theme.ts deskLayout, ambient.ts ambientFor, camera.ts wideCameraFor); nothing here draws.
import {sandboxFilm} from '../book/Sandbox';
import {sandboxSchema, SANDBOX_DEFAULTS, type SandboxProps} from '../book/sandboxSchema';
import type {BookFilm} from '../book/Book';
import {deskLayout, deskSpots} from '../book/theme';
import {ambientFor} from '../book/ambient';
import {beatFrames} from '../book/phone';
import {DIP_FRAMES} from '../book/cloud';
import {RING} from '../book/coffee';
import {VW0, VH0, CY, frameView, placeView, wideCameraFor} from '../book/camera';
import {pagesOf, surfaceOf} from '../book/surface';
import {PROP_LIBRARY, type PropId} from '../book/props';
import type {DeskName} from '../book/desk';

export type P = SandboxProps;
export type Kind = P['mainObject']['kind'];
export type Move = P['pageMoves']['moves'][number];

export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** the settings filled in and checked by the schema (bad input: the defaults) */
export const parse = (v: unknown): P => {
  const r = sandboxSchema.safeParse(v);
  return r.success ? r.data : clone(SANDBOX_DEFAULTS);
};

/** a new companion with every setting at its default (the schema fills in the rest) */
export const companionOf = (c: Record<string, unknown>): P['drawing']['companions'][number] =>
  sandboxSchema.parse({drawing: {companions: [c]}}).drawing.companions[0];

/** another handwritten line, a little below the last */
export const lineOf = (n: number): P['drawing']['moreLines'][number] =>
  sandboxSchema.parse({drawing: {moreLines: [{y: Math.min(1250, 450 + n * 120)}]}}).drawing.moreLines[0];

/* ---------------- what the main object is ---------------- */

/** objects with two pages side by side (tear side, character page and "right page first" matter) */
export const twoPage = (p: P) => {
  const m = p.mainObject;
  return m.kind === 'notebook' || m.kind === 'two-page sketchbook' || m.kind === 'art book' || (m.kind === 'canvas' && m.drawingWidth === 'spread');
};
export const isCanvas = (p: P) => p.mainObject.kind === 'canvas';

/** which moves land on a page that is drawn (a new spread, or a torn/wiped one); a move back to a
 *  spread seen before only shows what is there (Sandbox.tsx keeps a page's drawing) */
export const drawsAfter = (p: P): boolean[] => {
  let pos = 0;
  const seen = new Set([0]);
  return p.pageMoves.moves.map((m) => {
    if (m.move === 'tear or wipe') return true;
    pos += (m.direction === 'back' ? -1 : 1) * m.spreads;
    const fresh = !seen.has(pos);
    seen.add(pos);
    return fresh;
  });
};

/* ---------------- the film and its frame ranges ---------------- */

export type Group = 'page' | 'move' | 'trick' | 'light' | 'camera' | 'ambient';
export type Marker = {id: string; label: string; group: Group; start: number; end: number};

const MOVE_NAME: Record<Move['move'], string> = {'page change': 'Page change', 'flip-through': 'Flip-through', 'bulk turn': 'Bulk turn', 'tear or wipe': 'Tear'};
export const moveName = (m: Move, p: P) => (m.move === 'tear or wipe' ? (isCanvas(p) ? 'Wipe' : 'Tear') : MOVE_NAME[m.move]);
const FX = [['highlight', 'Highlighter'], ['wash', 'Wash'], ['scribble', 'Scribble'], ['erase', 'Eraser']] as const;
export const TRICK_ID = {highlighter: 'trick:highlight', wash: 'trick:wash', scribble: 'trick:scribble', eraser: 'trick:erase'} as const;

/** the film shown when even the defaults cannot be built (the renderer is mid-edit) */
const EMPTY = {S: {pages: {}, turns: [], arrivals: [], beats: {}, lines: [], end: 30, maxSheets: 0, tears: [], cams: [], lights: [], ambients: [], page: () => ({left: [], right: []})},
  spreads: 1, outro: 30, total: 60} as unknown as BookFilm;
export type Info = {film: BookFilm; total: number; markers: Marker[]; byId: Map<string, Marker>; error?: string};

/** the film for these settings and where everything in it happens */
export const infoOf = (p: P): Info => {
  let film: BookFilm;
  try {
    film = sandboxFilm(p);
  } catch (e) {
    const error = (e as Error).message;
    try { film = sandboxFilm(SANDBOX_DEFAULTS); } catch { film = EMPTY; }
    return {film, total: film.total, markers: [], byId: new Map(), error};
  }
  const {S, total} = film;
  const out: Marker[] = [];
  const first = S.beats['first page'];
  if (first) out.push({id: 'page:first', label: 'First page drawn', group: 'page', start: first.start, end: first.drawEnd});
  p.pageMoves.moves.forEach((m, i) => {
    const b = S.beats[`move ${i + 1}`];
    if (!b) return;
    const turns = S.turns.filter((t) => t.start >= b.start && t.end <= b.end);
    const tears = S.tears.filter((t) => t.start >= b.start && t.end <= b.end);
    const all = [...turns, ...tears];
    const start = all.length ? Math.min(...all.map((t) => t.start)) : b.start;
    const end = all.length ? Math.max(...all.map((t) => t.end)) : b.drawEnd;
    out.push({id: `move:${i}`, label: `${i + 1}. ${moveName(m, p)}${m.move === 'tear or wipe' ? '' : m.direction === 'back' ? ' back' : ''}`, group: 'move', start, end});
  });
  // the pencil tricks, wherever they were drawn
  for (const sp of Object.values(S.pages)) for (const side of [sp.left, sp.right]) for (const sl of side) {
    for (const [key, label] of FX) if (sl.item[key]) out.push({id: `trick:${key}`, label, group: 'trick', start: Math.floor(sl.start), end: Math.ceil(sl.end)});
  }
  // the light change
  S.lights.forEach((l, i) => {
    const lead = l.light.moodLead ?? 0;
    const a = Math.max(0, l.start - lead);
    out.push({id: `light:change:${i}`, label: 'Light changes', group: 'light', start: a, end: a + Math.max(24, l.light.moodFade ?? 80)});
  });
  S.ambients.forEach((a, i) => out.push({id: `ambient:change:${i}`, label: 'Levels change', group: 'ambient', start: a.start, end: a.start + Math.max(24, a.ambient.fade ?? 60)}));
  // the planned camera's push-ins
  const surf = surfaceOf(film.surface);
  try {
    const wide = wideCameraFor(S, total, film.camera, surf ? pagesOf(surf) : undefined);
    if (wide) {
      let a = -1;
      for (let f = 0; f <= wide.w.length; f++) {
        const inn = f < wide.w.length && wide.w[f] < VW0 * 0.985;
        if (inn && a < 0) a = f;
        if (!inn && a >= 0) { out.push({id: `camera:${out.filter((m) => m.group === 'camera').length}`, label: 'Camera in', group: 'camera', start: a, end: f - 1}); a = -1; }
      }
    }
  } catch { /* no camera */ }
  // the ambient moments
  const amb = ambientFor(film);
  if (amb) {
    amb.strikes.forEach((s, i) => { if (i % 2 === 0) out.push({id: `ambient:storm:${i / 2}`, label: 'Lightning', group: 'ambient', start: s.f, end: s.f + 14}); });
    amb.flights.forEach((fl, i) => out.push({id: `ambient:moth:${i}`, label: 'Moth', group: 'ambient', start: fl.start, end: fl.start + fl.frames}));
    amb.curls.forEach((c, i) => out.push({id: `ambient:shavings:${i}`, label: 'Shaving', group: 'ambient', start: c.t0, end: c.t0 + 40}));
    amb.beats.forEach((b, i) => out.push({id: `ambient:phone:${i}`, label: 'Phone lights up', group: 'ambient', start: b.f, end: b.f + Math.round(beatFrames(b))}));
    amb.clouds.forEach((c, i) => out.push({id: `ambient:cloud:${i}`, label: 'Cloud passes', group: 'ambient', start: c.a, end: c.a + c.frames}));
    amb.dips.forEach((d, i) => out.push({id: `ambient:flicker:${i}`, label: 'Lamp dips', group: 'ambient', start: d.a, end: d.a + DIP_FRAMES[d.kind]}));
    amb.draughts.forEach((d, i) => out.push({id: `ambient:draught:${i}`, label: 'Draught lifts a corner', group: 'ambient', start: d.a, end: d.a + d.frames}));
    amb.coffee?.stains.forEach((st, i) => out.push({id: `ambient:ring:${i}`, label: 'Mug set down, a fresh ring', group: 'ambient', start: st.a, end: st.a + RING.dryFrom + RING.dryOver}));
    if (amb.watches.length) amb.time.jumps.forEach((j, i) => out.push({id: `ambient:watch:${i}`, label: 'Watch: time moves on', group: 'ambient', start: j.a, end: j.a + j.frames}));
  }
  out.sort((a, b) => a.start - b.start);
  return {film, total, markers: out, byId: new Map(out.map((m) => [m.id, m]))};
};
/** the first marker whose id starts with this */
export const markerOf = (info: Info, prefix: string) => info.byId.get(prefix) ?? info.markers.find((m) => m.id.startsWith(prefix));

/* ---------------- the desk ---------------- */

export const ITEM = new Map(PROP_LIBRARY.map((i) => [i.id, i]));
export const labelOf = (id: string) => {
  const l = ITEM.get(id)?.label ?? id;
  return l[0].toUpperCase() + l.slice(1);
};
/** library objects a desk deals itself, and the others (any object can lie on any desk) */
export const deskItems = (desk: DeskName) => ({
  own: PROP_LIBRARY.filter((i) => i.desks.includes(desk)),
  other: PROP_LIBRARY.filter((i) => !i.desks.includes(desk)),
});

export type OnDesk = {id: PropId; x: number; y: number; rot: number; box: readonly [number, number, number, number];
  /** where the object's centre is (the "by hand" x, y) */
  cx: number; cy: number};
/** what lies on the desk these settings draw, as the renderer lays it out (pushed clear of the main object) */
export const onDesk = (info: Info): OnDesk[] => deskLayout(info.film).objects.map((o) => {
  const it = ITEM.get(o.id);
  const c = it?.c ?? [0, 0];
  const a = (o.rot * Math.PI) / 180;
  const k = o.scale ?? 1;
  return {...o, id: o.id as PropId, cx: o.x + k * (c[0] * Math.cos(a) - c[1] * Math.sin(a)), cy: o.y + k * (c[0] * Math.sin(a) + c[1] * Math.cos(a))};
});
export const hasObject = (info: Info, id: string) => deskLayout(info.film).objects.some((o) => o.id === id);

type Placed = Extract<P['desk']['objects'], {layout: 'by hand'}>['placed'][number];
const round = (v: number) => Math.round(v);
/** the desk switched to "by hand", starting from exactly what lies on it now, loose sheets included */
export const toByHand = (p: P, info: Info): P => {
  if (p.desk.objects.layout === 'by hand' && !p.desk.objects.named.length) return clone(p);
  const placed: Placed[] = deskSpots(info.film, true).map((o) => ({object: o.id, x: round(o.x), y: round(o.y), turnDegrees: round(o.rot ?? 0), ...(o.scale && o.scale !== 1 ? {size: o.scale} : {})}));
  const q = clone(p);
  q.desk.objects = {layout: 'by hand', placed, named: [], seed: 1};
  // the library's own extents may push an object a little further from the main object than the
  // desk's own layout had it: keep where the picture puts it, so nothing reads as "pushed"
  return snap(q);
};
/** one object in the sandbox's list: what it is, where its middle lies, its turn and size, and
 *  whether it is hidden or locked (index: its place in "by hand", or in the desk's layout) */
export type Entry = {i: number; id: PropId; x: number; y: number; rot: number; size: number; hidden: boolean; locked: boolean};
/** every object on the desk as the sandbox lists it: "by hand", its own list (hidden ones too);
 *  otherwise what the renderer lays out (editing one switches the desk to "by hand" first) */
export const entriesOf = (p: P, info: Info): Entry[] => {
  const o = p.desk.objects;
  if (o.layout === 'by hand' && !o.named.length) {
    // where each shown object is really drawn (the renderer pushes it clear of the main object), in
    // the list's own order; a hidden one stays where it was put
    const drawn = onDesk(info);
    let k = 0;
    return o.placed.map((q, i) => {
      const d = q.hidden ? undefined : drawn[k++];
      const at = d && d.id === q.object ? {x: d.cx, y: d.cy} : {x: q.x, y: q.y};
      return {i, id: q.object as PropId, ...at, rot: q.turnDegrees, size: q.size ?? 1, hidden: !!q.hidden, locked: !!q.locked};
    });
  }
  return deskSpots(info.film).map((q, i) => ({i, id: q.id, x: q.x, y: q.y, rot: q.rot ?? 0, size: q.scale ?? 1, hidden: false, locked: false}));
};
/** where an object goes one step up (+1) or down (-1) the drawing order: past the next object it
 *  overlaps that way (so the step always shows), or to the end; -1 when it is already there */
export const restackTo = (list: Entry[], i: number, dir: 1 | -1): number => {
  const k = list.findIndex((e) => e.i === i);
  if (k < 0) return -1;
  const me = list[k], r = (e: Entry) => { const b = extentOf(e); return Math.max(Math.abs(b[0]), Math.abs(b[2]), Math.abs(b[1]), Math.abs(b[3])); };
  const overlaps = (e: Entry) => !e.hidden && Math.hypot(e.x - me.x, e.y - me.y) < r(e) + r(me);
  for (let j = k + dir; j >= 0 && j < list.length; j += dir) if (overlaps(list[j])) return list[j].i;
  const end = dir > 0 ? list.length - 1 : 0;
  return end === k ? -1 : list[end].i;
};
/** an entry's extent about its middle, in its own turned frame, at its size */
export const extentOf = (e: Pick<Entry, 'id' | 'size' | 'x'>): [number, number, number, number] => {
  const it = ITEM.get(e.id);
  if (!it) return [-60, -60, 60, 60];
  const b = e.x < 0 && it.left ? it.left.box : it.box;
  return [(b[0] - it.c[0]) * e.size, (b[1] - it.c[1]) * e.size, (b[2] - it.c[0]) * e.size, (b[3] - it.c[1]) * e.size];
};
/** is a scene point on an entry? */
export const hitEntry = (e: Entry, x: number, y: number) => {
  const a = (-e.rot * Math.PI) / 180, dx = x - e.x, dy = y - e.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  const b = extentOf(e);
  return lx > b[0] && lx < b[2] && ly > b[1] && ly < b[3];
};
/** every placed object where the picture actually puts it (pushing clear is the same the second time) */
const snap = (q: P): P => {
  const o = q.desk.objects;
  if (o.layout !== 'by hand') return q;
  const list = onDesk(infoOf(q));
  // (sheets and hidden objects are not in the picture's list: they keep their places)
  list.forEach((x, i) => { const j = placedIndex(q, list, i); if (j >= 0 && !o.placed[j].hidden) { o.placed[j].x = round(x.cx); o.placed[j].y = round(x.cy); } });
  return q;
};
/** clamp to the schema's by-hand ranges */
export const clampPlace = (x: number, y: number) => ({x: Math.max(-4000, Math.min(4000, round(x))), y: Math.max(-2000, Math.min(3000, round(y)))});

/** places tried for a new object, round the book */
const SPOTS: [number, number][] = [[-1200, 120], [-1212, 760], [-1330, 1430], [1215, 40], [1180, 480], [1190, 920], [1200, 1260],
  [-1230, 420], [1230, 700], [-1250, 1100], [1250, 1100], [-1180, -20], [1180, -20]];
/**
 * Add an object by hand. Shuffled desks keep shuffling (the object is always on); otherwise the desk
 * goes "by hand" and the new object goes where the renderer's own dealing puts it (a free place
 * round the book), or, if no place is free, the emptiest of a few spots round the book.
 */
export const addObject = (p: P, info: Info, id: PropId): P => {
  if (p.desk.objects.layout === 'shuffled') {
    const q = clone(p);
    const o = q.desk.objects as Extract<P['desk']['objects'], {layout: 'shuffled'}>;
    o.neverOn = o.neverOn.filter((x) => x !== id);
    if (!o.alwaysOn.includes(id)) o.alwaysOn.push(id);
    return q;
  }
  const q = toByHand(p, info);
  const o = q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>;
  // let the renderer deal it into a free place, then pin it there
  const trial = clone(q);
  (trial.desk.objects as typeof o).named = [id];
  const got = onDesk(infoOf(trial)).find((x) => x.id === id && !o.placed.some((pl) => pl.object === id && Math.hypot(pl.x - x.cx, pl.y - x.cy) < 5));
  // a place the renderer deals may lie half out of the picture: then use one of the spots inside it
  const it = ITEM.get(id);
  const half = it ? Math.max(Math.abs(it.box[0] - it.c[0]), Math.abs(it.box[2] - it.c[0])) : 100;
  if (got && Math.abs(got.cx) + half * 0.6 < 1297 && got.cy > -70 && got.cy < 1390) {
    o.placed.push({object: id, x: round(got.cx), y: round(got.cy), turnDegrees: round(got.rot)});
  } else {
    const best = SPOTS.filter((s) => Math.abs(s[0]) + half * 0.6 < 1297 || half > 300)
      .map((s) => ({s, d: Math.min(...o.placed.map((pl) => Math.hypot(pl.x - s[0], pl.y - s[1])), 1e9)})).sort((a, b) => b.d - a.d)[0]?.s ?? SPOTS[0];
    o.placed.push({object: id, x: best[0], y: best[1], turnDegrees: 0});
  }
  return snap(q);
};
/** the "by hand" entry (index in `placed`) of the i-th object on the desk: the renderer lays the
 *  placed objects out by kind (a stable sort), so the k-th of an id on the desk is the k-th placed */
export const placedIndex = (p: P, list: OnDesk[], i: number) => {
  const o = p.desk.objects;
  if (o.layout !== 'by hand' || !list[i]) return -1;
  const id = list[i].id;
  const k = list.slice(0, i).filter((x) => x.id === id).length;
  let seen = 0;
  for (let j = 0; j < o.placed.length; j++) if (o.placed[j].object === id && seen++ === k) return j;
  return -1;
};
/** take one object off the desk (shuffled: never on; otherwise by hand without it) */
export const removeObject = (p: P, info: Info, index: number): P => {
  const list = onDesk(info);
  const target = list[index];
  if (!target) return p;
  if (p.desk.objects.layout === 'shuffled') {
    const q = clone(p);
    const o = q.desk.objects as Extract<P['desk']['objects'], {layout: 'shuffled'}>;
    o.alwaysOn = o.alwaysOn.filter((x) => x !== target.id);
    if (!o.neverOn.includes(target.id)) o.neverOn.push(target.id);
    return q;
  }
  const q = toByHand(p, info);
  const o = q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>;
  const j = placedIndex(q, list, index);
  if (j >= 0) o.placed.splice(j, 1);
  return q;
};

/* ---------------- the picture's coordinates ---------------- */

/** the view the 16:9 picture shows at a frame (book units): its centre, width and tilt */
export const viewAt = (info: Info, frame: number) => {
  const {film} = info;
  const surf = surfaceOf(film.surface);
  try {
    const wide = wideCameraFor(film.S, film.total, film.camera, surf ? pagesOf(surf) : undefined);
    if (wide) {
      const i = Math.max(0, Math.min(frame, wide.cx.length - 1));
      // as Book.tsx: push-ins follow a moved main object, then the film's framing
      const v = frameView(placeView({cx: wide.cx[i], cy: wide.cy[i], w: wide.w[i]}, film.place, false), film.framing);
      return {cx: v.cx, cy: v.cy, w: v.w, h: (v.w * VH0) / VW0, roll: wide.roll[i]};
    }
  } catch { /* locked */ }
  const v = frameView({cx: 0, cy: CY, w: VW0}, film.framing);
  return {cx: v.cx, cy: v.cy, w: v.w, h: (v.w * VH0) / VW0, roll: 0};
};
/** Book.tsx scales the whole picture by 1.004 about its middle */
const SCALE = 1.004;
/** a point on the 16:9 picture (0..1 across and down) in book units, and back */
export const toScene = (v: ReturnType<typeof viewAt>, u: number, t: number) => {
  let dx = ((u - 0.5) / SCALE) * v.w, dy = ((t - 0.5) / SCALE) * v.h;
  if (v.roll) { const a = (v.roll * Math.PI) / 180; [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
  return {x: v.cx + dx, y: v.cy + dy};
};
export const toPicture = (v: ReturnType<typeof viewAt>, x: number, y: number) => {
  let dx = x - v.cx, dy = y - v.cy;
  if (v.roll) { const a = (-v.roll * Math.PI) / 180; [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
  return {u: 0.5 + (dx / v.w) * SCALE, t: 0.5 + (dy / v.h) * SCALE};
};
/** is a scene point on an object (its turned extent)? */
export const hit = (o: OnDesk, x: number, y: number) => {
  const a = (-o.rot * Math.PI) / 180, dx = x - o.x, dy = y - o.y;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
  return lx > o.box[0] && lx < o.box[2] && ly > o.box[1] && ly < o.box[3];
};

/** can shavings land round the desk pencil's point (inside the picture, clear of the book and the
 *  other objects)? Asked of the renderer itself: the same settings with six shavings spread over the
 *  film. True without a pencil (that case has its own line). */
export const pencilTipInside = (info: Info, p: P) => {
  if (!deskLayout(info.film).objects.some((x) => x.id === 'pencil')) return true;
  const q = clone(p);
  q.ambient.shavings = {...q.ambient.shavings, on: true, when: {timing: 'spread over the film', count: 6, seed: 1}};
  try { return (ambientFor(sandboxFilm(q))?.curls.length ?? 0) > 0; } catch { return true; }
};
/** the desk pencil laid by hand on the side of the book away from loose sheets' finished pile,
 *  pointing down along the book */
export const movePencilIn = (p: P, info: Info): P => {
  const q = toByHand(p, info);
  const o = q.desk.objects as Extract<P['desk']['objects'], {layout: 'by hand'}>;
  const left = p.mainObject.kind === 'loose sheets' && p.mainObject.finishedPileSide === 'right';
  const j = o.placed.findIndex((x) => x.object === 'pencil');
  const spot = {object: 'pencil' as PropId, x: left ? -1180 : 1180, y: 420, turnDegrees: 84};
  if (j >= 0) o.placed[j] = spot; else o.placed.push(spot);
  return q;
};

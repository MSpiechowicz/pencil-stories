// The schedule of a book film (pure, no React): which spread is open, when pages turn, and when
// each stroke is drawn. A story is a list of steps; each step goes to a spread (turning pages
// forward or back to get there), draws on its left and/or right page, then holds so it can be read.
// Drawing added to a spread stays there: turning back to it later shows it as it was left.
import {plan, type DrawItem, type Narration, type Slot} from '../pencil/draw';
import type {Light} from './mood';
import type {Ambient} from './ambient';
import {wipeFrames, type Surface, type Wipe} from './surface';

export type Step = {
  /** beat id: a narration line with this id will later set this step's timing */
  id: string;
  spread: number;
  left?: DrawItem[];
  right?: DrawItem[];
  /** frames to stay after the drawing (reading time) */
  hold?: number;
  /** frames per page turn on the way to this spread */
  flip?: number;
  /** frames between turns when several pages are turned in a row */
  flipGap?: number;
  /** reach the spread in ONE turn of a whole block of pages (grabbing everything read so far and
   *  swinging it over), instead of page by page */
  jump?: boolean;
  /** reach the spread by riffling through the book: `sheets` sheets fan past one after another,
   *  each standing for `perSheet` pages of the stacks (so the stacks visibly trade
   *  sheets x perSheet pages), the whole riffle `frames` long. Works in either direction. */
  flipThrough?: {sheets?: number; perSheet?: number; frames?: number};
  /** reach the spread by swinging one thick block of `pages` pages over the spine in `frames`
   *  (default: as many pages as the stacks need to get back to how they were at that spread) */
  bulk?: {pages?: number; frames?: number};
  /** tear out the page on `side` of this step's spread (after arriving, before drawing): the rip
   *  runs down by the spine, the page bends with the pull and slides off the desk, a ragged stub
   *  stays in the gutter. The step's drawings then go onto the page revealed underneath. */
  tear?: {side: 'left' | 'right'; frames?: number; /** a narration line with this mark starts as the rip begins */ mark?: string;
    /** loose sheets (surface.ts): this tear's cut, over the film's */
    cut?: 'down' | 'across';
    /** a canvas (surface.ts): this wipe's settings, over the film's; its default length follows them */
    wipe?: Wipe};
  /** draw the right page before the left (so narration anchored on both follows the story order) */
  rightFirst?: boolean;
  /** >1 draws faster */
  speed?: number;
  /** frames between arriving and the first stroke */
  pause?: number;
  /** the 16:9 camera while this step plays (arrival to the end of its hold), over the film's
   *  `camera`; setting it on a step of a film without one turns the camera on for that step only */
  camera?: Camera;
  /** change the light (mood.ts Light) as this step begins; it stays until a later step changes it */
  light?: Light;
  /** ambient life on the desk from this step (ambient.ts Ambient): levels (steam, window, rain,
   *  candle) ease to the step's from its start and stay until a later step changes them; shavings,
   *  lightning and a moth given here happen within the step (on their marks, or spread by a seed) */
  ambient?: Ambient;
};

/**
 * The planned camera of the 16:9 layout (see camera.ts). Off unless a film or a step sets it; every
 * field may differ per step, and a change always blends over the smoothing width, never in a frame.
 */
export type Camera = {
  /** how close: 'auto' (closer on big handwritten lines, wider on drawings: about 1.75x / 1.56x /
   *  1.32x), or a magnification over the locked whole-desk frame (1 = no closer, 1.4 = a view
   *  1/1.4 as wide). Default 'auto'. */
  zoom?: number | 'auto';
  /** degrees of tilt the frame settles at on a page, mirrored on the facing page, leaning a little
   *  further into each sideways move; 0 = level. Default 1.5. */
  angle?: number;
  /** how long a move takes: smoothing 26 / 16 / 9 frames (wider for zooms). Default 'normal'. */
  speed?: 'slow' | 'normal' | 'fast';
  /** how much a sideways move breathes out (1: 10% wider) and dips (1: 80 units); 0 = straight
   *  slide. Default 1. */
  arc?: number;
  /** strength of the slow float while holding (1: about 18 x 12 units and 0.4 deg); 0 = still.
   *  Default 1. */
  drift?: number;
  /** frames the camera looks ahead of the pencil. Default 10. */
  lead?: number;
  /** frame this instead of the pencil: a drawn item's `mark` on the open spread, or a point on a
   *  page in that page's own coordinates (x defaults to the page's middle) */
  focus?: {mark: string} | {side: Side; y: number; x?: number};
  /** stay in through a tear (a canvas wiped clean) instead of pulling back to the whole-desk frame
   *  for it: with a fixed zoom and a page-point focus, the camera then does not move between
   *  pictures at all. Default false. */
  throughTears?: boolean;
};

/**
 * `kind` 'peel': one sheet (or, with `pages` > 1, a block) folding over from its corner;
 * 'riffle': `sheets` sheets fanning over the spine one after another; 'bulk': one thick block
 * swinging over the spine. `fromSheets`/`toSheets`: sheets lying on the left before and after.
 */
export type TurnKind = 'peel' | 'riffle' | 'bulk';
export type Turn = {from: number; to: number; dir: 1 | -1; start: number; end: number; pages: number;
  kind: TurnKind; sheets: number; fromSheets: number; toSheets: number};
export type Side = 'left' | 'right';

export const FLIP = 34;
/** defaults of the two fast turns */
export const RIFFLE = {sheets: 18, perSheet: 2, frames: 75};
export const BULK_FRAMES = 54;
export const TEAR_FRAMES = 96;
/** a page torn out of `spread` on `side` between frames `start` and `end` */
export type Tear = {spread: number; side: Side; start: number; end: number; cut?: 'down' | 'across'; wipe?: Wipe};

/**
 * Narration (optional): each line has a `mark`; the drawn item carrying the same mark starts the
 * line, and the pencil waits there until the narrator has finished the previous line (the same rule
 * as the long-page films, see draw.ts `plan`). `voice` = each line's length in frames, by line id.
 * A step holds until its last line has been spoken plus a breath, or for its own `hold` after the
 * drawing, whichever is later.
 */
export const BREATH = 15;
/** `opts.surface`: the film's surface (surface.ts), when it is not the notebook: a canvas's wipe then
 *  takes its own default length (the film must be given the same surface) */
export const schedule = (steps: Step[], narration: Narration[] = [], voice: Record<string, number> = {}, opts: {surface?: Surface} = {}) => {
  let busy = 0; // the narrator speaks until this frame
  const lines: {id: string; start: number}[] = [];
  const pages: Record<number, {left: Slot[]; right: Slot[]}> = {};
  const page = (s: number) => (pages[s] ??= {left: [], right: []});
  const turns: Turn[] = [];
  const tears: Tear[] = [];
  const arrivals: {spread: number; at: number; sheets: number}[] = [];
  const beats: Record<string, {start: number; drawEnd: number; end: number}> = {};
  /** steps with their own camera, over the frames they play */
  const cams: {start: number; end: number; camera: Camera}[] = [];
  /** steps that change the light, with the frame they begin */
  const lights: {start: number; light: Light}[] = [];
  /** steps that change the ambient life, with the frames they play */
  const ambients: {start: number; end: number; ambient: Ambient}[] = [];
  let t = 0;
  let at = steps[0].spread;
  let uid = 0;
  // sheets lying on the left: one per spread turned, unless a riffle or a block says otherwise
  let sheets = at;
  const seen: Record<number, number> = {[at]: sheets};
  let maxSheets = sheets;
  const arrive = (s: number) => {
    at = s;
    seen[s] ??= sheets;
    maxSheets = Math.max(maxSheets, sheets);
    arrivals.push({spread: at, at: t, sheets});
  };
  arrivals.push({spread: at, at: 0, sheets});
  for (const st of steps) {
    const beatStart = t;
    // turn page by page to the step's spread
    const flip = st.flip ?? FLIP;
    // the sheets the stacks hold after a multi-spread move: back to where they were at a spread
    // already seen, otherwise one per spread
    const target = (dir: 1 | -1, n?: number) =>
      Math.max(0, n !== undefined ? sheets + dir * n : (seen[st.spread] ?? sheets + dir * Math.abs(st.spread - at)));
    if (st.flipThrough && at !== st.spread) {
      const dir: 1 | -1 = st.spread > at ? 1 : -1;
      const n = st.flipThrough.sheets ?? RIFFLE.sheets;
      const frames = st.flipThrough.frames ?? RIFFLE.frames;
      const to = target(dir, n * (st.flipThrough.perSheet ?? RIFFLE.perSheet));
      turns.push({from: at, to: st.spread, dir, start: t, end: t + frames, pages: 1, kind: 'riffle', sheets: n, fromSheets: sheets, toSheets: to});
      t += frames;
      sheets = to;
      arrive(st.spread);
    } else if ((st.bulk || st.jump) && at !== st.spread) {
      const dir: 1 | -1 = st.spread > at ? 1 : -1;
      const frames = st.bulk ? (st.bulk.frames ?? BULK_FRAMES) : flip;
      const to = target(dir, st.bulk?.pages);
      turns.push({from: at, to: st.spread, dir, start: t, end: t + frames, pages: Math.abs(st.spread - at),
        kind: st.bulk ? 'bulk' : 'peel', sheets: 1, fromSheets: sheets, toSheets: to});
      t += frames;
      sheets = to;
      arrive(st.spread);
    }
    while (at !== st.spread) {
      const dir: 1 | -1 = st.spread > at ? 1 : -1;
      turns.push({from: at, to: at + dir, dir, start: t, end: t + flip, pages: 1, kind: 'peel', sheets: 1, fromSheets: sheets, toSheets: Math.max(0, sheets + dir)});
      t += flip;
      sheets = Math.max(0, sheets + dir);
      arrive(at + dir);
      if (at !== st.spread) t += st.flipGap ?? 2;
    }
    let spokeTear = false;
    if (st.tear) {
      const frames = st.tear.frames ?? (opts.surface?.kind === 'canvas' ? wipeFrames({...opts.surface.wipe, ...st.tear.wipe}) : TEAR_FRAMES);
      // the line said over the tear: the rip waits for the narrator to finish the previous line
      const line = st.tear.mark ? narration.find((n) => n.mark === st.tear!.mark && voice[n.id]) : undefined;
      if (line) {
        t = Math.max(t, Math.ceil(busy));
        lines.push({id: line.id, start: t});
        busy = t + voice[line.id];
        spokeTear = true;
      }
      tears.push({spread: st.spread, side: st.tear.side, start: t, end: t + frames,
        ...(st.tear.cut ? {cut: st.tear.cut} : {}), ...(st.tear.wipe ? {wipe: st.tear.wipe} : {})});
      t += frames + 8;
    }
    t += st.pause ?? (turns.length && turns[turns.length - 1].end === t ? 10 : 0);
    let spoke = spokeTear;
    for (const side of st.rightFirst ? (['right', 'left'] as const) : (['left', 'right'] as const)) {
      const items = st[side];
      if (!items?.length) continue;
      const marks = new Set(items.map((it) => it.mark).filter(Boolean));
      const said = narration.filter((n) => marks.has(n.mark) && voice[n.id]);
      // what is on this page already (since it was last torn out): what erase, highlight, wash and
      // scribble items can work on
      const cut = Math.max(-Infinity, ...tears.filter((x) => x.spread === st.spread && x.side === side).map((x) => x.start));
      const before = page(st.spread)[side].filter((x) => x.start >= cut).map((x) => x.item);
      const pl = plan(items, said, voice, st.speed ?? 1, 0, Math.max(0, busy - t), before);
      const off = t;
      for (const s of pl.slots) page(st.spread)[side].push({...s, i: uid++, start: s.start + off, end: s.end + off});
      for (const v of pl.voice) {
        lines.push({id: v.id, start: v.start + off});
        busy = Math.max(busy, v.start + off + voice[v.id]);
        spoke = true;
      }
      t = Math.ceil(pl.slots[pl.slots.length - 1].end + off + 6); // whole frames: turns start on a frame
    }
    const drawEnd = t;
    t = Math.ceil(Math.max(t + (st.hold ?? 45), spoke ? busy + BREATH : 0)); // whole frames
    beats[st.id] = {start: beatStart, drawEnd, end: t};
    if (st.camera) cams.push({start: beatStart, end: t, camera: st.camera});
    if (st.light) lights.push({start: beatStart, light: st.light});
    if (st.ambient) ambients.push({start: beatStart, end: t, ambient: st.ambient});
  }
  return {pages, turns, arrivals, beats, lines, end: t, page, maxSheets, tears, cams, lights, ambients};
};

export type Schedule = ReturnType<typeof schedule>;

/** The latest tear of a page that has begun by frame f (or null). Drawings made before it were on
 *  the torn sheet; the page showing afterwards only has what was drawn since. */
export const tearOf = (S: Schedule, spread: number, side: Side, f: number): Tear | null => {
  let best: Tear | null = null;
  for (const tr of S.tears) if (tr.spread === spread && tr.side === side && tr.start <= f && (!best || tr.start > best.start)) best = tr;
  return best;
};

/** The spread lying open at frame f (between turns), and the turn in progress, if any. */
export const stateAt = (S: Schedule, f: number): {spread: number; turn: Turn | null; p: number} => {
  for (const tr of S.turns) if (f >= tr.start && f < tr.end) return {spread: tr.from, turn: tr, p: (f - tr.start) / (tr.end - tr.start)};
  let spread = S.arrivals[0].spread;
  for (const a of S.arrivals) if (a.at <= f) spread = a.spread;
  return {spread, turn: null, p: 0};
};

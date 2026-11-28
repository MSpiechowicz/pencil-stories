// The single-pencil engine (pure functions, no React): turns an ordered list of things to draw
// into a schedule, and answers "where is the pencil / the camera at frame f".
import {getLength, getPointAtLength} from '@remotion/paths';
import {FX_FRAMES, fxKind, isTool, planFx, type Erase, type Highlight, type Scribble, type Wash} from './effects';

export type Pt = {x: number; y: number};

export type DrawItem = {
  /** a path to draw... */
  d?: string;
  /** ...or a handwritten line of text (x, y = baseline start) */
  text?: string;
  x?: number;
  y?: number;
  size?: number;
  weight?: number;
  /** clip the stroke to this outline (e.g. shading that must stay inside a cloud) */
  clip?: string;
  /** text only: x is the centre of the line instead of its start */
  center?: boolean;
  /** text only: turned by this many degrees around `pivot` (default: x, y), e.g. on a tilted note */
  rot?: number;
  pivot?: Pt;
  color?: string;
  /** stroke width (default 5) */
  w?: number;
  /** fill shown once the outline is finished */
  fill?: string;
  fillOpacity?: number;
  opacity?: number;
  /** outlined tube (limbs, torsos): outer width; inner is filled with `inner` (paper) */
  tube?: number;
  inner?: string;
  /** px per frame */
  speed?: number;
  /** a story marker: narration with the same mark starts here, and the pencil waits for the
   *  previous narration line to finish before starting this item */
  mark?: string;
  /** extra frames to wait before this item */
  pause?: number;
  /** instead of a line, one of the pencil's tricks (effects.ts), on earlier items of this page:
   *  the desk eraser rubs them out... */
  erase?: Erase;
  /** ...a marker sweeps over part of a text line... */
  highlight?: Highlight;
  /** ...watercolour bleeds into a closed shape... */
  wash?: Wash;
  /** ...or an angry zigzag and one hard slash cross them out */
  scribble?: Scribble;
};

export type Slot = {item: DrawItem; i: number; start: number; end: number; len: number; p0: Pt; p1: Pt; x0: number; x1: number};

export const SPEED = 115; // px of line per frame
const AIR = 140; // px per frame in the air between strokes
const HIDE_GAP = 40; // longer pauses: the pencil steps off the paper
const TEXT_SPEED = 44; // px of handwriting width per frame
export const CHAR_W = 0.43; // Caveat bold, average advance per char in em

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const ease = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2;
};
const lerp = (a: Pt, b: Pt, t: number): Pt => {
  const e = ease(t);
  return {x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e};
};

export const textWidth = (it: DrawItem) => (it.text ?? '').length * (it.size ?? 56) * CHAR_W;
/** Caveat bold's real advance per character in em (measured in Chrome with the font loaded; the
 *  medium weight is within 1%), ASCII 32-126; anything else counts as an average letter */
const CAVEAT_EM = '0.242,0.210,0.237,0.559,0.450,0.600,0.564,0.117,0.330,0.330,0.363,0.446,0.198,0.326,0.198,0.330,0.450,0.450,0.450,0.450,0.450,0.434,0.471,0.446,0.450,0.438,0.198,0.198,0.446,0.446,0.446,0.374,0.643,0.511,0.523,0.477,0.587,0.534,0.466,0.494,0.574,0.409,0.315,0.508,0.426,0.729,0.619,0.505,0.468,0.492,0.544,0.495,0.458,0.482,0.490,0.720,0.524,0.504,0.522,0.330,0.330,0.330,0.446,0.446,0.353,0.446,0.444,0.364,0.402,0.334,0.300,0.364,0.473,0.196,0.213,0.374,0.178,0.569,0.459,0.362,0.378,0.377,0.360,0.350,0.331,0.370,0.331,0.517,0.343,0.341,0.315,0.330,0.330,0.330,0.446'.split(',').map(Number);
/** how wide a line of handwriting really is on the page: where the pencil ends and the writing
 *  shows up to (`textWidth`, the rough average, still sets how long the line takes to write) */
export const writtenWidth = (it: Pick<DrawItem, 'text' | 'size'>) => {
  let em = 0;
  for (const ch of it.text ?? '') { const c = ch.charCodeAt(0); em += c >= 32 && c < 127 ? CAVEAT_EM[c - 32] : 0.42; }
  return em * (it.size ?? 56);
};

/** `gap`: seconds of silence before this line (after the previous one); the drawing of its section waits for it too */
export type Narration = {id: string; mark: string; text: string; speed?: number; gap?: number};

export type Plan = {slots: Slot[]; voice: {id: string; start: number}[]; marks: Record<string, number>; end: number; hookEnd: number};

/**
 * Schedule every item. `voiceDur` (frames) lets the drawing wait for the narrator.
 * A narration line with mark "hook" plays over the opening hook card; drawing starts after it.
 * `speedScale` > 1 draws faster (used by the short version).
 */
/** `drawDelay`: frames after the hook before the pencil starts (lets the camera arrive first) */
/** `voiceFrom`: frame until which a narrator is still speaking when this plan starts (marked items wait for it) */
/** `before`: what is already on the page (the targets of erase, highlight, wash and scribble items) */
export const plan = (items: DrawItem[], narration: Narration[], voiceDur: Record<string, number>, speedScale = 1, drawDelay = 0, voiceFrom = 0, before: DrawItem[] = []): Plan => {
  const slots: Slot[] = [];
  const voice: {id: string; start: number}[] = [];
  const marks: Record<string, number> = {};
  let voiceEnd = voiceFrom;
  for (const n of narration.filter((n) => n.mark === 'hook')) {
    voice.push({id: n.id, start: 6});
    voiceEnd = 6 + (voiceDur[n.id] ?? 60);
  }
  const hookEnd = voiceEnd > 0 ? voiceEnd + 2 : 0;
  let t = hookEnd + drawDelay;
  let prev: Slot | null = null;
  items.forEach((item, i) => {
    let len: number;
    let p0: Pt;
    let p1: Pt;
    let x0 = 0;
    let x1 = 0;
    let frames = 0;
    if (fxKind(item)) {
      // an effect: it lasts its frames; p0/p1 span what it works on (for the camera)
      const fx = planFx(item, [...before, ...items.slice(0, i)]);
      ({p0, p1, frames} = fx);
      len = 0;
    } else if (item.text !== undefined) {
      const size = item.size ?? 56;
      // the pencil goes along the line as far as it is really written; how long it takes stays the
      // rough average's (so films keep their timing against the narration)
      const w = writtenWidth(item);
      x0 = item.center ? item.x! - w / 2 : item.x!;
      x1 = x0 + w;
      len = textWidth(item);
      p0 = {x: x0, y: item.y! - size * 0.35};
      p1 = {x: x1, y: item.y! - size * 0.35};
    } else {
      len = getLength(item.d!);
      p0 = getPointAtLength(item.d!, 0) ?? {x: 0, y: 0};
      p1 = getPointAtLength(item.d!, len) ?? p0;
    }
    const travel = prev ? Math.min(14 / speedScale, Math.max(2 / speedScale, dist(prev.p1, p0) / (AIR * speedScale))) : 0;
    let start = t + travel + (item.pause ?? 0);
    if (item.mark) {
      // `pause` on a marked item is also a breath after the previous narration line
      const gap = Math.max(6, ...narration.filter((n) => n.mark === item.mark).map((n) => Math.round((n.gap ?? 0) * 30)));
      start = Math.max(start, voiceEnd + gap + (item.pause ?? 0));
      marks[item.mark] = start;
      for (const n of narration.filter((n) => n.mark === item.mark)) {
        const vs = Math.max(start, voiceEnd + 6);
        voice.push({id: n.id, start: vs});
        voiceEnd = vs + (voiceDur[n.id] ?? 60);
      }
    }
    const speed = (item.speed ?? (item.text !== undefined ? TEXT_SPEED : SPEED)) * speedScale;
    const end = start + (fxKind(item) ? Math.max(12, frames || FX_FRAMES[fxKind(item)!]) / speedScale : Math.max(3 / speedScale, len / speed));
    const slot: Slot = {item, i, start, end, len, p0, p1, x0, x1};
    slots.push(slot);
    t = end;
    prev = slot;
  });
  return {slots, voice, marks, end: Math.max(t, voiceEnd), hookEnd};
};

export const progressOf = (s: Slot, f: number) => ease((f - s.start) / (s.end - s.start));

const pointOn = (s: Slot, p: number): Pt => {
  if (fxKind(s.item)) return {x: s.p0.x + (s.p1.x - s.p0.x) * p, y: s.p0.y + (s.p1.y - s.p0.y) * p};
  if (s.item.text !== undefined) {
    const size = s.item.size ?? 56;
    return {x: s.x0 + (s.x1 - s.x0) * p, y: s.p0.y + Math.sin(p * (s.x1 - s.x0) * 0.09) * size * 0.2};
  }
  return getPointAtLength(s.item.d!, s.len * p) ?? s.p1;
};

/**
 * Pencil tip position, or null when the pencil is off the paper. While the eraser, the marker or a
 * wash works the pencil steps off the paper (they are left out of its path, and it lifts away over
 * the gap they leave however short); a scribble is drawn by the pencil itself. `tip`: where the
 * pencil is on an effect drawn by the pencil (the renderer's exact geometry), null for other items.
 */
export const pencilAt = (slots: Slot[], f: number, off: Pt, tip?: (s: Slot, f: number) => Pt | null): Pt | null => {
  if (!slots.some((s) => isTool(s.item))) return pencilOn(slots, f, off, tip);
  let cut = TOOLS.get(slots);
  if (!cut) {
    const list: Slot[] = [];
    const hide = new Set<Slot>();
    for (const s of slots) {
      if (isTool(s.item)) { if (list.length) hide.add(list[list.length - 1]); } else list.push(s);
    }
    cut = {list, hide};
    TOOLS.set(slots, cut);
  }
  return pencilOn(cut.list, f, off, tip, cut.hide);
};
const TOOLS = new WeakMap<Slot[], {list: Slot[]; hide: Set<Slot>}>();

const pencilOn = (slots: Slot[], f: number, off: Pt, tip?: (s: Slot, f: number) => Pt | null, hide?: Set<Slot>): Pt | null => {
  if (!slots.length) return null;
  // an effect's own start and end point when the renderer knows them exactly
  const p0 = (s: Slot) => (tip && fxKind(s.item) ? tip(s, s.start) ?? s.p0 : s.p0);
  const p1 = (s: Slot) => (tip && fxKind(s.item) ? tip(s, s.end) ?? s.p1 : s.p1);
  const first = slots[0];
  const last = slots[slots.length - 1];
  if (f < first.start - 10) return null;
  if (f < first.start) return lerp(off, p0(first), (f - (first.start - 10)) / 10);
  // binary search for the slot at or before f
  let lo = 0;
  let hi = slots.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (slots[mid].start <= f) lo = mid;
    else hi = mid - 1;
  }
  const s = slots[lo];
  if (f < s.end) return (tip && fxKind(s.item) ? tip(s, f) : null) ?? pointOn(s, progressOf(s, f));
  const next = slots[lo + 1];
  if (!next) return f < last.end + 10 ? lerp(p1(last), off, (f - last.end) / 10) : null;
  const gap = next.start - s.end;
  if (gap > HIDE_GAP || hide?.has(s)) {
    if (f < s.end + 10) return lerp(p1(s), off, (f - s.end) / 10);
    if (f >= next.start - 10) return lerp(off, p0(next), (f - (next.start - 10)) / 10);
    return null;
  }
  const travel = Math.min(gap, Math.max(2, dist(p1(s), p0(next)) / AIR));
  if (f < next.start - travel) return p1(s);
  return lerp(p1(s), p0(next), (f - (next.start - travel)) / travel);
};

/**
 * One pencil for two facing pages: when a line on one page ends and the next is on the other page
 * soon after (a pause the pencil does not step off the paper for), the pencil rests at the end of
 * the one and glides to the start of the other, as between two lines on one page, instead of one
 * page's pencil flying off while the other's flies in. Returns where it is (book units, each
 * page's own `map` from its units), or undefined when each page should place its own pencil.
 */
export const handOff = (pages: {slots: Slot[]; map: (p: Pt) => Pt}[], f: number): Pt | undefined => {
  const all = pages.flatMap((p, side) => p.slots.filter((s) => !isTool(s.item)).map((s) => ({s, side, map: p.map}))).sort((a, b) => a.s.start - b.s.start);
  let k = -1;
  for (let i = 0; i < all.length; i++) if (all[i].s.start <= f) k = i;
  if (k < 0 || k === all.length - 1) return undefined;
  const cur = all[k], next = all[k + 1];
  if (f < cur.s.end || cur.side === next.side) return undefined;
  const gap = next.s.start - cur.s.end;
  if (gap > HIDE_GAP) return undefined;
  const a = cur.map(cur.s.p1), b = next.map(next.s.p0);
  const travel = Math.min(gap, Math.max(2, dist(a, b) / AIR));
  if (f < next.s.start - travel) return a;
  return lerp(a, b, (f - (next.s.start - travel)) / travel);
};

/** Where the camera should look: the pencil, or the next thing to be drawn while it rests. */
export const focusAt = (slots: Slot[], f: number): Pt => {
  let lo = 0;
  let hi = slots.length - 1;
  if (f <= slots[0].start) return slots[0].p0;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (slots[mid].start <= f) lo = mid;
    else hi = mid - 1;
  }
  const s = slots[lo];
  if (f < s.end) return pointOn(s, progressOf(s, f));
  const next = slots[lo + 1];
  if (!next) return s.p1;
  return lerp(s.p1, next.p0, (f - s.end) / Math.max(1, next.start - s.end));
};

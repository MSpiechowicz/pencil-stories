// Coffee going down in the mug on the desk (pure, no React), ported from the approved mockup
// (scripts/mockups/template.html, buildCoffee). The mug is drawn live every frame from its own
// drawing (props.ts, left out of the desk drawing: liveProps), and over its coffee this draws the
// inside of the cup again: the glaze of the wall, the marks the coffee left higher up, the coffee's
// surface as the camera sees it at its depth, and the rim's shade inside the cup.
// - The level goes down with the story's time (like the watch: full at the film's start, gone at
//   `empty`; a step's time that jumps the clock forward drops the level with it) or a sip on each
//   story mark.
// - Seen from above, the camera looks down from about 4200 over the book's middle, so as the coffee
//   goes down its surface looks a little smaller and slides towards the middle of the picture, the
//   cup narrowing a little towards its foot, showing more of the inside wall on the far side, and the
//   rim shading more of it on the side the light comes from.
// - What the coffee leaves: a mottled brown film over all the glaze it covered, a little darker in a
//   soft uneven band just under its old top line (no outlines: everything fades), and, once the cup is
//   empty, the dregs at the bottom.
// - The steam follows the coffee's heat: strong while hot, thinning as it cools and as the level falls,
//   none once the cup is empty (ambient.ts draws the steam).
// - Optionally, on a mark, the mug is set down a little way off and leaves a fresh ring where it stood,
//   wet at first (dark), drying lighter (the stained sheets' own ring, desk.ts coffeeStain).
// Everything is a pure function of the frame; no level or mark switches in a frame.
import {CY} from './camera';
import {coffeeStain} from './desk';
import {drawSpotLit, type PropId, type PropOptions} from './props';

import type {Moments} from './ambient';

export type CoffeeDrain = 'time' | 'marks';
export type CoffeeCools = 'slow' | 'fast';
/** the coffee's settings (see ambient.ts Ambient.coffee) */
export type Coffee = {
  from?: number; to?: number; drain?: CoffeeDrain; marks?: string[]; empty?: string; steam?: boolean | number; cools?: CoffeeCools; tide?: boolean;
  ring?: boolean | (Moments & {move?: {x: number; y: number}});
};
export const COFFEE = {from: 0.92, to: 0, cools: 'slow' as CoffeeCools, tide: true, steam: true as boolean | number, sip: 54, move: {x: 0, y: -240}};
/** the mug's opening (radius, at size 1) and how deep the cup is, in book units */
const OPEN = 163, DEEP = 270;
/** the camera: it looks down from this far above the book's middle */
const CAM = {x: 0, y: CY, h: 4200};
/** frames a ring's move takes (the mug set down again), and the wet ring's wetting and drying */
export const RING = {move: 48, wetFrom: 12, wetIn: 30, dryFrom: 60, dryOver: 150, apart: 240};

const f4 = (v: number) => v.toFixed(4);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a), 0, 1);
const ease = (t: number) => { const c = clamp(t, 0, 1); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };

/* ---------------- the plan: per frame, worked out once ---------------- */

/** a level the coffee has stood at, leaving its mark on the wall: how strong, whether it leaves the
 *  film over all the glaze (the first one), and per frame how far the mark has come in */
export type Tide = {level: number; k: number; film: boolean; alpha: number[]};
/** a ring the mug left where it stood (its place, and the frame it was lifted) */
export type Stain = {x: number; y: number; a: number};
export type CoffeePlan = {
  /** the mug where it begins, turned and sized as it lies */
  mug: {x: number; y: number; rot: number; scale: number};
  /** per frame: how full (1 at the rim, 0 empty), how hot (0..1), and where the mug stands */
  level: number[]; heat: number[]; px: number[]; py: number[];
  tides: Tide[]; stains: Stain[];
  /** every place the mug stands: x0, x1, y0, y1 (for the steam's unseen frame) */
  reach: [number, number, number, number];
};

export type CoffeeTrackIn = {
  total: number; from: number; to: number; drain: CoffeeDrain; cools: CoffeeCools;
  /** the story's time at each frame (minutes), and when the cup is empty (minutes; null: at the film's
   *  last frame) */
  minutes: number[]; empty: number | null;
  /** the frames of the sips (drain by marks) and of each ring, with where the mug stands after it */
  sips: number[]; rings: {a: number; x: number; y: number}[];
  tide: boolean; sip: number;
  mug: CoffeePlan['mug'];
};

/** how far a drink has gone, 0..1, `t` of the way through the time: speeding up at the start and
 *  slowing at the end (a steady speed between), so the level never starts or stops in a jerk */
const drunk = (t: number) => {
  const w = 0.1, v = 1 / (1 - w);
  if (t < w) return (v * t * t) / (2 * w);
  if (t > 1 - w) return 1 - (v * (1 - t) * (1 - t)) / (2 * w);
  return v * (t - w / 2);
};
const COOL: Record<CoffeeCools, number> = {fast: 0.5, slow: 1.1};

export const coffeeTracks = (i: CoffeeTrackIn): CoffeePlan => {
  const {total} = i, frames = Array.from({length: total}, (_, f) => f);
  const level: number[] = [], heat: number[] = [];
  const sips = [...i.sips].sort((a, b) => a - b);
  const step = sips.length ? (i.from - i.to) / sips.length : 0;
  const m0 = i.minutes[0] ?? 0;
  let end = i.empty ?? i.minutes[total - 1] ?? m0 + 1;
  if (i.empty !== null && end <= m0) end += 1440;
  for (const f of frames) {
    let lv = i.from, prog: number;
    if (i.drain === 'time') {
      const t = clamp(((i.minutes[f] ?? m0) - m0) / Math.max(1e-6, end - m0), 0, 1);
      lv = lerp(i.from, i.to, drunk(t));
      prog = t;
    } else {
      for (const s of sips) lv -= step * ease((f - s) / i.sip);
      prog = f / Math.max(1, total);
    }
    level.push(lv);
    // it cools as the story goes on (fast: gone in about half the time it takes to drink, slow: still
    // warm near the end), and there is no steam without coffee
    heat.push(clamp(1 - prog / COOL[i.cools], 0, 1) ** 1.3 * ease(lv / 0.08));
  }
  // the marks on the wall: where the coffee stood when the film began (coming in as it goes down), and
  // with a sip on each mark, a fainter one where it stood before each sip
  const tides: Tide[] = [];
  if (i.tide) {
    if (i.drain === 'time') tides.push({level: i.from, k: 1, film: true, alpha: frames.map((f) => ease(f / 90))});
    else sips.forEach((s, n) => tides.push({level: i.from - n * step, k: n ? 0.6 : 1, film: !n, alpha: frames.map((f) => ease((f - s) / 36))}));
  }
  // the mug: where it stands, each ring moving it a little way off, and the rings it leaves
  const px: number[] = [], py: number[] = [];
  const stains: Stain[] = [];
  let from = {x: i.mug.x, y: i.mug.y};
  const legs = i.rings.map((r) => { const leg = {a: r.a, from, to: {x: r.x, y: r.y}}; from = leg.to; stains.push({x: leg.from.x, y: leg.from.y, a: r.a}); return leg; });
  for (const f of frames) {
    let x = i.mug.x, y = i.mug.y;
    for (const l of legs) if (f > l.a) { const e = ease((f - l.a) / RING.move); x = lerp(l.from.x, l.to.x, e); y = lerp(l.from.y, l.to.y, e); }
    px.push(x); py.push(y);
  }
  return {mug: i.mug, level, heat, px, py, tides, stains, reach: [Math.min(i.mug.x, ...legs.map((l) => l.to.x)), Math.max(i.mug.x, ...legs.map((l) => l.to.x)), Math.min(i.mug.y, ...legs.map((l) => l.to.y)), Math.max(i.mug.y, ...legs.map((l) => l.to.y))]};
};

/* ---------------- drawing ---------------- */

/** filters of the inside of the cup (defined once: the book is drawn once per frame); the mottle's
 *  noise gives the film its thicker and thinner places, the edge's a soft uneven band */
export const COFFEE_DEFS = `
  <clipPath id="cf-open"><circle r="${OPEN}"/></clipPath>
  <filter id="cf-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="cf-edge" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="12" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="cf-mottle" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="4" seed="7" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -0.75" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/><feGaussianBlur stdDeviation="1.2"/></filter>
  <filter id="cf-mottle2" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="4" seed="19" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -1.1" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/><feGaussianBlur stdDeviation="1.5"/></filter>`;

const taper = (lv: number) => 1 - 0.17 * (1 - lv);
const circ = (x: number, y: number, r: number) => `M${(x + r).toFixed(3)} ${y.toFixed(3)} A${r.toFixed(3)} ${r.toFixed(3)} 0 1 0 ${(x - r).toFixed(3)} ${y.toFixed(3)} A${r.toFixed(3)} ${r.toFixed(3)} 0 1 0 ${(x + r).toFixed(3)} ${y.toFixed(3)}Z`;

/** the inside of the cup as one mug sees it: where its coffee's surface lies at each level, and the
 *  pieces that do not change with the level (the glaze, the dregs); worked out once per mug */
const insideOf = (mug: CoffeePlan['mug']) => {
  const s = mug.scale;
  /** the surface at `lv`: how much smaller it looks, and where it slides to (in the mug's own frame) */
  const look = (lv: number) => {
    const D = (1 - lv) * DEEP, k = CAM.h / (CAM.h + D * s);
    return {D, k, dx: (-(mug.x - CAM.x) * D) / CAM.h, dy: (-(mug.y - CAM.y) * D) / CAM.h};
  };
  const ringAt = (lv: number) => { const q = look(lv); return {x: q.dx, y: q.dy, r: OPEN * q.k * taper(lv)}; };
  // The inside of the cup, seen from above, as real empty cups look: one pale, smooth surface (the wall
  // and the bottom run into each other with no edge), lighter towards the rim, a touch darker round the
  // foot, the bottom lying a little nearer the middle of the picture
  const foot = ringAt(0), R0 = OPEN + Math.hypot(foot.x, foot.y);
  const wall = `<radialGradient id="cf-in" gradientUnits="userSpaceOnUse" cx="${foot.x.toFixed(2)}" cy="${foot.y.toFixed(2)}" r="${R0.toFixed(2)}">` +
    `<stop offset="0" stop-color="#ddd1b9"/><stop offset="${((foot.r / R0) * 0.85).toFixed(3)}" stop-color="#d8cbb0"/><stop offset="${((foot.r / R0) * 1.02).toFixed(3)}" stop-color="#d2c3a6"/>` +
    `<stop offset="${((foot.r / R0) * 1.25).toFixed(3)}" stop-color="#e2d7c2"/><stop offset="1" stop-color="#f0e9dc"/></radialGradient>`;
  // the bottom, once the cup is empty: the same film, darker where the last of it dried, mottled with
  // lighter patches, and a few grounds
  let v = 31;
  const rs = () => (v = (v * 16807) % 2147483647) / 2147483647;
  const grains = Array.from({length: 12}, () => { const an = rs() * 6.283, d = foot.r * 0.6 * Math.sqrt(rs());
    return `<circle cx="${(foot.x + Math.cos(an) * d).toFixed(2)}" cy="${(foot.y + Math.sin(an) * d).toFixed(2)}" r="${(0.6 + rs() * 0.8).toFixed(2)}" fill="#2a1406" opacity="${(0.3 + rs() * 0.3).toFixed(2)}"/>`; }).join('');
  const dregs = `<circle cx="${foot.x.toFixed(2)}" cy="${foot.y.toFixed(2)}" r="${(foot.r * 1.05).toFixed(2)}" fill="#6a3c1c" opacity=".5" filter="url(#cf-mottle2)"/>${grains}`;
  return {look, ringAt, wall, dregs};
};
const INSIDE = new Map<string, ReturnType<typeof insideOf>>();
const insideFor = (mug: CoffeePlan['mug']) => {
  const key = `${mug.x}|${mug.y}|${mug.scale}`;
  if (!INSIDE.has(key)) INSIDE.set(key, insideOf(mug));
  return INSIDE.get(key)!;
};

/**
 * What the coffee leaves where it stood: a brown film over all the glaze it covered, mottled (thicker
 * here, thinner there, with lighter patches where it dried in islands), a little darker in a soft
 * uneven band just under its old top line. `k`: how strong (a later, shorter stand leaves only a
 * faint band).
 */
const tideSVG = (c: {x: number; y: number; r: number}, k: number, film: boolean) => {
  const R = c.r - 1;
  return (film ? `<circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="${R.toFixed(2)}" fill="#7c4c27" opacity="${(0.5 * k).toFixed(3)}" filter="url(#cf-mottle)"/>` : '') +
    `<circle cx="${c.x.toFixed(2)}" cy="${c.y.toFixed(2)}" r="${(R - 7).toFixed(2)}" fill="none" stroke="#6a3c1c" stroke-width="14" opacity="${(0.32 * k).toFixed(3)}" filter="url(#cf-edge)"/>`;
};

/** the cup's inside over the mug's own drawing, in the mug's frame (turned as it lies is not needed:
 *  the cup is round, and the camera's way is the desk's, not the mug's) */
const overlaySVG = (p: CoffeePlan, frame: number) => {
  const mug = p.mug, s = mug.scale, I = insideFor(mug), lv = p.level[frame];
  const g = I.look(lv);
  const place = `translate(${f4(p.px[frame])} ${f4(p.py[frame])})${s !== 1 ? ` scale(${f4(s)})` : ''}`;
  // the coffee's surface thins away over the bottom, leaving the dregs
  const surf = `<g opacity="${f4(ease(lv / 0.08))}" transform="translate(${g.dx.toFixed(4)} ${g.dy.toFixed(4)}) scale(${(g.k * taper(lv)).toFixed(5)})">` +
    `<circle r="${OPEN}" fill="url(#mg-cof)"/><circle r="${OPEN}" fill="none" stroke="#2a160b" stroke-opacity=".35" stroke-width="3"/>` +
    `<ellipse cx="-48" cy="-58" rx="62" ry="18" fill="#fff" opacity=".16" transform="rotate(-32)"/><ellipse cx="62" cy="70" rx="26" ry="7" fill="#fff" opacity=".06" transform="rotate(-32)"/></g>`;
  // the rim's shade inside the cup: the light comes from the top left, so the wall just under the rim on
  // that side is in its shade; it reaches a little way down, softly (an unseen frame keeps the blur's
  // region the same every frame)
  const sh = Math.min(g.D, 70), sx = 0.42 * sh, sy = 0.64 * sh;
  const rim = `<g filter="url(#cf-soft)"><rect x="-240" y="-240" width="480" height="480" fill="none"/>` +
    `<path d="${circ(0, 0, 170) + circ(sx, sy, OPEN)}" fill="#1d0f06" fill-rule="evenodd" opacity="${f4(0.3 * clamp(g.D / 40, 0, 1))}"/></g>`;
  // the marks on the wall: the coffee is drawn over them, so only those above its surface show
  const marks = p.tides.map((t) => { const a = t.alpha[frame]; return a > 0 ? `<g opacity="${a.toFixed(3)}">${tideSVG(I.ringAt(t.level), t.k, t.film)}</g>` : ''; }).join('');
  return `<g transform="${place}"><defs>${I.wall}</defs><g clip-path="url(#cf-open)"><circle r="170" fill="url(#cf-in)"/>${marks}` +
    `<g opacity="${f4(1 - ease(lv / 0.06))}">${I.dregs}</g>${surf}${rim}</g></g>`;
};

/** the rings the mug has left on the notes, under it: dry (once it is lifted) and, a darker copy,
 *  wet, drying lighter */
const stainsSVG = (p: CoffeePlan, frame: number) => p.stains.map((st) => {
  const u = frame - st.a;
  if (u <= 0) return '';
  const dry = clamp(ease(u / RING.move) * 4, 0, 1), wet = 0.55 * ease(seg(u, RING.wetFrom, RING.wetFrom + RING.wetIn)) * (1 - ease((u - RING.dryFrom) / RING.dryOver));
  const stain = coffeeStain(st.x, st.y, 150 * p.mug.scale, 7);
  return `<g opacity="${f4(dry)}">${stain}</g>` + (wet > 0 ? `<g opacity="${f4(wet)}" style="mix-blend-mode:multiply">${stain}</g>` : '');
}).join('');

/** the mug on the desk at a frame, with its coffee: the rings it left, its own drawing with its
 *  shadows (the light turned `turn`) and the inside of the cup over it */
export const coffeeSVG = (p: CoffeePlan, frame: number, turn: number, options: PropOptions = {}): string => {
  const f = clamp(frame, 0, p.level.length - 1), m = p.mug;
  return stainsSVG(p, f) +
    drawSpotLit({id: 'mug' as PropId, x: p.px[f], y: p.py[f], rot: m.rot, ...(m.scale !== 1 ? {scale: m.scale} : {})}, options, turn) + overlaySVG(p, f);
};

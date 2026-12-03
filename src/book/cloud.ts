// A cloud's shadow and a lamp that dips (pure, no React), ported from the approved mockup
// (scripts/mockups/template.html, buildCloud): two changes in the light itself.
// - A cloud (daylight): a few soft puffs of cool shade, multiplied over everything (the page, the desk
//   and the objects alike), crossing the picture from far outside one side to far outside the other, so
//   it never starts or ends in view and has no edge you could point at.
// - A lamp that dips: the mood light itself eased towards a dimmer, warmer look, in a few quick dips
//   (a flicker), one slow one (a sag) or a dip that holds (a brown-out). Only the look changes: the
//   light stays where it is, so every shadow stays where it is. Every dip goes down and up over at
//   least eight frames, easing at both ends.
// Both are pure functions of the frame; ambient.ts works out when each happens and gates them by the
// mood (a cloud needs a daylight mood, a flicker a dark one), and Book.tsx lays the grain (a static
// noise picture, see DITHER) over the frame while either is under way: a soft shade this faint, spread
// this wide, has only a few steps of colour across it, which show as rings.
import {CY, VW0} from './camera';
import type {LightAt} from './mood';

export type CloudSize = 'small' | 'big';
export type CloudSpeed = 'slow' | 'drifting';
export type FlickerKind = 'flicker' | 'sag' | 'brown-out';

export const CLOUD = {size: 'big' as CloudSize, strength: 0.24, speed: 'slow' as CloudSpeed, from: 'left' as 'left' | 'right', seed: 3};
export const FLICKER = {kind: 'flicker' as FlickerKind, depth: 0.6};
/** frames a cloud takes to cross the picture, by speed */
export const CLOUD_FRAMES: Record<CloudSpeed, number> = {slow: 420, drifting: 240};
/** the static noise tile the grain is made of (public/): uniform random gray, 256 x 256, drawn one
 *  pixel to a pixel over the frame in the overlay blend (never a filter's noise: the GPU can draw
 *  that in stripes) */
export const DITHER = {file: 'dither-noise.png', size: 256, opacity: 0.07};

const f4 = (v: number) => v.toFixed(4);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a), 0, 1);
const ease = (t: number) => { const c = clamp(t, 0, 1); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
const seeded = (s: number) => { let v = (Math.abs(Math.round(s)) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
/** 0 outside a..a+w (seconds), a soft rise and fall inside it (no speed at either end) */
const bump = (u: number, a: number, w: number) => { const k = (u - a) / w; return k > 0 && k < 1 ? Math.sin(Math.PI * k) ** 2 : 0; };

/* ---------------- the cloud ---------------- */

/** the cloud's puffs: one gradient, cool grey-blue, fading to nothing at each puff's edge */
export const CLOUD_DEFS = `
  <radialGradient id="amb-puff"><stop offset="0" stop-color="#4f5d74" stop-opacity="1"/><stop offset=".3" stop-color="#4f5d74" stop-opacity=".86"/><stop offset=".55" stop-color="#4f5d74" stop-opacity=".5"/><stop offset=".8" stop-color="#4f5d74" stop-opacity=".16"/><stop offset="1" stop-color="#4f5d74" stop-opacity="0"/></radialGradient>`;

/** one cloud passing: from frame `a`, over `frames`, how big, how strong, which side it comes from,
 *  and the seed that shapes it */
export type CloudPass = {a: number; frames: number; size: CloudSize; strength: number; from: 'left' | 'right'; seed: number};

const SHAPES = new Map<string, {puffs: string; span: number; half: number}>();
/** the cloud's puffs (seven overlapping soft ellipses, the same every frame) and how far beyond the
 *  picture's edge it starts and ends */
const shapeOf = (size: CloudSize, seed: number) => {
  const key = `${size}|${seed}`;
  if (!SHAPES.has(key)) {
    const r = seeded(seed * 7919 + 13), k = size === 'big' ? 1 : 0.55;
    let puffs = '', half = 0;
    for (let i = 0; i < 7; i++) {
      const rx = (620 + r() * 560) * k, ry = (460 + r() * 380) * k;
      const cx = (r() - 0.5) * 1900 * k, cy = (r() - 0.5) * 1000 * k, rot = r() * 40 - 20, a = (rot * Math.PI) / 180;
      puffs += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" transform="rotate(${rot.toFixed(1)})" fill="url(#amb-puff)"/>`;
      // (the puff's centre is turned with it: how far it reaches across, either way)
      half = Math.max(half, Math.abs(cx * Math.cos(a) - cy * Math.sin(a)) + Math.hypot(rx * Math.cos(a), ry * Math.sin(a)));
    }
    SHAPES.set(key, {puffs, span: 2100 * k + 1300, half});
  }
  return SHAPES.get(key)!;
};

/** how far through its pass a cloud is at a frame (0..1), or null outside it */
const progress = (c: CloudPass, frame: number) => {
  const q = (frame - c.a) / c.frames;
  return q >= 0 && q <= 1 ? q : null;
};

/** the cloud's shade at a frame (empty outside its pass): multiplied over everything, scaled by
 *  `gate` (0..1: how far the mood is daylight) */
export const cloudSVG = (c: CloudPass, frame: number, gate: number): string => {
  const q = progress(c, frame);
  if (q === null || gate <= 0) return '';
  const {puffs, span} = shapeOf(c.size, c.seed);
  const dir = c.from === 'left' ? 1 : -1, E = VW0 / 2 + span;
  const x = lerp(-dir * E, dir * E, q), y = CY - 120 + 160 * q;
  return `<g style="mix-blend-mode:multiply" opacity="${f4(c.strength * gate)}"><g transform="translate(${f4(x)} ${f4(y)})">${puffs}</g></g>`;
};

/** how far across the cloud reaches at a frame, as the scene's x from `x0` to `x1` (null outside its pass) */
export const cloudBounds = (c: CloudPass, frame: number) => {
  const q = progress(c, frame);
  if (q === null) return null;
  const {span, half} = shapeOf(c.size, c.seed), dir = c.from === 'left' ? 1 : -1, E = VW0 / 2 + span;
  const x = lerp(-dir * E, dir * E, q);
  return {x0: x - half, x1: x + half};
};

/** how far the grain is wanted while a cloud is under way (0..1): in as it nears the picture, out as it
 *  leaves it */
export const cloudGrain = (c: CloudPass, frame: number): number => {
  const q = progress(c, frame);
  return q === null ? 0 : ease(seg(q, 0.06, 0.2)) * (1 - ease(seg(q, 0.8, 0.94)));
};

/* ---------------- the lamp's dips ---------------- */

/** frames each kind of dip lasts */
export const DIP_FRAMES: Record<FlickerKind, number> = {flicker: 88, sag: 54, 'brown-out': 106};

/**
 * How far down the lamp is, 0..1, `u` seconds into a dip. A flicker: three quick dips and a small one
 * later, each down and back up over at least eight frames; a sag: one slow dip; a brown-out: down,
 * held a while with a small waver, and back up slowly.
 */
export const dipAt = (kind: FlickerKind, u: number): number => {
  if (kind === 'flicker') return bump(u, 0, 0.3) + 0.55 * bump(u, 0.38, 0.27) + 0.8 * bump(u, 0.78, 0.36) + 0.35 * bump(u, 2.6, 0.27);
  if (kind === 'sag') return bump(u, 0, 1.8);
  return ease(u / 0.7) * (1 - ease((u - 2.4) / 1.1)) * (1 - 0.15 * bump(u, 2.5, 0.27));
};

/** the look the lamp dips towards: dimmer, warmer, a little less colour, its pool smaller */
const DIM = {r: 2000, c0: [0xc4, 0x9a, 0x6e], c1: [0x4a, 0x2e, 0x1a], g: [0xff, 0x9a, 0x3c], ga: 0.06, d: 0.05};
const rgbOf = (c: string) => (c.startsWith('rgb') ? c.slice(4, -1).split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const mixRgb = (c: string, to: number[], k: number) => `rgb(${rgbOf(c).map((v, i) => lerp(v, to[i], k).toFixed(2)).join(',')})`;

/** the light dimmed by `k` (0..1): its look eased towards the dim one, its place, aim and shadows
 *  exactly as they are (every shadow stays where it is) */
export const dimLight = (l: LightAt, k: number): LightAt => {
  if (k <= 0) return l;
  return {...l, r: lerp(l.r, DIM.r, k), c0: mixRgb(l.c0, DIM.c0, k), c1: mixRgb(l.c1, DIM.c1, k), g: mixRgb(l.g, DIM.g, k), ga: lerp(l.ga, DIM.ga, k), d: lerp(l.d, DIM.d, k)};
};

/** how far a mood is daylight (1) or dark (0), from how dark its edge colour is: a cloud's shade
 *  belongs to the first, a lamp's dip to the second (eased across, so a mood fading never switches
 *  one on in a frame) */
export const daylight = (edgeDarkness: number): number => 1 - seg(edgeDarkness, 0.38, 0.5);

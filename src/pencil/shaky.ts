// A shaky hand (pure, no React): redraws a drawing's paths as an unsteady hand would, every line
// wandering a little off its course. Used by the sandbox (drawing > shakiness, and shakiness at the
// last move for a hand getting steadier page by page) and by "Never Too Late", whose man learning to
// draw gets steadier as the story goes on.
//
// The wobble is one smooth displacement field over the page (slow waves and a faint tremor), so
// lines that meet still meet, a closed outline still closes, and a long straight line is bent along
// its length (warpPath splits it into short pieces first). `amount` 0 leaves the items exactly as
// they are; 1 is a beginner's line, about 7 units of wander on a page 1000 wide. `salt` picks the
// field's phases (the same salt, the same wobble: every frame and every render alike). Only path
// items (`d`) change; handwriting and the pencil's tricks (erase, highlight, wash, scribble) do not.
import {warpPath} from '@remotion/paths';
import type {DrawItem} from './draw';

const rng = (s: number) => { let v = (Math.abs(Math.round(s * 7919 + 17)) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
const round = (d: string) => d.replace(/-?\d+\.\d{2,}/g, (m) => (Math.round(parseFloat(m) * 10) / 10).toString());

/** the displacement at (x, y) for a hand this shaky */
export const shakeField = (amount: number, salt = 0) => {
  const r = rng(salt);
  const ph = Array.from({length: 6}, () => r() * Math.PI * 2);
  const A = 7 * amount, T = 0.9 * amount;
  return ({x, y}: {x: number; y: number}) => ({
    x: x + A * (0.6 * Math.sin(y / 37 + ph[0]) + 0.4 * Math.sin((x + y) / 19 + ph[1])) + T * Math.sin((x * 0.7 + y) / 4.3 + ph[4]),
    y: y + A * (0.6 * Math.sin(x / 41 + ph[2]) + 0.4 * Math.sin((x - y) / 23 + ph[3])) + T * Math.sin((x - y * 0.6) / 4.9 + ph[5]),
  });
};

/** `items` as drawn by a hand this shaky (0 steady, 1 a beginner's) */
export const shaky = (items: DrawItem[], amount: number, salt = 0): DrawItem[] => {
  if (amount <= 0) return items;
  const f = shakeField(amount, salt);
  return items.map((it) => {
    if (!it.d || it.erase || it.highlight || it.wash || it.scribble) return it;
    try {
      // a clipped item (hatching inside a shape) keeps to its shape: the outline bends the same way
      return {...it, d: round(warpPath(it.d, f, {interpolationThreshold: 12})), ...(it.clip ? {clip: round(warpPath(it.clip, f, {interpolationThreshold: 12}))} : {})};
    } catch {
      return it;
    }
  });
};

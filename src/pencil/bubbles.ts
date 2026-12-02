// Speech bubbles and thought clouds (pure, no React), shared by every story and the sandbox
// (Drawing > Speech). First drawn for "Twelve Notes"; the same shapes, sizes and gaps everywhere:
// a bubble's short tail ends SPEAK_GAP above the speaker's head (headTop), a thought cloud's three
// small circles lead down to it. Lines are [text, size, colour?], centred, top to bottom.
import type {DrawItem} from './draw';
import {writtenWidth} from './draw';
import {INK, PAPER} from './art';
import {circ, rr} from './geo';

const f1 = (n: number) => n.toFixed(1);
/** a centred line of handwriting */
const C = (text: string, x: number, y: number, size = 58, color = INK): DrawItem => ({text, x, y, size, color, center: true});

/** a speech bubble (top-left x, y; w x h) whose tail points at (tx, ty) */
export const bubble = (x: number, y: number, w: number, h: number, tx: number, ty: number, lines: [string, number, string?][]): DrawItem[] => {
  // a short tail: the bubble comes down to sit just above the speaker's head (tail at most 60 long)
  y = Math.max(y, ty - h - 60);
  const r = Math.min(38, h / 2.6);
  const tw = Math.min(54, w * 0.22);
  const bx = Math.min(x + w - r - tw, Math.max(x + r, tx - tw / 2));
  const out: DrawItem[] = [
    {d: rr(x, y, w, h, r), color: INK, w: 5.5, fill: PAPER, speed: 150},
    {d: `M${bx} ${y + h - 6} L${tx} ${ty} L${bx + tw} ${y + h - 6}`, color: INK, w: 5.5, fill: PAPER, speed: 90},
  ];
  const total = lines.reduce((s, [, size]) => s + size * 1.05, 0);
  let ly = y + (h - total) / 2;
  for (const [text, size, color] of lines) {
    ly += size * 1.05;
    out.push(C(text, x + w / 2, ly - size * 0.22, size, color ?? INK));
  }
  return out;
};

/** the top of a stick figure's head (feet at y, scale s): the stick's neck sits 235 above the feet
 *  (0.58 of that for a child) and the head is 2 x 46 tall (2 x 34 for a child); tufts of hair add a
 *  little more. Speech bubbles and thought clouds end SPEAK_GAP above it, the same on every page. */
export const headTop = (y: number, s: number, child = false, tufts = false) => y - (child ? 136.3 + 68 : 235 + 92) * s - (tufts ? 30 * s : 0);
export const SPEAK_GAP = 18;
/** a speech bubble w x h whose tail ends SPEAK_GAP over the head at (hx, top), its box a fixed 50 above that */
export const say = (x: number, w: number, h: number, hx: number, top: number, lines: [string, number, string?][]): DrawItem[] =>
  bubble(x, top - SPEAK_GAP - 50 - h, w, h, hx, top - SPEAK_GAP, lines);

/** A thought cloud (top-left x, y; w x h) rising from (fx, fy): a scalloped cloud (round bumps
 *  all along an oval) sized to its lines, and three small circles leading down to the head. */
export const thought = (x: number, y: number, w: number, h: number, fx: number, fy: number, lines: [string, number, string?][]): DrawItem[] => {
  const cx = x + w / 2, cy = y + h / 2, rx = w / 2 - 16, ry = h / 2 - 16;
  const n = 11;
  const pt = (k: number): [number, number] => {
    const a = (k / n) * Math.PI * 2 + 0.2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  };
  let d = `M${f1(pt(0)[0])} ${f1(pt(0)[1])}`;
  for (let k = 1; k <= n; k++) {
    const [ax, ay] = pt(k - 1), [bx, by] = pt(k);
    const r = Math.hypot(bx - ax, by - ay) * 0.58;
    d += ` A${f1(r)} ${f1(r)} 0 0 1 ${f1(bx)} ${f1(by)}`;
  }
  // the trail starts right at the cloud's lower edge (on its oval, where the bumps sit) towards the head
  const ux = Math.max(-0.9, Math.min(0.9, (fx - cx) / rx * 0.6));
  const bx = cx + ux * rx, by = cy + ry * Math.sqrt(1 - ux * ux) + 14;
  const out: DrawItem[] = [
    {d: d + ' Z', fill: PAPER, w: 5, speed: 170},
    ...[0.12, 0.42, 0.72].map((t, i): DrawItem => ({d: circ(bx + (fx - bx) * t, by + (fy - by) * t, 13 - i * 4), fill: PAPER, w: 4, speed: 80})),
  ];
  const total = lines.reduce((acc, [, size]) => acc + size * 1.05, 0);
  let ly = cy - total / 2;
  for (const [text, size, color] of lines) {
    ly += size * 1.05;
    out.push(C(text, cx, ly - size * 0.22, size, color ?? INK));
  }
  return out;
};

/**
 * Words over a speaker, sized to fit them: a speech bubble (or a thought cloud) just wide enough for
 * its longest line with a margin, just tall enough for its lines, centred over the head at hx (whose
 * top is `top`) and kept inside the page's content area (x0..x1). The sandbox's Drawing > Speech and
 * the stories use the same.
 */
export const wordsOver = (hx: number, top: number, lines: [string, number, string?][], o: {thought?: boolean; x0?: number; x1?: number} = {}): DrawItem[] => {
  const x0 = o.x0 ?? 120, x1 = o.x1 ?? 880;
  const pad = o.thought ? 160 : 90;
  const w = Math.min(x1 - x0, Math.max(o.thought ? 300 : 240, ...lines.map(([t, z]) => writtenWidth({text: t, size: z}) + pad)));
  const h = lines.reduce((a, [, z]) => a + z * 1.05, 0) + (o.thought ? 120 : 70);
  const x = Math.min(x1 - w, Math.max(x0, hx - w / 2));
  return o.thought ? thought(x, top - SPEAK_GAP - 90 - h, w, h, hx, top - SPEAK_GAP, lines) : say(x, w, h, hx, top, lines);
};

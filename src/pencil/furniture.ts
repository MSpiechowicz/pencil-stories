// Furniture the stories sit people at (pure, no React), shared by every story and the sandbox:
// a kitchen table seen from the front with people seated at it on wooden chairs. Each person is a
// stick figure in its seated pose (stick.ts atTable, which has no legs): the chair's back shows behind
// them, the table hides their lap, and their shins and shoes show under it, so a seated figure has
// the same proportions as a standing one (hips at a seat's height, the table top at the waist).
import type {DrawItem} from './draw';
import {INK, PAPER} from './art';
import {circ, place, rr} from './geo';

const f1 = (n: number) => n.toFixed(1);
export const TABLE_WOOD = '#e6d3b3';
export const CHAIR_WOOD = '#c99a66';

/** heights above the floor, scale 1 (the stick's standing hip is 125 above its feet) */
const SEAT = 112; // the seat: a little below the standing hip
const TOP = 140; // the table top (about elbow height of someone seated)
const BACK = 250; // the top of a chair's back (at the shoulders, either side of them)
const APRON = 62; // the board under the table top that hides the sitters' laps

/** a wooden kitchen chair's back seen from the front, behind someone seated at x (floor at g) */
const chairBack = (x: number, g: number, s: number): DrawItem[] => [
  {d: `M${f1(x - 64 * s)} ${f1(g - SEAT * s)} L${f1(x - 60 * s)} ${f1(g - BACK * s)} M${f1(x + 64 * s)} ${f1(g - SEAT * s)} L${f1(x + 60 * s)} ${f1(g - BACK * s)}`, color: INK, w: 6},
  {d: `M${f1(x - 70 * s)} ${f1(g - BACK * s)} L${f1(x + 70 * s)} ${f1(g - BACK * s)} L${f1(x + 66 * s)} ${f1(g - (BACK - 30) * s)} L${f1(x - 66 * s)} ${f1(g - (BACK - 30) * s)} Z`, fill: CHAIR_WOOD, w: 5.5},
];
/** shins and shoes under the table, for someone seated at x (floor at g); `child` shorter and nearer */
const shins = (x: number, g: number, s: number, child: boolean, color = INK): DrawItem[] => {
  // a child's legs are shorter: their shoes hang clear of the floor
  const k = child ? 0.75 : 1, top = g - (TOP - APRON) * s, spread = 18 * s * k;
  g = child ? g - 34 * s : g;
  const shoe = (sx: number, dir: number) => `M${f1(sx - 4 * s * dir)} ${f1(g - 2)} C${f1(sx - 6 * s * dir)} ${f1(g - 14 * s)} ${f1(sx + 24 * s * dir)} ${f1(g - 16 * s)} ${f1(sx + 32 * s * dir)} ${f1(g - 4 * s)} C${f1(sx + 34 * s * dir)} ${f1(g + 2)} ${f1(sx + 26 * s * dir)} ${f1(g + 6)} ${f1(sx - 4 * s * dir)} ${f1(g + 4)} Z`;
  return [
    {d: `M${f1(x - spread)} ${f1(top)} L${f1(x - spread - 4 * s)} ${f1(g - 8 * s)} M${f1(x + spread)} ${f1(top)} L${f1(x + spread + 4 * s)} ${f1(g - 8 * s)}`, color, w: 6.5},
    {d: `${shoe(x - spread - 4 * s, -1)} ${shoe(x + spread + 4 * s, 1)}`, color, fill: PAPER, w: 4.5},
  ];
};

export type Sitter = {
  /** where they sit (their middle) */
  x: number;
  /** the person, drawn with feet (the stick's y) at the y given: use the seated pose (atDesk) */
  draw: (x: number, y: number) => DrawItem[];
  child?: boolean;
  color?: string;
  /** an empty chair: only its back shows, nobody in it */
  empty?: boolean;
};
/**
 * People seated at a kitchen table, seen from the front (the floor at g, the table from x0 to x1,
 * scale s). Drawn back to front: each chair's back, each person, the table over their laps, then the
 * shins and shoes under it. `onTable`: things standing on the table top (a cup, an open sketchbook),
 * given the top's y. The sandbox's Drawing > At a table uses the same.
 */
export const kitchenTable = (o: {x0: number; x1: number; g: number; s?: number; sitters?: Sitter[]; onTable?: (top: number) => DrawItem[]}): DrawItem[] => {
  const s = o.s ?? 1, g = o.g, top = g - TOP * s;
  const out: DrawItem[] = [];
  for (const p of o.sitters ?? []) out.push(...chairBack(p.x, g, s));
  // the seated stick's hip is 140 above the y it is drawn at; the hip goes at the seat
  for (const p of o.sitters ?? []) if (!p.empty) out.push(...p.draw(p.x, g - SEAT * s + 140 * s * (p.child ? 0.58 : 1)));
  out.push(
    // the apron first, then the top over its edge: the laps are hidden behind the apron
    {d: `M${f1(o.x0 + 22 * s)} ${f1(top + 10 * s)} L${f1(o.x1 - 22 * s)} ${f1(top + 10 * s)} L${f1(o.x1 - 22 * s)} ${f1(top + APRON * s)} L${f1(o.x0 + 22 * s)} ${f1(top + APRON * s)} Z`, fill: TABLE_WOOD, w: 5},
    {d: `M${o.x0} ${f1(top)} L${o.x1} ${f1(top)} L${o.x1} ${f1(top + 20 * s)} L${o.x0} ${f1(top + 20 * s)} Z`, fill: TABLE_WOOD, w: 6},
    {d: `M${f1(o.x0 + 30 * s)} ${f1(top + APRON * s)} L${f1(o.x0 + 34 * s)} ${g} M${f1(o.x1 - 30 * s)} ${f1(top + APRON * s)} L${f1(o.x1 - 34 * s)} ${g}`, w: 6},
  );
  for (const p of o.sitters ?? []) if (!p.empty) out.push(...shins(p.x, g, s, !!p.child, p.color));
  // every chair, taken or empty, shows the same pair of legs under the table, either side of the shins
  for (const p of o.sitters ?? []) out.push({d: `M${f1(p.x - 56 * s)} ${f1(g - (TOP - APRON) * s)} L${f1(p.x - 60 * s)} ${g} M${f1(p.x + 56 * s)} ${f1(g - (TOP - APRON) * s)} L${f1(p.x + 60 * s)} ${g}`, w: 5});
  if (o.onTable) out.push(...o.onTable(top));
  return out;
};

/**
 * A wingback armchair seen from the front (feet at x, y; s its size): the leather wings and rolled
 * arms with a line of brass studs, the tall tweed back buttoned in a diamond pattern, a deep tweed
 * seat cushion, the leather front panel under it, tapered wooden legs. Drawn back to front, solid
 * colours, so nothing floats or shows through. `colours` gives another leather and tweed.
 */
export const ARMCHAIR_ROSE = {leather: '#b8743f', leatherDark: '#8f5530', tweed: '#c9b59a', tweedLine: '#a98d6c', button: '#9a5a2e', stud: '#7a6a4a', legs: '#c9a26f'};
export const armchair = (x: number, y: number, s = 1, c = ARMCHAIR_ROSE): DrawItem[] => {
  const P = (d: string) => place(d, {x, y, s});
  // the back's buttons in a diamond pattern, and the tufting lines between them
  const rows = [[-30, 30], [-60, 0, 60], [-30, 30], [-60, 0, 60]];
  const by = [-296, -260, -224, -188];
  let btn = '', tuft = '';
  rows.forEach((r, i) => r.forEach((bx) => { btn += `${circ(bx, by[i], 6)} `; }));
  for (let i = 0; i < rows.length - 1; i++) for (const a0 of rows[i]) for (const b0 of rows[i + 1]) if (Math.abs(a0 - b0) === 30) tuft += `M${a0} ${by[i]} L${b0} ${by[i + 1]} `;
  let studs = '';
  // the studs down the middle of each arm's front (the arm runs x 112..152)
  for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) studs += `${circ(sx * 132, -180 + k * 17, 2.6)} `;
  return [
    // the leather shell: the wings and the top in one piece, down behind the arms to the seat, so the
    // back sits in it with no gap anywhere
    {d: P('M-146 -96 L-146 -280 C-146 -320 -126 -336 -98 -338 C-60 -350 60 -350 98 -338 C126 -336 146 -320 146 -280 L146 -96 Z'), fill: c.leather, w: 6},
    // the tweed back set into it, arched at the top, down to the seat
    {d: P('M-96 -120 L-96 -306 C-96 -326 -60 -332 0 -330 C60 -332 96 -326 96 -306 L96 -120 Z'), fill: c.tweed, w: 5},
    {d: P(tuft), color: c.tweedLine, w: 2.5},
    {d: P(btn), fill: c.button, w: 2.5},
    // the leather front panel under the seat
    {d: P('M-122 -96 L122 -96 L122 -26 L-122 -26 Z'), fill: c.leather, w: 5},
    // the deep tweed seat cushion, its top a little from above, its front edge
    {d: P('M-112 -110 C-112 -132 -80 -138 0 -138 C80 -138 112 -132 112 -110 C70 -100 -70 -100 -112 -110 Z'), fill: c.tweed, w: 5},
    {d: P('M-112 -110 C-70 -100 70 -100 112 -110 L112 -84 C70 -74 -70 -74 -112 -84 Z'), fill: c.tweed, w: 5},
    {d: P('M-104 -92 C-60 -84 60 -84 104 -92'), color: c.tweedLine, w: 2},
    // the rolled arms: a scroll at the top, down to the floor line, a line of studs on the front
    {d: P('M-112 -26 L-112 -178 C-112 -206 -128 -214 -146 -212 C-168 -210 -172 -186 -160 -176 C-150 -168 -152 -150 -152 -140 L-152 -26 Z'), fill: c.leather, w: 6},
    {d: P('M112 -26 L112 -178 C112 -206 128 -214 146 -212 C168 -210 172 -186 160 -176 C150 -168 152 -150 152 -140 L152 -26 Z'), fill: c.leather, w: 6},
    // the scroll's curl on each arm, turning outwards
    {d: P('M-136 -210 C-154 -208 -160 -192 -150 -182 M136 -210 C154 -208 160 -192 150 -182'), color: c.leatherDark, w: 3},
    {d: P(studs), fill: c.stud, color: c.stud, w: 1.5},
    // the tapered legs
    {d: P('M-138 -26 L-132 0 L-122 0 L-122 -26 Z M138 -26 L132 0 L122 0 L122 -26 Z'), fill: c.legs, w: 4},
  ];
};

/** the book tints the films use (The Missing Piece, Twelve Notes) */
export const BOOK_TINTS = ['#e4edf5', '#f4e2df', '#fbf0c4'] as const;
/**
 * A wall shelf with books (the board's middle at x, its top at y; s its size), drawn as the films draw
 * books (rounded, tinted, a spine line): the sketchbook lying flat on the left (black boards, its wire
 * along the edge), two books standing and one leaning on the right. `dust`: specks on the sketchbook
 * (0 none). The same shelf wherever the story shows it, so the sketchbook is always in the same place;
 * `sketchbookEnd()` gives where its right end is, for a hand reaching it.
 */
export const shelfWithBooks = (x: number, y: number, s = 1, o: {dust?: number; sketchbook?: boolean} = {}): DrawItem[] => {
  const P = (d: string, rot = 0, dx = 0, dy = 0) => place(place(d, {rot}), {x: x + dx * s, y: y + dy * s, s});
  const out: DrawItem[] = [
    {d: P('M-220 0 L220 0 L220 14 L-220 14 Z'), fill: '#c99a66', w: 5},
    {d: P('M-180 14 L-180 54 L-140 14 M180 14 L180 54 L140 14'), w: 5},
  ];
  if (o.sketchbook !== false) {
    // lying flat, seen edge on: its black boards and the spiral's grey loops along the left edge
    out.push({d: P(rr(-200, -34, 230, 34, 4)), fill: '#3e3a36', w: 5});
    out.push({d: P([-28, -17, -6].map((yy) => rr(-210, yy - 4, 18, 8, 4)).join(' ')), fill: '#b8bec6', color: '#4a4540', w: 2.5});
  }
  const book = (cx: number, h: number, w: number, rot: number, tint: string): DrawItem[] => [
    {d: P(rr(-w / 2, -h, w, h, 4), rot, cx), fill: tint, w: 4.5},
    {d: P(`M${-w / 2 + 6} ${-h + 18} L${w / 2 - 6} ${-h + 18} M${-w / 2 + 6} -18 L${w / 2 - 6} -18`, rot, cx), w: 3, opacity: 0.6},
  ];
  // two standing, the third leaning left against them (its foot out to the right, so it rests on them)
  out.push(...book(72, 150, 40, 0, BOOK_TINTS[0]), ...book(116, 132, 44, 0, BOOK_TINTS[1]), ...book(168, 120, 40, -14, BOOK_TINTS[2]));
  if (o.dust && o.sketchbook !== false) {
    let d = '';
    for (let k = 0; k < o.dust; k++) { const px = -190 + ((k * 37) % 210), py = -40 - ((k * 13) % 22); d += `${circ(px, py, 2.4 + (k % 3))} `; }
    out.push({d: P(d), color: '#8d9097', fill: '#8d9097', w: 2});
  }
  return out;
};
/** where the shelf's sketchbook ends on the right (for a hand taking it) */
export const sketchbookEnd = (x: number, y: number, s = 1) => ({x: x + 30 * s, y: y - 17 * s});

/**
 * A wooden cupboard with its two doors swung open (the cabinet's top-left x, y; w x h inside the frame;
 * `shelves`: each shelf's height from the top, 0..h): a moulded top, the frame, the darker back, the
 * shelves with their front edges, the open doors (seen at an angle, each with a raised panel and a round
 * knob), short feet. What stands on a shelf is drawn by the caller after it, at y + the shelf's height.
 */
export const CUPBOARD_WOOD = {frame: '#e7b98a', back: '#c98f5c', door: '#efc89c', panel: '#e3b380', shelf: '#dba673', knob: '#8a4f2a'};
export const cupboardOpen = (x: number, y: number, w: number, h: number, shelves: number[] = [], wood = CUPBOARD_WOOD): DrawItem[] => {
  const f = 16, dw = Math.min(130, w * 0.28); // the frame's width, a door's width seen at an angle
  const out: DrawItem[] = [
    // the doors first, swung out to each side, behind the frame's edge
    {d: `M${x} ${y} L${x - dw} ${y + 24} L${x - dw} ${y + h - 24} L${x} ${y + h} Z`, fill: wood.door, w: 5},
    {d: `M${x - dw * 0.22} ${y + 34} L${x - dw * 0.8} ${y + 50} L${x - dw * 0.8} ${y + h - 50} L${x - dw * 0.22} ${y + h - 34} Z`, fill: wood.panel, w: 3.5},
    {d: `M${x + w} ${y} L${x + w + dw} ${y + 24} L${x + w + dw} ${y + h - 24} L${x + w} ${y + h} Z`, fill: wood.door, w: 5},
    {d: `M${x + w + dw * 0.22} ${y + 34} L${x + w + dw * 0.8} ${y + 50} L${x + w + dw * 0.8} ${y + h - 50} L${x + w + dw * 0.22} ${y + h - 34} Z`, fill: wood.panel, w: 3.5},
    {d: `${circ(x - dw * 0.88, y + h / 2, 9)} ${circ(x + w + dw * 0.88, y + h / 2, 9)}`, fill: wood.knob, w: 3},
    // the cabinet: its frame, the back inside it
    {d: `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`, fill: wood.frame, w: 6},
    {d: `M${x + f} ${y + f} L${x + w - f} ${y + f} L${x + w - f} ${y + h - f} L${x + f} ${y + h - f} Z`, fill: wood.back, w: 4},
    // the moulded top and the base, a little wider than the cabinet; its feet
    {d: rr(x - 22, y - 30, w + 44, 30, 6), fill: wood.frame, w: 5},
    {d: `M${x - 22} ${y - 12} L${x + w + 22} ${y - 12}`, w: 2.5, opacity: 0.6},
    {d: rr(x - 10, y + h, w + 20, 20, 4), fill: wood.frame, w: 5},
    {d: `M${x + 14} ${y + h + 20} L${x + 14} ${y + h + 34} L${x + 44} ${y + h + 34} L${x + 44} ${y + h + 20} M${x + w - 44} ${y + h + 20} L${x + w - 44} ${y + h + 34} L${x + w - 14} ${y + h + 34} L${x + w - 14} ${y + h + 20}`, fill: wood.frame, w: 4},
  ];
  // the shelves: each a board with its front edge
  for (const sy of shelves) out.push({d: `M${x + f} ${y + sy - 4} L${x + w - f} ${y + sy - 4} L${x + w - f} ${y + sy + 10} L${x + f} ${y + sy + 10} Z`, fill: wood.shelf, w: 4});
  return out;
};

/* ---------------- moved from "Never Too Late" ---------------- */

/** the fridge (top-left x, y; w x h), its door split, a handle */
export const fridge = (x: number, y: number, w: number, h: number): DrawItem[] => [
  {d: rr(x, y, w, h, 26), fill: PAPER, w: 6},
  {d: `M${x} ${y + h * 0.3} L${x + w} ${y + h * 0.3}`, w: 5},
  {d: `M${x + w - 36} ${y + 40} L${x + w - 36} ${y + h * 0.3 - 40} M${x + w - 36} ${y + h * 0.3 + 40} L${x + w - 36} ${y + h * 0.3 + 160}`, w: 7},
];
/** the kitchen table (top at y, from x0 to x1) with its legs */
export const table = (x0: number, x1: number, y: number, legs = 220): DrawItem[] => [
  {d: `M${x0} ${y} L${x1} ${y} L${x1} ${y + 22} L${x0} ${y + 22} Z`, fill: '#e6d3b3', w: 6},
  {d: `M${x0 + 40} ${y + 22} L${x0 + 46} ${y + legs} M${x1 - 40} ${y + 22} L${x1 - 46} ${y + legs}`, w: 6},
];
/** a picture frame (top-left x, y; w x h) */
export const frame = (x: number, y: number, w: number, h: number): DrawItem[] => [
  {d: rr(x, y, w, h, 6), fill: '#e6d3b3', w: 6}, {d: rr(x + 26, y + 26, w - 52, h - 52, 3), fill: PAPER, w: 4.5},
];

/** a small wooden step stool (its top's middle at x, top y; s its size), standing on the floor below */
export const stepStool = (x: number, top: number, s = 1): DrawItem[] => {
  const P = (d: string) => place(d, {x, y: top, s});
  return [
    {d: P('M-64 0 L64 0 L64 16 L-64 16 Z'), fill: '#c99a66', w: 5},
    {d: P('M-50 16 L-58 120 M50 16 L58 120 M-54 70 L54 70'), w: 6},
  ];
};

/** the crib's pale wood */
export const CRIB_WOOD = '#ead7b8';
/**
 * A baby's crib seen from the front, standing on the floor at g (centre x, scale s): four posts, the
 * top and bottom rails with the bars between them, the mattress line; `inside` is drawn after the
 * back rail and before the bars (a sleeping baby lies at about y g - 150 s).
 */
export const crib = (x: number, g: number, s = 1, inside: DrawItem[] = []): DrawItem[] => {
  const P = (d: string) => place(d, {x, y: g, s});
  const bars = Array.from({length: 9}, (_, i) => -150 + 37.5 * (i + 0.5)).map((bx) => `M${bx} -232 L${bx} -112`).join(' ');
  return [
    {d: P('M-170 -250 L170 -250 L170 -236 L-170 -236 Z'), fill: CRIB_WOOD, w: 4.5},
    {d: P('M-150 -150 L150 -150 L150 -112 L-150 -112 Z'), fill: PAPER, w: 4},
    ...inside,
    {d: P(bars), w: 4.5},
    {d: P('M-170 -236 L170 -236 M-170 -112 L170 -112 L170 -96 L-170 -96 Z'), fill: CRIB_WOOD, w: 4.5},
    {d: P('M-170 -270 L-150 -270 L-150 0 L-170 0 Z M150 -270 L170 -270 L170 0 L150 0 Z'), fill: CRIB_WOOD, w: 5},
  ];
};
/**
 * An oval wall mirror (centre x, y, half-width rx, half-height ry): a wooden frame, the pale glass,
 * two soft glints; `inside` (what it shows) is drawn on the glass before the glints.
 */
export const mirror = (x: number, y: number, rx: number, ry: number, inside: DrawItem[] = []): DrawItem[] => [
  {d: `M${x - rx} ${y} A${rx} ${ry} 0 1 0 ${x + rx} ${y} A${rx} ${ry} 0 1 0 ${x - rx} ${y} Z`, fill: '#c99a66', w: 6},
  {d: `M${x - rx + 22} ${y} A${rx - 22} ${ry - 22} 0 1 0 ${x + rx - 22} ${y} A${rx - 22} ${ry - 22} 0 1 0 ${x - rx + 22} ${y} Z`, fill: '#eef3f6', w: 4},
  // the glass's glints: small, by the rim, under the reflection (never across the face)
  {d: `M${x - rx * 0.7} ${y - ry * 0.3} L${x - rx * 0.52} ${y - ry * 0.58} M${x - rx * 0.72} ${y - ry * 0.08} L${x - rx * 0.6} ${y - ry * 0.28}`, w: 3.5, color: '#ffffff', opacity: 0.9},
  ...inside,
];

// Grown-up pencil drawings lying on the desk (pure, no React): graphite on sketch paper, as an adult
// learning to draw would leave them. Each is a desk object of props.ts drawn over desk.ts looseSheet
// (the paper and its two shadows), in the sheet's own units (SKETCH.w x SKETCH.h, origin top left).
//
//   'sketch-cup'     a careful study of a cup on its saucer: faint construction ellipses, contour
//                    lines gone over twice, hatching on the shaded side and the cast shadow
//   'sketch-chair'   a ruined attempt at a chair: an erased first try still ghosting through, a
//                    second wobbly one, part of it scribbled out, an eraser smear, the sheet
//                    crumpled and flattened again, a dog-eared corner
//   'sketch-sparrow' a page of sparrow studies: one worked up with feather strokes and hatching,
//                    a quick gesture, a head on its own, a few lines of notes
//
// Every stroke is built from a seeded random, so a sketch is the same in every frame and render.
// Options (props.ts PropOptions, per object): `smudges` 'none' | 'light' | 'heavy' (graphite rubbed
// off by the side of the hand and a thumb) and `creased` (crumpled and smoothed out); each object
// has its own defaults (the chair heavy and creased, the others light and flat).

export const SKETCH = {w: 640, h: 840};
export type SketchId = 'sketch-cup' | 'sketch-chair' | 'sketch-sparrow';
export type SketchLook = {smudges?: 'none' | 'light' | 'heavy'; creased?: boolean};
export const SKETCH_DEFAULTS: Record<SketchId, Required<SketchLook>> = {
  'sketch-cup': {smudges: 'light', creased: false},
  'sketch-chair': {smudges: 'heavy', creased: true},
  'sketch-sparrow': {smudges: 'light', creased: false},
};
/** the sketch paper: a little warmer and heavier than the desks' writing paper */
export const SKETCH_TINT = '#f2eee3';

const GRAPHITE = '#3c3b39';
const f1 = (v: number) => (Math.round(v * 10) / 10).toString();
const rng = (s: number) => { let v = (Math.abs(Math.round(s)) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
type Pt = [number, number];

/** points along a cubic Bezier (for drawing a curve as a hand would, in small wavering steps) */
const bez = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 24): Pt[] => Array.from({length: n + 1}, (_, i) => {
  const t = i / n, u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
});
/** points round an ellipse, from angle a0 to a1 (radians, 0 = right, clockwise on screen) */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 40): Pt[] =>
  Array.from({length: n + 1}, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

/**
 * A pencil line through `pts`: `passes` strokes laid over each other, each wavering a little
 * (`wob`, units) and a little shorter or longer at its ends, so the line reads as gone over by hand;
 * the pressure (`o`, opacity) and the lead's width (`w`) vary per pass.
 */
const line = (pts: Pt[], r: () => number, o: {w?: number; op?: number; passes?: number; wob?: number; color?: string} = {}): string => {
  const {w = 2.6, op = 0.7, passes = 2, wob = 1.6, color = GRAPHITE} = o;
  let s = '';
  for (let k = 0; k < passes; k++) {
    const dx = (r() - 0.5) * wob * 1.5, dy = (r() - 0.5) * wob * 1.5;
    const cut0 = Math.floor(r() * Math.min(3, pts.length / 6)), cut1 = pts.length - Math.floor(r() * Math.min(3, pts.length / 6));
    const q = pts.slice(cut0, Math.max(cut0 + 2, cut1)).map(([x, y]) => [x + dx + (r() - 0.5) * wob, y + dy + (r() - 0.5) * wob] as Pt);
    let d = `M${f1(q[0][0])} ${f1(q[0][1])}`;
    for (let i = 1; i < q.length - 1; i++) d += ` Q${f1(q[i][0])} ${f1(q[i][1])} ${f1((q[i][0] + q[i + 1][0]) / 2)} ${f1((q[i][1] + q[i + 1][1]) / 2)}`;
    d += ` L${f1(q[q.length - 1][0])} ${f1(q[q.length - 1][1])}`;
    s += `<path d="${d}" stroke="${color}" stroke-opacity="${(op * (0.75 + 0.35 * r())).toFixed(2)}" stroke-width="${(w * (0.8 + 0.4 * r())).toFixed(2)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return s;
};

/**
 * Hatching inside a clip path: parallel strokes at `deg`, `gap` apart, each a short slightly bent
 * flick; `dens(x, y)` (0..1) at a stroke's middle decides whether it is drawn and how dark (the
 * shaded side darker), so the tone builds up as a hand's does. `cross`: a second layer across it.
 */
const hatch = (clip: string, box: [number, number, number, number], deg: number, gap: number, dens: (x: number, y: number) => number,
  r: () => number, o: {op?: number; w?: number} = {}): string => {
  const [x0, y0, x1, y1] = box;
  const a = (deg * Math.PI) / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2;
  let s = '';
  for (let t = -R; t <= R; t += gap * (0.85 + 0.3 * r())) {
    // each hatching line is broken into a few flicks, as the hand lifts
    for (let u = -R; u < R;) {
      const len = 40 + r() * 70;
      const mx = cx + nx * t + ux * (u + len / 2), my = cy + ny * t + uy * (u + len / 2);
      const k = dens(mx, my);
      if (k > 0.02 && r() < Math.min(1, k * 1.6)) {
        const ax = cx + nx * t + ux * u, ay = cy + ny * t + uy * u, bx = ax + ux * len, by = ay + uy * len;
        const bend = (r() - 0.5) * 5;
        s += `<path d="M${f1(ax)} ${f1(ay)} Q${f1((ax + bx) / 2 + nx * bend)} ${f1((ay + by) / 2 + ny * bend)} ${f1(bx)} ${f1(by)}" stroke-opacity="${((o.op ?? 0.45) * Math.min(1, 0.35 + k)).toFixed(2)}" stroke-width="${((o.w ?? 1.8) * (0.8 + 0.4 * r())).toFixed(2)}"/>`;
      }
      u += len + 4 + r() * 10;
    }
  }
  return `<g clip-path="url(#${clip})" stroke="${GRAPHITE}" fill="none" stroke-linecap="round">${s}</g>`;
};

/** a soft graphite smear (the side of the hand dragged through the drawing): blurred, streaked along `deg` */
const smear = (id: string, cx: number, cy: number, rx: number, ry: number, deg: number, op: number, r: () => number): string => {
  let streaks = '';
  for (let i = 0; i < 7; i++) {
    const oy = (r() - 0.5) * ry * 1.4, l = rx * (0.6 + r() * 0.7);
    streaks += `<path d="M${f1(-l / 2)} ${f1(oy)} h${f1(l)}" stroke="${GRAPHITE}" stroke-opacity="${(op * 0.35 * (0.5 + r())).toFixed(2)}" stroke-width="${f1(3 + r() * 6)}" stroke-linecap="round"/>`;
  }
  return `<g transform="translate(${f1(cx)} ${f1(cy)}) rotate(${deg})" filter="url(#${id}-soft)"><ellipse rx="${rx}" ry="${ry}" fill="${GRAPHITE}" opacity="${op.toFixed(2)}"/>${streaks}</g>`;
};
/** a thumbprint in graphite: a soft oval of rubbed-off grey with a few faint, broken ridges */
const thumb = (id: string, cx: number, cy: number, s: number, deg: number, op: number, r: () => number): string => {
  let d = '';
  for (let k = 2; k <= 6; k++) {
    // each ridge only in pieces, as a light touch leaves it
    for (let piece = 0; piece < 2; piece++) {
      const a0 = r() * Math.PI * 2, a1 = a0 + 0.8 + r() * 1.6;
      d += line(arc(0, 0, k * 4.6 * s, k * 6 * s, a0, a1, 10), r, {w: 1.3, op: op * 0.55, passes: 1, wob: 0.5});
    }
  }
  return `<g transform="translate(${f1(cx)} ${f1(cy)}) rotate(${deg})"><ellipse rx="${f1(30 * s)}" ry="${f1(38 * s)}" fill="${GRAPHITE}" opacity="${(op * 0.22).toFixed(3)}" filter="url(#${id}-soft)"/>
    <g filter="url(#${id}-print)">${d}</g></g>`;
};
/** where the eraser went: graphite lifted to a pale cloud, its edge smeared grey, a few crumbs */
const erased = (id: string, cx: number, cy: number, rx: number, ry: number, deg: number, r: () => number): string => {
  let crumbs = '';
  for (let i = 0; i < 6; i++) crumbs += `<path d="M${f1(cx + (r() - 0.5) * rx * 2.4)} ${f1(cy + ry + r() * 60)} q4 -3 9 0" stroke="#8d8a83" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/>`;
  return `<g filter="url(#${id}-soft)"><ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.08}" ry="${ry * 1.1}" fill="${GRAPHITE}" opacity=".09" transform="rotate(${deg} ${cx} ${cy})"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SKETCH_TINT}" opacity=".78" transform="rotate(${deg} ${cx} ${cy})"/></g>${crumbs}`;
};
/** the sheet crumpled and smoothed out: creases as fine light-and-dark ridges, faint facets between them */
const creases = (r: () => number): string => {
  const {w, h} = SKETCH;
  let s = '';
  const pt = (): Pt => [r() * w, r() * h];
  for (let i = 0; i < 9; i++) {
    // a crease runs a long way across the sheet in a few kinked steps
    let [x, y] = r() < 0.5 ? [0, r() * h] as Pt : [r() * w, 0] as Pt;
    const a = Math.atan2(h / 2 - y + (r() - 0.5) * 500, w / 2 - x + (r() - 0.5) * 400);
    const pts: Pt[] = [[x, y]];
    for (let k = 0; k < 5; k++) { const step = 90 + r() * 160, b = a + (r() - 0.5) * 0.9; x += Math.cos(b) * step; y += Math.sin(b) * step; pts.push([x, y]); }
    const d = 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L');
    s += `<path d="${d}" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" fill="none" stroke-linejoin="round"/><path d="${d}" stroke="#5a4c38" stroke-opacity=".1" stroke-width="1.2" fill="none" stroke-linejoin="round" transform="translate(1.4 1.2)"/>`;
  }
  // the facets between the creases, each tilted a little towards or away from the light
  for (let i = 0; i < 18; i++) {
    const [ax, ay] = pt(), b: Pt = [ax + (r() - 0.5) * 300, ay + (r() - 0.5) * 300], c: Pt = [ax + (r() - 0.5) * 300, ay + (r() - 0.5) * 300];
    s += `<path d="M${f1(ax)} ${f1(ay)} L${f1(b[0])} ${f1(b[1])} L${f1(c[0])} ${f1(c[1])}Z" fill="${r() < 0.5 ? '#fff' : '#6b5a40'}" opacity="${(0.012 + r() * 0.022).toFixed(3)}" filter="url(#sk-facet)"/>`;
  }
  return `<g clip-path="url(#sk-sheet)">${s}</g>`;
};
/** a quick signature and date in the bottom corner (illegible pencil, as on a dated study) */
const signed = (x: number, y: number, r: () => number): string => {
  let p: Pt[] = [];
  for (let i = 0; i < 14; i++) p.push([x + i * 7, y + Math.sin(i * 1.7) * 7 + (r() - 0.5) * 4]);
  let s = line(p, r, {w: 1.8, op: 0.55, passes: 1, wob: 0.8});
  p = [];
  for (let i = 0; i < 8; i++) p.push([x + 30 + i * 6, y + 26 + Math.cos(i * 2.1) * 5]);
  s += line(p, r, {w: 1.6, op: 0.45, passes: 1, wob: 0.8});
  return s;
};

/** the shared definitions a sketch uses: the sheet's clip, soft blurs for smears and prints */
const defs = (id: string) => `<defs><clipPath id="sk-sheet"><rect width="${SKETCH.w}" height="${SKETCH.h}"/></clipPath>
  <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="sk-facet" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="${id}-print" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter></defs>`;

/* ---------------- the cup ---------------- */

const cup = (look: Required<SketchLook>): string => {
  const r = rng(4021);
  const id = 'skc';
  const cx = 316, rimY = 330, rx = 158, ry = 46, baseY = 540, sY = 590, srx = 246, sry = 70;
  // construction: the axis, the rim and the saucer's ellipses laid in lightly first
  let s = line([[cx, 220], [cx, 700]], r, {w: 1.4, op: 0.16, passes: 1});
  s += line(arc(cx, rimY, rx, ry, 0, Math.PI * 2, 60), r, {w: 1.4, op: 0.18, passes: 1, wob: 2});
  s += line(arc(cx, sY, srx, sry, 0, Math.PI * 2, 60), r, {w: 1.4, op: 0.16, passes: 1, wob: 2});
  s += line(arc(cx, baseY + 8, 92, 24, 0, Math.PI * 2, 40), r, {w: 1.3, op: 0.14, passes: 1, wob: 2});
  // the body: two curves from the rim's ends to the foot
  const left = bez([cx - rx, rimY], [cx - rx + 4, rimY + 120], [cx - 120, baseY - 10], [cx - 70, baseY + 14]);
  const right = bez([cx + rx, rimY], [cx + rx - 4, rimY + 120], [cx + 120, baseY - 10], [cx + 70, baseY + 14]);
  const foot = arc(cx, baseY + 12, 72, 14, 0, Math.PI, 20);
  // shading first, under the contours: the right side of the cup (the light comes from the left),
  // the inside of the rim on the left, and the cup's shadow on the saucer to the right
  const bodyD = `M${cx - rx} ${rimY} ${left.slice(1).map((p) => `L${f1(p[0])} ${f1(p[1])}`).join(' ')} ${foot.slice().reverse().map((p) => `L${f1(p[0])} ${f1(p[1])}`).join(' ')} ${right.slice().reverse().map((p) => `L${f1(p[0])} ${f1(p[1])}`).join(' ')} ${arc(cx, rimY, rx, ry, 0, Math.PI, 30).map((p) => `L${f1(p[0])} ${f1(p[1])}`).join(' ')}Z`;
  const shadowD = `M${cx + 40} ${baseY + 18} C${cx + 150} ${baseY + 10} ${cx + 230} ${sY - 20} ${cx + 210} ${sY + 22} C${cx + 160} ${sY + 46} ${cx + 30} ${sY + 40} ${cx - 10} ${baseY + 30}Z`;
  const innerD = `M${cx - rx + 10} ${rimY + 2} ${arc(cx, rimY + 4, rx - 12, ry - 10, Math.PI, Math.PI * 2, 30).map((p) => `L${f1(p[0])} ${f1(p[1])}`).join(' ')}Z`;
  s += `<defs><clipPath id="${id}-body"><path d="${bodyD}"/></clipPath><clipPath id="${id}-shadow"><path d="${shadowD}"/></clipPath><clipPath id="${id}-in"><path d="${innerD}"/></clipPath></defs>`;
  s += hatch(`${id}-body`, [cx - rx, rimY - ry, cx + rx, baseY + 30], 62, 9, (x, y) => Math.max(0, (x - cx + 20) / (rx + 20)) * (0.7 + 0.3 * (y - rimY) / (baseY - rimY)), r, {op: 0.5});
  s += hatch(`${id}-body`, [cx - rx, rimY - ry, cx + rx, baseY + 30], -30, 13, (x) => Math.max(0, (x - cx - 70) / (rx - 70)), r, {op: 0.35});
  s += hatch(`${id}-in`, [cx - rx, rimY - ry, cx + rx, rimY + ry], 70, 9, (x) => Math.max(0, (cx - x) / rx) * 0.9 + 0.15, r, {op: 0.42});
  s += hatch(`${id}-shadow`, [cx - 20, baseY, cx + 240, sY + 50], 58, 8, () => 0.85, r, {op: 0.5});
  s += hatch(`${id}-shadow`, [cx - 20, baseY, cx + 240, sY + 50], -24, 11, (x) => Math.max(0, 1 - (x - cx) / 230), r, {op: 0.4});
  // contours, gone over twice: darker where the form turns away (the right side and the foot)
  s += line(left, r, {w: 2.6, op: 0.62});
  s += line(right, r, {w: 3.2, op: 0.82, passes: 3});
  s += line(arc(cx, rimY, rx, ry, 0, Math.PI, 40), r, {w: 2.8, op: 0.78});       // the rim's front edge
  s += line(arc(cx, rimY, rx, ry, Math.PI, Math.PI * 2, 40), r, {w: 2.2, op: 0.5}); // its back edge, lighter
  s += line(arc(cx, rimY + 4, rx - 12, ry - 10, Math.PI * 1.05, Math.PI * 1.95, 30), r, {w: 1.8, op: 0.42, passes: 1}); // the lip's thickness
  s += line(foot, r, {w: 2.6, op: 0.7});
  // the handle: an ear on the right, its inner curve and its shade
  const hOut = bez([cx + rx - 6, rimY + 40], [cx + rx + 92, rimY + 20], [cx + rx + 104, rimY + 150], [cx + rx - 26, rimY + 168]);
  const hIn = bez([cx + rx - 8, rimY + 66], [cx + rx + 56, rimY + 56], [cx + rx + 62, rimY + 128], [cx + rx - 18, rimY + 140]);
  s += line(hOut, r, {w: 3, op: 0.78, passes: 3});
  s += line(hIn, r, {w: 2.4, op: 0.6});
  s += `<defs><clipPath id="${id}-h"><path d="M${hOut.map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L')} L${hIn.slice().reverse().map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L')}Z"/></clipPath></defs>`;
  s += hatch(`${id}-h`, [cx + rx - 30, rimY + 10, cx + rx + 110, rimY + 180], 55, 7, (x) => Math.max(0.2, (x - cx - rx) / 100), r, {op: 0.5});
  // the saucer: its rim gone over, the well the cup stands in, the near edge's thickness
  s += line(arc(cx, sY, srx, sry, 0, Math.PI, 50), r, {w: 2.8, op: 0.74});
  s += line(arc(cx, sY, srx, sry, Math.PI, Math.PI * 2, 50), r, {w: 2.2, op: 0.5});
  s += line(arc(cx, sY + 12, srx - 6, sry - 2, 0.15, Math.PI - 0.15, 40), r, {w: 1.8, op: 0.45, passes: 1});
  s += line(arc(cx, sY - 4, 120, 30, Math.PI * 0.95, Math.PI * 2.05, 30), r, {w: 1.6, op: 0.32, passes: 1});
  // a soft shadow under the saucer on the table, a few strokes
  s += `<defs><clipPath id="${id}-t"><ellipse cx="${cx + 30}" cy="${sY + sry + 12}" rx="${srx - 10}" ry="22"/></clipPath></defs>`;
  s += hatch(`${id}-t`, [cx - srx, sY + sry - 20, cx + srx + 40, sY + sry + 40], 20, 7, (x) => Math.max(0.1, (x - cx + srx) / (2 * srx)), r, {op: 0.35});
  s += signed(470, 770, r);
  if (look.smudges !== 'none') {
    const k = look.smudges === 'heavy' ? 1.6 : 1;
    s += smear(id, 214, 712, 150, 26, -8, 0.06 * k, r);
    s += thumb(id, 588, 120, 1.1, 24, 0.22 * k, r);
  }
  return s;
};

/* ---------------- the ruined chair ---------------- */

/** a kitchen chair in three-quarter view, its corners nudged by `jit` (a shakier hand) */
const chairLines = (ox: number, oy: number, jit: number, r: () => number, o: {op: number; w: number; passes: number}): string => {
  const J = (p: Pt): Pt => [p[0] + ox + (r() - 0.5) * jit, p[1] + oy + (r() - 0.5) * jit];
  const seat = [J([190, 470]), J([450, 450]), J([520, 520]), J([250, 548])];
  const L = (a: Pt, b: Pt, n = 14): Pt[] => Array.from({length: n + 1}, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const bow = (pts: Pt[]) => pts.map(([x, y], i) => [x + Math.sin((i / (pts.length - 1)) * Math.PI) * jit * 0.6 * (r() - 0.3), y] as Pt);
  let s = '';
  for (let i = 0; i < 4; i++) s += line(bow(L(seat[i], seat[(i + 1) % 4])), r, {...o, wob: 1.4 + jit * 0.08});
  // the seat's front edge thickness
  s += line(bow(L(J([250, 548]), J([252, 566]), 4)), r, o) + line(bow(L(J([250, 566]), J([520, 538]))), r, o) + line(bow(L(J([520, 520]), J([520, 538]), 4)), r, o);
  // legs: the two front ones long, the back ones partly hidden
  s += line(bow(L(J([256, 566]), J([262, 780]))), r, o) + line(bow(L(J([514, 540]), J([520, 752]))), r, o);
  s += line(bow(L(J([196, 476]), J([200, 700]))), r, {...o, op: o.op * 0.8}) + line(bow(L(J([450, 456]), J([456, 650]))), r, {...o, op: o.op * 0.7});
  // the back: two posts up from the back corners, a top rail and three slats
  s += line(bow(L(J([192, 472]), J([180, 170]))), r, o) + line(bow(L(J([448, 452]), J([440, 150]))), r, o);
  s += line(bow(L(J([180, 170]), J([440, 150]))), r, o) + line(bow(L(J([182, 210]), J([440, 192]))), r, o);
  for (const t of [0.3, 0.5, 0.7]) s += line(bow(L(J([186 + 254 * t, 206 - 18 * t]), J([188 + 256 * t, 460 - 16 * t]))), r, {...o, op: o.op * 0.85});
  // a stretcher between the front legs
  s += line(bow(L(J([258, 700]), J([518, 676]))), r, {...o, op: o.op * 0.75});
  return s;
};

const chair = (look: Required<SketchLook>): string => {
  const r = rng(7717);
  const id = 'skh';
  let s = '';
  // the first try, rubbed out: still ghosting through, a little bigger and leaning
  s += `<g transform="rotate(-4 330 470)">${chairLines(-26, -18, 20, r, {op: 0.32, w: 3.4, passes: 2})}</g>`;
  s += erased(id, 320, 420, 230, 300, -6, r);
  // the second try, shaky, the back gone over and over
  s += chairLines(0, 0, 14, r, {op: 0.66, w: 2.8, passes: 2});
  s += chairLines(3, -2, 16, r, {op: 0.34, w: 2.2, passes: 1});
  // given up on the back: scribbled out hard, the hand flying across the whole back in wide uneven
  // strokes, now and then doubling back up, then a few slashes across it
  const loops: Pt[] = [];
  for (let y = 172, side = 0; y < 440; side ^= 1) {
    loops.push([side ? 120 + r() * 70 : 470 + r() * 90, y]);
    y += r() < 0.2 ? -14 - r() * 20 : 8 + r() * 16;
  }
  s += line(loops, r, {w: 3, op: 0.55, passes: 1, wob: 6});
  const loops2: Pt[] = [];
  for (let y = 190, side = 1; y < 430; side ^= 1) { loops2.push([side ? 140 + r() * 80 : 440 + r() * 100, y + (r() - 0.5) * 60]); y += 14 + r() * 18; }
  s += line(loops2, r, {w: 2.4, op: 0.4, passes: 1, wob: 6});
  for (let i = 0; i < 3; i++) s += line([[200 + r() * 40, 180 + i * 90 + r() * 30], [450 - r() * 40, 250 + i * 80 + r() * 30]], r, {w: 3.4, op: 0.6, passes: 1, wob: 3});
  // a dent: the pencil pressed through in frustration, a dark jab and a short tear
  s += line([[574, 236], [598, 252], [612, 249]], r, {w: 4.2, op: 0.85, passes: 2, wob: 1});
  s += line([[60, 790], [64, 770], [70, 760]], r, {w: 1.6, op: 0.3, passes: 1});
  if (look.smudges !== 'none') {
    const k = look.smudges === 'heavy' ? 1.7 : 1;
    s += smear(id, 380, 640, 210, 36, -14, 0.07 * k, r);
    s += smear(id, 150, 330, 90, 22, 70, 0.05 * k, r);
    s += thumb(id, 560, 690, 1.2, -30, 0.24 * k, r);
    s += thumb(id, 92, 120, 1.05, 50, 0.18 * k, r);
  }
  return s;
};

/* ---------------- the sparrows ---------------- */

/** one sparrow facing left, perched, at (x, y) scaled by k: `finish` 0 a gesture, 1 worked up.
 *  A plump egg of a body tilted head-up, the round head set into it, a short tail angled down. */
const sparrow = (x: number, y: number, k: number, finish: number, r: () => number, id: string): string => {
  const P = (px: number, py: number): Pt => [x + px * k, y + py * k];
  let s = '';
  const back = bez(P(-44, -62), P(4, -82), P(76, -58), P(104, -14));
  const belly = bez(P(-58, -26), P(-62, 24), P(16, 50), P(100, 0));
  const head = arc(x - 56 * k, y - 58 * k, 30 * k, 28 * k, Math.PI * 0.62, Math.PI * 2.08, 28); // its lower right is inside the body
  const tail = [P(100, -16), P(138, 2), P(146, 14), P(136, 16), P(142, 26), P(96, 6)];
  if (finish > 0.5) {
    // the shaded back and wing first, under the contours (the light from the upper left)
    const bodyD = `M${[...back, ...belly.slice().reverse()].map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L')}Z`;
    s += `<defs><clipPath id="${id}-b"><path d="${bodyD}"/></clipPath></defs>`;
    s += hatch(`${id}-b`, [x - 70 * k, y - 90 * k, x + 110 * k, y + 60 * k], 35, 6 * k, (px, py) => Math.max(0, 0.95 - (py - (y - 84 * k)) / (90 * k)) * Math.min(1, 0.4 + (px - x + 40 * k) / (120 * k)), r, {op: 0.5, w: 1.6});
    s += hatch(`${id}-b`, [x - 70 * k, y - 90 * k, x + 110 * k, y + 60 * k], -20, 9 * k, (px, py) => (py > y + 10 * k ? 0.45 : 0), r, {op: 0.35, w: 1.4});
    // the wing's feathers: rows of short curved strokes, the long flight feathers to the tail
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) {
      const a: Pt = P(-6 + i * 17 + row * 9, -46 + row * 15), b2: Pt = P(12 + i * 17 + row * 9, -30 + row * 15);
      s += line(bez(a, [a[0] + 6 * k, a[1] + 10 * k], [b2[0] - 4 * k, b2[1] - 2 * k], b2, 6), r, {w: 1.6, op: 0.55, passes: 1, wob: 0.6});
    }
    for (let i = 0; i < 3; i++) s += line(bez(P(40 + i * 8, -10 + i * 6), P(70, -6 + i * 6), P(92, 0 + i * 4), P(112, 6 + i * 4), 8), r, {w: 1.5, op: 0.5, passes: 1, wob: 0.6});
    // the dark cap, the pale cheek left blank, the black bib under the beak
    s += `<defs><clipPath id="${id}-hd"><ellipse cx="${f1(x - 56 * k)}" cy="${f1(y - 58 * k)}" rx="${f1(30 * k)}" ry="${f1(28 * k)}"/></clipPath></defs>`;
    s += hatch(`${id}-hd`, [x - 90 * k, y - 90 * k, x - 20 * k, y - 26 * k], 20, 4.5 * k, (px, py) => (py < y - 66 * k ? 0.95 : px > x - 46 * k ? 0.35 : 0), r, {op: 0.6, w: 1.5});
    s += line(bez(P(-80, -40), P(-76, -28), P(-62, -24), P(-52, -30), 8), r, {w: 5 * k, op: 0.55, passes: 2, wob: 0.8});
  }
  s += line(back, r, {w: 2.4 * k, op: 0.72});
  s += line(belly, r, {w: 2.2 * k, op: 0.6});
  s += line(head, r, {w: 2.4 * k, op: 0.72});
  s += line(tail, r, {w: 2.2 * k, op: 0.66});
  // the short thick beak, the eye with its catch-light left blank, the legs gripping the twig
  s += line([P(-84, -62), P(-100, -56), P(-84, -50)], r, {w: 2.4 * k, op: 0.8, wob: 0.6});
  s += `<circle cx="${f1(x - 66 * k)}" cy="${f1(y - 63 * k)}" r="${f1(4.8 * k)}" fill="${GRAPHITE}" opacity=".85"/><circle cx="${f1(x - 67.3 * k)}" cy="${f1(y - 64.3 * k)}" r="${f1(1.5 * k)}" fill="${SKETCH_TINT}"/>`;
  s += line([P(-8, 42), P(-4, 64)], r, {w: 2 * k, op: 0.66, passes: 1}) + line([P(14, 44), P(18, 64)], r, {w: 2 * k, op: 0.66, passes: 1});
  if (finish > 0.2) s += line(bez(P(-80, 66), P(-20, 60), P(60, 70), P(150, 58), 20), r, {w: 3 * k, op: 0.6, passes: 2, wob: 2}); // the twig
  return s;
};

/** a sparrow's head on its own, larger: to get the eye, the beak and the cap right */
const sparrowHead = (x: number, y: number, k: number, r: () => number, id: string): string => {
  const P = (px: number, py: number): Pt => [x + px * k, y + py * k];
  let s = `<defs><clipPath id="${id}-h"><ellipse cx="${x}" cy="${y}" rx="${f1(46 * k)}" ry="${f1(42 * k)}"/></clipPath></defs>`;
  s += hatch(`${id}-h`, [x - 50 * k, y - 46 * k, x + 50 * k, y + 46 * k], 22, 4 * k, (px, py) => (py < y - 12 * k ? 0.95 : px > x + 18 * k ? 0.5 : 0), r, {op: 0.58, w: 1.5});
  s += line(arc(x, y, 46 * k, 42 * k, Math.PI * 0.75, Math.PI * 2.4, 34), r, {w: 2.6, op: 0.74});
  // the neck running off into nothing, the beak, the eye, the bib
  s += line(bez(P(30, 30), P(36, 54), P(30, 74), P(20, 90), 10), r, {w: 2, op: 0.45, passes: 1});
  s += line([P(-42, -6), P(-70, 2), P(-42, 12)], r, {w: 2.8, op: 0.82});
  s += line([P(-42, 3), P(-58, 3)], r, {w: 1.6, op: 0.6, passes: 1});
  s += `<circle cx="${f1(x - 16 * k)}" cy="${f1(y - 6 * k)}" r="${f1(7 * k)}" fill="${GRAPHITE}" opacity=".88"/><circle cx="${f1(x - 18 * k)}" cy="${f1(y - 8 * k)}" r="${f1(2.2 * k)}" fill="${SKETCH_TINT}"/>`;
  s += line(bez(P(-40, 18), P(-30, 34), P(-10, 38), P(4, 30), 10), r, {w: 6 * k, op: 0.5, passes: 2, wob: 1});
  return s;
};

const sparrows = (look: Required<SketchLook>): string => {
  const r = rng(5309);
  const id = 'sks';
  let s = sparrow(330, 300, 1.45, 1, r, `${id}1`);
  // a quick gesture below, just the movement of it
  s += sparrow(170, 620, 0.85, 0.1, r, `${id}2`);
  // a head on its own, worked up, to get the eye and the beak right
  s += sparrowHead(500, 620, 1.2, r, `${id}3`);
  // the notes in the margin: a few lines of small handwriting, an arrow to the big one
  for (let i = 0; i < 4; i++) {
    const p: Pt[] = [];
    const y = 70 + i * 26, len = 140 + r() * 90;
    for (let xx = 44; xx < 44 + len; xx += 7) p.push([xx, y + Math.sin(xx * 0.45 + i) * 4 + (r() - 0.5) * 3]);
    s += line(p, r, {w: 1.6, op: 0.5, passes: 1, wob: 0.6});
  }
  s += line(bez([200, 140], [240, 180], [250, 190], [262, 222], 10), r, {w: 1.8, op: 0.5, passes: 1}) + line([[250, 210], [262, 222], [266, 206]], r, {w: 1.8, op: 0.5, passes: 1});
  s += signed(480, 790, r);
  if (look.smudges !== 'none') {
    const k = look.smudges === 'heavy' ? 1.7 : 1;
    s += smear(id, 380, 470, 170, 22, 6, 0.05 * k, r);
    s += thumb(id, 70, 760, 1.15, -12, 0.2 * k, r);
  }
  return s;
};

/** the sketch on its sheet (without the paper itself: props.ts lays it on desk.ts looseSheet) */
export const sketchSVG = (sid: SketchId, look: SketchLook = {}): string => {
  const L = {...SKETCH_DEFAULTS[sid], ...look};
  const body = sid === 'sketch-cup' ? cup(L) : sid === 'sketch-chair' ? chair(L) : sparrows(L);
  // a faint tooth of the paper catches the graphite: the whole drawing a touch broken up
  return `${defs(sid === 'sketch-cup' ? 'skc' : sid === 'sketch-chair' ? 'skh' : 'sks')}<g clip-path="url(#sk-sheet)">${body}</g>${L.creased ? creases(rng(sid.length * 131 + 7)) : ''}`;
};

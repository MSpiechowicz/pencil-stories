// A baby on the way (pure, no React), ported from the approved mockup (scripts/mockups/template.html,
// section 3e, buildBaby): an ultrasound printout, a pregnancy test, a pair of knitted socks or booties, a
// pacifier, a rattle, a baby bottle, a hospital band, a folded onesie, a knitted hat and a soft toy. Like
// the Christmas objects (xmas.ts) they are desk objects (props.ts, never dealt by a shuffle, only asked
// for by name) drawn here, each in its own coordinates round its middle, built with the light like the
// desk's own pieces.
// - The light comes from the top left by default and follows the mood light: the gradients, the
//   highlights and the edges that face the light and both shadows (a soft cast one and a tight contact
//   one, offset down-right with desk.ts `sv`, in the object's own frame) are all worked out from the
//   light's turn (desk.ts `shadowTurn`), so an object turned any way is lit the same way.
// - No gradient, clipPath, pattern or filter id differs between two objects of the same look lying at the
//   same turn (their ids come from what is drawn, not from a counter), and any two that differ have
//   their own, so an object may lie on the desk twice.
import {shadowTurn, sv} from './desk';

export type YarnColour = 'white' | 'mint' | 'pink' | 'blue' | 'yellow';
export type PacifierColour = 'mint' | 'pink' | 'blue' | 'clear';
export type OnesieColour = 'white' | 'mint' | 'yellow' | 'grey';
export type OnesiePrint = 'none' | 'star' | 'moon' | 'smile' | 'balloon';
/** how the objects look (props.ts PropOptions) */
export type UltrasoundLook = {frames?: '1' | '3'; curl?: boolean};
export type PregnancyTestLook = {lines?: 'one' | 'two'};
export type SocksLook = {kind?: 'socks' | 'booties'; colour?: YarnColour};
export type PacifierLook = {colour?: PacifierColour};
export type RattleLook = {kind?: 'ring' | 'beads' | 'flower'};
export type BottleLook = {milk?: 'full' | 'half' | 'empty'};
export type BandLook = {colour?: 'white' | 'pink' | 'blue'};
export type OnesieLook = {colour?: OnesieColour; print?: OnesiePrint};
export type HatLook = {colour?: YarnColour};
export type ToyLook = {kind?: 'bunny' | 'bear'};

/** the looks the drawings have when an option is not given (the mockup's own) */
export const BABY_LOOKS = {
  ultrasound: {frames: '3', curl: true} as Required<UltrasoundLook>,
  pregnancyTest: {lines: 'two'} as Required<PregnancyTestLook>,
  babySocks: {kind: 'socks', colour: 'mint'} as Required<SocksLook>,
  pacifier: {colour: 'mint'} as Required<PacifierLook>,
  rattle: {kind: 'ring'} as Required<RattleLook>,
  babyBottle: {milk: 'half'} as Required<BottleLook>,
  hospitalBand: {colour: 'pink'} as Required<BandLook>,
  onesie: {colour: 'white', print: 'star'} as Required<OnesieLook>,
  knittedHat: {colour: 'yellow'} as Required<HatLook>,
  softToy: {kind: 'bunny'} as Required<ToyLook>,
};

const f1 = (v: number) => v.toFixed(1);
const f4 = (v: number) => v.toFixed(4);
const rad = (a: number) => (a * Math.PI) / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hexOf = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hexOf(a), B = hexOf(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const poly = (pts: number[][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join(' ');

/** the objects' blurs (in props.ts PROP_DEFS): blur only, the offset is put on in the object's own
 *  frame; the region is fixed so a thin object's shadow is never cut off */
export const BABY_DEFS = [1, 2, 3, 4, 5, 6].map((b) => `
  <filter id="bb-b${b}" filterUnits="userSpaceOnUse" x="-420" y="-420" width="840" height="840"><feGaussianBlur stdDeviation="${f4(b * 0.55)}"/></filter>`).join('');

/** each object's extent in its own drawing [x0, y0, x1, y1], to keep it clear of the book (the union
 *  of its looks: three scan frames, socks and booties, the three rattles, a bunny and a bear; measured from the drawn pixels) */
export const BABY_BOX = {
  ultrasound: [-87, -249, 87, 248], 'pregnancy-test': [-167, -30, 167, 30], 'baby-socks': [-142, -63, 141, 76], pacifier: [-80, -65, 83, 71],
  rattle: [-95, -69, 106, 69], 'baby-bottle': [-153, -51, 175, 51], 'hospital-band': [-126, -30, 126, 25], onesie: [-121, -97, 120, 101],
  'baby-hat': [-66, -83, 69, 80], 'soft-toy': [-61, -123, 63, 103],
} as const;

/* ---------------- drawing helpers ---------------- */

/** how far the object lies turned from the light's frame, degrees: its turn on the desk when the
 *  light is the default one (see xmas.ts `turnOf`) */
const turnOf = () => (-shadowTurn() * 180) / Math.PI;

/** the key of one drawing's ids: from what is drawn (the kind, the turn, the look), so the same look
 *  lying at the same turn twice shares them and no two different ones do */
const keyOf = (kind: string, rot: number, look: unknown) => {
  const s = `${kind}|${rot.toFixed(3)}|${JSON.stringify(look)}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${kind}${h.toString(36)}`;
};

/** a desk-space vector (the offset a shadow or a highlight has, towards where the light is not) in the
 *  frame of a part turned by `rt` degrees on the light's frame */
const toLoc = (rt: number, dx: number, dy: number): [number, number] => {
  const a = rad(-rt);
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
};
/** content offset in the light's frame (not turned with the object), drawn in the object's coordinates */
const dsk = (rt: number, dx: number, dy: number, inner: string) => { const [x, y] = toLoc(rt, dx, dy); return `<g transform="translate(${f1(x)} ${f1(y)})">${inner}</g>`; };
/** how much a direction in the object's own coordinates (turned by `rot` on the light's frame) faces
 *  the light, which comes from the top left */
const LIGHT = [-Math.SQRT1_2, -Math.SQRT1_2];
const facing = (rot: number, x: number, y: number) => { const a = rad(rot), c = Math.cos(a), s = Math.sin(a); return (x * c - y * s) * LIGHT[0] + (x * s + y * c) * LIGHT[1]; };

type Stop = [number, string] | [number, string, number];
/** gradients fixed in the light's frame for an object turned by `rot` (and, inside a part that turns
 *  again by `extra`, turned back by that too); every drawing collects its own defs under its own ids */
const grads = (key: string, rot: number) => {
  const defs: string[] = [];
  const stops = (s: Stop[]) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const next = () => `bb-${key}-g${defs.length}`;
  const g = {
    defs,
    id: (s: string) => `bb-${key}-${s}`,
    lin: (s: Stop[], R = 100, extra = 0) => {
      const id = next();
      defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${-R}" y1="${-R}" x2="${R}" y2="${R}" gradientTransform="rotate(${f1(-rot - extra)})">${stops(s)}</linearGradient>`);
      return `url(#${id})`;
    },
    rad: (cx: number, cy: number, r: number, s: Stop[], extra = 0) => {
      const id = next();
      defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" gradientTransform="rotate(${f1(-rot - extra)})">${stops(s)}</radialGradient>`);
      return `url(#${id})`;
    },
    // a ball at (bx, by) in the frame turned by rt on the light's frame: its bright spot towards the light
    sph: (bx: number, by: number, r: number, s: Stop[], rt = rot) => {
      const [ox, oy] = toLoc(rt, -0.32 * r, -0.36 * r), id = next();
      defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f1(bx + ox)}" cy="${f1(by + oy)}" fx="${f1(bx + ox)}" fy="${f1(by + oy)}" r="${f1(1.45 * r)}">${stops(s)}</radialGradient>`);
      return `url(#${id})`;
    },
    lite: (R: number, extra = 0, k = 0.9) => g.lin([[0, '#fff', k], [0.45, '#fff', 0], [1, '#fff', 0]], R, extra),
    shade: (R: number, extra = 0, k = 0.34) => g.lin([[0, '#000', 0], [0.5, '#000', 0], [1, '#000', k]], R, extra),
    out: () => `<defs>${defs.join('')}</defs>`,
  };
  return g;
};
type Grads = ReturnType<typeof grads>;

/** a rounded rectangle and an ellipse (turned by a degrees about its middle) as path data */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${f1(x + r)} ${f1(y)}H${f1(x + w - r)}Q${f1(x + w)} ${f1(y)} ${f1(x + w)} ${f1(y + r)}V${f1(y + h - r)}Q${f1(x + w)} ${f1(y + h)} ${f1(x + w - r)} ${f1(y + h)}H${f1(x + r)}Q${f1(x)} ${f1(y + h)} ${f1(x)} ${f1(y + h - r)}V${f1(y + r)}Q${f1(x)} ${f1(y)} ${f1(x + r)} ${f1(y)}Z`;
const ellD = (cx: number, cy: number, rx: number, ry: number, a = 0) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), k = 0.5523, P = (x: number, y: number) => `${f1(cx + x * c - y * s)} ${f1(cy + x * s + y * c)}`;
  return `M${P(rx, 0)}C${P(rx, ry * k)} ${P(rx * k, ry)} ${P(0, ry)}C${P(-rx * k, ry)} ${P(-rx, ry * k)} ${P(-rx, 0)}C${P(-rx, -ry * k)} ${P(-rx * k, -ry)} ${P(0, -ry)}C${P(rx * k, -ry)} ${P(rx, -ry * k)} ${P(rx, 0)}Z`;
};
const clipOf = (id: string, d: string) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;

/** a filled shape: its colour, the shade from the bottom right, the light from the top left, a thin outline
 *  and the highlight on the edge that faces the light */
const solid = (d: string, fill: string, sh: string, li: string, edge: string, lit = 0.5, w = 1.7) =>
  `<path d="${d}" fill="${fill}" fill-rule="evenodd"/><path d="${d}" fill="${sh}" fill-rule="evenodd"/><path d="${d}" fill="${li}" fill-rule="evenodd" opacity="${lit}"/>` +
  `<path d="${d}" fill="none" stroke="${edge}" stroke-opacity=".55" stroke-width="1.1" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${li}" stroke-width="${w}" stroke-linejoin="round"/>`;

/** a stitched fabric: rows of small Vs (tile w x h); `turn` turns the stitches */
const knit = (g: Grads, name: string, dark: string, w = 7, h = 8, turn = 0, op = 0.38) => {
  const id = g.id('k' + name);
  g.defs.push(`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><path d="M${f1(w * 0.1)} ${f1(h * 0.08)}L${f1(w * 0.5)} ${f1(h * 0.82)}L${f1(w * 0.9)} ${f1(h * 0.08)}" fill="none" stroke="${dark}" stroke-opacity="${op}" stroke-width="${f1(w * 0.2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${f1(w * 0.1 - 0.6)} ${f1(h * 0.08 - 0.7)}L${f1(w * 0.5 - 0.6)} ${f1(h * 0.82 - 0.7)}L${f1(w * 0.9 - 0.6)} ${f1(h * 0.08 - 0.7)}" fill="none" stroke="#fff" stroke-opacity="${f1(op * 1.2)}" stroke-width="${f1(w * 0.14)}" stroke-linecap="round" stroke-linejoin="round"/></pattern>`);
  return `url(#${id})`;
};
/** ribbing: vertical stripes */
const ribs = (g: Grads, name: string, dark: string, w = 6, turn = 0) => {
  const id = g.id('r' + name);
  g.defs.push(`<pattern id="${id}" width="${w}" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><rect width="${w / 2}" height="8" fill="${dark}" fill-opacity=".3"/><rect x="${w / 2}" width="${w / 2}" height="8" fill="#fff" fill-opacity=".28"/></pattern>`);
  return `url(#${id})`;
};
/** soft volume for a stuffed or knitted shape: dark just inside the edges that face away from the light, light just inside the ones that face it */
const puff = (cid: string, d: string, rt: number, k = 1) => {
  const [sx, sy] = toLoc(rt, -3 * k, -3 * k), [lx, ly] = toLoc(rt, 3 * k, 3 * k);
  return `<g clip-path="url(#${cid})"><path d="${d}" fill="none" stroke="#000" stroke-opacity=".26" stroke-width="${f1(10 * k)}" filter="url(#bb-b3)" transform="translate(${f1(sx)} ${f1(sy)})"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="${f1(8 * k)}" filter="url(#bb-b3)" transform="translate(${f1(lx)} ${f1(ly)})"/></g>`;
};

/** yarn colours: [light, middle, dark] */
const YARN: Record<YarnColour, [string, string, string]> = {
  white: ['#fffdf9', '#f1ece2', '#c8bfad'],
  mint: ['#e0f5eb', '#b7e4d0', '#78b69b'],
  pink: ['#fde8ec', '#f7c1cf', '#d68a9f'],
  blue: ['#e3effb', '#b8d3ef', '#7ba3d0'],
  yellow: ['#fff6cf', '#f9e395', '#d3b653'],
};

/** one object's drawing: the picture, its outline (for the shadows), and its two shadows [dx, dy,
 *  blur, opacity] (a soft cast one and a tight contact one) */
type Shadow = [number, number, number, number];
type Drawn = {art: string; sil: string; cast: Shadow; contact: Shadow};
/** the object with its shadows under it: each a copy of the outline, offset the light's way in the
 *  object's own frame (so it follows a mood light), blurred */
const laid = (d: Drawn): string => {
  const sh = ([dx, dy, b, op]: Shadow) => { const [x, y] = sv(dx, dy); return `<g transform="translate(${f4(x)} ${f4(y)})" filter="url(#bb-b${b})" opacity="${op}" fill="#1a1008">${d.sil}</g>`; };
  return sh(d.cast) + sh(d.contact) + `<g>${d.art}</g>`;
};

/* ---------------- the ultrasound printout: a strip of thermal paper with one or three scan frames ---------------- */

const ultrasoundOf = (rot: number, key: string, o: Required<UltrasoundLook>): Drawn => {
  const g = grads(key, rot), n = o.frames === '3' ? 3 : 1, W = 170, FH = 120, PITCH = 158, H = 12 + (n - 1) * PITCH + FH + 46;
  const R = Math.hypot(W, H) / 2, sh = g.shade(R), li = g.lite(R), top = -H / 2, paper = '#f3f1e9';
  const sheet = rr(-W / 2, top, W, H, 3);
  const bar = (x: number, y: number, w: number, h: number, c: string, op = 1) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${h}" rx="${h / 2}" fill="${c}" opacity="${op}"/>`;

  // one scan frame: black print, a fan of speckled grey, the baby inside it, small white marks round it
  const frame = (i: number) => {
    const y0 = top + 12 + i * PITCH, x0 = -73, FW = 146, r = hash(i * 7 + 3), cid = g.id('f') + i, nid = g.id('n') + i, fid = g.id('fan') + i;
    const apex = y0 + 20, RR = 94, ex = RR * Math.sin(rad(42)), ey = apex + RR * Math.cos(rad(42));
    const fan = `M0 ${f1(apex)}L${f1(-ex)} ${f1(ey)}A${RR} ${RR} 0 0 0 ${f1(ex)} ${f1(ey)}Z`;
    g.defs.push(clipOf(cid, fan));
    g.defs.push(`<filter id="${nid}" filterUnits="userSpaceOnUse" x="-80" y="${f1(y0)}" width="160" height="124" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".055 .09" numOctaves="3" seed="${4 + i * 5}" result="a"/><feColorMatrix in="a" type="matrix" values="0 0 0 0 .02  0 0 0 0 .02  0 0 0 0 .02  0 0 0 2.6 -1.0" result="dark"/>
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${9 + i * 3}" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 .93  0 0 0 0 .93  0 0 0 0 .93  0 0 0 2.4 -1.0" result="spk"/>
        <feMerge><feMergeNode in="dark"/><feMergeNode in="spk"/></feMerge></filter>`);
    g.defs.push(`<radialGradient id="${fid}" gradientUnits="userSpaceOnUse" cx="0" cy="${f1(apex)}" r="${RR}"><stop offset="0" stop-color="#b4b4b4" stop-opacity=".8"/><stop offset=".3" stop-color="#7c7c7c" stop-opacity=".55"/><stop offset=".75" stop-color="#4a4a4a" stop-opacity=".4"/><stop offset="1" stop-color="#2a2a2a" stop-opacity=".5"/></radialGradient>`);
    const hx = -12 + (r - 0.5) * 18, hy = y0 + 60 + (hash(i + 11) - 0.5) * 8, ha = -30 + 44 * r;
    const spine = `M${f1(hx + 19)} ${f1(hy + 9)}C${f1(hx + 36)} ${f1(hy + 19)} ${f1(hx + 50)} ${f1(hy + 12)} ${f1(hx + 56)} ${f1(hy + 30)}`;
    const limb = `M${f1(hx + 40)} ${f1(hy + 19)}C${f1(hx + 46)} ${f1(hy + 30)} ${f1(hx + 34)} ${f1(hy + 40)} ${f1(hx + 28)} ${f1(hy + 36)}`;
    let s = `<rect x="${x0}" y="${f1(y0)}" width="${FW}" height="${FH}" rx="3" fill="#0a0b0c"/>`;
    s += bar(x0 + 8, y0 + 7, 34, 3, '#e9e9e9', 0.9) + bar(x0 + 8, y0 + 13, 22, 2.4, '#e9e9e9', 0.8) + bar(x0 + FW - 34, y0 + 7, 26, 3, '#e9e9e9', 0.9) + bar(x0 + FW - 24, y0 + 13, 16, 2.4, '#e9e9e9', 0.8);
    s += `<path d="${fan}" fill="#101112"/><path d="${fan}" fill="url(#${fid})"/>`;
    s += `<g clip-path="url(#${cid})">
          <path d="${ellD(hx, hy, 21, 17.5, ha)}" fill="#060606" opacity=".55"/>
          <path d="${ellD(hx, hy, 21, 17.5, ha)}" fill="none" stroke="#e4e4e4" stroke-opacity=".8" stroke-width="3.6" filter="url(#bb-b1)"/>
          <path d="M${f1(hx - 9)} ${f1(hy - 1)}L${f1(hx + 9)} ${f1(hy + 1)}" stroke="#cfcfcf" stroke-opacity=".6" stroke-width="1.6" filter="url(#bb-b1)"/>
          <path d="${spine}" fill="none" stroke="#d6d6d6" stroke-opacity=".7" stroke-width="6" stroke-linecap="round" filter="url(#bb-b2)"/>
          <path d="${spine}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="1.8 2.6" stroke-linecap="round"/>
          <path d="${limb}" fill="none" stroke="#cfcfcf" stroke-opacity=".6" stroke-width="4.4" stroke-linecap="round" filter="url(#bb-b1)"/>
          <rect x="-80" y="${f1(y0)}" width="160" height="124" fill="#fff" filter="url(#${nid})"/></g>`;
    s += `<path d="${fan}" fill="none" stroke="#9c9c9c" stroke-opacity=".55" stroke-width=".8"/>`;

    // depth ticks down the right, a grey scale at the bottom left, and a measuring line with its two crosses
    for (let k = 0; k < 11; k++) s += `<path d="M${x0 + FW - 11} ${f1(y0 + 30 + k * 8)}h${k % 5 ? 3 : 6}" stroke="#d8d8d8" stroke-width="1"/>`;
    for (let k = 0; k < 5; k++) s += `<rect x="${x0 + 8 + k * 6}" y="${f1(y0 + FH - 14)}" width="6" height="6" fill="#${['2a', '5a', '8a', 'b8', 'ee'][k].repeat(3)}"/>`;
    const m0 = [hx - 26, hy + 24], m1 = [hx + 22, hy - 22];
    s += `<path d="M${f1(m0[0])} ${f1(m0[1])}L${f1(m1[0])} ${f1(m1[1])}" stroke="#fff" stroke-opacity=".85" stroke-width="1" stroke-dasharray="2 2.2"/>` +
      [m0, m1].map(([x, y]) => `<path d="M${f1(x - 3)} ${f1(y)}h6M${f1(x)} ${f1(y - 3)}v6" stroke="#fff" stroke-width="1.1"/>`).join('');

    // the paper under the frame: small dark bars where a date and a name would be
    s += bar(x0, y0 + FH + 9, 44, 4, '#8f8c82', 0.8) + bar(x0 + 52, y0 + FH + 9, 24, 4, '#8f8c82', 0.8) + bar(x0 + FW - 34, y0 + FH + 9, 34, 4, '#8f8c82', 0.8) + bar(x0, y0 + FH + 18, 30, 3, '#a9a69c', 0.7);
    s += `<rect x="${x0}" y="${f1(y0)}" width="${FW}" height="${FH}" rx="3" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1"/>`;
    // a faint sheen on the print
    s += `<rect x="${x0}" y="${f1(y0)}" width="${FW}" height="${FH}" rx="3" fill="${g.lite(R)}" opacity=".16"/>`;
    return s;
  };
  let frames = '';
  for (let i = 0; i < n; i++) frames += frame(i);

  // a tear line between frames
  let tears = '';
  for (let i = 0; i < n - 1; i++) { const y = top + 12 + i * PITCH + FH + 29; tears += `<path d="M${-W / 2 + 5} ${f1(y)}H${W / 2 - 5}" stroke="#a9a69a" stroke-opacity=".7" stroke-width="1" stroke-dasharray="3 3"/>`; }

  // the curl: the bottom edge rolls up towards the viewer, bright where it turns to the light, dark where it turns away
  let curl = '';
  if (o.curl) {
    // the paper's own end bending up: its colour all the way, darker towards the fold, lighter on the rim where that turns to the light
    const fc = facing(rot, 0, -1), CH = 22, cy0 = top + H - CH, gid = g.id('cu'), kid = g.id('ck'), fold = mix(paper, '#8d8a80', 0.15);
    const rim = fc >= 0 ? mix(paper, '#ffffff', Math.min(1, fc * 1.2)) : mix(paper, '#8d8a80', Math.min(0.3, -fc * 0.3));
    g.defs.push(clipOf(kid, sheet));
    g.defs.push(`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(cy0)}" x2="0" y2="${f1(top + H)}"><stop offset="0" stop-color="${paper}"/><stop offset=".3" stop-color="${mix(paper, fold, 0.5)}"/><stop offset=".6" stop-color="${fold}"/><stop offset=".85" stop-color="${mix(fold, rim, 0.6)}"/><stop offset="1" stop-color="${rim}"/></linearGradient>`);
    curl = `<g clip-path="url(#${kid})"><rect x="${-W / 2}" y="${f1(cy0)}" width="${W}" height="${CH}" fill="url(#${gid})"/></g>`;
  }
  const art = `${g.out()}<path d="${sheet}" fill="${paper}"/>${tears}${frames}${curl}
      <path d="${sheet}" fill="${sh}"/><path d="${sheet}" fill="${li}" opacity=".5"/>
      <path d="${sheet}" fill="none" stroke="#a9a598" stroke-opacity=".7" stroke-width="1.1"/><path d="${sheet}" fill="none" stroke="${li}" stroke-width="1.8"/>`;
  return {art, sil: `<path d="${sheet}"/>`, cast: [3.5, 5, 4, 0.3], contact: [1.1, 1.6, 2, 0.42]};
};

/* ---------------- the pregnancy test: a white plastic stick with a cap, a sample well and a result window ---------------- */

const testOf = (rot: number, key: string, o: Required<PregnancyTestLook>): Drawn => {
  const g = grads(key, rot), R = 190, sh = g.shade(R), li = g.lite(R);
  const body = 'M-155 -28H139Q165 -28 165 0Q165 28 139 28H-155Q-165 28 -165 18V-18Q-165 -28 -155 -28Z';
  const bid = g.id('b'), wid = g.id('w'), sid = g.id('s');
  const WX = 10, WY = -13, WW = 70, WH = 26, win = rr(WX, WY, WW, WH, 5), well = ellD(-38, 0, 16, 12.5);
  g.defs.push(clipOf(bid, body), clipOf(wid, win), clipOf(sid, well));
  const big = 'M-200 -60H200V60H-200Z';

  // the dye lines: across the stick, parallel, the same length and centred in the window's height, evenly either side of its middle
  const CX = WX + WW / 2, XT = CX - 11, XC = CX + 11; // the test line nearer the cap and the sample well, the control line beyond it
  const dye = (x: number, op: number) => `<g fill="#dc5a78"><rect x="${f1(x - 2.6)}" y="-8.6" width="5.2" height="17.2" rx="2.6" opacity="${f1(op * 0.3)}" filter="url(#bb-b1)"/><rect x="${f1(x - 1.6)}" y="-8" width="3.2" height="16" rx="1.6" opacity="${op}" filter="url(#bb-b1)"/></g>`;
  const lines = dye(XC, 0.92) + (o.lines === 'two' ? dye(XT, 0.8) : '');

  // a recess: soft shade just inside its top and left edges, a faint light inside its bottom and right edges
  const [wx, wy] = toLoc(rot, 2.4, 2.8), [rx, ry] = toLoc(rot, -1.3, -1.3);
  const recess = (clip: string, d: string, hole: string, floor: string) => `<path d="${d}" fill="${floor}"/><g clip-path="url(#${clip})"><path d="${big}${hole}" fill="#000" fill-rule="evenodd" opacity=".26" filter="url(#bb-b2)"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" filter="url(#bb-b1)" transform="translate(${f1(rx)} ${f1(ry)})"/></g><path d="${d}" fill="none" stroke="#8d897e" stroke-opacity=".28" stroke-width=".8"/>`;
  const winArt = recess(wid, win, rr(WX + wx, WY + wy, WW, WH, 5), '#efedea');
  const wellArt = recess(sid, well, ellD(-38 + wx, wy, 16, 12.5), '#ece8e0');

  // a groove: dark where it cuts in, the light on the wall that faces the light
  let grooves = '';
  for (let k = 0; k < 6; k++) { const x = 118 + k * 7; grooves += `<path d="M${x} -12V12" stroke="#8a857a" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round"/>` + dsk(rot, 1.1, 1.1, `<path d="M${x} -12V12" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`); }
  const capShade = g.lin([[0, '#fff', 0.35], [0.5, '#fff', 0], [1, '#a2506a', 0.26]], 70);

  // the sheen: soft light just inside the edges that face the light, following the rounded ends (cap and body alike), and a little shade opposite
  const [ix, iy] = toLoc(rot, 3.4, 3.4), [ox, oy] = toLoc(rot, -3.4, -3.4);
  const sheen = `<g clip-path="url(#${bid})"><path d="${body}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="7" filter="url(#bb-b3)" transform="translate(${f1(ix)} ${f1(iy)})"/><path d="${body}" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="7" filter="url(#bb-b3)" transform="translate(${f1(ox)} ${f1(oy)})"/></g>`;
  const art = `${g.out()}
      <path d="${body}" fill="#fbfaf7"/>
      <g clip-path="url(#${bid})"><rect x="96" y="-30" width="8" height="60" fill="#cfe2f4" opacity=".9"/>
        <rect x="-170" y="-32" width="72" height="64" fill="#f6cbd8"/><rect x="-170" y="-32" width="72" height="64" fill="${capShade}"/>
        <path d="M-98 -30V30" stroke="#b27889" stroke-opacity=".5" stroke-width="1.2"/></g>
      <g stroke="#b27889" stroke-opacity=".28" stroke-width="1.3" stroke-linecap="round">${[-150, -138, -126, -114].map((x) => `<path d="M${x} -20V20"/>`).join('')}</g>
      ${grooves}
      ${[XT, XC].map((x) => `<path d="M${f1(x)} -22V-18" stroke="#8a857a" stroke-opacity=".65" stroke-width="1.6" stroke-linecap="round"/>`).join('')}
      ${winArt}<g clip-path="url(#${wid})">${lines}</g>
      ${wellArt}<path d="${ellD(-38, 0, 9, 7)}" fill="#d9d3c6" opacity=".6"/>
      <path d="${body}" fill="${sh}"/><path d="${body}" fill="${li}" opacity=".35"/>${sheen}
      <path d="${body}" fill="none" stroke="#b9b4a8" stroke-opacity=".8" stroke-width="1.1"/>`;
  return {art, sil: `<path d="${body}"/>`, cast: [4.5, 6.5, 4, 0.32], contact: [1.3, 1.9, 2, 0.46]};
};

/* ---------------- a ring seen from above as a tube (a torus), shaded all the way round: bright where it faces the light ---------------- */

const torus = (rt: number, cx: number, cy: number, R0: number, a: number, [lo, mid, hi]: [string, string, string], N = 56, M = 6) => {
  const P = (r: number, t: number) => `${f1(cx + r * Math.cos(t))} ${f1(cy + r * Math.sin(t))}`;
  let s = '';
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * 2 * Math.PI, t1 = ((i + 1.2) / N) * 2 * Math.PI, fw = facing(rt, Math.cos((t0 + t1) / 2), Math.sin((t0 + t1) / 2));
    for (let j = 0; j < M; j++) {
      const p0 = (j / M) * Math.PI, p1 = ((j + 1) / M) * Math.PI, pm = (p0 + p1) / 2, r0 = R0 + a * Math.cos(p0), r1 = R0 + a * Math.cos(p1);
      const I = Math.cos(pm) * fw * 0.72 + Math.sin(pm) * 0.69, t = clamp((I + 0.1) / 1.05, 0, 1);
      const c = t < 0.55 ? mix(lo, mid, t / 0.55) : mix(mid, hi, (t - 0.55) / 0.45);
      s += `<path d="M${P(r0, t0)}L${P(r0, t1)}L${P(r1, t1)}L${P(r1, t0)}Z" fill="${c}" stroke="${c}" stroke-width=".5"/>`;
    }
  }
  return s;
};

/* ---------------- baby socks and booties, knitted: a pair lying a little apart ---------------- */

// a sock lying flat on its side, its toe to the right (its middle at the origin): a soft ribbed cuff, a curved heel pocket, a round toe, wrinkles at the ankle
const SOCK = 'M-60 -52C-44 -55 -24 -50 -6 -53L-3 -30C-4 -16 -2 -6 4 2C12 12 30 8 44 12C62 17 72 28 70 38C68 50 52 54 38 54C16 55 -10 53 -34 54C-54 56 -72 46 -70 28C-69 14 -62 6 -61 -8C-60 -22 -63 -36 -60 -52Z';
/** flip a path's x about the origin (every command here is absolute, in x y pairs), so a mirrored object is drawn, not mirrored by a transform, and its light stays right */
const flipD = (d: string, sx: number) => (sx > 0 ? d : d.replace(/([MLCQ])([^MLCQZ]*)/g, (_m, c: string, rest: string) => c + rest.trim().split(/[\s,]+/).map(Number).map((v, i) => (i % 2 ? v : -v)).join(' ')));
/** the soft wool edge: a blurred halo of the yarn colour round the outline */
const fuzz = (d: string, c: string) => `<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".7" stroke-width="3.4" stroke-linejoin="round" filter="url(#bb-b1)"/>`;

const sockArt = (g: Grads, rt: number, ex: number, c: [string, string, string], k: number) => {
  const [lt, mid, dk] = c, sh = g.shade(100, ex), li = g.lite(100, ex), cid = g.id('sk') + k, trim = mix(mid, dk, 0.3);
  g.defs.push(clipOf(cid, SOCK));
  const legPat = knit(g, 'l' + k, dk, 6, 7, 0, 0.3), footPat = knit(g, 'f' + k, dk, 6, 7, -90, 0.3), ribPat = ribs(g, 'c' + k, dk, 5);
  const cuffEnd = 'M-72 -56H0V-31Q-34 -27 -72 -31Z';
  const wrinkle = (d: string, a: number) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity="${a}" stroke-width="5" stroke-linecap="round" filter="url(#bb-b2)"/>${dsk(rt, 1.6, 2, `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${a * 3}" stroke-width="3" stroke-linecap="round" filter="url(#bb-b2)"/>`)}`;
  return `${fuzz(SOCK, mid)}<path d="${SOCK}" fill="${mid}"/><g clip-path="url(#${cid})">
        <path d="${ellD(-56, 38, 21, 22)}" fill="${trim}"/><path d="${ellD(60, 36, 17, 21)}" fill="${trim}"/>
        <rect x="-72" y="-56" width="70" height="66" fill="${legPat}"/><rect x="-72" y="6" width="150" height="54" fill="${footPat}"/>
        <path d="${cuffEnd}" fill="${mid}"/><path d="${cuffEnd}" fill="${ribPat}"/>
        <path d="M-72 -43Q-34 -40 0 -43" fill="none" stroke="${lt}" stroke-opacity=".9" stroke-width="3"/><path d="M-72 -31Q-34 -27 0 -31" fill="none" stroke="${dk}" stroke-opacity=".4" stroke-width="1.4"/>
        ${wrinkle('M-58 -14Q-40 -9 -18 -16', 0.09)}${wrinkle('M-56 -2Q-36 4 -8 -4', 0.08)}${wrinkle('M-26 8Q-6 14 18 8', 0.06)}
        <path d="M40 4C54 10 62 20 62 36" fill="none" stroke="${dk}" stroke-opacity=".28" stroke-width="1.2"/>
        <path d="M-60 24Q-50 14 -30 18" fill="none" stroke="${dk}" stroke-opacity=".3" stroke-width="1.2"/></g>
      ${puff(cid, SOCK, rt, 1.2)}<path d="${SOCK}" fill="${sh}"/><path d="${SOCK}" fill="${li}" opacity=".4"/>
      <path d="${SOCK}" fill="none" stroke="${dk}" stroke-opacity=".4" stroke-width="1" stroke-linejoin="round"/><path d="${SOCK}" fill="none" stroke="${li}" stroke-width="1.5" stroke-linejoin="round"/>`;
};

// a bootie lying on its side, toe to the right: round toe, a darker flatter sole band, the instep rising to the ankle, a tall folded cuff with vertical ribs and its
// opening seen edge-on, a ribbon bow at the ankle; `sx` is -1 for the one facing the other way (its coordinates flipped, so the light still comes from the top left)
const BOOT = 'M-44 44Q-4 47 26 44C42 44 54 34 52 24C50 14 38 12 26 14C14 16 8 12 6 4L8 -42C0 -46 -24 -46 -48 -42L-50 10C-54 24 -54 38 -44 44Z';
const bootArt = (g: Grads, rt: number, ex: number, c: [string, string, string], white: boolean, k: number, sx: number) => {
  const [, mid, dk] = c, sh = g.shade(90, ex), li = g.lite(90, ex), cid = g.id('bt') + k, F = (d: string) => flipD(d, sx), E = (cx: number, cy: number, rx: number, ry: number, a = 0) => ellD(sx * cx, cy, rx, ry, sx * a);
  const body = F(BOOT);
  g.defs.push(clipOf(cid, body));
  const pat = knit(g, 'b' + k, dk, 6, 7, -sx * 90, 0.3), rib = ribs(g, 'z' + k, dk, 5), solePat = ribs(g, 's' + k, dk, 3, 90);
  const cuffD = F('M-56 -50L10 -50L10 -18Q-20 -13 -56 -18Z'), soleD = F('M-60 38L60 38L60 60L-60 60Z');
  const RB = white ? '#cfe3f4' : '#fffdf9', RBD = white ? '#8fb2d4' : '#cfc6b6';
  const inside = g.lin([[0, mix(dk, '#000000', 0.6)], [1, mix(dk, '#000000', 0.25)]], 20, ex);
  const bow = `${dsk(rt, 1.6, 2.2, `<g fill="#000" opacity=".28" filter="url(#bb-b1)"><path d="${E(13, -3, 8, 4.5, -22)}"/><path d="${E(13, 5, 8, 4.5, 22)}"/></g>`)}
      <path d="${F('M6 1L16 13L11 14Z')}" fill="${RB}" stroke="${RBD}" stroke-opacity=".5" stroke-width=".7"/><path d="${F('M6 1L18 9L15 14Z')}" fill="${RB}" stroke="${RBD}" stroke-opacity=".5" stroke-width=".7"/>
      <path d="${E(13, -3, 8, 4.5, -22)}" fill="${RB}"/><path d="${E(13, 5, 8, 4.5, 22)}" fill="${RB}"/><path d="${E(13, -3, 8, 4.5, -22)}" fill="${sh}"/><path d="${E(13, 5, 8, 4.5, 22)}" fill="${sh}"/>
      <path d="${E(13, -3, 8, 4.5, -22)}" fill="none" stroke="${RBD}" stroke-opacity=".6" stroke-width=".8"/><path d="${E(13, 5, 8, 4.5, 22)}" fill="none" stroke="${RBD}" stroke-opacity=".6" stroke-width=".8"/>
      <circle cx="${sx * 6}" cy="1" r="3.2" fill="${RB}" stroke="${RBD}" stroke-opacity=".7" stroke-width=".8"/>`;
  return `${fuzz(body, mid)}<path d="${body}" fill="${mid}"/><g clip-path="url(#${cid})">
        <rect x="-70" y="-60" width="140" height="120" fill="${pat}"/>
        <path d="${soleD}" fill="${mix(mid, dk, 0.28)}"/><path d="${soleD}" fill="${solePat}"/>
        <path d="${F('M34 12Q40 28 36 44')}" fill="none" stroke="${dk}" stroke-opacity=".3" stroke-width="1.2"/>
        ${dsk(rt, 1.4, 3.2, `<path d="${F('M-56 -18Q-20 -13 10 -18')}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="5" filter="url(#bb-b2)"/>`)}
        <path d="${cuffD}" fill="${mid}"/><path d="${cuffD}" fill="${rib}"/>
        <path d="${F('M-56 -18Q-20 -13 10 -18')}" fill="none" stroke="${dk}" stroke-opacity=".45" stroke-width="1.2"/>
        <path d="${F('M-56 0Q-20 5 10 0')}" fill="none" stroke="${RB}" stroke-width="5.5"/>
        <path d="${E(-20, -44, 31, 5, -2)}" fill="${inside}"/><path d="${E(-20, -44, 31, 5, -2)}" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width="1"/>
      </g>
      ${bow}
      ${puff(cid, body, rt, 1.1)}<path d="${body}" fill="${sh}" opacity=".7"/><path d="${body}" fill="${li}" opacity=".4"/>
      <path d="${body}" fill="none" stroke="${dk}" stroke-opacity=".4" stroke-width="1" stroke-linejoin="round"/><path d="${body}" fill="none" stroke="${li}" stroke-width="1.5" stroke-linejoin="round"/>`;
};

const socksOf = (rot: number, key: string, o: Required<SocksLook>): Drawn => {
  const g = grads(key, rot), c = YARN[o.colour], booties = o.kind === 'booties';
  // the pair lies a little apart; the booties face each other, one flipped, each turned a little differently
  const place = booties ? [[-48, 8, -7, 1], [48, -6, 9, -1]] : [[-72, -8, -6, 1], [72, 12, 8, 1]];
  let art = '', sil = '';
  place.forEach(([x, y, a, sx], i) => {
    const tf = `translate(${x} ${y}) rotate(${a})`, d = booties ? flipD(BOOT, sx) : SOCK;
    art += `<g transform="${tf}">${dsk(rot + a, 2.4, 3.2, `<path d="${d}" fill="#000" opacity=".26" filter="url(#bb-b2)"/>`)}${booties ? bootArt(g, rot + a, a, c, o.colour === 'white', i, sx) : sockArt(g, rot + a, a, c, i)}</g>`;
    sil += `<g transform="${tf}"><path d="${d}"/></g>`;
  });
  return {art: g.out() + art, sil, cast: [booties ? 4.5 : 4, booties ? 6.5 : 5.5, 4, 0.3], contact: [1.4, 2, 2, 0.46]};
};

/* ---------------- the pacifier: a butterfly shield with vent holes, a teat standing up, the ring lying flat beneath ---------------- */

const PAC = {mint: ['#c8ecde', '#9ed7c1', '#5fa890'], pink: ['#fbd5df', '#f4adc0', '#c97d93'], blue: ['#cfe3f6', '#a2c6ea', '#6a96c4']} as const;
const pacifierOf = (rot: number, key: string, o: Required<PacifierLook>): Drawn => {
  const g = grads(key, rot), clear = o.colour === 'clear', [lt, mid, dk] = o.colour === 'clear' ? ['#ffffff', '#e9f2f6', '#9fb4be'] : PAC[o.colour], S0 = -24;

  // one quarter of the outline, from the top of the waist out to the widest point of the wing, mirrored both ways so both wings and both edges are exactly alike
  const Q = [[12, -28, 22, -36, 40, -39], [62, -42, 78, -26, 78, 0]], QS = [0, -28];
  const T = (sx: number, sy: number, x: number, y: number) => `${f1(sx * x)} ${f1(sy * y)}`;
  const fwd = (sx: number, sy: number) => Q.map(([a, b, c, d, e, f]) => `C${T(sx, sy, a, b)} ${T(sx, sy, c, d)} ${T(sx, sy, e, f)}`).join('');
  const back = (sx: number, sy: number) => Q.map((q, i): [number[], number[]] => [q, i ? Q[i - 1] : [0, 0, 0, 0, QS[0], QS[1]]]).reverse().map(([q, p]) => `C${T(sx, sy, q[2], q[3])} ${T(sx, sy, q[0], q[1])} ${T(sx, sy, p[4], p[5])}`).join('');
  const outline = `M0 -28${fwd(1, 1)}${back(1, -1)}${fwd(-1, -1)}${back(-1, 1)}Z`;
  const HX = 47, holes = [-HX, HX].map((x) => ellD(x, 0, 13, 10));
  const shield = outline + holes.join('');
  const sh = g.shade(100), li = g.lite(100), tl = '#fffaf1', tm = '#f6ebd8', td = '#d3bd9c';

  // the ring: a tube in the shield's colour (or just glass-like edges when clear)
  const RY = 56;
  const ringArt = clear
    ? `<circle cx="0" cy="${RY}" r="26" fill="none" stroke="#eef5f8" stroke-opacity=".34" stroke-width="15"/><circle cx="0" cy="${RY}" r="33.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><circle cx="0" cy="${RY}" r="18.5" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1"/><circle cx="0" cy="${RY}" r="33" fill="none" stroke="${li}" stroke-width="2"/>`
    : torus(rot, 0, RY, 26, 8, [dk, mid, lt]);
  const teat = g.sph(0, 0, 15, [[0, tl], [0.45, tm], [1, td]]);
  const collar = g.sph(0, 0, 24, [[0, mix(lt, '#ffffff', 0.2)], [0.5, mid], [1, dk]]);
  const op = clear ? 0.28 : 1;
  const shieldArt = clear
    ? `<path d="${shield}" fill="#fff" fill-opacity=".3" fill-rule="evenodd"/><path d="${shield}" fill="${sh}" fill-rule="evenodd" opacity=".3"/><path d="${shield}" fill="${li}" fill-rule="evenodd" opacity=".35"/><path d="${shield}" fill="none" stroke="#dfeaef" stroke-opacity=".8" stroke-width="1.4" stroke-linejoin="round"/><path d="${shield}" fill="none" stroke="${li}" stroke-width="2.2" stroke-linejoin="round"/>
         <path d="${ellD(-HX, 0, 18, 14)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><path d="${ellD(HX, 0, 18, 14)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/>`
    : `${solid(shield, mid, sh, li, dk, 0.5, 2)}<path d="${ellD(-HX, 0, 18, 14)}" fill="none" stroke="${dk}" stroke-opacity=".35" stroke-width="1.2"/><path d="${ellD(HX, 0, 18, 14)}" fill="none" stroke="${dk}" stroke-opacity=".35" stroke-width="1.2"/>`;

  // a hole's wall on the light's side is dark; the one opposite catches the light
  const holeEdges = holes.map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.6"/>${dsk(rot, 1.4, 1.6, `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${clear ? 0.5 : 0.65}" stroke-width="1.1"/>`)}`).join('');

  // everything is laid out about the shield's middle then moved up so the whole pacifier is centred
  const body = `<g transform="translate(0 ${S0})">
        ${dsk(rot, 3.5, 5, `<path d="${ellD(0, RY, 33, 33)}" fill="#000" opacity="${clear ? 0.1 : 0.26}" filter="url(#bb-b2)"/>`)}${ringArt}
        ${dsk(rot, 3, 4.2, `<path d="${outline}" fill="#000" opacity="${clear ? 0.12 : 0.28}" filter="url(#bb-b3)"/>`)}
        ${shieldArt}${holeEdges}
        ${dsk(rot, 5.5, 7.5, `<circle r="17" fill="#000" opacity="${clear ? 0.16 : 0.3}" filter="url(#bb-b3)"/>`)}
        <circle r="24" fill="${collar}" fill-opacity="${clear ? 0.7 : 1}"/><circle r="24" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width="1"/><circle r="23" fill="none" stroke="${li}" stroke-width="1.6"/>
        ${dsk(rot, 3, 4.2, `<circle r="15" fill="#000" opacity=".22" filter="url(#bb-b2)"/>`)}
        <circle r="15" fill="${teat}" fill-opacity="${clear ? 0.85 : 1}"/><circle r="15" fill="none" stroke="${td}" stroke-opacity=".6" stroke-width="1"/>
        ${dsk(rot, -5.4, -6, `<ellipse rx="4.4" ry="2.8" fill="#fff" opacity=".85" transform="rotate(-38)"/>`)}
      </g>`;
  return {art: g.out() + body, sil: `<g transform="translate(0 ${S0})"><path d="${outline}"/><circle cx="0" cy="${RY}" r="33"/></g>`, cast: [5, 7.5, 4, op > 0.5 ? 0.34 : 0.2], contact: [1.4, 2, 2, op > 0.5 ? 0.46 : 0.26]};
};

/* ---------------- the rattle: a wooden ring with beads threaded on it, a ring of mixed plastic beads with a bear charm, or a flower on a handle ---------------- */

const BEADC = ['#f6bfcd', '#b9e3d1', '#fbe3a0', '#bcd8f1', '#e0cdf0', '#fdf6ea'];
type BeadKind = 'ball' | 'cyl' | 'disc';
/** a bead centred at (cx, cy) on a path running at `phi` degrees on the light's frame, matte with a soft highlight */
const bead = (g: Grads, rot: number, kind: BeadKind, col: string, cx: number, cy: number, phi: number, r: number): {art: string; sil: string} => {
  const dk = mix(col, '#6a5340', 0.4), lt = mix(col, '#ffffff', 0.5), tf = `translate(${f1(cx)} ${f1(cy)}) rotate(${f1(phi)})`;
  const shadow = dsk(rot, 3, 4, `<g transform="${tf}">${kind === 'ball' ? `<circle r="${r}" fill="#000" opacity=".3" filter="url(#bb-b2)"/>` : `<rect x="${-r * 0.55}" y="${-r}" width="${r * 1.1}" height="${2 * r}" rx="2" fill="#000" opacity=".3" filter="url(#bb-b2)"/>`}</g>`);
  if (kind === 'ball') {
    return {
      sil: `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}"/>`,
      art: shadow + `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" fill="${g.sph(cx, cy, r, [[0, lt], [0.5, col], [1, dk]])}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${r}" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width=".9"/>` +
        dsk(rot, -0.34 * r, -0.4 * r, `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(r * 0.42)}" ry="${f1(r * 0.26)}" fill="#fff" opacity=".2" transform="rotate(-40 ${f1(cx)} ${f1(cy)})" filter="url(#bb-b2)"/>`),
    };
  }

  // a short cylinder or a flat disc seen edge-on, lying across the path: shaded across it
  const w = kind === 'disc' ? r * 0.5 : r * 1.1, hl = r, grad = g.lin([[0, lt], [0.45, col], [1, dk]], r * 1.2, phi);
  const d = rr(-w / 2, -hl, w, 2 * hl, 2.4);
  return {sil: `<g transform="${tf}"><path d="${d}"/></g>`, art: shadow + `<g transform="${tf}"><path d="${d}" fill="${grad}"/><path d="${d}" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width=".9"/></g>`};
};

const rattleOf = (rot: number, key: string, o: Required<RattleLook>): Drawn => {
  const g = grads(key, rot);

  if (o.kind === 'flower') {
    const PINK = ['#f2a9bc', '#f8c6d3', '#fde8ee'], MINT = ['#8fc7b0', '#b9e3d1', '#eefaf4'], R = 80, sh = g.shade(R), li = g.lite(R);
    let petals = '', psil = '';
    for (let k = 0; k < 6; k++) {
      const a = k * 60 + 15, d = ellD(30 * Math.cos(rad(a)), 30 * Math.sin(rad(a)), 25, 17, a), cid = g.id('p') + k;
      g.defs.push(clipOf(cid, d));
      petals += dsk(rot, 2.4, 3.2, `<path d="${d}" fill="#000" opacity=".22" filter="url(#bb-b2)"/>`) + `<path d="${d}" fill="${PINK[1]}"/>` +
        `<path d="M${f1(12 * Math.cos(rad(a)))} ${f1(12 * Math.sin(rad(a)))}L${f1(48 * Math.cos(rad(a)))} ${f1(48 * Math.sin(rad(a)))}" stroke="${PINK[0]}" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>` +
        puff(cid, d, rot, 0.9) + `<path d="${d}" fill="${sh}"/><path d="${d}" fill="${li}" opacity=".4"/><path d="${d}" fill="none" stroke="${PINK[0]}" stroke-opacity=".6" stroke-width="1"/><path d="${d}" fill="none" stroke="${li}" stroke-width="1.4"/>`;
      psil += `<path d="${d}"/>`;
    }

    // the stem and the loop are ONE moulded piece: one outline (the stem flares into the loop with a concave fillet each side), one gradient, one hole
    const LC = 118, HR = 23.5, hole = ellD(LC, 0, 10.5, 10.5);
    const handle = `M20 -7H80C90 -7 96.1 -11.7 101.97 -17.19A${HR} ${HR} 0 1 1 101.97 17.19C96.1 11.7 90 7 80 7H20Z${hole}`, hid = g.id('hd');
    g.defs.push(`<clipPath id="${hid}"><path clip-rule="evenodd" d="${handle}"/></clipPath>`);
    const hg = g.lin([[0, MINT[2]], [0.45, MINT[1]], [1, MINT[0]]], 170);
    const handleArt = `<path d="${handle}" fill="${hg}" fill-rule="evenodd"/>${puff(hid, handle, rot, 1)}<path d="${handle}" fill="${sh}" fill-rule="evenodd" opacity=".6"/><path d="${handle}" fill="${li}" fill-rule="evenodd" opacity=".5"/><path d="${handle}" fill="none" stroke="#6fa690" stroke-opacity=".6" stroke-width="1" stroke-linejoin="round"/><path d="${handle}" fill="none" stroke="${li}" stroke-width="1.5" stroke-linejoin="round"/>`;
    const dome = g.sph(0, 0, 19, [[0, '#ffffff', 0.85], [0.35, '#e4f6ef', 0.5], [1, '#8fc7b0', 0.55]]);
    let inner = '';
    ([[-6, -5, '#f6bfcd'], [5, -7, '#fbe3a0'], [7, 5, '#bcd8f1'], [-5, 6, '#e0cdf0'], [0, 0, '#ffffff']] as [number, number, string][]).forEach(([x, y, c], i) => { inner += `<circle cx="${x}" cy="${y}" r="${i === 4 ? 3.4 : 4.2}" fill="${c}" opacity=".9"/>`; });
    const art = `<g transform="translate(-40 0)">${dsk(rot, 3, 4, `<path d="${handle}" fill="#000" fill-rule="evenodd" opacity=".28" filter="url(#bb-b2)"/>`)}${handleArt}
        ${petals}
        ${dsk(rot, 3.4, 4.4, `<circle r="20" fill="#000" opacity=".28" filter="url(#bb-b2)"/>`)}
        <circle r="20" fill="#eefaf4" fill-opacity=".9"/>${inner}<circle r="20" fill="${dome}"/><circle r="20" fill="none" stroke="#6fa690" stroke-opacity=".5" stroke-width="1"/><circle r="20" fill="none" stroke="${li}" stroke-width="1.6"/>
        ${dsk(rot, -6.5, -7.5, '<ellipse rx="7" ry="4" fill="#fff" opacity=".7" transform="rotate(-40)" filter="url(#bb-b1)"/>')}</g>`;
    return {art: g.out() + art, sil: `<g transform="translate(-40 0)">${psil}<path d="${handle}" fill-rule="evenodd"/></g>`, cast: [7, 10.5, 6, 0.34], contact: [1.6, 2.3, 2, 0.46]};
  }

  if (o.kind === 'beads') {
    const RR = 52, cord = `<circle r="${RR}" fill="none" stroke="#d9cfbd" stroke-width="2.4"/>`;
    const SEQ: [BeadKind, number][] = [['ball', 11], ['ball', 7.5], ['cyl', 6.5], ['ball', 7.5], ['disc', 10], ['ball', 11], ['ball', 7.5], ['ball', 7.5], ['cyl', 6.5], ['disc', 10]];
    const len = (k: BeadKind, r: number) => (k === 'ball' ? 2 * r : k === 'cyl' ? 13 : 8);
    let ang = -90 + 24, art = '', sil = '';
    for (let i = 0; ; i++) {
      const [kind, r] = SEQ[i % SEQ.length], half = ((len(kind, r) / 2 / RR) * 180) / Math.PI;
      if (ang + 2 * half > 270 - 24 + 2) break;
      const mid = ang + half, cx = RR * Math.cos(rad(mid)), cy = RR * Math.sin(rad(mid)), b = bead(g, rot, kind, BEADC[(i * 2 + (i > 3 ? 1 : 0)) % BEADC.length], cx, cy, mid + 90, r);
      art += b.art;
      sil += b.sil;
      ang += 2 * half + 0.6;
    }

    // the bear charm hanging at the top: flat, with ears, two dot eyes, a nose, a little bow
    const BC = '#f1d6b4', BD = '#b88f62', bearParts = [ellD(-8.5, -13, 5.2, 5.2), ellD(8.5, -13, 5.2, 5.2), ellD(0, -5, 12.5, 11), ellD(0, 9, 11, 10), ellD(-12.5, 5, 4.6, 5.6, 20), ellD(12.5, 5, 4.6, 5.6, -20), ellD(-6.5, 18, 5.2, 4.8), ellD(6.5, 18, 5.2, 4.8)];
    const bear = bearParts.join(''), bsh = g.shade(30), bli = g.lite(30);
    const bearArt = `<g transform="translate(0 ${-RR + 3})">${dsk(rot, 2.6, 3.6, `<path d="${bear}" fill="#000" opacity=".3" filter="url(#bb-b2)"/>`)}
        <path d="${bear}" fill="none" stroke="${BD}" stroke-width="2.4" stroke-linejoin="round"/><path d="${bear}" fill="${BC}"/>
        <path d="${ellD(0, -2, 6.5, 5)}" fill="#f8e8d2"/>
        <circle cx="-4.4" cy="-7.5" r="1.4" fill="#4a3a30"/><circle cx="4.4" cy="-7.5" r="1.4" fill="#4a3a30"/><path d="${ellD(0, -2.6, 2.2, 1.6)}" fill="#7a5a48"/>
        <path d="${ellD(-4.6, 3.4, 4, 2.4, -14)}" fill="#b7e4d0"/><path d="${ellD(4.6, 3.4, 4, 2.4, 14)}" fill="#b7e4d0"/><circle cy="3.4" r="1.6" fill="#78b69b"/>
        <path d="${bear}" fill="${bsh}"/><path d="${bear}" fill="${bli}" opacity=".4"/><path d="${bear}" fill="none" stroke="${bli}" stroke-width="1.2"/></g>`;
    return {art: g.out() + cord + art + bearArt, sil: sil + `<g transform="translate(0 ${-RR + 3})"><path d="${bear}"/></g>`, cast: [6, 9, 5, 0.34], contact: [1.5, 2.2, 2, 0.46]};
  }

  // the wooden ring: a smooth turned ring of pale honey beech, round-tube shading, a few faint long grain streaks, and four beads threaded on it:
  // each wider than the ring (about 1.7x), centred on its path, the ring going dark into one side and coming out of the other
  const RR = 52, TUBE = 9, beads: [number, string, number][] = [[-64, '#e9b4c1', 15], [-30, '#f0d3a8', 13], [112, '#a9d3c1', 16], [200, '#b7cfe6', 14]];
  let art = torus(rot, 0, 0, RR, TUBE, ['#c4955a', '#e8c88f', '#f7e5bd'], 120, 24), sil = `<path d="${ellD(0, 0, RR + TUBE, RR + TUBE)}${ellD(0, 0, RR - TUBE, RR - TUBE)}" fill-rule="evenodd"/>`;
  for (const [a0, len, dr, op] of [[10, 70, -3, 0.16], [120, 95, 2.5, 0.14], [235, 80, -2, 0.15], [310, 40, 3.5, 0.12]]) {
    const r = RR + dr, x0 = r * Math.cos(rad(a0)), y0 = r * Math.sin(rad(a0)), x1 = r * Math.cos(rad(a0 + len)), y1 = r * Math.sin(rad(a0 + len));
    art += `<path d="M${f1(x0)} ${f1(y0)}A${f1(r)} ${f1(r)} 0 ${len > 180 ? 1 : 0} 1 ${f1(x1)} ${f1(y1)}" fill="none" stroke="#9a7038" stroke-opacity="${op}" stroke-width="1" stroke-linecap="round"/>`;
  }
  for (const [a, c, r] of beads) {
    const x = RR * Math.cos(rad(a)), y = RR * Math.sin(rad(a)), tx = -Math.sin(rad(a)), ty = Math.cos(rad(a));

    // the dark where the ring goes into the bead and where it comes out
    for (const k of [-1, 1]) art += `<ellipse cx="${f1(x + tx * k * (r + 1))}" cy="${f1(y + ty * k * (r + 1))}" rx="5" ry="${TUBE}" transform="rotate(${f1(a + 90)} ${f1(x + tx * k * (r + 1))} ${f1(y + ty * k * (r + 1))})" fill="#4a3318" opacity=".34" filter="url(#bb-b2)"/>`;
    const b = bead(g, rot, 'ball', c, x, y, a + 90, r);
    art += b.art;
    sil += b.sil;
  }
  return {art: g.out() + art, sil, cast: [7, 10.5, 6, 0.34], contact: [1.6, 2.3, 2, 0.46]};
};

/* ---------------- the baby bottle, lying on its side: teat and collar to the right, milk, graduations ---------------- */

const bottleOf = (rot: number, key: string, o: Required<BottleLook>): Drawn => {
  const g = grads(key, rot), R = 190, sh = g.shade(R), li = g.lite(R), bid = g.id('b');
  const BODY = 'M-150 -32C-150 -44 -142 -48 -128 -48H46C70 -48 82 -38 92 -33V33C82 38 70 48 46 48H-128C-142 48 -150 44 -150 32Z';
  const COLLAR = rr(88, -35, 34, 70, 6), TEAT = 'M120 -26C132 -28 144 -18 152 -12C162 -9 174 -7 174 0C174 7 162 9 152 12C144 18 132 28 120 26Z';
  g.defs.push(clipOf(bid, BODY));
  const side = facing(rot, 0, -1) >= 0 ? -1 : 1; // the long edge that faces the light

  // the milk lies as a bed along the bottle, down in the desk side: how much there is shows as how wide and how thick the band is
  // a round bottle on its side: the milk's flat surface spans the whole inner width at any level above the middle, so from above it reaches edge to edge;
  // the less there is, the thinner and greyer the bed (the desk shows a little through it); it ends at the shoulder with a soft curved edge, more see-through there
  const MILK = {full: {c: '#f4f0e6', op: 1}, half: {c: '#f4f0e6', op: 1}, empty: {c: '#f8f4ea', op: 0.1}}[o.milk], mgid = g.id('mk');
  g.defs.push(`<linearGradient id="${mgid}" gradientUnits="userSpaceOnUse" x1="-150" y1="0" x2="92" y2="0"><stop offset="0" stop-color="${MILK.c}" stop-opacity="${MILK.op}"/><stop offset=".74" stop-color="${MILK.c}" stop-opacity="${MILK.op}"/><stop offset="1" stop-color="${MILK.c}" stop-opacity="${f1(MILK.op * 0.5)}"/></linearGradient>`);

  // half: milk from the base up to the middle mark, clear plastic beyond it; the edge is a soft meniscus (the milk climbs the walls a little), a touch creamier, no bright line
  const MENI = 'M-26 -52C-34 -20 -34 20 -26 52';
  const milk = o.milk === 'half'
    ? `<path d="M-160 -60H-26L-26 -52C-34 -20 -34 20 -26 52L-26 60H-160Z" fill="#f4f0e6" filter="url(#bb-b3)"/><path d="${MENI}" fill="none" stroke="#efe3c8" stroke-opacity=".3" stroke-width="3" filter="url(#bb-b2)"/>`
    : `<path d="M-160 -60H74Q90 0 74 60H-160Z" fill="url(#${mgid})" filter="url(#bb-b2)"/>`;
  let ticks = '';
  for (let k = 0; k < 12; k++) {
    const x = -118 + k * 12, long = k % 2 === 0, y0 = side < 0 ? 12 : -12 - (long ? 18 : 10); // marks on the side away from the light
    ticks += `<path d="M${x} ${y0}v${long ? 18 : 10}" stroke="#6f9bb5" stroke-opacity=".85" stroke-width="1.5" stroke-linecap="round"/>`;
  }
  let ridges = '';
  for (let k = 0; k < 7; k++) ridges += `<path d="M${94 + k * 4.4} -33V33" stroke="#6f9a88" stroke-opacity=".45" stroke-width="1.5"/>`;
  const dropsOf = (list: number[][], op: number) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0" opacity="${op}"/>`).join('');
  const drops = o.milk === 'empty'
    ? dropsOf([[-118, -3, 2.4], [-96, 4, 1.6], [-72, -2, 2.8], [-50, 3, 1.4], [-24, -4, 2], [4, 2, 1.5], [30, -1, 2.2]], 0.6)
    : o.milk === 'half' ? dropsOf([[-14, -14, 1.6], [-7, 11, 1.2], [-1, -3, 2], [8, 17, 1.1], [-12, 23, 1.4], [14, -22, 1.2]], 0.55) : '';
  const tsh = g.shade(110, 0, 0.3), tli = g.lite(110);
  const art = `${g.out()}
      <path d="${TEAT}" fill="#f4e4cb"/><path d="${TEAT}" fill="${tsh}"/><path d="${TEAT}" fill="${tli}" opacity=".6"/>
      <path d="M140 -8C150 -6 160 -4 168 -2" fill="none" stroke="#c9ad88" stroke-opacity=".5" stroke-width="1"/><circle cx="168" cy="0" r="1.8" fill="#8d7352" opacity=".7"/>
      <path d="${TEAT}" fill="none" stroke="#c9ad88" stroke-opacity=".7" stroke-width="1"/><path d="${TEAT}" fill="none" stroke="${li}" stroke-width="1.6"/>
      <path d="${BODY}" fill="#e6ecee" fill-opacity=".4"/>
      <g clip-path="url(#${bid})">${milk}<path d="M-146 -48H88V48H-146Z" fill="${sh}" opacity=".15"/><path d="M-146 -48H88V48H-146Z" fill="${li}" opacity=".3"/>
        ${drops}<g>${ticks}</g>
        <path d="M-122 ${side * 40}H30" stroke="#fff" stroke-opacity=".3" stroke-width="3.4" stroke-linecap="round" filter="url(#bb-b2)"/>
        <path d="M-100 ${-side * 38}H0" stroke="#fff" stroke-opacity=".1" stroke-width="3" stroke-linecap="round" filter="url(#bb-b2)"/></g>
      <path d="${BODY}" fill="${sh}" opacity=".12"/>
      <path d="${BODY}" fill="none" stroke="#8aa3b1" stroke-opacity=".55" stroke-width="1.1"/><path d="${BODY}" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="3.4"/><path d="${BODY}" fill="none" stroke="${li}" stroke-width="1.8"/>
      <path d="M86 -33V33" stroke="#8aa3b1" stroke-opacity=".5" stroke-width="1.2"/>
      ${dsk(rot, 2.4, 3.2, `<path d="${COLLAR}" fill="#000" opacity=".22" filter="url(#bb-b2)"/>`)}
      <path d="${COLLAR}" fill="#bfe6d6"/><path d="${COLLAR}" fill="${sh}"/><path d="${COLLAR}" fill="${li}" opacity=".5"/>${ridges}
      <path d="${COLLAR}" fill="none" stroke="#6f9a88" stroke-opacity=".6" stroke-width="1.1"/><path d="${COLLAR}" fill="none" stroke="${li}" stroke-width="1.6"/>`;
  return {art, sil: `<path d="${BODY}"/><path d="${COLLAR}"/><path d="${TEAT}"/>`, cast: [8, 12, 6, 0.16], contact: [1.8, 2.6, 2, 0.14]};
};

/* ---------------- the hospital band: a newborn's identity band lying open in a gentle arc, a label card in the middle ---------------- */

const BANDS = {white: ['#f8f6f1', '#b9b5a9', '#8d897d'], pink: ['#f8c5d2', '#e996ad', '#b86580'], blue: ['#bcd8f1', '#7fa9d4', '#547fae']} as const;
const bandOf = (rot: number, key: string, o: Required<BandLook>): Drawn => {
  const g = grads(key, rot), [base, stripe, dk] = BANDS[o.colour], R = 150, sh = g.shade(R), li = g.lite(R), RB = 250, W = 22, LH = 118;

  // ONE centreline (an arc, its ends lower than its middle); every detail is placed by P(s, n): distance along it, offset across it
  const P = (s: number, n: number) => { const th = s / RB, c = Math.cos(th), sn = Math.sin(th); return [RB * sn - n * sn, RB * (1 - c) - 15 + n * c]; };
  const along = (n: number, a: number, b: number) => { const out: number[][] = [], N = Math.max(2, Math.ceil(Math.abs(b - a) / 4)); for (let i = 0; i <= N; i++) out.push(P(a + ((b - a) * i) / N, n)); return out; };
  const quad = (s0: number, s1: number, n0: number, n1: number) => poly([...along(n0, s0, s1), ...along(n1, s1, s0)]) + 'Z';

  // the band: constant width, rounded ends
  const cap = (s: number, dir: number, n0: number, n1: number, r: number) => { const out: number[][] = []; for (let i = 1; i < 12; i++) { const a = n0 + ((n1 - n0) * i) / 12; out.push(P(s + dir * Math.sqrt(Math.max(0, r * r - a * a)), a)); } return out; };
  const strip = poly([...along(-W / 2, -LH, LH), ...cap(LH, 1, -W / 2, W / 2, W / 2), ...along(W / 2, LH, -LH), ...cap(-LH, -1, W / 2, -W / 2, W / 2)]) + 'Z';
  const bid = g.id('b');
  g.defs.push(clipOf(bid, strip));

  // the embossed edge lines, inset evenly on both long sides
  const emb = [-1, 1].map((k) => { const pl = poly(along(k * (W / 2 - 2.8), -LH + 7, LH - 7)); return `<path d="${pl}" fill="none" stroke="${dk}" stroke-opacity=".3" stroke-width=".9" stroke-linecap="round"/>` + dsk(rot, 0.8, 0.9, `<path d="${pl}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/>`); }).join('');

  // the snap holes: evenly spaced along the centreline, each exactly in the middle of the band
  let holes = '';
  for (let k = 0; k < 6; k++) { const [x, y] = P(-102 + k * 9, 0); holes += `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.7" fill="#1d130c" opacity=".85"/>` + dsk(rot, 0.7, 0.9, `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.7" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>`); }

  // the press stud near the other end, centred across the band: a flat ring and a dome in it
  const [qx, qy] = P(96, 0);
  const stud = dsk(rot, 1.8, 2.4, `<circle cx="${f1(qx)}" cy="${f1(qy)}" r="8.6" fill="#000" opacity=".28" filter="url(#bb-b1)"/>`) +
    `<circle cx="${f1(qx)}" cy="${f1(qy)}" r="8.6" fill="${g.sph(qx, qy, 8.6, [[0, '#ffffff'], [0.55, mix(base, '#ffffff', 0.5)], [1, dk]])}"/><circle cx="${f1(qx)}" cy="${f1(qy)}" r="8.6" fill="none" stroke="${dk}" stroke-opacity=".55" stroke-width="1"/>` +
    `<circle cx="${f1(qx)}" cy="${f1(qy)}" r="5" fill="${g.sph(qx, qy, 5, [[0, '#ffffff'], [0.5, mix(base, '#ffffff', 0.35)], [1, mix(dk, '#ffffff', 0.2)]])}"/><circle cx="${f1(qx)}" cy="${f1(qy)}" r="5" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width=".8"/>`;

  // the ID pocket: clear vinyl, part of the band and wider by a touch, its short sides across the band; a white card inside
  const PS = 44, PN = W / 2 + 2.5, pocket = quad(-PS, PS, -PN, PN), CS = 38, CN = W / 2 - 1.5, card = quad(-CS, CS, -CN, CN), pid = g.id('p');
  g.defs.push(clipOf(pid, pocket));
  const line = (n: number, a: number, b: number, w: number, op: number) => `<path d="${poly(along(n, a, b))}" fill="none" stroke="#4a4a4a" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round"/>`;
  let code = '';
  for (let k = 0; k < 13; k++) { const s0 = 8 + k * 2.2, w = k % 3 === 0 ? 1.5 : 0.8; code += `<path d="${quad(s0, s0 + w, 1.2, 8)}" fill="#4a4a4a" opacity=".78"/>`; }
  const [lx, ly] = P(-30, 3.2), lite = facing(rot, 0, -1) >= 0 ? -1 : 1;
  const cardArt = `<path d="${card}" fill="#fdfcf9"/><path d="${quad(-CS, CS, -CN, -CN + 3.4)}" fill="${stripe}" opacity=".6"/>
      <circle cx="${f1(lx)}" cy="${f1(ly)}" r="3.4" fill="${stripe}" opacity=".7"/>
      ${line(2.2, -22, 4, 2.4, 0.7)}${line(7, -22, -4, 1.8, 0.5)}${code}
      <path d="${card}" fill="none" stroke="${dk}" stroke-opacity=".3" stroke-width=".8"/>`;
  const vinyl = `${dsk(rot, 2.2, 3, `<path d="${pocket}" fill="#000" opacity=".26" filter="url(#bb-b2)"/>`)}
      <path d="${pocket}" fill="#fff" fill-opacity=".22"/>${cardArt}
      <g clip-path="url(#${pid})"><path d="${poly(along(lite * (PN - 3), -PS + 3, PS - 3))}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round" filter="url(#bb-b2)"/>
        <path d="${poly(along(-lite * (PN - 3), -PS + 8, PS - 20))}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2.4" stroke-linecap="round" filter="url(#bb-b1)"/></g>
      <path d="${pocket}" fill="${sh}" opacity=".6"/><path d="${pocket}" fill="none" stroke="${dk}" stroke-opacity=".55" stroke-width="1"/><path d="${pocket}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4"/>`;
  const art = `${g.out()}<path d="${strip}" fill="${base}"/>
      <path d="${strip}" fill="${sh}"/><path d="${strip}" fill="${li}" opacity=".5"/>${emb}${holes}
      <path d="${strip}" fill="none" stroke="${dk}" stroke-opacity=".6" stroke-width="1.1" stroke-linejoin="round"/><path d="${strip}" fill="none" stroke="${li}" stroke-width="1.7" stroke-linejoin="round"/>
      ${stud}${vinyl}`;
  return {art, sil: `<path d="${strip}"/><path d="${pocket}"/>`, cast: [3.4, 5, 4, 0.3], contact: [1.1, 1.6, 2, 0.44]};
};

/* ---------------- the folded onesie: envelope neckline, sleeves tucked in, the snap flap folded up, a small print ---------------- */

const ONESIE = {white: ['#fffdf9', '#f3efe6', '#c8bfad'], mint: ['#e0f5eb', '#bfe6d4', '#7fb9a0'], yellow: ['#fff6cf', '#fae79e', '#d3b653'], grey: ['#eeeef0', '#d9dadd', '#9fa2aa']} as const;
const PRINTS = {white: ['#f2c26a', '#b9a8de', '#f0a9bb'], mint: ['#ffffff', '#ffffff', '#ffffff'], yellow: ['#ffffff', '#ffffff', '#ffffff'], grey: ['#fbe2a0', '#fbe2a0', '#f7c9d4']} as const;
const onesieOf = (rot: number, key: string, o: Required<OnesieLook>): Drawn => {
  const g = grads(key, rot), [, mid, dk] = ONESIE[o.colour], R = 150, sh = g.shade(R), li = g.lite(R), bid = g.id('b');

  // the right half of the outline, drawn once from the top of the back neck round the shoulder, the sleeve, the side, the leg opening and the crotch flap; the left half is its mirror
  const Q = [[10, -91, 20, -93, 30, -95], [42, -96, 56, -92, 68, -86], [86, -78, 106, -62, 118, -50], [122, -42, 112, -34, 104, -26], [90, -34, 76, -40, 62, -38], [56, -16, 52, -2, 52, 18], [52, 36, 60, 48, 60, 60], [58, 74, 44, 80, 26, 78], [26, 84, 25, 88, 24, 92], [24, 98, 14, 100, 0, 100]], QS = [0, -91];
  const T = (sx: number, x: number, y: number) => `${f1(sx * x)} ${f1(y)}`;
  const fwd = (sx: number) => Q.map(([a, b, c, d, e, f]) => `C${T(sx, a, b)} ${T(sx, c, d)} ${T(sx, e, f)}`).join('');
  const back = (sx: number) => Q.map((q, i): [number[], number[]] => [q, i ? Q[i - 1] : [0, 0, 0, 0, QS[0], QS[1]]]).reverse().map(([q, p]) => `C${T(sx, q[2], q[3])} ${T(sx, q[0], q[1])} ${T(sx, p[4], p[5])}`).join('');
  const BODY = `M0 -91${fwd(1)}${back(-1)}Z`;
  g.defs.push(clipOf(bid, BODY));
  const jersey = knit(g, 'j', dk, 4.2, 4.8, 0, 0.12);
  const both = (f: (sx: number) => string) => f(1) + f(-1);

  // the binding: a ribbed edge along a curve (the ribs are short ticks across it)
  const bind = (d: string, w = 6) => `<path d="${d}" fill="none" stroke="${mid}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${dk}" stroke-opacity=".34" stroke-width="${w}" stroke-dasharray="1.1 2.3"/><path d="${d}" fill="none" stroke="${dk}" stroke-opacity=".4" stroke-width=".9" transform="translate(0 0)"/>`;
  const scoop = 'M-33 -94C-26 -70 -12 -58 0 -58C12 -58 26 -70 33 -94Z', scoopEdge = 'M-33 -94C-26 -70 -12 -58 0 -58C12 -58 26 -70 33 -94';
  const cuff = (sx: number) => `M${T(sx, 118, -50)}L${T(sx, 104, -26)}L${T(sx, 94, -32)}L${T(sx, 108, -56)}Z`;
  const legEdge = (sx: number) => `M${T(sx, 60, 60)}C${T(sx, 58, 74)} ${T(sx, 44, 80)} ${T(sx, 26, 78)}`;
  const FLAP = 'M-26 74L26 74L24 92C24 98 14 100 0 100C-14 100 -24 98 -24 92Z';
  const [pStar, pMoon, pBal] = PRINTS[o.colour];
  const star = (cx: number, cy: number, r: number) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; d += `${i ? 'L' : 'M'}${f1(cx + Math.cos(a) * q)} ${f1(cy + Math.sin(a) * q)}`; } return d + 'Z'; };
  const mid2 = g.id('m');
  g.defs.push(`<clipPath id="${mid2}"><path clip-rule="evenodd" d="M-200 -200H200V200H-200Z${ellD(7, -28, 14.5, 14.5)}"/></clipPath>`);
  let print = '';
  if (o.print === 'star') print = `<path d="${star(0, -24, 19)}" fill="${pStar}" stroke="${pStar}" stroke-width="4" stroke-linejoin="round"/>`;
  if (o.print === 'smile') print = `<circle cx="0" cy="-24" r="16.5" fill="none" stroke="${pStar}" stroke-width="2.8"/><circle cx="-6" cy="-29" r="2.1" fill="${pStar}"/><circle cx="6" cy="-29" r="2.1" fill="${pStar}"/><path d="M-8.5 -21Q0 -11 8.5 -21" fill="none" stroke="${pStar}" stroke-width="2.6" stroke-linecap="round"/><circle cx="-11.5" cy="-21" r="1.5" fill="${pStar}" opacity=".8"/><circle cx="11.5" cy="-21" r="1.5" fill="${pStar}" opacity=".8"/>`;
  if (o.print === 'balloon') {
    const bl = (x: number, y: number, rx: number, ry: number, a: number) => `<path d="${ellD(x, y, rx, ry, a)}" fill="${pBal}"/><path d="${ellD(x - rx * 0.35, y - ry * 0.3, rx * 0.22, ry * 0.3, a)}" fill="${mid}" opacity=".55"/><path d="M${f1(x - 1.8)} ${f1(y + ry + 3)}L${f1(x)} ${f1(y + ry - 0.6)}L${f1(x + 1.8)} ${f1(y + ry + 3)}Z" fill="${pBal}"/>`;
    print = `<path d="M-11 -11Q-15 -6 -11 -1Q-7 4 -11 9M11 -10Q15 -5 11 0Q7 5 11 10" fill="none" stroke="${pBal}" stroke-width="1.3" stroke-linecap="round"/>${bl(-11, -27, 9.5, 12.5, -8)}${bl(11, -24, 8.5, 11, 8)}`;
  }
  if (o.print === 'moon') print = `<g clip-path="url(#${mid2})"><circle cx="0" cy="-24" r="18" fill="${pMoon}"/></g><path d="${star(8, -30, 4.8)}" fill="${pMoon}" stroke="${pMoon}" stroke-width="1.8" stroke-linejoin="round"/><path d="${star(24, -38, 2.6)}" fill="${pMoon}" stroke="${pMoon}" stroke-width="1.2" stroke-linejoin="round"/>`;
  const snaps = [-15, 0, 15].map((x) => `<circle cx="${x}" cy="86" r="4.4" fill="${g.sph(x, 86, 4.4, [[0, '#fff'], [0.5, '#e6e3dc'], [1, '#9d998e']])}"/><circle cx="${x}" cy="86" r="4.4" fill="none" stroke="#7d786c" stroke-opacity=".6" stroke-width=".8"/><circle cx="${x}" cy="86" r="2" fill="none" stroke="#7d786c" stroke-opacity=".5" stroke-width=".8"/>`).join('');
  const stitch = (d: string) => `<path d="${d}" fill="none" stroke="${dk}" stroke-opacity=".38" stroke-width=".9" stroke-dasharray="2.2 1.8" stroke-linecap="round"/>`;

  // soft creases: broad, faint, a little off-centre so it does not look pressed flat
  const crease = (d: string, k: number) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity="${0.1 * k}" stroke-width="7" stroke-linecap="round" filter="url(#bb-b4)"/>${dsk(rot, 2.4, 2.8, `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${0.35 * k}" stroke-width="5" stroke-linecap="round" filter="url(#bb-b3)"/>`)}`;
  const art = `${g.out()}
      <path d="${BODY}" fill="${mid}"/><path d="${BODY}" fill="${jersey}"/>
      <g clip-path="url(#${bid})">
        ${crease('M-44 22Q-6 14 40 30', 0.7)}${crease('M-30 -4Q-34 20 -40 40', 0.5)}${crease('M70 -62Q80 -52 96 -48', 0.7)}${crease('M-96 -58Q-84 -48 -70 -44', 0.5)}
        <path d="${scoop}" fill="${mix(mid, dk, 0.5)}"/>${dsk(rot, 2, 2.6, `<path d="${scoop}" fill="#000" opacity=".22" filter="url(#bb-b2)"/>`)}
        ${bind(scoopEdge, 7)}
        ${both((sx) => stitch(`M${T(sx, 34, -94)}L${T(sx, 60, -52)}`) + stitch(`M${T(sx, 36, -90)}L${T(sx, 68, -84)}`) + stitch(`M${T(sx, 62, -38)}C${T(sx, 56, -16)} ${T(sx, 52, -2)} ${T(sx, 52, 18)}`) + `<path d="${cuff(sx)}" fill="${mid}"/><path d="${cuff(sx)}" fill="${ribs(g, 'c' + (sx > 0 ? 'r' : 'l'), dk, 4, -sx * 60)}"/><path d="${cuff(sx)}" fill="none" stroke="${dk}" stroke-opacity=".4" stroke-width=".9"/>` + bind(legEdge(sx), 6))}
        ${print ? `<g filter="url(#bb-b1)" opacity=".94">${print}</g>` : ''}
        ${dsk(rot, 1.6, 2.2, `<path d="${FLAP}" fill="#000" opacity=".26" filter="url(#bb-b2)"/>`)}
        <path d="${FLAP}" fill="${mid}"/><path d="${FLAP}" fill="${jersey}"/>${stitch('M-22 78H22')}${snaps}
        <path d="${FLAP}" fill="${sh}"/><path d="${FLAP}" fill="${li}" opacity=".3"/><path d="${FLAP}" fill="none" stroke="${dk}" stroke-opacity=".4" stroke-width="1"/>
      </g>
      ${puff(bid, BODY, rot, 1.2)}
      <path d="${BODY}" fill="${sh}"/><path d="${BODY}" fill="${li}" opacity=".35"/>
      <path d="${BODY}" fill="none" stroke="${dk}" stroke-opacity=".45" stroke-width="1" stroke-linejoin="round"/><path d="${BODY}" fill="none" stroke="${li}" stroke-width="1.5" stroke-linejoin="round"/>`;
  return {art, sil: `<path d="${BODY}"/>`, cast: [3.2, 4.6, 4, 0.28], contact: [1, 1.5, 2, 0.42]};
};

/* ---------------- the knitted hat: a beanie lying flat, a dome of stitches, a ribbed brim turned up, a pompom ---------------- */

const hatOf = (rot: number, key: string, o: Required<HatLook>): Drawn => {
  const g = grads(key, rot), [, mid, dk] = YARN[o.colour], R = 110, sh = g.shade(R), li = g.lite(R), did = g.id('d'), bid = g.id('b');
  const DOME = 'M-60 28C-64 -26 -42 -64 0 -64C42 -64 64 -26 60 28Z', BRIM = rr(-65, 22, 130, 42, 9);
  g.defs.push(clipOf(did, DOME), clipOf(bid, BRIM));
  const pat = knit(g, 'h', dk, 6.4, 7.4), rib = ribs(g, 'h', dk, 5.2), stripe = o.colour === 'white' ? '#cfe3f4' : '#fffdf9';

  // the pompom: a ball of loose fluff
  const PY = -68, pomBase = o.colour === 'white' ? '#ece4d4' : '#fffdf8';
  let fluff = '';
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * Math.PI + hash(i) * 0.3, r = 15 + hash(i + 3) * 3; fluff += `<circle cx="${f1(Math.cos(a) * r)}" cy="${f1(PY + Math.sin(a) * r)}" r="${f1(7 + hash(i + 7) * 2.4)}"/>`; }
  const pomD = ellD(0, PY, 22, 22);
  const pomShade = g.sph(0, PY, 22, [[0, '#fff', 0.55], [0.4, '#fff', 0], [0.75, '#000', 0.1], [1, '#000', 0.4]]);
  const art = `<g transform="translate(0 11)">
        ${dsk(rot, 3, 4.2, `<path d="${DOME}" fill="#000" opacity=".26" filter="url(#bb-b3)"/>`)}
        <path d="${DOME}" fill="${mid}"/><path d="${DOME}" fill="${pat}"/>${puff(did, DOME, rot, 1.3)}
        <path d="${DOME}" fill="${sh}"/><path d="${DOME}" fill="${li}" opacity=".4"/>
        <path d="${DOME}" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width="1"/><path d="${DOME}" fill="none" stroke="${li}" stroke-width="1.7"/>
        ${dsk(rot, 2.4, 3.6, `<path d="${BRIM}" fill="#000" opacity=".3" filter="url(#bb-b2)"/>`)}
        <path d="${BRIM}" fill="${mid}"/><path d="${BRIM}" fill="${rib}"/><path d="M-65 31H65" stroke="${stripe}" stroke-width="5" opacity=".9"/><path d="M-65 28.5H65M-65 33.5H65" stroke="${dk}" stroke-opacity=".3" stroke-width=".8"/>
        ${puff(bid, BRIM, rot, 0.8)}<path d="${BRIM}" fill="${sh}"/><path d="${BRIM}" fill="${li}" opacity=".4"/>
        <path d="${BRIM}" fill="none" stroke="${dk}" stroke-opacity=".55" stroke-width="1"/><path d="${BRIM}" fill="none" stroke="${li}" stroke-width="1.7"/>
        ${dsk(rot, 5, 7, `<circle cx="0" cy="${PY}" r="21" fill="#000" opacity=".3" filter="url(#bb-b3)"/>`)}
        <circle cx="0" cy="${PY}" r="14" fill="${pomBase}"/><g fill="${pomBase}">${fluff}</g><path d="${pomD}" fill="${pomBase}" opacity=".5"/>
        <path d="${pomD}" fill="${pomShade}"/>
        ${dsk(rot, -0.36 * 22, -0.4 * 22, `<ellipse cx="0" cy="${PY}" rx="8" ry="5" fill="#fff" opacity=".5" transform="rotate(-40 0 ${PY})" filter="url(#bb-b2)"/>`)}
      </g>`;
  return {art: g.out() + art, sil: `<g transform="translate(0 11)"><path d="${DOME}"/><path d="${BRIM}"/><circle cx="0" cy="${PY}" r="22"/></g>`, cast: [6, 9, 5, 0.34], contact: [1.4, 2, 2, 0.46]};
};

/* ---------------- the soft toy: a little knitted bunny or bear, sitting up, head and ears, arms and legs each a soft shape ---------------- */

const TOYS = {
  bunny: {cloth: ['#fdf8ee', '#f2e9d9', '#cdbfa5'], inner: '#f5c4cf', ribbon: '#b7e4d0', ribbonDk: '#78b69b'},
  bear: {cloth: ['#f6e6cb', '#e6cca6', '#b99468'], inner: '#f1dfc2', ribbon: '#bcd8f1', ribbonDk: '#7fa9d4'},
} as const;
type Part = {col?: string; k?: number; sh?: number; plain?: boolean; extra?: string; nosil?: boolean};
const toyOf = (rot: number, key: string, o: Required<ToyLook>): Drawn => {
  const g = grads(key, rot), T = TOYS[o.kind], [lt, mid, dk] = T.cloth, K = 0.8, R = 150, sh = g.shade(R), li = g.lite(R), bunny = o.kind === 'bunny';
  const pat = knit(g, 't', dk, 7.5, 8.8, 0, 0.3);
  let n = 0, art = '', sil = '';
  const part = (d: string, o2: Part = {}) => {
    const cid = g.id('t') + n++, col = o2.col || mid, k = o2.k || 1;
    g.defs.push(clipOf(cid, d));
    art += dsk(rot, 2.8, 3.8, `<path d="${d}" fill="#000" opacity="${o2.sh ?? 0.3}" filter="url(#bb-b2)"/>`) +
      `<path d="${d}" fill="${col}"/>` + (o2.plain ? '' : `<path d="${d}" fill="${pat}"/>`) + (o2.extra || '') + puff(cid, d, rot, 1.2 * k) +
      `<path d="${d}" fill="${sh}"/><path d="${d}" fill="${li}" opacity=".4"/><path d="${d}" fill="none" stroke="${dk}" stroke-opacity=".5" stroke-width="1"/><path d="${d}" fill="none" stroke="${li}" stroke-width="1.6"/>`;
    if (!o2.nosil) sil += `<path d="${d}"/>`;
  };
  const flat = (d: string, c: string, op = 1) => `<path d="${d}" fill="${c}" opacity="${op}"/>`;
  let face: string;
  if (bunny) {
    const earL = ellD(-21, -114, 15, 45, -9), earR = ellD(21, -114, 15, 45, 9);
    part(earL, {k: 0.6, extra: flat(ellD(-21, -111, 8, 33, -9), T.inner, 0.9)});
    part(earR, {k: 0.6, extra: flat(ellD(21, -111, 8, 33, 9), T.inner, 0.9)});
    part(ellD(0, 32, 46, 56));
    part(ellD(-27, 88, 21, 24, 8), {extra: flat(ellD(-27, 92, 11, 13, 8), T.inner, 0.95)});
    part(ellD(27, 88, 21, 24, -8), {extra: flat(ellD(27, 92, 11, 13, -8), T.inner, 0.95)});
    part(ellD(-52, 26, 13, 34, 22), {k: 0.7});
    part(ellD(52, 26, 13, 34, -22), {k: 0.7});
    part(ellD(0, -48, 42, 37), {extra: ''});
    face = `<circle cx="-15" cy="-52" r="3.8" fill="#3a2f2c"/><circle cx="15" cy="-52" r="3.8" fill="#3a2f2c"/>${dsk(rot, -1.1, -1.3, '<circle cx="-15" cy="-52" r="1.1" fill="#fff"/><circle cx="15" cy="-52" r="1.1" fill="#fff"/>')}
        <path d="${ellD(-26, -40, 8, 5)}" fill="#f3a9b8" opacity=".5" filter="url(#bb-b2)"/><path d="${ellD(26, -40, 8, 5)}" fill="#f3a9b8" opacity=".5" filter="url(#bb-b2)"/>
        <path d="${ellD(0, -43, 5.4, 3.8)}" fill="#e58fa2"/><path d="M0 -39.5V-36Q-4.5 -31 -9 -35M0 -36Q4.5 -31 9 -35" fill="none" stroke="#7a5560" stroke-width="1.4" stroke-linecap="round"/>`;
  } else {
    part(ellD(-31, -78, 15, 15));
    part(ellD(31, -78, 15, 15)); // the ears
    part(ellD(0, 34, 50, 56));
    part(ellD(0, 40, 30, 38), {col: lt, nosil: true, k: 0.8});
    part(ellD(-30, 90, 23, 26, 10), {extra: flat(ellD(-30, 94, 12, 14, 10), T.inner, 0.95)});
    part(ellD(30, 90, 23, 26, -10), {extra: flat(ellD(30, 94, 12, 14, -10), T.inner, 0.95)});
    part(ellD(-56, 26, 14, 34, 24), {k: 0.7});
    part(ellD(56, 26, 14, 34, -24), {k: 0.7});
    part(ellD(0, -46, 46, 39));
    art += `<path d="${ellD(-31, -78, 8, 8)}" fill="${T.inner}" opacity=".95"/><path d="${ellD(31, -78, 8, 8)}" fill="${T.inner}" opacity=".95"/>`;
    part(ellD(0, -34, 20, 15), {col: lt, nosil: true, k: 0.6});
    face = `<circle cx="-18" cy="-55" r="3.8" fill="#3a2f2c"/><circle cx="18" cy="-55" r="3.8" fill="#3a2f2c"/>${dsk(rot, -1.1, -1.3, '<circle cx="-18" cy="-55" r="1.1" fill="#fff"/><circle cx="18" cy="-55" r="1.1" fill="#fff"/>')}
        <path d="${ellD(0, -40, 6.6, 4.6)}" fill="#5e4234"/>${dsk(rot, -1.6, -1.8, `<ellipse cx="0" cy="-41" rx="2.4" ry="1.4" fill="#fff" opacity=".6"/>`)}<path d="M0 -36V-32Q-5 -27 -10 -31M0 -32Q5 -27 10 -31" fill="none" stroke="#5e4234" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  const bowY = bunny ? -11 : -8;
  const bow = `${dsk(rot, 2, 2.6, `<g fill="#000" opacity=".28" filter="url(#bb-b1)"><path d="${ellD(-11, bowY, 10, 6, -16)}"/><path d="${ellD(11, bowY, 10, 6, 16)}"/><path d="M0 ${bowY}l-6 15l6 -4l6 4z"/></g>`)}
      <path d="M0 ${bowY}l-7 17l7 -5l7 5z" fill="${T.ribbon}"/><path d="${ellD(-11, bowY, 10, 6, -16)}" fill="${T.ribbon}"/><path d="${ellD(11, bowY, 10, 6, 16)}" fill="${T.ribbon}"/>
      <path d="${ellD(-11, bowY, 10, 6, -16)}" fill="${sh}"/><path d="${ellD(11, bowY, 10, 6, 16)}" fill="${sh}"/><path d="${ellD(-11, bowY, 10, 6, -16)}" fill="${li}" opacity=".6"/><path d="${ellD(11, bowY, 10, 6, 16)}" fill="${li}" opacity=".6"/>
      <path d="${ellD(-11, bowY, 10, 6, -16)}" fill="none" stroke="${T.ribbonDk}" stroke-opacity=".6" stroke-width=".9"/><path d="${ellD(11, bowY, 10, 6, 16)}" fill="none" stroke="${T.ribbonDk}" stroke-opacity=".6" stroke-width=".9"/>
      <circle cx="0" cy="${bowY}" r="4" fill="${T.ribbon}"/><circle cx="0" cy="${bowY}" r="4" fill="${sh}"/><circle cx="0" cy="${bowY}" r="4" fill="none" stroke="${T.ribbonDk}" stroke-opacity=".7" stroke-width=".9"/>`;
  sil += `<path d="${ellD(-11, bowY, 10, 6, -16)}"/><path d="${ellD(11, bowY, 10, 6, 16)}"/>`;
  return {art: `${g.out()}<g transform="translate(0 6) scale(${K})">${art}${face}${bow}</g>`, sil: `<g transform="translate(0 6) scale(${K})">${sil}</g>`, cast: [7, 10.5, 6, 0.36], contact: [1.6, 2.3, 2, 0.48]};
};

/* ---------------- the ten objects, as props.ts lays them ---------------- */

const kit = <L extends object>(kind: string, defaults: Required<L>, make: (rot: number, key: string, o: Required<L>) => Drawn) => (look: L = {} as L): string => {
  const o = {...defaults, ...Object.fromEntries(Object.entries(look).filter(([, v]) => v !== undefined))} as Required<L>, rot = turnOf();
  return laid(make(rot, keyOf(kind, rot, o), o));
};
/** an ultrasound printout (frames '1' | '3', curl), a pregnancy test (lines), baby socks or booties (kind,
 *  colour), a pacifier (colour), a rattle (kind), a baby bottle (milk), a hospital band (colour), a
 *  folded onesie (colour, print), a knitted hat (colour) and a soft toy (kind) */
export const ultrasound = kit<UltrasoundLook>('usnd', BABY_LOOKS.ultrasound, ultrasoundOf);
export const pregnancyTest = kit<PregnancyTestLook>('ptst', BABY_LOOKS.pregnancyTest, testOf);
export const babySocks = kit<SocksLook>('sock', BABY_LOOKS.babySocks, socksOf);
export const pacifier = kit<PacifierLook>('pacf', BABY_LOOKS.pacifier, pacifierOf);
export const rattle = kit<RattleLook>('rtl', BABY_LOOKS.rattle, rattleOf);
export const babyBottle = kit<BottleLook>('bttl', BABY_LOOKS.babyBottle, bottleOf);
export const hospitalBand = kit<BandLook>('band', BABY_LOOKS.hospitalBand, bandOf);
export const onesie = kit<OnesieLook>('onsi', BABY_LOOKS.onesie, onesieOf);
export const knittedHat = kit<HatLook>('khat', BABY_LOOKS.knittedHat, hatOf);
export const softToy = kit<ToyLook>('stoy', BABY_LOOKS.softToy, toyOf);

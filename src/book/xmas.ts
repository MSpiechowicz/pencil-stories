// Christmas on the desk (pure, no React), ported from the approved mockup (scripts/mockups/template.html,
// section 3c, buildXmas): a candy cane, a wrapped present, a sprig of pine with its cone, a glass bauble
// and a string of fairy lights. Like the watch they are desk objects (props.ts 'candy-cane', 'present',
// 'pine-sprig', 'bauble', 'fairy-lights'; never dealt by a shuffle, only asked for by name) drawn here,
// each in its own coordinates round its middle, built with the light like the desk's own pieces.
// - The light comes from the top left by default and follows the mood light: the gradients, the
//   highlight on the side of a curved edge that faces the light and both shadows (a soft cast one and a
//   tight contact one, offset down-right with desk.ts `sv`, in the object's own frame) are all worked
//   out from the light's turn (desk.ts `shadowTurn`), so an object turned any way is lit the same way.
// - No gradient or clipPath id differs between two objects of the same look lying at the same turn
//   (their ids come from what is drawn, not from a counter), and any two that differ have their own, so
//   an object may lie on the desk twice.
// - The fairy lights are the one live object: their bulbs are lights, not lit by one. The desk drawing
//   has the cable, the unlit glass and the battery pack; ambient.ts draws every frame the pack's switch
//   (fairySwitch) and, over the mood light, each bulb's core and its pool of colour (fairyLit), each bulb
//   on its own slow rhythm (bulbLevel), a pure function of the frame.
import {shadowTurn, sv} from './desk';

export type CaneStripes = 'red' | 'green';
export type PresentPaper = 'red' | 'green' | 'kraft' | 'navy';
export type PresentRibbon = 'gold' | 'white' | 'red' | 'green';
export type BaubleColour = 'red' | 'gold' | 'green' | 'blue';
export type FairyBulbs = 'multicolour' | 'warm white' | 'cool white';
/** how the objects look (props.ts PropOptions) */
export type CaneLook = {stripes?: CaneStripes};
export type PresentLook = {paper?: PresentPaper; ribbon?: PresentRibbon};
export type SprigLook = {cone?: boolean};
export type BaubleLook = {colour?: BaubleColour};
/** the lights: the colour of the bulbs, whether they are lit and whether they twinkle (a story step can
 *  change the last two, ambient.ts `lights`) */
export type LightsLook = {bulbs?: FairyBulbs; on?: boolean; twinkle?: boolean};

const f1 = (v: number) => v.toFixed(1);
const f4 = (v: number) => v.toFixed(4);
const rad = (a: number) => (a * Math.PI) / 180;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hexOf = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const A = hexOf(a), B = hexOf(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const poly = (pts: number[][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join(' ');

/** the objects' blurs (in props.ts PROP_DEFS): blur only, the offset is put on in the object's own
 *  frame; the region is fixed so a thin object's shadow is never cut off */
export const XMAS_DEFS = [2, 4, 6, 9, 13].map((b) => `
  <filter id="xm-b${b}" filterUnits="userSpaceOnUse" x="-420" y="-420" width="840" height="840"><feGaussianBlur stdDeviation="${f4(b * 0.55)}"/></filter>`).join('');

/** each object's extent in its own drawing [x0, y0, x1, y1], to keep it clear of the book */
export const XMAS_BOX = {
  cane: [-52, -108, 52, 108], present: [-76, -62, 77, 64], sprig: [-79, -131, 85, 119], bauble: [-55, -55, 84, 53], lights: [-118, -119, 84, 129],
} as const;

/* ---------------- drawing helpers ---------------- */

/** how far the object lies turned from the light's frame, degrees: its turn on the desk when the
 *  light is the default one. Built with the light turned by `shadowTurn()` (props.ts builds an own
 *  object with the scene's turn less the object's own), a direction on the desk that the light fixes
 *  is this turn back in the object's own frame. */
const turnOf = () => (-shadowTurn() * 180) / Math.PI;

/** the key of one drawing's ids: from what is drawn (the kind, the turn, the look), so the same look
 *  lying at the same turn twice shares them and no two different ones do */
const keyOf = (kind: string, rot: number, look: unknown) => {
  const s = `${kind}|${rot.toFixed(3)}|${JSON.stringify(look)}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${kind}${h.toString(36)}`;
};

type Stop = [number, string] | [number, string, number];
/** gradients fixed in the light's frame for an object turned by `rot` (and, inside a part that turns
 *  again by `extra`, turned back by that too); every drawing collects its own defs under its own ids */
const grads = (key: string, rot: number) => {
  const defs: string[] = [];
  const stops = (s: Stop[]) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const next = () => `xm-${key}-g${defs.length}`;
  const g = {
    defs,
    id: (s: string) => `xm-${key}-${s}`,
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
    lite: (R: number, extra = 0) => g.lin([[0, '#fff', 0.9], [0.45, '#fff', 0], [1, '#fff', 0]], R, extra),
    shade: (R: number, extra = 0) => g.lin([[0, '#000', 0], [0.5, '#000', 0], [1, '#000', 0.34]], R, extra),
    out: () => `<defs>${defs.join('')}</defs>`,
  };
  return g;
};

/** a desk-space vector (the offset a shadow or a highlight has, towards where the light is not) in
 *  the object's own frame */
const toLoc = (dx: number, dy: number) => sv(dx, dy);
/** content offset in the light's frame, drawn in the object's own coordinates */
const dsk = (dx: number, dy: number, inner: string) => { const [x, y] = toLoc(dx, dy); return `<g transform="translate(${f1(x)} ${f1(y)})">${inner}</g>`; };
/** how much a direction in the object's own coordinates (turned by `rot` on the light's frame) faces
 *  the light, which comes from the top left */
const LIGHT = [-Math.SQRT1_2, -Math.SQRT1_2];
const facing = (rot: number, x: number, y: number) => { const a = rad(rot), c = Math.cos(a), s = Math.sin(a); return (x * c - y * s) * LIGHT[0] + (x * s + y * c) * LIGHT[1]; };

type Seg = [string, ...number[]];
/** a path builder that bakes a turn about an origin into the coordinates (so gradients inside stay fixed in the light's frame) */
const turned = (a: number, ox = 0, oy = 0) => {
  const c = Math.cos(rad(a)), s = Math.sin(rad(a)), pt = (x: number, y: number) => `${f1(ox + x * c - y * s)} ${f1(oy + x * s + y * c)}`;
  return (...segs: Seg[]) => segs.map(([k, ...v]) => { let out = k; for (let i = 0; i < v.length; i += 2) out += (i ? ' ' : '') + pt(v[i], v[i + 1]); return out; }).join(' ');
};

/* ---------------- a tube along a centreline: its outline, and the offset curves for stripes, light and dark sides ---------------- */

type PathPt = {x: number; y: number};
const mkPath = (pts: PathPt[]) => {
  const cum = [0];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); cum.push(len); }
  const tan = (i: number): [number, number] => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [(b.x - a.x) / l, (b.y - a.y) / l];
  };
  // the point at distance u along it; past either end it carries straight on
  const at = (u: number) => {
    if (u <= 0) { const [tx, ty] = tan(0); return {x: pts[0].x + tx * u, y: pts[0].y + ty * u, tx, ty}; }
    if (u >= len) { const [tx, ty] = tan(pts.length - 1), e = pts[pts.length - 1]; return {x: e.x + tx * (u - len), y: e.y + ty * (u - len), tx, ty}; }
    let i = 1;
    while (cum[i] < u) i++;
    const k = (u - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), [tx, ty] = tan(k < 0.5 ? i - 1 : i);
    return {x: lerp(pts[i - 1].x, pts[i].x, k), y: lerp(pts[i - 1].y, pts[i].y, k), tx, ty};
  };
  // the curve `off` to the left of the direction of travel, from distance a to distance b
  const edge = (a: number, b: number, off: number) => {
    const n = Math.max(2, Math.ceil(Math.abs(b - a) / 3)), out: number[][] = [];
    for (let i = 0; i <= n; i++) { const p = at(lerp(a, b, i / n)); out.push([p.x + p.ty * off, p.y - p.tx * off]); }
    return out;
  };
  return {len, at, edge};
};
type Tube = ReturnType<typeof mkPath>;
/** the outline of a tube W wide between distances a and b, with round ends */
const tubeOutline = (path: Tube, W: number, a: number, b: number) => {
  const h = W / 2, end = path.at(b), start = path.at(a), top: number[][] = [], bot: number[][] = [];
  for (let i = 1; i < 8; i++) {
    const th = (Math.PI * i) / 8, c = Math.cos(th), s = Math.sin(th);
    top.push([end.x + (c * end.ty + s * end.tx) * h, end.y + (-c * end.tx + s * end.ty) * h]);
    bot.push([start.x + (-c * start.ty - s * start.tx) * h, start.y + (c * start.tx - s * start.ty) * h]);
  }
  return poly([...path.edge(a, b, h), ...top, ...path.edge(b, a, -h), ...bot]) + 'Z';
};

/** one object's drawing: the picture, its outline (for the shadows), and its two shadows [dx, dy,
 *  blur, opacity] (a soft cast one and a tight contact one) */
type Shadow = [number, number, number, number];
type Drawn = {art: string; sil: string; cast: Shadow; contact: Shadow};
/** the object with its shadows under it: each a copy of the outline, offset the light's way in the
 *  object's own frame (so it follows a mood light), blurred */
const laid = (d: Drawn): string => {
  const sh = ([dx, dy, b, op]: Shadow) => { const [x, y] = sv(dx, dy); return `<g transform="translate(${f4(x)} ${f4(y)})" filter="url(#xm-b${b})" opacity="${op}" fill="#1a1008">${d.sil}</g>`; };
  return sh(d.cast) + sh(d.contact) + `<g>${d.art}</g>`;
};

/* ---------------- the candy cane ---------------- */

const CANES = {red: ['#d8322f', '#8e1717'], green: ['#2f9150', '#175a2d']} as const;
const cane = (rot: number, key: string, o: Required<CaneLook>): Drawn => {
  const g = grads(key, rot), S = 150, R = 38, Tt = 14, W = 25, shift = (S - R) / 2, [stripe, edge] = CANES[o.stripes];
  // centreline: the straight stem, the half circle of the hook, a short tip
  const pts: PathPt[] = [];
  for (let y = S; y > 0; y -= 3) pts.push({x: -R, y: y - shift});
  for (let a = Math.PI; a <= 2 * Math.PI + 1e-6; a += 0.04) pts.push({x: R * Math.cos(a), y: R * Math.sin(a) - shift});
  for (let y = 3; y <= Tt; y += 3) pts.push({x: R, y: y - shift});
  const path = mkPath(pts), outline = tubeOutline(path, W, 0, path.len), cid = g.id('c');
  // the left side's normal against the light, at distance s along the cane
  const dot = (s: number) => { const p = path.at(s); return facing(rot, p.ty, -p.tx); };
  const band = (a: number, b: number, o0: number, o1: number) => poly([...path.edge(a, b, o0), ...path.edge(b, a, o1)]) + 'Z';
  let stripes = '', dark = '';
  const skew = W * 0.55;
  for (let i = -1; i * 44 < path.len + 20; i++) {
    const a = i * 44 + 8, b = a + 22;
    stripes += `<path d="${poly([...path.edge(a + skew, b + skew, W / 2 + 2), ...path.edge(b - skew, a - skew, -W / 2 - 2)])}Z" fill="${stripe}"/>`;
  }
  for (let s = -W; s < path.len + W; s += 5) {
    const d = dot(s + 2.5);
    dark += `<path d="${band(s, s + 5.4, W / 2 + 1, W * 0.16)}" fill="#000" opacity="${(0.04 + 0.34 * Math.max(0, -d)).toFixed(3)}"/>` +
      `<path d="${band(s, s + 5.4, -W * 0.16, -W / 2 - 1)}" fill="#000" opacity="${(0.04 + 0.34 * Math.max(0, d)).toFixed(3)}"/>`;
  }
  // a line along the tube (k: how far off its middle, towards the light's side; 0 = down the middle)
  const along = (w: number, k: number, c: string, op: number) => {
    const pl: number[][] = [];
    for (let s = -W; s <= path.len + W; s += 3) { const p = path.at(s), q = k * W * dot(s); pl.push([p.x + p.ty * q, p.y - p.tx * q]); }
    return `<path d="${poly(pl)}" fill="none" stroke="${c}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  };
  const art = `<defs><clipPath id="${cid}"><path d="${outline}"/></clipPath></defs>
    <path d="${outline}" fill="#fbf6ee"/>
    <g clip-path="url(#${cid})">${stripes}<g filter="url(#xm-b2)">${dark}</g>${along(W * 0.34, 0, '#fff', 0.2)}${along(W * 0.13, 0, '#fff', 0.7)}</g>
    <path d="${outline}" fill="none" stroke="${edge}" stroke-opacity=".4" stroke-width="1.2"/>`;
  return {art, sil: `<path d="${outline}"/>`, cast: [6, 9, 6, 0.36], contact: [1.6, 2.4, 2, 0.5]};
};

/* ---------------- the wrapped present ---------------- */

const PAPERS = {red: ['#e9645a', '#c53a33', '#862120'], green: ['#4aa571', '#2a8050', '#17502f'], kraft: ['#dcbb92', '#bc9264', '#876239'], navy: ['#5e7fc0', '#3a5694', '#213663']} as const;
const RIBBONS = {gold: ['#fdecae', '#e2b94c', '#9b7122'], white: ['#ffffff', '#ece8de', '#b9b2a2'], red: ['#ee6d62', '#cc3a33', '#8d2220'], green: ['#59b07e', '#2f8a58', '#1b5434']} as const;
const present = (rot: number, key: string, o: Required<PresentLook>): Drawn => {
  const g = grads(key, rot), hw = 74, hh = 60, rw = 11, [pl, pm, pd] = PAPERS[o.paper], [rl, rm, rd] = RIBBONS[o.ribbon];
  const paper = g.lin([[0, pl], [0.5, pm], [1, pd]], 95), rib = g.lin([[0, rl], [0.5, rm], [1, rd]], 95);
  const liteB = g.lite(95), shadeB = g.shade(95);
  const bands = `<rect x="${-hw}" y="${-rw}" width="${2 * hw}" height="${2 * rw}"/><rect x="${-rw}" y="${-hh}" width="${2 * rw}" height="${2 * hh}"/>`;
  // the bow: two loops, two tails, the knot; their paths are turned in their own coordinates
  const loop = (sx: number, a: number, big: number) => {
    const T = turned(a * sx, 0, -2), m = (x: number) => x * sx * big;
    return {
      outer: T(['M', 0, 0], ['C', m(-20), -34 * big, m(-68), -36 * big, m(-63), -6 * big], ['C', m(-59), 16 * big, m(-22), 15 * big, 0, 0], ['Z']),
      inner: T(['M', m(-8), -1], ['C', m(-22), -19 * big, m(-48), -21 * big, m(-47), -7 * big], ['C', m(-45), 5 * big, m(-25), 6 * big, m(-8), -1], ['Z']),
    };
  };
  const tail = (a: number, len: number) => { const T = turned(a, 0, 3); return T(['M', -7.5, 0], ['L', 7.5, 0], ['L', 8.5, len], ['L', 0, len - 9], ['L', -8.5, len], ['Z']); };
  const lp = loop(1, 8, 1), rp = loop(-1, -8, 1), lt = tail(24, 50), rt = tail(-24, 50); // a bow tied straight: the two sides mirror each other
  const knot = '<rect x="-13" y="-14" width="26" height="24" rx="7"';
  const bowSil = `<path d="${lp.outer}"/><path d="${rp.outer}"/><path d="${lt}"/><path d="${rt}"/>${knot}/>`;
  // the loops show the ribbon's underside inside (darker, shaded towards the knot)
  const underShade = (d: string) => `<path d="${d}" fill="${g.rad(0, 0, 50, [[0, '#000', 0.28], [0.6, '#000', 0.08], [1, '#000', 0]])}"/>`;
  const bow = `<path d="${lt}" fill="${rib}"/><path d="${rt}" fill="${rib}"/><path d="${lt}" fill="${shadeB}"/><path d="${rt}" fill="${shadeB}"/>
    <path d="${lp.outer}" fill="${rib}"/><path d="${rp.outer}" fill="${rib}"/>
    <path d="${lp.inner}" fill="${mix(rm, rd, 0.55)}"/><path d="${rp.inner}" fill="${mix(rm, rd, 0.55)}"/>${underShade(lp.inner)}${underShade(rp.inner)}
    <path d="${lp.outer}" fill="${liteB}" opacity=".7"/><path d="${rp.outer}" fill="${liteB}" opacity=".7"/>
    <path d="${lp.outer}" fill="none" stroke="${rd}" stroke-opacity=".55" stroke-width="1"/><path d="${rp.outer}" fill="none" stroke="${rd}" stroke-opacity=".55" stroke-width="1"/>
    <path d="${lp.outer}" fill="none" stroke="${shadeB}" stroke-width="2.4"/><path d="${rp.outer}" fill="none" stroke="${shadeB}" stroke-width="2.4"/>
    <path d="${lp.outer}" fill="none" stroke="${liteB}" stroke-width="2"/><path d="${rp.outer}" fill="none" stroke="${liteB}" stroke-width="2"/>
    ${knot} fill="${rib}"/>${knot} fill="${shadeB}"/>${knot} fill="${liteB}" opacity=".6"/>${knot} fill="none" stroke="${rd}" stroke-opacity=".5" stroke-width="1"/>${knot} fill="none" stroke="${liteB}" stroke-width="2"/>`;
  // the wrapping paper folded at each corner: a crease and its lit side
  const crease = (sx: number, sy: number) => {
    const x = sx * (hw - 3), y = sy * (hh - 3), d = `M${x} ${y} L${f1(x - sx * 15)} ${f1(y - sy * 13)}`;
    const [ox, oy] = toLoc(-0.9, -0.9), dl = `M${f1(x + ox * 0.5 - sx * 2)} ${f1(y + oy * 0.5 - sy * 2)} L${f1(x - sx * 15 + ox)} ${f1(y - sy * 13 + oy)}`;
    return `<path d="${d}" stroke="#000" stroke-opacity=".2" stroke-width="1.3" stroke-linecap="round" fill="none"/><path d="${dl}" stroke="#fff" stroke-opacity=".3" stroke-width="1" stroke-linecap="round" fill="none"/>`;
  };
  const art = `${g.out()}
    <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${2 * hh}" rx="3" fill="${paper}"/>
    ${crease(-1, -1)}${crease(1, -1)}${crease(-1, 1)}${crease(1, 1)}
    ${dsk(2.4, 3.4, `<g fill="#000" opacity=".3" filter="url(#xm-b2)">${bands}</g>`)}
    <g fill="${rib}">${bands}</g>
    <path d="M${-hw} ${-rw} H${hw} M${-rw} ${-hh} V${hh} M${-hw} ${rw} H${hw} M${rw} ${-hh} V${hh}" stroke="${rd}" stroke-opacity=".35" stroke-width="1"/>
    <g fill="${shadeB}">${bands}</g><g fill="${liteB}" opacity=".55">${bands}</g>
    ${dsk(1.6, 1.6, `<rect x="${-hw + 2}" y="${-hh + 2}" width="${2 * hw - 4}" height="${2 * hh - 4}" rx="2" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2.2"/>`)}
    ${dsk(-1.6, -1.6, `<rect x="${-hw + 2}" y="${-hh + 2}" width="${2 * hw - 4}" height="${2 * hh - 4}" rx="2" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2.2"/>`)}
    <rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${2 * hh}" rx="3" fill="none" stroke="${mix(pd, '#000000', 0.35)}" stroke-opacity=".75" stroke-width="1.4"/>
    ${dsk(3.2, 4.6, `<g fill="#000" opacity=".34" filter="url(#xm-b4)">${bowSil}</g>`)}${bow}`;
  return {art, sil: `<rect x="${-hw}" y="${-hh}" width="${2 * hw}" height="${2 * hh}" rx="3"/>`, cast: [11, 16, 9, 0.38], contact: [2, 3, 2, 0.5]};
};

/* ---------------- the pine sprig with its cone ---------------- */

const sprig = (rot: number, key: string, o: Required<SprigLook>): Drawn => {
  const rn = rng(11), stemX = (s: number) => 9 * Math.sin(2.2 * s) - 3, stemY = (s: number) => 104 - 210 * s;
  const GREENS = [['#1f4a2c', '#3f7f49'], ['#2b5d37', '#5a9a5b']]; // each: shaded, lit
  const [lx, ly] = toLoc(-0.8, -0.8);
  let needles = '', sil = '', shine = '';
  // one needle from (bx, by), `ang` degrees off straight up, slightly bowed; lit if it points at the light
  const needle = (bx: number, by: number, ang: number, len: number, bend: number, i: number) => {
    const a = rad(ang), dx = Math.sin(a), dy = -Math.cos(a), tx = bx + dx * len, ty = by + dy * len;
    const cx = bx + dx * len * 0.5 - dy * bend, cy = by + dy * len * 0.5 + dx * bend;
    const t = clamp(0.5 + 0.55 * facing(rot, dx, dy) + (rn() - 0.5) * 0.35, 0, 1), pair = GREENS[i % 2];
    const d = `M${f1(bx)} ${f1(by)} Q${f1(cx)} ${f1(cy)} ${f1(tx)} ${f1(ty)}`;
    needles += `<path d="${d}" fill="none" stroke="${mix(pair[0], pair[1], t)}" stroke-width="3.1" stroke-linecap="round"/>`;
    if (t > 0.55) shine += `<path d="M${f1(bx + lx)} ${f1(by + ly)} Q${f1(cx + lx)} ${f1(cy + ly)} ${f1(tx + lx)} ${f1(ty + ly)}" fill="none" stroke="#bfe3a2" stroke-opacity="${(0.55 * (t - 0.5)).toFixed(2)}" stroke-width="1" stroke-linecap="round"/>`;
    sil += `<path d="${d}" fill="none" stroke="#1a1008" stroke-width="3.4" stroke-linecap="round"/>`;
  };
  const items: {s: number; side: number; ang: number; len: number; bend: number; j: number}[] = [];
  for (let k = 0; k < 24; k++) {
    const s = 0.2 + k * 0.0325, sn = (s - 0.2) / 0.8;
    for (const side of [-1, 1]) items.push({s, side, ang: side * (46 + sn * 6 + rn() * 14), len: (43 - 25 * sn) * (0.86 + rn() * 0.3), bend: side * (2 + rn() * 4), j: rn()});
  }
  items.sort((a, b) => a.j - b.j); // overlap in no fixed order
  items.forEach((n, i) => needle(stemX(n.s) + n.side * 0.6, stemY(n.s), n.ang, n.len, n.bend, i));
  for (const [ang, len] of [[-16, 20], [0, 24], [15, 19]]) needle(stemX(1), stemY(1), ang, len, 0, 1);
  // a few needles that have dropped, lying loose beside it
  let drops = '', dropSil = '';
  for (const [x, y, ang, len] of [[-52, 80, -62, 30], [-38, 96, 24, 26], [58, 70, 74, 28], [50, 100, -28, 25]]) {
    const a = rad(ang), d = `M${x} ${y} L${f1(x + Math.sin(a) * len)} ${f1(y - Math.cos(a) * len)}`, t = clamp(0.5 + 0.55 * facing(rot, Math.sin(a), -Math.cos(a)), 0, 1);
    drops += `<path d="${d}" fill="none" stroke="${mix('#2b5d37', '#5a9a5b', t)}" stroke-width="2.8" stroke-linecap="round"/>`;
    dropSil += `<path d="${d}" fill="none" stroke="#1a1008" stroke-width="3.2" stroke-linecap="round"/>`;
  }
  const stemPts: number[][] = [];
  for (let s = 0.03; s <= 1.0; s += 0.02) stemPts.push([stemX(s), stemY(s)]);
  const stem = `<path d="${poly(stemPts)}" fill="none" stroke="#5b3a22" stroke-width="4.6" stroke-linecap="round"/>` +
    dsk(-0.9, -0.9, `<path d="${poly(stemPts)}" fill="none" stroke="#a87a50" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/>`);
  sil += `<path d="${poly(stemPts)}" fill="none" stroke="#1a1008" stroke-width="5" stroke-linecap="round"/>`;
  // the cone lies on the twig, its stalk fixed to the stem, pointing down and to the right; its scales
  // overlap towards the tip, each lit by where it sits on the cone
  let cone = '', coneSil = '';
  if (o.cone) {
    const ca = -28, OX = 4, OY = 36, T = turned(ca, OX, OY), CL = 82, wMax = 21, gc = grads(key + 'k', rot), y0 = -6, y1 = CL + 4, kid = gc.id('k');
    const prof = (y: number) => wMax * Math.sin(Math.PI * clamp((y - y0) / (y1 - y0), 0, 1) ** 0.75) ** 0.8; // blunt, rounded base; a pointed tip
    const left: Seg[] = [], right: Seg[] = [];
    for (let y = y0 + 1; y <= y1 - 1; y += 3) { left.push(['L', -prof(y), y]); right.push(['L', prof(y), y]); }
    const hull = T(['M', 0, y0], ...left, ['L', 0, y1], ...right.reverse(), ['Z']);
    const shadeC = gc.lin([[0, '#000', 0], [0.4, '#000', 0], [1, '#000', 0.36]], 40), liteC = gc.lin([[0, '#fff', 0.4], [0.4, '#fff', 0], [1, '#fff', 0]], 40);
    const scales: string[] = [];
    // the scales' tips as a pine cone shows them: diamonds in two crossing spirals (rows offset by half
    // a scale, twisting along the cone), each a raised woody face with a dark knob in its middle and a
    // deep dark gap round it; only the ones on the side facing up are seen, drawn back to front,
    // squeezed and darker towards the cone's sides, smaller towards both ends
    const ROWS = 11, AROUND = 8, L0 = y0 + 2, L1 = y1 - 2, dT = (L1 - L0) / ROWS, dTh = (2 * Math.PI) / AROUND;
    const at2 = (yy: number, th: number): [number, number] => { const w = prof(clamp(yy, y0, y1)); return [w * Math.sin(th), yy - 1.2 * w * (1 - Math.cos(th)) * 0.12]; };
    const sc: {yy: number; th: number; c: number; j: number}[] = [];
    for (let k = 0; k <= ROWS; k++) for (let m = 0; m < AROUND; m++) {
      const yy = L0 + k * dT, th = (m + (k % 2) * 0.5) * dTh + yy * 0.022; // the spiral's twist
      const c = Math.cos(th);
      if (c < -0.05) continue;
      if (prof(yy) < 4) continue;
      sc.push({yy, th, c, j: hash(k * 31 + m)});
    }
    sc.sort((a, b) => a.c - b.c);
    for (const q of sc) {
      const {yy, th, c} = q, fore = clamp(0.25 + 0.75 * c, 0, 1);
      // the diamond's corners: along the cone (one row up and down) and round it (half a scale each side)
      const corners = [at2(yy - dT, th), at2(yy, th + dTh * 0.5), at2(yy + dT, th), at2(yy, th - dTh * 0.5)];
      const [mx, my] = at2(yy, th);
      const shrink = (k: number): [number, number][] => corners.map(([x, y]) => [mx + (x - mx) * k, my + (y - my) * k]);
      // a diamond with only its corners softened (a fifth of each side), so it stays angular
      const rounded = (pts: number[][]) => {
        const along = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        let d = '';
        pts.forEach((p, i) => { const a = along(p, pts[(i + 3) % 4], 0.2), b = along(p, pts[(i + 1) % 4], 0.2); d += `${i ? 'L' : 'M'}${f1(a[0])} ${f1(a[1])} Q${f1(p[0])} ${f1(p[1])} ${f1(b[0])} ${f1(b[1])} `; });
        return d + 'Z';
      };
      const turnPts = (pts: number[][]) => pts.map(([x, y]) => { const a = rad(ca); return [OX + x * Math.cos(a) - y * Math.sin(a), OY + x * Math.sin(a) + y * Math.cos(a)]; });
      const vx = mx * Math.cos(rad(ca)) - (yy - 0.42 * CL) * Math.sin(rad(ca)), vy = mx * Math.sin(rad(ca)) + (yy - 0.42 * CL) * Math.cos(rad(ca));
      const lit = clamp(0.5 + 0.5 * facing(rot, vx / (Math.hypot(vx, vy) || 1), vy / (Math.hypot(vx, vy) || 1)), 0, 1);
      const t = clamp(0.1 + 0.55 * fore + 0.35 * fore * lit + (q.j - 0.5) * 0.12, 0, 1);
      const face = t < 0.5 ? mix('#3e2410', '#8a5a2e', t * 2) : mix('#8a5a2e', '#c99260', (t - 0.5) * 2);
      const top = mix(face, '#e2b27a', 0.45 * lit * fore), edge = mix(face, '#2a170b', 0.55);
      // the plate (its dark rim the gap to its neighbours), its face, the lit lip on the light's side
      // (the half of the plate between its middle and the corner nearest the light), and a short
      // dark ridge across its middle
      const outer = turnPts(shrink(0.94)), body = turnPts(shrink(0.8));
      const cs = shrink(0.8);
      const lip = turnPts([cs[0], cs[1], [mx + (cs[1][0] - mx) * 0.15, my], [mx + (cs[3][0] - mx) * 0.15, my], cs[3]]);
      const ridge = turnPts([[mx + (cs[3][0] - mx) * 0.55, my + 0.6], [mx + (cs[1][0] - mx) * 0.55, my + 0.6]]);
      scales.push(`<path d="${rounded(outer)}" fill="${edge}"/>` +
        `<path d="${rounded(body)}" fill="${face}"/>` +
        `<path d="M${lip.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L')}Z" fill="${top}" opacity="${(0.35 + 0.45 * fore * lit).toFixed(2)}"/>` +
        `<path d="M${f1(ridge[0][0])} ${f1(ridge[0][1])} L${f1(ridge[1][0])} ${f1(ridge[1][1])}" stroke="#24130a" stroke-opacity="${(0.4 + 0.4 * fore).toFixed(2)}" stroke-width="${(0.9 + 0.8 * fore).toFixed(2)}" stroke-linecap="round"/>`);
    }
    cone = `<path d="M${f1(stemX(0.34))} ${f1(stemY(0.34))} L${OX} ${OY}" stroke="#5b3a22" stroke-width="4" stroke-linecap="round"/>${gc.out()}` +
      dsk(4.5, 6.5, `<path d="${hull}" fill="#1a1008" opacity=".42" filter="url(#xm-b4)"/>`) +
      `<path d="${hull}" fill="#24130a"/><clipPath id="${kid}"><path d="${hull}"/></clipPath><g clip-path="url(#${kid})">${scales.join('')}</g><path d="${hull}" fill="${shadeC}"/><path d="${hull}" fill="${liteC}"/><path d="${hull}" fill="none" stroke="#2b160a" stroke-opacity=".45" stroke-width="1"/>`;
    coneSil = `<path d="${hull}" fill="#1a1008"/>`;
  }
  const art = `${dsk(2.2, 3.2, `<g opacity=".4" filter="url(#xm-b2)">${sil}</g>`)}${stem}${needles}${shine}${drops}${cone}`;
  return {art, sil: sil + dropSil + coneSil, cast: [7, 10, 6, 0.34], contact: [1.4, 2, 2, 0.42]};
};

/* ---------------- the glass bauble, lying on its side with its gold cap ---------------- */

const BAUBLES = {red: ['#ff8a7c', '#d4222c', '#6a0a14', '#ffb59a'], gold: ['#fff3bb', '#e2b13e', '#7c5416', '#ffe08a'], green: ['#9be6b0', '#1f8c4f', '#0a3c22', '#c8f08a'], blue: ['#a9d2ff', '#2d6fd2', '#102e68', '#9fe6ff']} as const;
const bauble = (rot: number, key: string, o: Required<BaubleLook>): Drawn => {
  const g = grads(key, rot), r = 52, [cl, cm, cd, bounce] = BAUBLES[o.colour], cid = g.id('b');
  const ball = g.rad(-0.32 * r, -0.36 * r, 1.45 * r, [[0, cl], [0.4, cm], [1, cd]]);
  const under = g.rad(0.6 * r, 0.62 * r, 0.75 * r, [[0, bounce, 0.55], [0.55, bounce, 0.12], [1, bounce, 0]]); // light thrown back from the desk
  const rim = g.lin([[0, '#fff', 0.85], [0.35, '#fff', 0], [1, '#fff', 0]], r);
  // the window in the glass: its four panes as a curved mirror shows them, bowed round the ball and
  // squeezed towards its edge (each point of a flat window projected onto the sphere), soft-edged,
  // with the glow of the room's light round them; it stays top left whatever way the bauble lies
  const sph = (u: number, v: number): [number, number] => { const cu = -0.6 + u, cv = -0.62 + v; return [r * 0.97 * Math.sin(cu) * Math.cos(cv * 0.6), r * 0.97 * Math.sin(cv) * Math.cos(cu * 0.6)]; };
  const paneP = (u0: number, v0: number, u1: number, v1: number) => {
    const pts: [number, number][] = [], N = 7;
    for (let i = 0; i <= N; i++) pts.push(sph(u0 + ((u1 - u0) * i) / N, v0));
    for (let i = 0; i <= N; i++) pts.push(sph(u1, v0 + ((v1 - v0) * i) / N));
    for (let i = N; i >= 0; i--) pts.push(sph(u0 + ((u1 - u0) * i) / N, v1));
    for (let i = N; i >= 0; i--) pts.push(sph(u0, v0 + ((v1 - v0) * i) / N));
    return 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L') + 'Z';
  };
  const PW = 0.27, PH = 0.23, GAP = 0.045;
  const panes = [[-PW - GAP / 2, -PH - GAP / 2], [GAP / 2, -PH - GAP / 2], [-PW - GAP / 2, GAP / 2], [GAP / 2, GAP / 2]].map(([u, v]) => paneP(u, v, u + PW, v + PH));
  const [gx0, gy0] = sph(0, 0);
  const win = `<g transform="rotate(${f1(-rot)})"><ellipse cx="${f1(gx0)}" cy="${f1(gy0)}" rx="${f1(0.42 * r)}" ry="${f1(0.34 * r)}" fill="#fff" opacity=".22" filter="url(#xm-b9)" transform="rotate(-40 ${f1(gx0)} ${f1(gy0)})"/>` +
    `<g fill="#fff" opacity=".78" filter="url(#xm-b2)">${panes.map((d) => `<path d="${d}"/>`).join('')}</g>` +
    `<g fill="#fff" opacity=".35">${panes.map((d) => `<path d="${d}"/>`).join('')}</g></g>`;
  // the glass seen edge-on darkens towards the rim (it reflects the dark room there)
  const fres = g.rad(0, 0, r, [[0, '#000', 0], [0.72, '#000', 0], [0.93, '#000', 0.28], [1, '#000', 0.45]]);
  // the cap: a short metal crown on the glass's neck, a rounded cylinder (a bright band where it
  // faces the light, dark under it), its rim cut into small prongs that grip the glass; a thin wire
  // loop bent through it, with its own highlight and shadow
  const capBox = `<path d="M${r - 7} -10.5 Q${r - 2} -12.5 ${r + 3} -11 L${r + 15} -9 Q${r + 17} 0 ${r + 15} 9 L${r + 3} 11 Q${r - 2} 12.5 ${r - 7} 10.5 Q${r - 9} 0 ${r - 7} -10.5Z"`;
  // its metal: shaded across the cap (a cylinder lying along x), bright on the side nearer the light;
  // its own gradient, laid across the cap itself (the shared helpers centre theirs on the ball)
  const capId = g.id('cap'), lightSide = facing(rot, 0, -1) >= 0 ? 1 : -1;
  const capStops: [number, string][] = [[0, '#5a3c0e'], [0.2, '#c99b3e'], [0.34, '#fff1c0'], [0.46, '#e2bd62'], [0.75, '#94681f'], [1, '#4e330c']];
  g.defs.push(`<linearGradient id="${capId}" gradientUnits="userSpaceOnUse" x1="0" y1="${-12 * lightSide}" x2="0" y2="${12 * lightSide}">${capStops.map(([off, c]) => `<stop offset="${off}" stop-color="${c}"/>`).join('')}</linearGradient>`);
  const band = `url(#${capId})`;
  const prongs = Array.from({length: 5}, (_, i) => { const y = -9 + i * 4.5; return `<path d="M${r - 6.5} ${f1(y - 1.9)} Q${r - 12} ${f1(y)} ${r - 6.5} ${f1(y + 1.9)}Z" fill="${band}" stroke="#5d3d0e" stroke-opacity=".45" stroke-width=".6"/>`; }).join('');
  const loopD = `M${r + 13} -3.2 C${r + 22} -10 ${r + 31} -6 ${r + 31} 0 C${r + 31} 6 ${r + 22} 10 ${r + 13} 3.2`;
  const [wx, wy] = toLoc(-0.6, -0.6);
  const cap = prongs + `${capBox} fill="${band}"/>${capBox} fill="none" stroke="#5d3d0e" stroke-opacity=".55" stroke-width=".8"/>
    <path d="M${r + 1} -10 Q${r - 1} 0 ${r + 1} 10 M${r + 9} -9.6 Q${r + 7.5} 0 ${r + 9} 9.6" fill="none" stroke="#5d3d0e" stroke-opacity=".35" stroke-width=".9"/>
    <path d="${loopD}" fill="none" stroke="#4e330c" stroke-width="2.6" stroke-linecap="round"/><path d="${loopD}" fill="none" stroke="#d9b45a" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${loopD}" fill="none" stroke="#fff6d4" stroke-opacity=".8" stroke-width=".7" stroke-linecap="round" transform="translate(${f1(wx)} ${f1(wy)})"/>`;
  const art = `<defs><clipPath id="${cid}"><circle r="${r - 1}"/></clipPath>${g.defs.join('')}</defs>
    ${dsk(3.5, 5, `<g fill="#000" opacity=".36" filter="url(#xm-b2)">${capBox}/></g>`)}${cap}
    <circle r="${r}" fill="${ball}"/><circle r="${r}" fill="${fres}"/><circle r="${r}" fill="${under}"/>
    <g clip-path="url(#${cid})">${win}<g transform="rotate(${f1(-rot)})"><circle cx="${f1(-0.6 * r)}" cy="${f1(-0.18 * r)}" r="2.2" fill="#fff" opacity=".95"/><circle cx="${f1(-0.6 * r)}" cy="${f1(-0.18 * r)}" r="5" fill="#fff" opacity=".25" filter="url(#xm-b2)"/>
      <path d="M${f1(0.05 * r)} ${f1(0.86 * r)} Q${f1(0.62 * r)} ${f1(0.66 * r)} ${f1(0.86 * r)} ${f1(0.05 * r)}" fill="none" stroke="${bounce}" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" filter="url(#xm-b4)"/></g></g>
    <circle r="${r - 0.8}" fill="none" stroke="${rim}" stroke-width="1.8"/><circle r="${r}" fill="none" stroke="${cd}" stroke-opacity=".5" stroke-width="1"/>`;
  return {art, sil: `<circle r="${r}"/>${capBox}/><path d="${loopD}" fill="none" stroke="#1a1008" stroke-width="2.6"/>`, cast: [17, 25, 13, 0.4], contact: [4, 6, 4, 0.5]};
};

/* ---------------- the string of fairy lights, lying in loops, a battery pack at one end ---------------- */

const BULBS: Record<FairyBulbs, string[]> = {multicolour: ['#ef4b4b', '#f6a623', '#f7d84a', '#4cc26a', '#4aa3e8', '#d46ad6'], 'warm white': ['#ffd27a', '#ffc35c', '#ffe3a0'], 'cool white': ['#cfe8ff', '#9fd0ff', '#e8f4ff']};
/** a bulb: from its holder on the cable, `an` degrees, 12.5 out to the middle of the glass (a small
 *  bulb, hardly wider than its holder) */
const BULB = {reach: 12.5, rx: 4.4, ry: 6.4};
type Bulb = {x: number; y: number; an: number; col: string; hx: number; hy: number};
type LightsGeom = {wire: string; hl: (rot: number) => string; bulbs: Bulb[]; pack: {x: number; y: number; a: number}; pk: string};
const GEOM = new Map<FairyBulbs, LightsGeom & {path: Tube}>();
/** where the cable lies, where its bulbs hang and where the battery pack is (the same whatever the light) */
const geomOf = (kind: FairyBulbs) => {
  if (GEOM.has(kind)) return GEOM.get(kind)!;
  const pal = BULBS[kind];
  const KP = [[-56, -92], [-26, -108], [16, -100], [52, -76], [66, -36], [44, -6], [2, -4], [-40, -22], [-68, 8], [-56, 46], [-18, 58], [28, 44], [58, 58], [70, 92], [46, 118], [4, 112], [-36, 96]];
  const pts: PathPt[] = [];
  for (let i = 0; i < KP.length - 1; i++) { // a smooth curve through the points (Catmull-Rom)
    const a = KP[Math.max(0, i - 1)], b = KP[i], c = KP[i + 1], d = KP[Math.min(KP.length - 1, i + 2)];
    for (let k = 0; k < 14; k++) {
      const t = k / 14, t2 = t * t, t3 = t2 * t, cr = (j: number) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3);
      pts.push({x: cr(0), y: cr(1)});
    }
  }
  pts.push({x: KP[KP.length - 1][0], y: KP[KP.length - 1][1]});
  const path = mkPath(pts), wire = poly(pts.map((p) => [p.x, p.y]));
  const bulbs: Bulb[] = [];
  const N = Math.floor((path.len - 60) / 34); // smaller bulbs, a little closer together
  for (let k = 0; k < N; k++) {
    const s = 46 + k * 34 + (hash(k) - 0.5) * 6, p = path.at(s), side = k % 2 ? 1 : -1, nx = p.ty * side, ny = -p.tx * side;
    const an = (Math.atan2(-nx, ny) * 180) / Math.PI + (hash(k + 5) - 0.5) * 26, a = rad(an);
    bulbs.push({x: p.x, y: p.y, an, col: pal[k % pal.length], hx: p.x - Math.sin(a) * BULB.reach, hy: p.y + Math.cos(a) * BULB.reach});
  }
  // the battery pack the string comes out of, lying behind its start
  const t0 = path.at(0), pa = (Math.atan2(t0.ty, t0.tx) * 180) / Math.PI, px = t0.x - t0.tx * 31, py = t0.y - t0.ty * 31;
  const g: LightsGeom & {path: Tube} = {path, wire, bulbs, pack: {x: px, y: py, a: pa}, pk: `translate(${f1(px)} ${f1(py)}) rotate(${f1(pa)})`,
    hl: (rot) => { const out: number[][] = []; for (let s = 0; s <= path.len; s += 3) { const p = path.at(s), q = 0.75 * facing(rot, p.ty, -p.tx); out.push([p.x + p.ty * q, p.y - p.tx * q]); } return poly(out); }};
  GEOM.set(kind, g);
  return g;
};

const lights = (rot: number, key: string, o: {bulbs: FairyBulbs}): Drawn => {
  const g = grads(key, rot), geom = geomOf(o.bulbs);
  // the bulbs: a rubber holder clipped on the cable and the glass bulb standing out from it to one side
  let bulbs = '', bulbSil = '';
  geom.bulbs.forEach((b) => {
    const th = rad(rot + b.an), v = [-Math.sin(th) * BULB.reach, Math.cos(th) * BULB.reach]; // from the holder to the middle of its bulb, in the light's frame
    // the bulb's glint, towards the light (its offset in the light's frame, turned into the bulb's own)
    const ga = rad(-(rot + b.an)), gx = -2.6 * Math.cos(ga) + 3.4 * Math.sin(ga), gy = -2.6 * Math.sin(ga) - 3.4 * Math.cos(ga);
    const shade = g.rad(v[0] - 2, v[1] - 2.6, 9, [[0, '#fff', 0.5], [0.45, '#fff', 0], [1, '#000', 0.45]], b.an);
    const holder = g.lin([[0, '#587a62'], [1, '#18241d']], 7, b.an), E = `<ellipse cx="0" cy="${BULB.reach}" rx="${BULB.rx}" ry="${BULB.ry}"`;
    bulbs += `<g transform="translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.an)})"><rect x="-3.6" y="-3.2" width="7.2" height="9.4" rx="1.8" fill="${holder}"/>
      ${E} fill="${mix(b.col, '#59605b', 0.38)}"/>${E} fill="${shade}"/>${E} fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>
      <ellipse cx="${f1(gx * 0.6)}" cy="${f1(BULB.reach + gy * 0.6)}" rx="1.2" ry="1.8" fill="#fff" opacity=".65"/></g>`;
    bulbSil += `<g transform="translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.an)})"><rect x="-3.6" y="-3.2" width="7.2" height="9.4" rx="1.8"/>${E}/></g>`;
  });
  // the battery pack: its switch (a slot; the knob slides in it, ambient.ts draws it) under the
  // OFF / ON legend, clear of the pack's seam and the cable
  const pa = geom.pack.a;
  const pack = `<g transform="${geom.pk}"><rect x="-30" y="-17" width="60" height="34" rx="7" fill="${g.lin([[0, '#f5f0e6'], [0.5, '#d9d3c5'], [1, '#aaa392']], 40, pa)}"/>
    <rect x="-30" y="-17" width="60" height="34" rx="7" fill="${g.shade(40, pa)}"/><path d="M-12 -17 V17" stroke="#7d7767" stroke-opacity=".5" stroke-width="1.2"/>
    <rect x="-5" y="-4" width="20" height="8" rx="4" fill="#6c6759" opacity=".6"/>
    <text x="-1" y="12" font-family="Arial, Helvetica, sans-serif" font-size="4.6" font-weight="700" text-anchor="middle" fill="#5e594c">OFF</text>
    <text x="11" y="12" font-family="Arial, Helvetica, sans-serif" font-size="4.6" font-weight="700" text-anchor="middle" fill="#5e594c">ON</text>
    <rect x="-29.2" y="-16.2" width="58.4" height="32.4" rx="6.6" fill="none" stroke="${g.lite(40, pa)}" stroke-width="1.8"/><rect x="26" y="-5" width="6" height="10" rx="2" fill="#27382c"/></g>`;
  const art = `${g.out()}${pack}<path d="${geom.wire}" fill="none" stroke="#1d4a2c" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${geom.hl(rot)}" fill="none" stroke="#86bd93" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>${bulbs}`;
  return {art, sil: `<path d="${geom.wire}" fill="none" stroke="#1a1008" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="${geom.pk}"><rect x="-30" y="-17" width="60" height="34" rx="7"/></g>${bulbSil}`,
    cast: [5, 8, 6, 0.34], contact: [1.4, 2, 2, 0.5]};
};

/* ---------------- the five objects, as props.ts lays them ---------------- */

const kit = <L extends object>(kind: string, defaults: Required<L>, make: (rot: number, key: string, o: Required<L>) => Drawn) => (look: L = {} as L): string => {
  const o = {...defaults, ...Object.fromEntries(Object.entries(look).filter(([, v]) => v !== undefined))} as Required<L>, rot = turnOf();
  return laid(make(rot, keyOf(kind, rot, o), o));
};
/** a candy cane (stripes red | green), a wrapped present (paper, ribbon), a sprig of pine (with its cone or
 *  not), a glass bauble (colour) and a string of fairy lights (bulbs; `on` and `twinkle` are the live
 *  part, ambient.ts) */
export const candyCane = kit<CaneLook>('cane', {stripes: 'red'}, cane);
export const wrappedPresent = kit<PresentLook>('pres', {paper: 'red', ribbon: 'gold'}, present);
export const pineSprig = kit<SprigLook>('sprg', {cone: true}, sprig);
export const glassBauble = kit<BaubleLook>('bubl', {colour: 'red'}, bauble);
export const fairyLights = (look: LightsLook = {}): string => {
  const o = {bulbs: look.bulbs ?? 'multicolour'}, rot = turnOf();
  return laid(lights(rot, keyOf('lite', rot, o), o));
};

/* ---------------- the lights, live (drawn every frame by ambient.ts) ---------------- */

/** the lights' defaults: lit, twinkling */
export const LIGHTS = {bulbs: 'multicolour' as FairyBulbs, on: true, twinkle: true};
const LIVE_COLOURS = [...new Set(Object.values(BULBS).flat())];
const live = (c: string) => c.slice(1);
/** the lit bulbs' gradients (in ambient.ts AMBIENT_DEFS): the glass's lit core and the soft pool of
 *  its colour round it */
export const XMAS_LIVE_DEFS = LIVE_COLOURS.map((col) => `
  <radialGradient id="xm-lh-${live(col)}"><stop offset="0" stop-color="${col}" stop-opacity=".9"/><stop offset=".35" stop-color="${col}" stop-opacity=".38"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>
  <radialGradient id="xm-lc-${live(col)}" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${mix(col, '#ffffff', 0.55)}"/><stop offset="1" stop-color="${col}"/></radialGradient>`).join('');

/** a bulb's brightness (0..1) `t` seconds in: its own slow rhythm (a smoothed sine, never fully dark),
 *  `lvl` how far the lights are on, `amp` how much they twinkle (0: steady); a function of the time only */
export const bulbLevel = (i: number, t: number, lvl: number, amp: number) => {
  const per = 2.6 + 2.4 * hash(i + 3), x = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / per + hash(i + 9) * 6.283), w = 0.22 + 0.78 * x * x * (3 - 2 * x);
  return lvl * (1 - amp * (1 - w));
};

/** the lit bulbs of a string, in the object's own coordinates: `glow`, a pool of each bulb's colour
 *  on the desk (to be screened over everything, stronger the darker the room: `dark` 0..1), and
 *  `cores`, the glass itself lit; `t` seconds, `lvl` and `amp` as bulbLevel */
export const fairyLit = (bulbs: FairyBulbs, t: number, lvl: number, amp: number, dark: number): {glow: string; cores: string} => {
  let glow = '', cores = '';
  geomOf(bulbs).bulbs.forEach((b, i) => {
    const l = bulbLevel(i, t, lvl, amp);
    if (l <= 0.0005) return;
    glow += `<circle cx="${f1(b.hx)}" cy="${f1(b.hy)}" r="32" fill="url(#xm-lh-${live(b.col)})" opacity="${f4(l * (0.22 + 0.78 * dark) * 0.9)}"/>`;
    cores += `<g opacity="${f4(l)}" transform="translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.an)})"><ellipse cx="0" cy="${BULB.reach}" rx="${BULB.rx}" ry="${BULB.ry}" fill="url(#xm-lc-${live(b.col)})"/></g>`;
  });
  return {glow, cores};
};

/** the pack's switch knob, in the object's own coordinates, `lvl` (0..1) of the way from OFF to ON
 *  (the desk drawing has its slot) */
export const fairySwitch = (bulbs: FairyBulbs, lvl: number): string =>
  `<g transform="${geomOf(bulbs).pk}"><rect x="${f4(-4 + 10 * lvl)}" y="-3" width="8" height="6" rx="3" fill="#f2eee4"/></g>`;

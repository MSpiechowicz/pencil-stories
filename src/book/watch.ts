// A watch lying on the desk whose hands keep the story's time (pure, no React), ported from the
// approved mockup (scripts/mockups/template.html, section 5b, buildWatch). Two kinds: a wristwatch
// with leather straps and a pocket watch with a chain. The case, dial and straps are a desk object
// (props.ts 'watch', 'pocket-watch'; drawn here, built with the light like the desk's own pieces);
// the hands move, so ambient.ts draws them every frame over the dial (watchHands).
// - Its own coordinates: the dial's centre at 0, 0, twelve o'clock up (-y).
// - The light comes from the top left by default: every shadow (the case and straps on the desk,
//   the case rim and the hands on the dial) is offset down-right with the light's turn (desk.ts sv,
//   shadowAt), and the hands' two facets are shaded by how each faces the light as the hand turns.
// - No clipPath or gradient here is different between two watches with the same look, so two can
//   lie on one desk.
import {shadowAt, sv} from './desk';

export type WatchKind = 'wristwatch' | 'pocket watch';
export type WatchDial = 'cream' | 'white' | 'black';
export type WatchStrap = 'tan' | 'brown' | 'black';
/** how the watch looks (props.ts PropOptions.watch) */
export type WatchLook = {dial?: WatchDial; strap?: WatchStrap};

export const DIALS: Record<WatchDial, {face: string; edge: string; mark: string; hand: string; lume: string | null; sec: string}> = {
  cream: {face: '#f3ead3', edge: '#d9cba7', mark: '#2c2a26', hand: '#23252a', lume: null, sec: '#d2463c'},
  white: {face: '#fbfbf8', edge: '#d8d9d4', mark: '#1f2226', hand: '#1c2a4a', lume: null, sec: '#d2463c'},
  black: {face: '#1d1f22', edge: '#0c0d0e', mark: '#f1eee6', hand: '#f1eee6', lume: '#e9f1d2', sec: '#e8a33c'},
};
/** leather, its edge and seams, its light thread */
export const STRAPS: Record<WatchStrap, [string, string, string]> = {tan: ['#b9824a', '#8c5a2b', '#e2b98a'], brown: ['#6b4026', '#45271a', '#9a6a48'], black: ['#2a2624', '#121010', '#55504c']};

/** the case and dial sizes of each kind */
export const WATCH = {wristwatch: {R: 80, dial: 66}, 'pocket watch': {R: 100, dial: 88}} as const;
/** where the pocket watch's small seconds dial sits, below the centre */
export const SUB_Y = 42;

const f2 = (v: number) => v.toFixed(2);
const f4 = (v: number) => v.toFixed(4);

/** the watch's gradients and blurs (in props.ts PROP_DEFS) */
export const WATCH_DEFS = `
  <linearGradient id="wt-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f8"/><stop offset=".45" stop-color="#b7bec6"/><stop offset="1" stop-color="#6c737b"/></linearGradient>
  <linearGradient id="wt-steelR" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#eef1f4"/><stop offset=".5" stop-color="#aab1b9"/><stop offset="1" stop-color="#7a828a"/></linearGradient>
  <linearGradient id="wt-steelV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#8d949c"/></linearGradient>
  <linearGradient id="wt-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeab0"/><stop offset=".45" stop-color="#d2a548"/><stop offset="1" stop-color="#7f5a1c"/></linearGradient>
  <linearGradient id="wt-goldR" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f6dc95"/><stop offset=".5" stop-color="#c69636"/><stop offset="1" stop-color="#8f6826"/></linearGradient>
  <filter id="wt-cast" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="wt-flat" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>
  <filter id="wt-contact" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.3"/></filter>
  <filter id="wt-rim" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
  <filter id="wt-glint" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>`;

/* ---------------- the dial ---------------- */

/** the minute track, the hour marks (with glowing dots on a black dial), or Roman numerals */
const marks = (D: (typeof DIALS)[WatchDial], R: number, roman: boolean) => {
  let s = '';
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, big = i % 5 === 0, q = i % 15 === 0;
    if (roman && big) continue;
    const r0 = big ? R - (q ? 17 : 13) : R - 4.5, w = big ? (q ? 5.5 : 3.6) : 1.2;
    s += `<path d="M${f2(Math.sin(a) * r0)} ${f2(-Math.cos(a) * r0)} L${f2(Math.sin(a) * (R - 1))} ${f2(-Math.cos(a) * (R - 1))}" stroke="${D.mark}" stroke-width="${w}"/>`;
    if (big && D.lume) s += `<circle cx="${f2(Math.sin(a) * (R - 22))}" cy="${f2(-Math.cos(a) * (R - 22))}" r="${q ? 3.2 : 2.4}" fill="${D.lume}" opacity=".85"/>`;
  }
  // a pocket watch's numerals, turned to the centre; VI gives way to the small seconds dial
  if (roman) ['XII', 'I', 'II', 'III', 'IIII', 'V', '', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => {
    if (!n) return;
    const a = (i * 30 * Math.PI) / 180, r = R - 15, x = Math.sin(a) * r, y = -Math.cos(a) * r;
    s += `<text x="${f2(x)}" y="${f2(y + 6)}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${n.length > 3 ? 13 : 16}" fill="${D.mark}" transform="rotate(${i * 30} ${f2(x)} ${f2(y)})">${n}</text>`;
  });
  return s;
};

/** the case (a ring of metal round the dial), the dial with its marks, the rim's shadow on the dial
 *  and the glass's soft sheen; the hands are drawn by ambient.ts */
const caseAndDial = (pocket: boolean, D: (typeof DIALS)[WatchDial]) => {
  const {R, dial} = WATCH[pocket ? 'pocket watch' : 'wristwatch'];
  const metal = pocket ? 'url(#wt-gold)' : 'url(#wt-steel)', metalR = pocket ? 'url(#wt-goldR)' : 'url(#wt-steelR)', rim = pocket ? '#6b4a16' : '#5d646c';
  const [rx, ry] = sv(5, 7);
  const sub = pocket ? `<circle cy="${SUB_Y}" r="19" fill="none" stroke="${D.mark}" stroke-width="1" opacity=".7"/>` + Array.from({length: 12}, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    return `<path d="M${f2(Math.sin(a) * 15)} ${f2(SUB_Y - Math.cos(a) * 15)} L${f2(Math.sin(a) * 18.5)} ${f2(SUB_Y - Math.cos(a) * 18.5)}" stroke="${D.mark}" stroke-width="1"/>`; }).join('') : '';
  return `<circle r="${R}" fill="${metal}"/><circle r="${R}" fill="none" stroke="${rim}" stroke-width="1.6"/>
    <circle r="${R - 8}" fill="${metalR}"/>
    <clipPath id="wt-dial-${dial}"><circle r="${dial}"/></clipPath>
    <circle r="${dial}" fill="${D.face}"/>
    <g clip-path="url(#wt-dial-${dial})">${marks(D, dial, pocket)}${sub}
      ${pocket ? '' : `<text y="${f2(dial * 0.42)}" text-anchor="middle" font-family="Georgia, serif" font-size="9" letter-spacing="2" fill="${D.mark}" opacity=".7">QUARTZ</text>`}
      <circle r="${dial + 14}" fill="none" stroke="#000" stroke-width="22" opacity=".3" filter="url(#wt-rim)" transform="translate(${f4(rx)} ${f4(ry)})"/>
    </g>
    <circle r="${dial}" fill="none" stroke="${D.edge}" stroke-width="1.5"/>`;
};
/** the glass's sheen, top left: over the hands (ambient.ts draws it after them) */
export const glint = (pocket: boolean, dark: boolean) => {
  const r = WATCH[pocket ? 'pocket watch' : 'wristwatch'].dial;
  return `<path d="M${f2(-r * 0.78)} ${f2(-r * 0.3)} A${f2(r * 0.84)} ${f2(r * 0.84)} 0 0 1 ${f2(r * 0.3)} ${f2(-r * 0.78)}" fill="none" stroke="#fff" stroke-width="${pocket ? 16 : 12}" stroke-linecap="round" opacity="${dark ? 0.07 : 0.16}" filter="url(#wt-glint)"/>`;
};

/* ---------------- the two kinds ---------------- */

/** a wristwatch, open: the buckle side short, the tail with its holes about half as long again */
export const wristwatch = (o: WatchLook = {}): string => {
  const D = DIALS[o.dial ?? 'cream'], [sc, sd, sl] = STRAPS[o.strap ?? 'tan'];
  const {R} = WATCH.wristwatch, metal = 'url(#wt-steel)', rim = '#5d646c';
  let flat = '';
  const strap = (dir: number) => {
    const y0 = dir * 70, y1 = dir < 0 ? -215 : 370, w0 = 38, w1 = 33;
    const d = dir < 0 ? `M${-w0} ${y0} L${-w1} ${y1 + 8} Q${-w1} ${y1} ${-w1 + 8} ${y1} L${w1 - 8} ${y1} Q${w1} ${y1} ${w1} ${y1 + 8} L${w0} ${y0}Z`
      : `M${-w0} ${y0} L${-w1} ${y1 - 40} Q${-w1 + 4} ${y1 - 6} 0 ${y1} Q${w1 - 4} ${y1 - 6} ${w1} ${y1 - 40} L${w0} ${y0}Z`;
    // the buckle: a steel frame a little wider than the strap; the strap's end is folded round its
    // near bar, the tongue is hinged on that bar and lies across the frame onto its far side
    const bx = w1 + 8, by = y1 + 2, bt = y1 - 56, br = 15;
    const frame = `M${-bx} ${by} V${bt + br} Q${-bx} ${bt} ${-bx + br} ${bt} H${bx - br} Q${bx} ${bt} ${bx} ${bt + br} V${by} Z`;
    flat += `<path d="${d}"/>` + (dir < 0 ? `<path d="${frame}" fill="none" stroke="#1a1008" stroke-width="10"/>` : '');
    // the stitching: one thread colour on both edges, with its tiny shadow
    const [tx, ty] = sv(0.8, 1.2);
    const stitch = (x0: number, x1: number) => `<path d="M${f2(x0 + tx)} ${f2(y0 + ty)} L${f2(x1 + tx)} ${f2(y1 - dir * 30 + ty)}" stroke="#000" stroke-width="2" stroke-dasharray="7 6" opacity=".22"/>
      <path d="M${x0} ${y0} L${x1} ${y1 - dir * 30}" stroke="${sl}" stroke-width="2" stroke-dasharray="7 6" opacity=".9"/>`;
    let s = `<path d="${d}" fill="${sc}"/><path d="${d}" fill="none" stroke="${sd}" stroke-width="2.5"/>
      ${stitch(-w0 + 7, -w1 + 7)}${stitch(w0 - 7, w1 - 7)}
      <path d="M${-w0 + 2} ${y0} L${-w1 + 2} ${y1 - dir * 14}" stroke="#fff" stroke-width="3" opacity=".14"/>`;
    // punched holes: the hole, the leather pressed down round it, its shaded near wall and lit far wall
    if (dir > 0) for (let k = 0; k < 6; k++) {
      const hy = y1 - 80 - k * 26;
      s += `<ellipse cy="${hy}" rx="6.4" ry="5.6" fill="none" stroke="${sd}" stroke-width="1.6" opacity=".55"/><ellipse cy="${hy}" rx="4.4" ry="3.8" fill="#1c120b"/>
        <path d="M-4.2 ${hy + 1.2} A4.4 3.8 0 0 0 3.2 ${hy + 2.6}" fill="none" stroke="${sl}" stroke-width="1.3" opacity=".7"/>
        <path d="M-3.4 ${hy - 2.4} A4.4 3.8 0 0 1 3.8 ${hy - 1.4}" fill="none" stroke="#000" stroke-width="1.4" opacity=".55"/>`;
    }
    else {
      const [gx, gy] = sv(3, 4);
      s += `<rect x="${-w1 - 3}" y="${y1 + 30}" width="${2 * w1 + 6}" height="14" rx="5" fill="${sc}" stroke="${sd}" stroke-width="2"/>
        <path d="M${-w1} ${y1 + 32.5} H${w1}" stroke="#fff" stroke-width="1.6" opacity=".22"/><path d="M${-w1} ${y1 + 41.5} H${w1}" stroke="#000" stroke-width="1.6" opacity=".2"/>
        <path d="${frame}" fill="none" stroke="${rim}" stroke-width="9.5" stroke-linejoin="round"/>
        <path d="${frame}" fill="none" stroke="url(#wt-steelV)" stroke-width="7" stroke-linejoin="round"/>
        <path d="M${-bx - 1.5} ${by - 6} V${bt + br} Q${-bx - 1.5} ${bt - 1.5} ${-bx + br} ${bt - 1.5} H${bx - br}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75"/>
        <path d="M${bx + 1.5} ${bt + br} V${by - 6}" fill="none" stroke="#000" stroke-width="1.4" opacity=".3"/>
        <path d="M${-w1 + 1} ${by - 8} Q0 ${by - 11} ${w1 - 1} ${by - 8} L${w1 - 1} ${by + 8} L${-w1 + 1} ${by + 8}Z" fill="${sc}" stroke="${sd}" stroke-width="1.8"/>
        <path d="M${-w1 + 3} ${by - 7.5} Q0 ${by - 10} ${w1 - 3} ${by - 7.5}" fill="none" stroke="#fff" stroke-width="1.5" opacity=".3"/>
        <path d="M${-w1 + 2} ${by + 9} H${w1 - 2}" stroke="#000" stroke-width="2" opacity=".25"/>
        <path d="M0 ${by + 1} L0 ${bt - 1.5}" transform="translate(${f4(gx * 0.4)} ${f4(gy * 0.4)})" stroke="#000" stroke-width="6" stroke-linecap="round" opacity=".22"/>
        <path d="M-2.6 ${by - 2} L-1.8 ${bt - 4} Q0 ${bt - 7} 1.8 ${bt - 4} L2.6 ${by - 2}Z" fill="url(#wt-steel)" stroke="${rim}" stroke-width="1"/>
        <path d="M-1 ${by - 3} L-0.6 ${bt - 3}" stroke="#fff" stroke-width="1" opacity=".6"/>`;
    }
    return s;
  };
  const lug = (dir: number, sx: number) => `M${sx * 36} ${dir * 62} L${sx * 38} ${dir * 88} L${sx * 50} ${dir * 88} L${sx * 55} ${dir * 56}Z`;
  const lugs = [-1, 1].flatMap((dir) => [-1, 1].map((sx) => lug(dir, sx)));
  const parts = strap(-1) + strap(1) + lugs.map((d) => `<path d="${d}" fill="${metal}" stroke="${rim}" stroke-width="1.2"/>`).join('') +
    `<rect x="${R - 2}" y="-11" width="20" height="22" rx="4" fill="${metal}" stroke="${rim}" stroke-width="1.2"/><path d="M${R + 4} -9 V9 M${R + 9} -9 V9 M${R + 14} -9 V9" stroke="${rim}" stroke-width="1" opacity=".6"/>`;
  const caseSh = `<circle r="${R}"/><rect x="${R - 2}" y="-11" width="20" height="22" rx="4"/>` + lugs.map((d) => `<path d="${d}"/>`).join('');
  return shadows(caseSh, flat) + `<g>${parts}${caseAndDial(false, D)}</g>`;
};

/** a pocket watch with its bow at twelve and a chain lying off to one side (`side` -1: to the
 *  left), its links alternately flat and on edge, ending in a T-bar; one link stands on edge
 *  through the bow */
export const pocketWatch = (o: WatchLook = {}, side: 1 | -1 = 1): string => {
  const D = DIALS[o.dial ?? 'cream'];
  const {R} = WATCH['pocket watch'], metal = 'url(#wt-gold)', rim = '#6b4a16';
  // the chain: links every 15 units along a loose curve from the bow, alternately flat (open
  // rings) and on edge (seen from above, a bar through the flat ones); the flat ones are drawn first,
  // so each bar lies across the rings it joins
  const B = [[0, -172], [side * 10, -262], [side * 170, -150], [side * 150, 50]];
  const bz = (t: number, k: number) => (1 - t) ** 3 * B[0][k] + 3 * (1 - t) ** 2 * t * B[1][k] + 3 * (1 - t) * t * t * B[2][k] + t ** 3 * B[3][k];
  const pts: [number, number][] = [];
  for (let i = 0; i <= 400; i++) pts.push([bz(i / 400, 0), bz(i / 400, 1)]);
  const links: {x: number; y: number; a: number}[] = [];
  for (let i = 1, run = 0, next = 0; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    while (run + d >= next) {
      const k = (next - run) / d, x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k;
      links.push({x, y, a: (Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180) / Math.PI});
      next += 15;
    }
    run += d;
  }
  if (links.length % 2 === 0) links.pop(); // it ends on a flat ring, which the T-bar hangs from
  const ring = (l: {x: number; y: number; a: number}, ry: number, w: number) =>
    `<ellipse cx="${f2(l.x)}" cy="${f2(l.y)}" rx="10" ry="${ry}" fill="none" stroke="${metal}" stroke-width="${w}" transform="rotate(${f2(l.a)} ${f2(l.x)} ${f2(l.y)})"/>`;
  const flats = links.filter((_, i) => i % 2 === 0), edges = links.filter((_, i) => i % 2 === 1);
  // the T-bar at the free end: a small ring from the last link, and a bar across the chain's way
  const end = links[links.length - 1], ea = (end.a * Math.PI) / 180;
  const tx = end.x + Math.cos(ea) * 15, ty = end.y + Math.sin(ea) * 15, bx = end.x + Math.cos(ea) * 27, by = end.y + Math.sin(ea) * 27;
  const tbar = `<ellipse cx="${f2(tx)}" cy="${f2(ty)}" rx="7" ry="2.2" fill="none" stroke="${metal}" stroke-width="3.4" transform="rotate(${f2(end.a)} ${f2(tx)} ${f2(ty)})"/>
    <g transform="translate(${f2(bx)} ${f2(by)}) rotate(${f2(end.a + 90)})"><rect x="-24" y="-4" width="48" height="8" rx="4" fill="${metal}" stroke="${rim}" stroke-width="1"/>
    <circle cx="-24" r="5.5" fill="${metal}" stroke="${rim}" stroke-width="1"/><circle cx="24" r="5.5" fill="${metal}" stroke="${rim}" stroke-width="1"/><rect x="-6" y="-5.5" width="12" height="11" rx="3" fill="${metal}" stroke="${rim}" stroke-width="1"/></g>`;
  const chain = flats.map((l) => ring(l, 6, 3.4)).join('') + edges.map((l) => ring(l, 2.2, 3.8)).join('') + tbar;
  const chainSh = links.map((l) => `<ellipse cx="${f2(l.x)}" cy="${f2(l.y)}" rx="11" ry="7" transform="rotate(${f2(l.a)} ${f2(l.x)} ${f2(l.y)})"/>`).join('') +
    `<g transform="translate(${f2(bx)} ${f2(by)}) rotate(${f2(end.a + 90)})"><rect x="-30" y="-6" width="60" height="12" rx="6"/></g>`;
  // the joining link stands on edge through the top of the bow: from above, a bar lying across the
  // bow's wire, its top end held in the chain's first ring
  const [jx, jy] = sv(1.2, 1.8);
  const join = `<rect x="-2.2" y="-174" width="4.4" height="28" rx="2.2" fill="#000" opacity=".25" transform="translate(${f4(jx)} ${f4(jy)})"/>
    <rect x="-2.6" y="-174" width="5.2" height="28" rx="2.6" fill="${metal}" stroke="${rim}" stroke-width=".8"/>`;
  const parts = chain + `<circle cy="-128" r="24" fill="none" stroke="${metal}" stroke-width="7"/><circle cy="-128" r="24" fill="none" stroke="${rim}" stroke-width="1" opacity=".5"/>` + join +
    `<rect x="-13" y="-112" width="26" height="16" rx="4" fill="${metal}" stroke="${rim}" stroke-width="1.2"/><path d="M-9 -110 V-98 M-4 -110 V-98 M1 -110 V-98 M6 -110 V-98" stroke="${rim}" stroke-width="1" opacity=".6"/>`;
  const flat = chainSh + `<rect x="-4" y="-176" width="8" height="32" rx="4"/>`;
  const caseSh = `<circle r="${R}"/><circle cy="-128" r="24" fill="none" stroke="#1a1008" stroke-width="8"/><rect x="-13" y="-112" width="26" height="16"/>`;
  return shadows(caseSh, flat) + `<g>${parts}${caseAndDial(true, D)}</g>`;
};

/** the case stands up (a longer, softer shadow); the straps and chain lie flat (a short, tight
 *  one); both have a contact shadow close under their edge */
const shadows = (caseSh: string, flat: string) => {
  const [cx, cy] = sv(9, 13), [fx, fy] = sv(3, 4.5), [tx, ty] = sv(1.5, 2.2);
  return `<g transform="translate(${f4(cx)} ${f4(cy)})" filter="url(#wt-cast)" opacity=".38" fill="#1a1008">${caseSh}</g>
    <g transform="translate(${f4(fx)} ${f4(fy)})" filter="url(#wt-flat)" opacity=".34" fill="#1a1008">${flat}</g>
    <g transform="translate(${f4(tx)} ${f4(ty)})" filter="url(#wt-contact)" opacity=".45" fill="#1a1008">${caseSh}${flat}</g>`;
};

/* ---------------- the hands (drawn every frame by ambient.ts) ---------------- */

const mixHex = (a: string, b: string, t: number) => {
  const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
/** a dauphine hand: a long point, widest a little out from the centre, split down the middle into
 *  two facets; `k`: how much the left facet faces the light (0..1) */
const dauphine = (lo: string, hi: string, k: number, L: number, w: number, sh: number, t: number, flat?: string) =>
  `<path d="M0 ${f2(-L)} L${f2(-w)} ${f2(-sh)} L${f2(-w * 0.5)} ${f2(t)} L0 ${f2(t)}Z" fill="${flat ?? mixHex(lo, hi, k)}"/>` +
  `<path d="M0 ${f2(-L)} L${f2(w)} ${f2(-sh)} L${f2(w * 0.5)} ${f2(t)} L0 ${f2(t)}Z" fill="${flat ?? mixHex(lo, hi, 1 - k)}"/>`;

/** a quartz tick: a quick step with a touch of recoil, over about three frames (f: the second's fraction) */
const tickE = (f: number) => { const k = f / 0.09; return k >= 1 ? 1 : 1 - (1 - k) ** 3 + 0.12 * Math.sin(Math.PI * k); };

export type WatchOnDesk = {x: number; y: number; rot: number; scale: number; pocket: boolean; dial: WatchDial; seconds: 'tick' | 'sweep' | 'off'};
/**
 * The hands of a watch lying on the desk, at `minutes` past midnight (any real number) and `secs`
 * seconds (the second hand), with their shadows on the dial and the glass's sheen over them.
 * `turn`: how far the light has turned the shadows (desk.ts shadowAt), which also decides how the
 * hands' facets catch the light.
 */
export const watchHands = (w: WatchOnDesk, minutes: number, secs: number, turn: number): string => {
  const D = DIALS[w.dial], r = WATCH[w.pocket ? 'pocket watch' : 'wristwatch'].dial;
  const h = ((((minutes / 60) % 12) + 12) % 12) * 30, m = (((minutes % 60) + 60) % 60) * 6;
  const sa = w.seconds === 'sweep' ? (secs % 60) * 6 : ((Math.floor(secs) % 60) + tickE(secs % 1)) * 6;
  // the light's direction: the shadows fall at SHADOW0 + turn (mood.ts), the light comes from the other way
  const S = Math.atan2(40, 26) + turn;
  const lit = (a: number) => 0.5 + 0.5 * Math.cos(((w.rot + a) * Math.PI) / 180 - S);
  const lo = mixHex(D.hand, '#000000', 0.35), hi = D.hand === '#f1eee6' ? '#ffffff' : mixHex(D.hand, '#ffffff', 0.4);
  const hour = (flat?: string) => dauphine(lo, hi, lit(h), r * 0.6, r * 0.094, r * 0.15, r * 0.13, flat);
  const minute = (flat?: string) => dauphine(lo, hi, lit(m), r * 0.86, r * 0.072, r * 0.18, r * 0.16, flat);
  const second = (c: string) => w.pocket
    ? `<path d="M0 4 V-15" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle r="2.4" fill="${c}"/>`
    : `<path d="M0 16 V${-(r - 10)}" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><circle cy="12" r="3.4" fill="${c}"/>`;
  const sub = w.pocket ? SUB_Y : 0;
  // each hand turned about its own centre (the pocket watch's seconds about the small dial's)
  const set = (flat: string | undefined, secC: string) =>
    `<g transform="rotate(${f4(h)})">${hour(flat)}</g><g transform="rotate(${f4(m)})">${minute(flat)}</g>` +
    (w.seconds === 'off' ? '' : `<g transform="translate(0 ${sub}) rotate(${f4(sa)})">${second(secC)}</g>`);
  const [dx, dy] = shadowAt(1.8, 2.6, turn);
  const place = `translate(${f4(w.x)} ${f4(w.y)}) rotate(${f4(w.rot)})${w.scale !== 1 ? ` scale(${f4(w.scale)})` : ''}`;
  // the shadows: offset in desk space, then the watch's own turn (the offset turned back by it)
  const a = (-w.rot * Math.PI) / 180, k = 1 / w.scale;
  const lx = (dx * Math.cos(a) - dy * Math.sin(a)) * k, ly = (dx * Math.sin(a) + dy * Math.cos(a)) * k;
  const cap = `<circle r="5.5" fill="${D.hand}"/><circle r="2.2" fill="${w.seconds === 'off' || w.pocket ? D.hand : D.sec}"/>`;
  return `<g transform="${place}"><g transform="translate(${f4(lx)} ${f4(ly)})" filter="url(#amb-hand)" opacity=".3">${set('#000', '#000')}</g>` +
    `${set(undefined, D.sec)}${cap}${glint(w.pocket, !!D.lume)}</g>`;
};

/* ---------------- the story's time ---------------- */

/** 'HH:MM' or 'HH:MM:SS' as minutes past midnight (fractional with seconds) */
export const minutesOf = (t: string): number => {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t.trim());
  if (!m) throw new Error(`watch: "${t}" is not a time like 21:40 or 21:40:15`);
  return Number(m[1]) * 60 + Number(m[2]) + Number(m[3] ?? 0) / 60;
};

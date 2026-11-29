// The desk the book lies on, and the book's leather boards (pure, no React): walnut planks, loose
// used notes with coffee rings and grime, a mug, a pencil with its shavings, an eraser, a paper
// ball, a paperclip; the two leather boards with stitching and brass corners, the elastic band and
// the ribbon marker. Everything is fixed SVG text, built once from seeded random numbers, so every
// frame of a film is identical.
//
// Light comes from the top left: every object casts its shadow down and to the right. With mood
// lighting (mood.ts) the light moves: every shadow offset is then turned by the light's turn from
// that default (`lit`, `shadowAt`), in desk space, whichever way its object lies. Highlights drawn
// on the objects stay lit from the top left.
// Book coordinates as in Book.tsx: the spine is x = 0, the pages run y = 0..PH, x = -PW..PW.

export const PW = 1000;
export const PH = 1300;

/** one leather board: width (spine to outer edge), top and height */
export const BW = PW + 56;
export const BY = -34;
export const BH = PH + 90;
/** the elastic band is fixed to the back board this far in from its outer edge */
export const BAND_X = BW - 190;

const COVER = '#6b432b';
const COVER_DARK = '#4b2d1c';
const RIBBON = '#b23a32';
const PAPER = '#fbfaf6';

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a: number, b: number) => a + (b - a) * rnd();
const f1 = (v: number) => v.toFixed(1);

/** how far the light has turned the shadows from the default down-right, radians (set by `lit`
 *  while a scene is built; 0 builds exactly the original desk) */
let LR = 0;
/** a shadow's offset turned by `turn` radians; at 0 the very same numbers, so the default scene
 *  stays byte for byte as it was */
export const shadowAt = (dx: number, dy: number, turn: number): [number, number] =>
  turn === 0 ? [dx, dy] : [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];
// (an offset written in a turned object's own space turns the same way on the desk: 2D turns commute)
const sv = (dx: number, dy: number) => shadowAt(dx, dy, LR);
/** build part of the scene with its shadows turned by `turn` radians */
export const lit = <T>(turn: number, build: () => T): T => {
  const was = LR;
  LR = turn;
  try { return build(); } finally { LR = was; }
};

/* ---------------- shared definitions ---------------- */

const spineStops = Array.from({length: 31}, (_, i) => {
  const t = i / 30;
  const d = Math.abs(t - 0.5) * 2;
  return `<stop offset="${t}" stop-color="#5b5046" stop-opacity="${(0.1 * (1 - d) ** 2 + 0.16 * Math.exp(-d / 0.045)).toFixed(3)}"/>`;
}).join('');

/** filters and gradients used by the desk, the boards and the turning sheets (the drop shadows
 *  follow the light, see `lit`) */
export const deskDefs = () => `
  <filter id="dk-grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="dk-leather" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="4" seed="9" result="n"/>
    <feColorMatrix in="n" values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.03  0 0 0 0.55 -0.05"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="dk-pores" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" seed="5"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 -0.08"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="dk-shadow" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="${sv(0, 10)[0]}" dy="${sv(0, 10)[1]}" stdDeviation="12" flood-color="#000" flood-opacity="0.45"/>
  </filter>
  <filter id="dk-soft" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="${sv(0, 4)[0]}" dy="${sv(0, 4)[1]}" stdDeviation="5" flood-color="#000" flood-opacity="0.35"/>
  </filter>
  <filter id="dk-cast" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="dk-castWide" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter>
  <filter id="dk-paperShadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="dk-smudge" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <radialGradient id="dk-vignette" cx="50%" cy="48%" r="70%">
    <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/>
  </radialGradient>
  <radialGradient id="dk-age" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#c9a86a" stop-opacity="0"/><stop offset="1" stop-color="#a8823f" stop-opacity=".45"/></radialGradient>
  <radialGradient id="dk-coffeeWash"><stop offset=".6" stop-color="#8a5a30" stop-opacity=".03"/><stop offset="1" stop-color="#8a5a30" stop-opacity=".1"/></radialGradient>
  <linearGradient id="dk-coffee" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2416"/><stop offset="1" stop-color="#1c110a"/></linearGradient>
  <radialGradient id="dk-ballShade" cx="35%" cy="30%" r="80%"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a2016" stop-opacity=".35"/></radialGradient>
  <linearGradient id="dk-eraserTop" gradientUnits="userSpaceOnUse" x1="-125" y1="-49" x2="-60" y2="49"><stop offset="0" stop-color="#fdfcfa"/><stop offset="1" stop-color="#e4e0d8"/></linearGradient>
  <linearGradient id="dk-brass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e9cf86"/><stop offset=".45" stop-color="#b48a3e"/><stop offset="1" stop-color="#7a5a24"/>
  </linearGradient>
  <linearGradient id="dk-band" x1="0" x2="1"><stop offset="0" stop-color="#0f0d0c"/><stop offset=".4" stop-color="#2a2522"/><stop offset=".6" stop-color="#2a2522"/><stop offset="1" stop-color="#0f0d0c"/></linearGradient>
  <linearGradient id="dk-satin" gradientUnits="userSpaceOnUse" x1="-16" y1="0" x2="40" y2="0">
    <stop offset="0" stop-color="#8a2620"/><stop offset=".35" stop-color="${RIBBON}"/><stop offset=".55" stop-color="#e06a5f"/>
    <stop offset=".75" stop-color="${RIBBON}"/><stop offset="1" stop-color="#7d211c"/>
  </linearGradient>
  <linearGradient id="dk-ribbonIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
  <linearGradient id="dk-spineU" gradientUnits="userSpaceOnUse" x1="-330" x2="330" y1="0" y2="0">${spineStops}</linearGradient>
  <linearGradient id="dk-curlL" x1="0" x2="1"><stop offset="0" stop-color="#3a2a1a" stop-opacity=".14"/><stop offset=".12" stop-color="#3a2a1a" stop-opacity=".04"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="dk-curlR" x1="1" x2="0"><stop offset="0" stop-color="#3a2a1a" stop-opacity=".14"/><stop offset=".12" stop-color="#3a2a1a" stop-opacity=".04"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
`;
export const DESK_DEFS = deskDefs();

/* ---------------- the desk and what lies on it ---------------- */

/** the desks: three plank tones, the grain's colour, how dark the seams between planks are, and
 *  whether the wood shows knots (painted and laminate tops do not) */
export type DeskName = 'walnut' | 'kitchen' | 'office' | 'teen';
export const DESKS: Record<DeskName, {label: string; tones: [string, string, string]; grain: string; seam: string; knots: boolean}> = {
  walnut: {label: 'Walnut desk', tones: ['#4a3426', '#3d2b20', '#563c2b'], grain: '#2a1d15', seam: '.35', knots: true},
  kitchen: {label: 'Kitchen table', tones: ['#c9a476', '#be9868', '#d1ae81'], grain: '#7a5836', seam: '.28', knots: true},
  office: {label: 'Office desk', tones: ['#d3d5d9', '#cdd0d4', '#d9dbde'], grain: '#aab0b8', seam: '0', knots: false},
  teen: {label: "Teenager's desk", tones: ['#efe7dc', '#e9dfd2', '#f3ece2'], grain: '#cbb99f', seam: '.1', knots: false},
};

function planks(desk: DeskName = 'walnut'): string {
  seed = 11;
  const {tones, grain, seam, knots} = DESKS[desk];
  let s = `<rect x="-2400" y="-1000" width="4800" height="3400" fill="${tones[0]}"/>`;
  for (let i = 0; i < 10; i++) {
    const y = -1000 + i * 360;
    s += `<rect x="-2400" y="${y}" width="4800" height="360" fill="${tones[i % 3]}"/>`;
    for (let g = 0; g < 14; g++) {
      const gy = y + R(15, 345);
      const a = R(-14, 14);
      s += `<path d="M-2400 ${f1(gy)} C-1200 ${f1(gy + a)} -400 ${f1(gy - a)} 600 ${f1(gy + a * 0.6)} S1800 ${f1(gy - a)} 2400 ${f1(gy)}" stroke="${grain}" stroke-opacity="${R(0.15, 0.4).toFixed(2)}" stroke-width="${R(1, 4).toFixed(1)}" fill="none"/>`;
    }
    if (knots && i % 3 === 1) {
      const kx = R(-1800, 1800);
      const ky = y + R(80, 280);
      s += `<ellipse cx="${f1(kx)}" cy="${f1(ky)}" rx="60" ry="22" fill="none" stroke="${grain}" stroke-opacity=".4" stroke-width="3"/><ellipse cx="${f1(kx)}" cy="${f1(ky)}" rx="26" ry="9" fill="${grain}" opacity=".45"/>`;
    }
    s += `<rect x="-2400" y="${y}" width="4800" height="4" fill="#000" opacity="${seam}"/>`;
  }
  return s + `<rect x="-2400" y="-1000" width="4800" height="3400" filter="url(#dk-grain)" fill="#fff"/>`;
}

/** the dried coffee ring the stained sheets carry, anywhere (its own seed, so it is the same every time) */
export const coffeeStain = (cx: number, cy: number, r: number, sd = 41): string => { const was = seed; seed = sd; try { return coffeeRing(cx, cy, r); } finally { seed = was; } };
function coffeeRing(cx: number, cy: number, r: number): string {
  // a dried coffee ring: darker uneven rim, a gap where the cup lifted, a faint wash, two drips
  let d = '';
  for (let k = 0; k < 3; k++) {
    const a0 = R(0, 6.28);
    const len = R(4.6, 6.0);
    let p = '';
    for (let i = 0; i <= 40; i++) {
      const a = a0 + (len * i) / 40;
      const rr = r + Math.sin(a * 5 + k) * 1.8 + R(-1, 1);
      p += `${i ? 'L' : 'M'}${f1(cx + Math.cos(a) * rr + k * 3)} ${f1(cy + Math.sin(a) * rr + k * 2)} `;
    }
    d += `<path d="${p}" fill="none" stroke="#6b3f1c" stroke-opacity="${(0.22 - k * 0.05).toFixed(2)}" stroke-width="${(3.5 - k).toFixed(1)}" stroke-linecap="round"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r - 3}" fill="url(#dk-coffeeWash)"/>${d}` +
    `<circle cx="${cx + r * 1.2}" cy="${cy - r * 0.5}" r="5" fill="#6b3f1c" opacity=".18"/><circle cx="${cx + r * 1.35}" cy="${cy - r * 0.35}" r="2.5" fill="#6b3f1c" opacity=".2"/>`;
}

function blob(cx: number, cy: number, r: number, n = 9): string {
  // an irregular rounded shape, for splashes and water marks
  const pts = Array.from({length: n}, (_, i) => {
    const a = (i / n) * 6.283;
    const rr = r * R(0.6, 1.15);
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * R(0.7, 1)];
  });
  let d = `M${f1((pts[0][0] + pts[n - 1][0]) / 2)} ${f1((pts[0][1] + pts[n - 1][1]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    d += ` Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`;
  }
  return d + 'Z';
}

function grime(h: number, dense: number, x1: number): string {
  // small marks of use: coffee splashes with darker dried edges, a partial ring, a graphite
  // fingerprint, a pencil smudge and pale water marks, on the part of the sheet that shows
  let s = '';
  const spot = () => [R(50, x1 - 40), R(60, h - 60)];
  for (let i = 0; i < 3 * dense; i++) {
    const [x, y] = spot();
    const r = R(8, 22);
    const d = blob(x, y, r, 7 + Math.floor(R(0, 4)));
    s += `<path d="${d}" fill="#8a5a30" opacity="${R(0.07, 0.13).toFixed(2)}"/><path d="${d}" fill="none" stroke="#6b3f1c" stroke-opacity="${R(0.18, 0.3).toFixed(2)}" stroke-width="${R(1.2, 2.2).toFixed(1)}"/>`;
    for (let k = 0; k < 3; k++) s += `<circle cx="${f1(x + R(-2.4, 2.4) * r)}" cy="${f1(y + R(-2.4, 2.4) * r)}" r="${R(1.5, 4).toFixed(1)}" fill="#6b3f1c" opacity="${R(0.12, 0.25).toFixed(2)}"/>`;
  }
  {
    const [x, y] = spot();
    const r = R(26, 34);
    const a0 = R(0, 6.28);
    const a1 = a0 + R(2, 3.4);
    s += `<path d="M${f1(x + Math.cos(a0) * r)} ${f1(y + Math.sin(a0) * r)} A${f1(r)} ${f1(r)} 0 ${a1 - a0 > 3.14 ? 1 : 0} 1 ${f1(x + Math.cos(a1) * r)} ${f1(y + Math.sin(a1) * r)}" fill="none" stroke="#6b3f1c" stroke-opacity=".2" stroke-width="2.5" stroke-linecap="round"/>`;
  }
  {
    const [x, y] = spot();
    const rot = R(-40, 40);
    let f = '';
    for (let k = 1; k <= 7; k++) f += `<ellipse cx="0" cy="0" rx="${f1(k * 3.2)}" ry="${f1(k * 4.4)}" fill="none" stroke="#3a3d42" stroke-width="1.4" stroke-dasharray="${R(4, 9).toFixed(1)} ${R(2, 4).toFixed(1)}"/>`;
    s += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})" opacity=".16">${f}</g>`;
  }
  {
    const [x, y] = spot();
    s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${R(40, 70).toFixed(1)}" ry="${R(6, 12).toFixed(1)}" transform="rotate(${R(-20, 20).toFixed(1)} ${f1(x)} ${f1(y)})" fill="#3a3d42" opacity=".12" filter="url(#dk-smudge)"/>`;
  }
  for (let i = 0; i < 2 * dense; i++) {
    const [x, y] = spot();
    const d = blob(x, y, R(18, 34), 10);
    s += `<path d="${d}" fill="#c9b48a" opacity=".12"/><path d="${d}" fill="none" stroke="#a88c5c" stroke-opacity=".22" stroke-width="1.4"/>`;
  }
  return s;
}

type SheetOpts = {ruled?: boolean; margin?: boolean; writing?: boolean; fold?: boolean; tint?: string;
  stain?: [number, number]; grime?: number; grimeX?: number};

function looseSheet(x: number, y: number, w: number, h: number, rot: number, o: SheetOpts = {}): string {
  seed = (Math.abs(Math.round(x * 13 + y * 7 + 991)) % 2147483646) + 1;
  const tint = o.tint ?? '#efe6d2';
  const F = 70; // size of a folded corner
  // the sheet's own outline: a dog-ear cuts the corner away so the desk shows through
  const outline = o.fold ? `M0 0 L${w} 0 L${w} ${h - F} L${w - F} ${h} L0 ${h}Z` : `M0 0 L${w} 0 L${w} ${h} L0 ${h}Z`;
  const cid = `dk-cl${Math.round(Math.abs(x))}${Math.round(Math.abs(y))}`;
  let lines = '';
  if (o.ruled) for (let ly = 60; ly < h - 20; ly += 34) lines += `<rect x="0" y="${ly}" width="${w}" height="1.5" fill="#9fb3cc" opacity=".55"/>`;
  if (o.margin) lines += `<rect x="54" y="0" width="2" height="${h}" fill="#d98c8c" opacity=".7"/>`;
  let scrib = '';
  if (o.writing) {
    for (let ly = 52; ly < h - 40; ly += 34) {
      if (rnd() < 0.15) continue;
      let d = `M${f1(70 + R(0, 20))} ${ly}`;
      let xx = 80;
      const end = R(w * 0.45, w - 40);
      while (xx < end) {
        xx += R(8, 16);
        d += ` Q${f1(xx - 4)} ${f1(ly - R(6, 14))} ${f1(xx)} ${f1(ly + R(-2, 2))}`;
      }
      scrib += `<path d="${d}" stroke="#4a4f57" stroke-opacity=".5" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    }
  }
  // the folded flap lies on the sheet: paper back side, a soft shadow along the crease
  const flap = o.fold
    ? `<path d="M${w} ${h - F} L${w - F} ${h} L${w - F * 0.92} ${h - F * 0.92}Z" fill="#000" opacity=".12" transform="translate(${sv(-3, -3).join(' ')})"/>
      <path d="M${w} ${h - F} L${w - F} ${h} L${w - F * 0.95} ${h - F * 0.95}Z" fill="#e4d9c2"/>
      <path d="M${w} ${h - F} L${w - F} ${h}" stroke="#b9ab8e" stroke-width="1.5"/>`
    : '';
  const stain = (o.stain ? coffeeRing(o.stain[0], o.stain[1], 60) : '') + (o.grime ? grime(h, o.grime, o.grimeX ?? w) : '');
  // the shadow is offset in desk space (down-right), not in the sheet's rotated space
  const [ox, oy] = sv(12, 20);
  return `<g transform="translate(${x + ox} ${y + oy}) rotate(${rot})"><path d="${outline}" fill="#0a0603" opacity=".75" filter="url(#dk-paperShadow)"/></g>
  <g transform="translate(${x} ${y}) rotate(${rot})">
    <clipPath id="${cid}"><path d="${outline}"/></clipPath>
    <g clip-path="url(#${cid})"><rect width="${w}" height="${h}" fill="${tint}"/><rect width="${w}" height="${h}" fill="url(#dk-age)" opacity=".7"/>${lines}${scrib}${stain}</g>${flap}
  </g>`;
}

function crumpled(x: number, y: number, r: number): string {
  // a faceted paper ball: irregular outline, two rings of creases, each facet lit from the top left
  seed = 77;
  const N = 18;
  const out: number[][] = [];
  const ring: number[][] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283 + R(-0.12, 0.12);
    out.push([Math.cos(a) * r * R(0.82, 1.04), Math.sin(a) * r * R(0.82, 1.04)]);
  }
  for (let j = 0; j < N / 2; j++) {
    const a = ((j + 0.5) / (N / 2)) * 6.283 + R(-0.2, 0.2);
    ring.push([Math.cos(a) * r * R(0.4, 0.6), Math.sin(a) * r * R(0.4, 0.6)]);
  }
  const c = [R(-0.1, 0.1) * r, R(-0.1, 0.1) * r];
  const tris: number[][][] = [];
  for (let i = 0; i < N; i++) tris.push([out[i], out[(i + 1) % N], ring[Math.floor(i / 2) % (N / 2)]]);
  for (let j = 0; j < N / 2; j++) {
    tris.push([ring[j], ring[(j + 1) % (N / 2)], out[(2 * j + 2) % N]]);
    tris.push([ring[j], ring[(j + 1) % (N / 2)], c]);
  }
  const P = (p: number[]) => `${f1(p[0])} ${f1(p[1])}`;
  let facets = '';
  for (const t of tris) {
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
    const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
    const d = Math.hypot(cx, cy) / r;
    const b = Math.max(0, Math.min(1, 0.62 + 0.38 * Math.cos(Math.atan2(cy, cx) + 2.3) * d + R(-0.18, 0.18)));
    const col = `rgb(${Math.round(176 + 70 * b)},${Math.round(166 + 72 * b)},${Math.round(146 + 74 * b)})`;
    facets += `<path d="M${P(t[0])} L${P(t[1])} L${P(t[2])}Z" fill="${col}" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/>`;
  }
  let creases = '';
  for (const t of tris) if (rnd() < 0.45) creases += `<path d="M${P(t[0])} L${P(t[2])}" stroke="#fffdf6" stroke-opacity=".55" stroke-width="2"/>`;
  const outline = 'M' + out.map(P).join(' L') + 'Z';
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="${sv(r * 0.3, r * 0.55)[0]}" cy="${sv(r * 0.3, r * 0.55)[1]}" rx="${r * 0.95}" ry="${r * 0.55}" fill="#000" opacity=".4" filter="url(#dk-shadow)"/>
    <clipPath id="dk-ball"><path d="${outline}"/></clipPath>
    <g clip-path="url(#dk-ball)">${facets}${creases}
      <path d="M${-r} ${-r * 0.2} Q0 ${-r * 0.45} ${r} ${-r * 0.05} M${-r} ${r * 0.25} Q0 ${r * 0.05} ${r} ${r * 0.4}" stroke="#9fb3cc" stroke-width="3" fill="none" opacity=".55"/>
      <path d="M${-r * 0.5} ${-r} Q${-r * 0.3} 0 ${-r * 0.55} ${r}" stroke="#e3989b" stroke-width="3" fill="none" opacity=".5"/>
      <circle r="${r}" fill="url(#dk-ballShade)"/></g>
    <path d="${outline}" fill="none" stroke="#8d8370" stroke-width="2" stroke-linejoin="round" opacity=".6"/>
  </g>`;
}

// (`filter` false: the caller puts the tight shadow on from outside, where a turn cannot swing it)
const pencil = (x: number, y: number, rot: number, len: number, filter = true) => `<g transform="translate(${x} ${y}) rotate(${rot})"${filter ? ' filter="url(#dk-soft)"' : ''}>
    <rect x="0" y="-14" width="${len}" height="28" fill="#e2a22c"/>
    <rect x="0" y="-14" width="${len}" height="9" fill="#fff" opacity=".22"/>
    <rect x="0" y="5" width="${len}" height="9" fill="#000" opacity=".12"/>
    <path d="M${len} -14 L${len + 80} 0 L${len} 14Z" fill="#e7c9a0"/>
    <path d="M${len + 52} -5 L${len + 80} 0 L${len + 52} 5Z" fill="#333"/>
    <rect x="-46" y="-14" width="46" height="28" fill="#b9bcc0"/><rect x="-40" y="-14" width="4" height="28" fill="#8f9398"/><rect x="-12" y="-14" width="4" height="28" fill="#8f9398"/>
    <rect x="-96" y="-14" width="52" height="28" rx="8" fill="#e58a8a"/>
  </g>`;

function shaving(cx: number, cy: number, r: number, rot: number, span = 250, shadow = true): string {
  // one ruffled curl: a fan of bare wood with a scalloped, painted rim, ridges between the ruffles
  // (`shadow` false: without its own shadow, for a curl in the air, whose shadow is cast apart)
  const a0 = ((-span / 2) * Math.PI) / 180;
  const a1 = ((span / 2) * Math.PI) / 180;
  const n = 44;
  const ruff = 9;
  const rim = (a: number) => r * (1 + 0.07 * Math.sin(((a - a0) / (a1 - a0)) * Math.PI * 2 * ruff));
  const pts = Array.from({length: n + 1}, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * rim(a), Math.sin(a) * rim(a)]; });
  const inner = Array.from({length: n + 1}, (_, i) => { const a = a1 - ((a1 - a0) * i) / n; return [Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3]; });
  const P = (p: number[]) => `${f1(p[0])} ${f1(p[1])}`;
  const body = 'M' + pts.map(P).join(' L') + ' L' + inner.map(P).join(' L') + 'Z';
  const edge = 'M' + pts.map(P).join(' L');
  let ridges = '';
  for (let k = 0; k <= ruff; k++) {
    const a = a0 + ((a1 - a0) * (k + 0.75)) / ruff;
    if (a > a1) break;
    ridges += `<path d="M${f1(Math.cos(a) * r * 0.32)} ${f1(Math.sin(a) * r * 0.32)} L${f1(Math.cos(a) * r * 0.97)} ${f1(Math.sin(a) * r * 0.97)}" stroke="#a07a4a" stroke-width="2" opacity=".45"/>`;
  }
  const id = `dk-sh${Math.round(cx)}${Math.round(cy)}`;
  return `<g transform="translate(${cx} ${cy}) rotate(${rot})">
    <defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">
      <stop offset=".25" stop-color="#c79a63"/><stop offset=".55" stop-color="#ecd2a8"/><stop offset=".9" stop-color="#f6e3c2"/><stop offset="1" stop-color="#d9b483"/></radialGradient></defs>
    ${shadow ? `<path d="${body}" fill="#2a1c10" opacity=".45" transform="translate(${sv(5, 8).join(' ')})" filter="url(#dk-cast)"/>` : ''}
    <path d="${body}" fill="url(#${id})"/>${ridges}
    <path d="${edge}" fill="none" stroke="#e2a22c" stroke-width="${f1(r * 0.13)}" stroke-linejoin="round"/>
    <path d="${edge}" fill="none" stroke="#7a4f12" stroke-width="1.6" opacity=".8" transform="scale(1.035)"/>
    <path d="M${f1(Math.cos(a1) * r * 0.3)} ${f1(Math.sin(a1) * r * 0.3)} L${P(pts[n])}" stroke="#b58a55" stroke-width="2.5"/>
  </g>`;
}

function shavings(x: number, y: number): string {
  seed = 41;
  let s = `<g transform="translate(${x} ${y})">`;
  for (let i = 0; i < 26; i++) s += `<circle cx="${f1(R(-120, 120))}" cy="${f1(R(-50, 90))}" r="${R(0.8, 2.4).toFixed(1)}" fill="#3a3a3a" opacity="${R(0.25, 0.5).toFixed(2)}"/>`;
  s += shaving(-70, 10, 62, 20) + shaving(55, 40, 48, 150, 220) + shaving(10, -55, 40, -70, 200);
  for (let i = 0; i < 7; i++) s += `<path d="M${f1(R(-130, 130))} ${f1(R(-70, 90))} q6 -8 14 -2" stroke="#e2a22c" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return s + '</g>';
}

function eraser(x: number, y: number, rot: number): string {
  // a white vinyl eraser in its paper sleeve, seen from straight above like the pencil and the mug:
  // the bare end sticks out on the left, its bottom corner rubbed round; the
  // sleeve is red with a dark band and the word ERASER. Around it, what rubbing leaves behind:
  // dust, small curls and a few thick rolls, thickest near the eraser and thinning out.
  seed = 88;
  // shadows fall down-right on the desk (or away from the light) whichever way the eraser is turned;
  // highlights (`shade` false) stay on its top-left edges
  const a = (-rot * Math.PI) / 180;
  const off = (dx0: number, dy0: number, shade = true) => {
    const [dx, dy] = shade ? sv(dx0, dy0) : [dx0, dy0];
    return `translate(${f1(dx * Math.cos(a) - dy * Math.sin(a))} ${f1(dx * Math.sin(a) + dy * Math.cos(a))})`;
  };
  const tones = ['#cfcac1', '#a9a59e', '#8e8a86', '#e4e0d8', '#b9b5ae']; // white rubber, grey with graphite
  const tone = () => tones[Math.floor(rnd() * tones.length)];
  const spot = (): [number, number] => {
    const t = R(1.1, 3.7);
    const d = 74 + 200 * rnd() ** 1.8;
    return [Math.cos(t) * d * 1.25 - 20, Math.sin(t) * d * 0.8 + 26];
  };
  const curl = (len: number): string => {
    const t = R(0, 6.283);
    return `q${f1(Math.cos(t) * len * 0.5 - Math.sin(t) * R(-6, 6))} ${f1(Math.sin(t) * len * 0.5 + Math.cos(t) * R(-6, 6))} ${f1(Math.cos(t) * len)} ${f1(Math.sin(t) * len)}`;
  };
  let crumbs = '';
  for (let i = 0; i < 46; i++) {
    const [cx, cy] = spot();
    crumbs += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${R(1, 2.6).toFixed(1)}" fill="${tone()}" opacity="${R(0.5, 0.9).toFixed(2)}"/>`;
  }
  for (let i = 0; i < 16; i++) {
    const [cx, cy] = spot();
    crumbs += `<path d="M${f1(cx)} ${f1(cy)} ${curl(R(8, 18))}" stroke="${tone()}" stroke-width="${R(2, 3.6).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < 6; i++) {
    const [cx, cy] = spot();
    const d = `M${f1(cx)} ${f1(cy)} ${curl(R(18, 30))}`;
    const sw = R(4.5, 6.5);
    crumbs += `<path d="${d}" stroke="#2a1c10" stroke-opacity=".4" stroke-width="${sw.toFixed(1)}" fill="none" stroke-linecap="round" transform="${off(2.5, 3.5)}" filter="url(#dk-cast)"/>
      <path d="${d}" stroke="${tone()}" stroke-width="${sw.toFixed(1)}" fill="none" stroke-linecap="round"/>
      <path d="${d}" stroke="#fff" stroke-opacity=".35" stroke-width="${(sw * 0.3).toFixed(1)}" fill="none" stroke-linecap="round" transform="${off(-1, -1.4, false)}"/>`;
  }
  const all = 'M-113 -49 L-66 -49 L-66 -51 L121 -51 Q125 -51 125 -47 L125 47 Q125 51 121 51 L-66 51 L-66 49 L-101 49 Q-125 49 -125 25 L-125 -37 Q-125 -49 -113 -49Z';
  const bare = 'M-113 -49 L-60 -49 L-60 49 L-101 49 Q-125 49 -125 25 L-125 -37 Q-125 -49 -113 -49Z';
  const label = 'font-family="Arial, Helvetica, sans-serif" font-style="italic" fill="#f4f2ee"';
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><g class="dk-crumbs">${crumbs}</g>
    <path d="${all}" fill="#1a1008" opacity=".38" transform="${off(17, 25)}" filter="url(#dk-paperShadow)"/>
    <path d="${all}" fill="#1a1008" opacity=".5" transform="${off(6, 9)}" filter="url(#dk-cast)"/>
    <path d="${bare}" fill="url(#dk-eraserTop)"/>
    <path d="M-122 38 L-60 38 L-60 49 L-101 49 Q-116 49 -122 38Z" fill="#000" opacity=".07"/>
    <path d="${bare}" fill="#fff" filter="url(#dk-grain)"/>
    <path d="M-125 23 L-125 -37 Q-125 -49 -113 -49 L-66 -49" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M-68 -48 L-68 48" stroke="#000" stroke-opacity=".12" stroke-width="3"/>
    <rect x="-66" y="-51" width="191" height="102" rx="4" fill="#e03a1f"/>
    <rect x="-66" y="-31" width="191" height="3" fill="#f4f2ee"/><rect x="-66" y="28" width="191" height="3" fill="#f4f2ee"/>
    <rect x="-66" y="-25" width="191" height="50" fill="#2c2b2e"/>
    <text x="30" y="12" font-size="34" font-weight="800" letter-spacing="2" text-anchor="middle" ${label}>ERASER</text>
    <path d="M-66 -51 L121 -51 Q125 -51 125 -47 L125 -40 L-66 -40Z" fill="#fff" opacity=".2"/>
    <path d="M-66 40 L125 40 L125 47 Q125 51 121 51 L-66 51Z" fill="#000" opacity=".16"/>
    <path d="M-65 -50 L-65 50" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
    <path d="M125 -45 L125 47 Q125 51 121 51 L-64 51" fill="none" stroke="#7a1a0c" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}
/** this desk eraser alone, without its crumbs, at the origin turned `rot` degrees, its shadows
 *  turned `turn` radians by the light: the eraser that rubs pages out (pencil/Tools.tsx). Leaves
 *  the desk's random sequence as it was. */
export const eraserBody = (rot: number, turn = 0): string => {
  const was = seed;
  try { return lit(turn, () => eraser(0, 0, rot)).replace(/<g class="dk-crumbs">[\s\S]*?<\/g>/, ''); } finally { seed = was; }
};

function paperclip(x: number, y: number, rot: number): string {
  const d = 'M0 0 L0 90 A22 22 0 0 0 44 90 L44 -10 A16 16 0 0 0 12 -10 L12 80';
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <path d="${d}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="7" stroke-linecap="round" transform="translate(${sv(5, 7).join(' ')})" filter="url(#dk-soft)"/>
    <path d="${d}" fill="none" stroke="#7d848c" stroke-width="7.5" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#c4cad0" stroke-width="5" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6" stroke-linecap="round" transform="translate(-1 -1)"/>
  </g>`;
}

/** a ceramic mug of coffee from above (lit from the top left): the glazed rim rounding over, the
 *  inner wall in shade on the light's side, the coffee with a paler ring where it meets the cup and
 *  the window's light on it, and a handle with its own shading; size and outline as always */
const mug = (x: number, y: number) => `<g transform="translate(${x} ${y})" filter="url(#dk-shadow)">
  <defs>
    <radialGradient id="mg-rim" cx=".38" cy=".36" r=".7"><stop offset="0" stop-color="#f7f2e8"/><stop offset=".75" stop-color="#e6ddcc"/><stop offset="1" stop-color="#cbbfa9"/></radialGradient>
    <linearGradient id="mg-wall" x1=".2" y1=".15" x2=".8" y2=".85"><stop offset="0" stop-color="#b9ad98"/><stop offset=".55" stop-color="#d8cfbf"/><stop offset="1" stop-color="#ece5d8"/></linearGradient>
    <radialGradient id="mg-cof" cx=".46" cy=".44" r=".62"><stop offset="0" stop-color="#4a2a17"/><stop offset=".7" stop-color="#3a2011"/><stop offset=".93" stop-color="#5c3a22"/><stop offset="1" stop-color="#8a6342"/></radialGradient>
    <linearGradient id="mg-handle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4efe4"/><stop offset="1" stop-color="#cdc2ad"/></linearGradient>
  </defs>
  <rect x="150" y="-26" width="120" height="52" rx="26" fill="none" stroke="url(#mg-handle)" stroke-width="26"/>
  <rect x="150" y="-26" width="120" height="52" rx="26" fill="none" stroke="#a89a82" stroke-width="1.6" transform="translate(0 0)"/>
  <rect x="163" y="-13" width="94" height="26" rx="13" fill="none" stroke="#9c8e76" stroke-width="1.4" opacity=".7"/>
  <path d="M160 -20 H250" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
  <circle r="190" fill="url(#mg-rim)"/><circle r="190" fill="none" stroke="#b5a990" stroke-width="2"/>
  <path d="M-150 -40 A155 155 0 0 1 40 -150" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round" transform="scale(1.13)"/>
  <circle r="163" fill="url(#mg-wall)"/>
  <circle r="151" fill="url(#mg-cof)"/>
  <circle r="151" fill="none" stroke="#2a160b" stroke-opacity=".35" stroke-width="3"/>
  <ellipse cx="-48" cy="-58" rx="62" ry="18" fill="#fff" opacity=".16" transform="rotate(-32)"/>
  <ellipse cx="62" cy="70" rx="26" ry="7" fill="#fff" opacity=".06" transform="rotate(-32)"/></g>`;

let deskCache = '';
/** the planks of each desk, built once (they cast no shadows, so no light changes them) */
const planksCache = new Map<DeskName, string>();
export const planksOf = (desk: DeskName): string => {
  if (!planksCache.has(desk)) planksCache.set(desk, planks(desk));
  return planksCache.get(desk)!;
};
/** what lies on the desk (the loose sheets to the paperclip): what casts shadows */
/** where today's walnut desk has its things (ambient.ts follows them: the steam rises from the
 *  mug, the shavings fall from the pencil's tip; `box`, each one's extent in its own turned frame) */
export const WALNUT_THINGS = {
  mug: {x: -1330, y: 1430, rot: 0, box: [-190, -190, 283, 190]},
  shavings: {x: 1185, y: 930, rot: 0, box: [-135, -100, 135, 125]},
  // a 560 long pencil: its tip 640 along it (len + 80), from the ferrule's end at -96
  pencil: {x: 1080, y: 180, rot: 72, len: 560, box: [-96, -14, 640, 14]},
  ball: {x: 1215, y: 40, rot: 0, box: [-110, -110, 110, 110]},
  eraser: {x: 1190, y: 1230, rot: -18, box: [-125, -51, 125, 51]},
  clip: {x: -1150, y: 230, rot: 24, box: [-4, -30, 48, 116]},
} as const;
const W = WALNUT_THINGS;
// (`at`: where each thing lies across the desk, for a surface other than the notebook that needs
// the room, see props.ts walnutAt; by default exactly where it always was)
const deskThings = (at: (id: keyof typeof W, x: number) => number = (_, x) => x) =>
    looseSheet(-1330, -160, 620, 820, -11, {ruled: true, margin: true, writing: true, fold: true, grime: 1, grimeX: 300}) +
    looseSheet(-1420, 560, 600, 800, 7, {ruled: true, writing: true, stain: [430, 520], tint: '#ece2cb', grime: 2, grimeX: 340}) +
    looseSheet(1020, 820, 560, 740, 14, {ruled: true, writing: true, margin: true, tint: '#f1e9d6'}) +
    mug(at('mug', W.mug.x), W.mug.y) + shavings(at('shavings', W.shavings.x), W.shavings.y) + pencil(at('pencil', W.pencil.x), W.pencil.y, W.pencil.rot, W.pencil.len) + crumpled(at('ball', W.ball.x), W.ball.y, 105) +
    eraser(at('eraser', W.eraser.x), W.eraser.y, W.eraser.rot) + paperclip(at('clip', W.clip.x), W.clip.y, W.clip.rot);
/** today's walnut desk with its things moved by `at` (built each time; the planks are reused) */
export const deskSVGAt = (at: (id: keyof typeof W, x: number) => number): string => planksOf('walnut') + deskThings(at);
/** today's walnut desk things alone (no planks), moved by `at` if given: on another desk top */
export const walnutThingsSVG = (at?: (id: keyof typeof W, x: number) => number): string => deskThings(at);
/** the desk with everything lying on it (built once; under a moved light, see `lit`, the planks
 *  are reused and only what lies on them is built again) */
export const deskSVG = (): string => {
  if (LR !== 0) return planksOf('walnut') + deskThings();
  if (deskCache) return deskCache;
  deskCache = planks() + deskThings();
  return deskCache;
};

/** darkens the frame's edges, drawn over everything */
export const VIGNETTE = `<rect x="-2400" y="-1000" width="4800" height="3400" fill="url(#dk-vignette)" pointer-events="none"/>`;

/* ---------------- the book's boards ---------------- */

/** a board outline, every corner rounded: the outer ones, and the two by the spine, where the cover
 *  dips in a little between the boards (sx: +1 right, -1 left) */
export const boardPath = (sx: 1 | -1) => {
  const x1 = sx * BW;
  const r = 22;
  const y1 = BY + BH;
  const s = 16; // the dip at the spine is a little tighter than the outer corners
  return `M${sx * s} ${BY} L${x1 - sx * r} ${BY} Q${x1} ${BY} ${x1} ${BY + r} L${x1} ${y1 - r} Q${x1} ${y1} ${x1 - sx * r} ${y1} L${sx * s} ${y1} Q0 ${y1} 0 ${y1 - s} L0 ${BY + s} Q0 ${BY} ${sx * s} ${BY}Z`;
};

/** a brass corner protector, flush with the leather and rounded like the board's corner */
const brassCorner = (cx: number, cy: number, sx: number, sy: number) => {
  const L = 92;
  const r = 22;
  const d = `M${cx + sx * r} ${cy} L${cx + sx * L} ${cy} L${cx} ${cy + sy * L} L${cx} ${cy + sy * r} Q${cx} ${cy} ${cx + sx * r} ${cy}Z`;
  return `<path d="${d}" fill="#000" opacity=".35" transform="translate(${sv(2, 3).join(' ')})" filter="url(#dk-cast)"/>
    <path d="${d}" fill="url(#dk-brass)"/>
    <path d="M${cx + sx * L} ${cy} L${cx + sx * r} ${cy} Q${cx} ${cy} ${cx} ${cy + sy * r} L${cx} ${cy + sy * L}" fill="none" stroke="#f3dfa4" stroke-width="5" opacity=".8"/>
    <path d="M${cx + sx * L} ${cy} L${cx} ${cy + sy * L}" stroke="#6e5220" stroke-width="2" opacity=".7"/>
    <circle cx="${cx + sx * 24}" cy="${cy + sy * 24}" r="5" fill="#5a4318"/><circle cx="${cx + sx * 23}" cy="${cy + sy * 23}" r="1.6" fill="#f3dfa4" opacity=".7"/>`;
};

/** the cover colours: the leather (or cloth, or card), the ribbon dyed to go with it (dark, mid,
 *  light, dark edge of the satin), the pale edge line, the stitching thread and the scuffs */
export type CoverColor = 'brown' | 'teal' | 'navy' | 'lilac' | 'oxblood' | 'forest' | 'black';
export const COVERS: Record<CoverColor, {label: string; leather: string; ribbon: [string, string, string, string]; edge: string; thread: string; scuff: string}> = {
  brown: {label: 'brown', leather: COVER, ribbon: ['#8a2620', RIBBON, '#e06a5f', '#7d211c'], edge: '#c7976a', thread: '#e6c79c', scuff: '#e8c9a6'},
  teal: {label: 'teal', leather: '#2f6c70', ribbon: ['#a8741a', '#e0a22a', '#f6cf6a', '#99680f'], edge: '#4f9296', thread: '#d6ece9', scuff: '#bfe0dc'},
  navy: {label: 'navy', leather: '#2a3646', ribbon: ['#27558a', '#3f7fc4', '#8fbcec', '#214a78'], edge: '#4a5c74', thread: '#c3cfdd', scuff: '#b9c6d6'},
  lilac: {label: 'lilac', leather: '#8a66a8', ribbon: ['#b0407c', '#e2649f', '#f7a8cc', '#9c3169'], edge: '#a98bc4', thread: '#efe2f8', scuff: '#e3d2f0'},
  oxblood: {label: 'oxblood', leather: '#7c2b28', ribbon: ['#8b6a1f', '#c9a23a', '#ecd382', '#7a5b16'], edge: '#a34e48', thread: '#f0d2c8', scuff: '#e6bdb2'},
  forest: {label: 'forest green', leather: '#2f553a', ribbon: ['#7c241f', '#b23a32', '#e06a5f', '#6e1e1a'], edge: '#4f7d5c', thread: '#d3e6d6', scuff: '#bcd9c2'},
  black: {label: 'black', leather: '#26221f', ribbon: ['#7c241f', '#b23a32', '#e06a5f', '#6e1e1a'], edge: '#4d4641', thread: '#d8d0c8', scuff: '#bdb3aa'},
};
/** what the cover is made of: 'leather' (grain, pores, an edge line, stitching, brass corners);
 *  'cloth', woven book cloth; 'card', matte like a school exercise book; 'print', card printed with
 *  dots. Cloth and card have no stitching, no edge line and no metal corners. */
export type CoverType = 'leather' | 'cloth' | 'card' | 'print';
export const COVER_TYPES: Record<CoverType, {label: string}> = {
  leather: {label: 'leather'}, cloth: {label: 'cloth'}, card: {label: 'card'}, print: {label: 'printed card'},
};
/** the fine weave of book cloth and the printed dots, for the covers that use them (defined once,
 *  next to the two boards, see `boardsSVG`) */
const COVER_PATTERNS = `<defs>
  <pattern id="dk-weave" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1.5 H7 M0 5 H7" stroke="#fff" stroke-opacity=".13" stroke-width="1.6"/><path d="M1.5 0 V7 M5 0 V7" stroke="#000" stroke-opacity=".13" stroke-width="1.6"/></pattern>
  <pattern id="dk-dots" width="64" height="64" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="7" fill="#fff" opacity=".3"/><circle cx="48" cy="48" r="7" fill="#fff" opacity=".3"/><circle cx="48" cy="16" r="3" fill="#fff" opacity=".2"/><circle cx="16" cy="48" r="3" fill="#fff" opacity=".2"/></pattern></defs>`;

/** one board, outside up: its colour, its surface (leather grain and pores, a weave, or plain card),
 *  scuffs (only with `worn`: off by default), and on leather the edge line, the stitching and the two brass corners. Everything is
 *  clipped to the board's outline, so nothing can reach past the cover. The brown leather board is
 *  exactly the journal of the first films. */
export const boardSVG = (sx: 1 | -1, color: CoverColor = 'brown', type: CoverType = 'leather', worn = false): string => {
  const C = COVERS[color];
  const x0 = Math.min(0, sx * BW);
  seed = sx > 0 ? 303 : 313;
  let scuffs = '';
  for (let i = 0; i < 10; i++) scuffs += `<ellipse cx="${f1(R(x0 + 30, x0 + BW - 30))}" cy="${f1(R(BY + 30, BY + BH - 30))}" rx="${f1(R(10, 60))}" ry="${f1(R(3, 10))}" fill="${C.scuff}" opacity="${R(0.05, 0.14).toFixed(2)}"/>`;
  const inset = (k: number) => `<rect x="${sx > 0 ? k : -BW + k}" y="${BY + k}" width="${BW - 2 * k}" height="${BH - 2 * k}" rx="${Math.max(4, 22 - k)}"`;
  const outer = sx > 0 ? BW : -BW;
  const cid = `dk-board${sx > 0 ? 'R' : 'L'}`;
  const layer = (fill: string, filter?: string) => `<rect x="${x0}" y="${BY}" width="${BW}" height="${BH}" fill="${fill}"${filter ? ` filter="url(#${filter})"` : ''}/>`;
  const surface = {
    leather: `${layer('#fff', 'dk-leather')}\n      ${layer('#fff', 'dk-pores')}`,
    cloth: layer('url(#dk-weave)') + layer('#fff', 'dk-pores'),
    card: layer('#fff', 'dk-grain'),
    print: layer('url(#dk-dots)') + layer('#fff', 'dk-grain'),
  }[type];
  const leather = type === 'leather';
  return `<clipPath id="${cid}"><path d="${boardPath(sx)}"/></clipPath>
    <g clip-path="url(#${cid})">
      ${layer(C.leather)}
      ${surface}${worn ? scuffs : ''}
      ${leather ? `${inset(3)} fill="none" stroke="${C.edge}" stroke-opacity=".45" stroke-width="5"/>` : ''}
      ${leather ? `${inset(18)} fill="none" stroke="${C.thread}" stroke-opacity=".7" stroke-width="3.5" stroke-dasharray="14 10"/>` : ''}
      ${leather ? brassCorner(outer, BY, -sx, 1) + brassCorner(outer, BY + BH, -sx, -1) : ''}
    </g>`;
};
/** both boards, with the cloth weave or the printed dots defined once if the cover needs them */
export const boardsSVG = (color: CoverColor = 'brown', type: CoverType = 'leather', worn = false): string =>
  (type === 'cloth' || type === 'print' ? COVER_PATTERNS : '') + boardSVG(-1, color, type, worn) + boardSVG(1, color, type, worn);

/** the shadow of the open book on the desk: wide and soft, plus a tight dark line where it touches */
export const bookShadowSVG = (x: number, w: number) =>
  `<rect x="${x + sv(26, 40)[0]}" y="${BY + sv(26, 40)[1]}" width="${w}" height="${BH}" rx="22" fill="#0a0603" opacity=".7" filter="url(#dk-castWide)"/>
   <rect x="${x + sv(5, 8)[0]}" y="${BY + sv(5, 8)[1]}" width="${w}" height="${BH}" rx="22" fill="#0a0603" opacity=".75" filter="url(#dk-cast)"/>`;

/** the elastic band, fixed to the back board: it runs under the pages, so only its ends show */
export const BAND_SVG = `<rect x="${BAND_X}" y="${BY - 6}" width="36" height="${BH + 12}" rx="4" fill="url(#dk-band)" filter="url(#dk-soft)"/>`;

/** a satin ribbon marker coming out from between the pages at the foot of the spine; drawn under
 *  the pages, so only the tail hanging over the board and the desk shows */
// (dyed to go with the cover: the brown cover's red satin is in the shared definitions, any other
// colour brings its own gradient); `dx` moves it off the spine, right (+) or left (-), as a real
// ribbon never lies dead in the middle
export const ribbonSVG = (color: CoverColor = 'brown', dx = 0) => {
  const w = 32;
  const y0 = PH - 30;
  const d = `M${-w / 2} ${y0} C${-w / 2} ${y0 + 80} ${-w / 2 + 18} ${y0 + 150} ${-w / 2 + 26} ${y0 + 226} L25 ${y0 + 208} L${w / 2 + 24} ${y0 + 230} C${w / 2 + 18} ${y0 + 150} ${w / 2} ${y0 + 80} ${w / 2} ${y0}Z`;
  const [r0, r1, r2, r3] = COVERS[color].ribbon;
  const satin = color === 'brown' ? 'dk-satin' : `dk-satin-${color}`;
  const own = color === 'brown' ? '' : `<defs><linearGradient id="${satin}" gradientUnits="userSpaceOnUse" x1="-16" y1="0" x2="40" y2="0">
    <stop offset="0" stop-color="${r0}"/><stop offset=".35" stop-color="${r1}"/><stop offset=".55" stop-color="${r2}"/>
    <stop offset=".75" stop-color="${r1}"/><stop offset="1" stop-color="${r3}"/></linearGradient></defs>`;
  const body = `<clipPath id="dk-ribbon"><path d="${d}"/></clipPath>
    <path d="${d}" fill="#000" opacity=".3" transform="translate(${sv(3, 5).join(' ')})"/>
    <path d="${d}" fill="url(#${satin})"/>
    <rect x="${-w / 2 - 2}" y="${y0}" width="${w + 4}" height="70" fill="url(#dk-ribbonIn)" clip-path="url(#dk-ribbon)"/>`;
  return own + (dx ? `<g transform="translate(${dx} 0)">${body}</g>` : body);
};
export const RIBBON_SVG = ribbonSVG();

export {PAPER as DESK_PAPER, COVER_DARK};
/** the desk's own pieces, for the prop library (props.ts) and the mockup page; `sv` turns a shadow
 *  offset by the light being built with, `shadowTurn` is that turn */
export {planks, looseSheet, mug, shavings, shaving, pencil, crumpled, eraser, paperclip, sv};
export const shadowTurn = () => LR;

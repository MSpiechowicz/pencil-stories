// A beam of light through the air from a window, and dust motes in the light (pure, no React),
// ported from the approved mockup (scripts/mockups/template.html, section 5d, buildDust).
// - The beam is its own effect: a slanting shaft across the desk and the book, set by where it
//   comes from, its angle, width, strength and colour. It is light, so it is drawn over the mood.
// - Dust is seen only where light falls through it. Priority: while a beam is on the dust floats in
//   the beam; without one, in the mood light's pool (and moves with the pool when the light moves).
//   As a beam comes on, the dust fades out of the pool and into the beam.
// - Each speck wanders on slow paths that never repeat (a pure function of the frame); a far one is
//   a tiny flake that spins, a sliver most of the time and rounder and brighter as it faces the
//   light, with a soft glow round it that fades to nothing; a few near ones are soft out-of-focus
//   glows. They only ever add light (screen), so they never read as dirt on the page.
// Book units as Book.tsx.

export type BeamFrom = 'top left' | 'left' | 'top' | 'top right';
export type Beam = {from?: BeamFrom; angle?: number; width?: number; strength?: number; color?: string};
export type Dust = {count?: number; size?: number; drift?: 'still' | 'slow' | 'draught'; near?: boolean; seed?: number; strength?: number};

/** where a beam enters the picture, and which way it slants (from the right the angle mirrors) */
export const BEAM_FROM: Record<BeamFrom, [number, number, 1 | -1]> = {'top left': [-1750, -560, 1], left: [-1950, 250, 1], top: [-500, -760, 1], 'top right': [1750, -560, -1]};
export const BEAM = {from: 'top left' as BeamFrom, angle: 34, width: 560, strength: 0.5, color: '#ffe7bf'};
export type BeamGeom = {x: number; y: number; a: number; w: number; color: string};
export const beamGeom = (b: Beam): BeamGeom => {
  const [x, y, s] = BEAM_FROM[b.from ?? BEAM.from], ang = b.angle ?? BEAM.angle;
  return {x, y, a: ((s > 0 ? ang : 180 - ang) * Math.PI) / 180, w: b.width ?? BEAM.width, color: b.color ?? BEAM.color};
};

const f2 = (v: number) => v.toFixed(2);
const f4 = (v: number) => v.toFixed(4);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (e0: number, e1: number, v: number) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const seeded = (s: number) => { let v = (Math.abs(Math.round(s)) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };

export const DUST_DEFS = `
  <filter id="amb-beam" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="40"/></filter>
  <filter id="amb-mote" filterUnits="userSpaceOnUse" x="-2400" y="-1000" width="4800" height="3400"><feGaussianBlur stdDeviation=".7"/></filter>
  <radialGradient id="amb-glow"><stop offset="0" stop-color="#fff8ea" stop-opacity="1"/><stop offset=".35" stop-color="#fff8ea" stop-opacity=".55"/><stop offset=".7" stop-color="#fff8ea" stop-opacity=".15"/><stop offset="1" stop-color="#fff8ea" stop-opacity="0"/></radialGradient>`;

/** the beam, `k` its strength this frame */
export const beamSVG = (g: BeamGeom, k: number) =>
  `<g style="mix-blend-mode:screen" opacity="${f4(k)}"><rect x="0" y="${f2(-g.w / 2)}" width="4400" height="${f2(g.w)}" fill="${g.color}" filter="url(#amb-beam)" transform="translate(${f2(g.x)} ${f2(g.y)}) rotate(${f4((g.a * 180) / Math.PI)})"/></g>`;
const inBeam = (g: BeamGeom, x: number, y: number) => {
  const dx = x - g.x, dy = y - g.y, along = dx * Math.cos(g.a) + dy * Math.sin(g.a), across = Math.abs(-dx * Math.sin(g.a) + dy * Math.cos(g.a));
  return along < 0 ? 0 : 1 - smooth(g.w * 0.25, g.w * 0.55, across);
};
const inPool = (p: {x: number; y: number; r: number}, x: number, y: number) => 1 - smooth(p.r * 0.2, p.r * 0.75, Math.hypot(x - p.x, y - p.y));

export type Mote = {near: boolean; pool: [number, number]; beam: [number, number];
  ax: number; ay: number; fx: number; fy: number; px: number; py: number; bx: number; by: number; gx: number; gy: number;
  rad: number; glint: number; gp: number; base: number; spin: number; sp: number; flat: number};
/** the specks: each with a place in the pool (as a share of the pool's radius from its centre, so
 *  it moves with the light) and a place in the beam (along it and across it); their wander and glint */
export const makeMotes = (d: Dust): Mote[] => {
  const r = seeded((d.seed ?? 3) * 7919 + 13), count = d.count ?? 60, near = d.near ?? true;
  return Array.from({length: count + (near ? Math.round(count / 10) : 0)}, (_, i) => {
    const isNear = i >= count, a = r() * 6.283, dd = 0.62 * Math.sqrt(r());
    // frequencies in turns a second: slow, and no two in step, so the paths never repeat
    return {near: isNear, pool: [Math.cos(a) * dd, Math.sin(a) * dd], beam: [250 + r() * 3600, (r() - 0.5) * 0.8],
      ax: 40 + r() * 110, ay: 30 + r() * 90, fx: 1 / (14 + r() * 26), fy: 1 / (12 + r() * 24), px: r() * 6.283, py: r() * 6.283,
      bx: 10 + r() * 30, by: 10 + r() * 30, gx: 1 / (4 + r() * 5), gy: 1 / (5 + r() * 6),
      rad: isNear ? 14 + r() * 10 : 2.4 + r() * r() * 3.6, glint: 0.15 + r() * 0.3, gp: r() * 6.283, base: 0.5 + r() * 0.5,
      spin: (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.1), sp: r() * 360, flat: 0.25 + r() * 0.3};
  });
};

const DRIFT = {still: 0.35, slow: 1, draught: 1.6};
/** the dust this frame: `pool` the mood light's pool (centre and radius), `beam` the beam if there
 *  is one, `bk` how far the beam has come on (0..1: the dust's light moves from the pool to it),
 *  `k` the dust's own strength */
export const dustSVG = (motes: Mote[], d: Dust, frame: number, pool: {x: number; y: number; r: number}, beam: BeamGeom | null, bk: number, k: number): string => {
  if (k <= 0) return '';
  const t = frame / 30, dr = DRIFT[d.drift ?? 'slow'], size = d.size ?? 1, b = beam && bk > 0 ? bk : 0;
  const TAU = 2 * Math.PI;
  let halo = '', far = '', near = '';
  for (const q of motes) {
    const px = pool.x + q.pool[0] * pool.r, py = pool.y + q.pool[1] * pool.r;
    const bx = beam ? beam.x + q.beam[0] * Math.cos(beam.a) - q.beam[1] * beam.w * Math.sin(beam.a) : px;
    const by = beam ? beam.y + q.beam[0] * Math.sin(beam.a) + q.beam[1] * beam.w * Math.cos(beam.a) : py;
    let x = lerp(px, bx, b) + dr * (q.ax * Math.sin(TAU * q.fx * t + q.px) + q.bx * Math.sin(TAU * q.gx * t + q.py));
    let y = lerp(py, by, b) + dr * (q.ay * Math.sin(TAU * q.fy * t + q.py) + q.by * Math.cos(TAU * q.gy * t + q.px));
    // a draught: a gust pushes them all one way and back now and then
    if (d.drift === 'draught') { const g = Math.sin((TAU * t) / 16); x += 70 * g ** 3; y -= 20 * g ** 2; }
    const turn = Math.sin(TAU * q.glint * t + q.gp), glint = 0.6 + 0.4 * turn ** 8;
    const light = lerp(inPool(pool, x, y), beam ? inBeam(beam, x, y) : 0, b);
    // seen only where the light is; a little less while it crosses from one light to the other
    const a = Math.min(1, k * q.base * light * glint * (q.near ? 0.45 : 1) * (1 - 0.8 * Math.sin(Math.PI * b)));
    if (a < 0.004) continue;
    if (q.near) { near += `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(q.rad * size)}" fill="url(#amb-glow)" opacity="${f4(a)}"/>`; continue; }
    const rr = q.rad * size, w = rr * (q.flat + (1 - q.flat) * Math.abs(turn));
    far += `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(rr)}" ry="${f2(w)}" fill="#fff" opacity="${f4(a)}" transform="rotate(${f2(q.sp + q.spin * 360 * t)} ${f2(x)} ${f2(y)})"/>`;
    halo += `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(rr * 2.4)}" fill="url(#amb-glow)" opacity="${f4(0.3 * a * glint)}"/>`;
  }
  return `<g style="mix-blend-mode:screen">${halo}</g><g style="mix-blend-mode:screen" filter="url(#amb-mote)">${far}</g><g style="mix-blend-mode:screen">${near}</g>`;
};

// New desk tops, in addition to the four plank desks (desk.ts DESKS, planks(), which stay as they
// are): tops that differ in what they are made of, each with its own colour palettes, so the texture
// and its colours are chosen separately (pure, no React). A draft for the user to choose from; not
// imported anywhere yet.
//
// Each top is the whole desk in book units, covering the same area as desk.ts planks() (x -2400..2400,
// y -1000..2400), built deterministically (a seeded random). Textures come from feTurbulence filters
// over a few large shapes, so a top is a short text the renderer draws cheaply; only the stone's
// flecks and the oak's figure are paths. A palette's colours are baked into its own filters, whose
// ids carry the top and the palette ("dt-<top>-<palette>-…"), so two tops or palettes never clash.

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a: number, b: number) => a + (b - a) * rnd();
const f1 = (v: number) => v.toFixed(1);
const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => +v.toFixed(3)) as [number, number, number];
};

/** the desk's full extent (as desk.ts planks()) */
const X0 = -2400, Y0 = -1000, W = 4800, H = 3400;
const full = (fill: string, extra = '') => `<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="${fill}"${extra}/>`;
const over = (id: string) => full('#fff', ` filter="url(#${id})"`);
/** a noise filter whose red channel becomes the alpha of one flat colour: `k` how strong, `b` its offset */
const noise = (id: string, freq: string, oct: number, sd: number, colour: string, k: number, b: number, type = 'fractalNoise') => {
  const [r, g, bl] = rgb(colour);
  return `
  <filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="${type}" baseFrequency="${freq}" numOctaves="${oct}" seed="${sd}"/>
    <feColorMatrix values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${bl}  ${k} 0 0 0 ${b}"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>`;
};
const BLUR = `<filter id="dt-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>` +
  // (its region in desk units: a near-level fold's own box is almost flat and would cut the blur off)
  `<filter id="dt-fold" filterUnits="userSpaceOnUse" x="-2600" y="-1200" width="5200" height="3800"><feGaussianBlur stdDeviation="42"/></filter>`;
/** a soft fold or crease in cloth: a long blurred dark line with a light one beside it */
/** a soft fold in cloth: broad, faint shading on one side and as broad a sheen on the other, so it
 *  reads as the cloth bending, never as a stripe painted on it */
const crease = (d: string, w: number, dark = 0.16, light = 0.14) => {
  const W = w * 2.5, k = 0.45;
  return `<path d="${d}" stroke="#000" stroke-opacity="${(dark * k).toFixed(3)}" stroke-width="${W}" fill="none" filter="url(#dt-fold)" stroke-linecap="round"/>` +
    `<path d="${d}" stroke="#fff" stroke-opacity="${(light * k).toFixed(3)}" stroke-width="${W}" fill="none" filter="url(#dt-fold)" stroke-linecap="round" transform="translate(${W * 0.75} ${-W * 0.3})"/>`;
};

type Palette = {label: string} & Record<string, string>;
export type DeskTop = {
  label: string;
  palettes: Record<string, Palette>;
  defaultPalette: string;
  /** the desk, in one of its palettes */
  svg: (palette: string) => string;
  /** the filters and patterns that palette's desk uses */
  defs: (palette: string) => string;
  /** the colour behind the scene (it never shows, but a frame edge may) */
  tone: (palette: string) => string;
};
/** a top's palette by name (its default if the name is unknown) */
const pick = (t: {palettes: Record<string, Palette>; defaultPalette: string}, p: string) => [t.palettes[p] ? p : t.defaultPalette, t.palettes[p] ?? t.palettes[t.defaultPalette]] as const;

/* ---------------- laminate: a flat colour, a very fine stipple, a faint mottle ---------------- */

const laminate = {
  label: 'Laminate',
  defaultPalette: 'grey',
  palettes: {
    grey: {label: 'grey', base: '#c4c7cb', dark: '#40454c', light: '#ffffff'},
    white: {label: 'white', base: '#eceae6', dark: '#7d7a74', light: '#ffffff'},
    black: {label: 'black', base: '#2c2d30', dark: '#0d0d0f', light: '#7a7d84'},
    beige: {label: 'beige', base: '#d9cbb3', dark: '#6e5f49', light: '#fffaf0'},
    mint: {label: 'mint', base: '#b9d8cb', dark: '#3f6656', light: '#f4fffa'},
  } as Record<string, Palette>,
};
const lamId = (p: string) => `dt-lam-${p}`;

/* ---------------- desk mat: a rubber mat with a bevelled edge, on pale oak ---------------- */

const mat = {
  label: 'Desk mat on oak',
  defaultPalette: 'charcoal',
  palettes: {
    charcoal: {label: 'charcoal', mat: '#34373a', edge: '#6a6f75'},
    forest: {label: 'forest green', mat: '#2e3a34', edge: '#5d6f66'},
    navy: {label: 'navy', mat: '#26324a', edge: '#5a6a8c'},
    pink: {label: 'pink', mat: '#e3a9b6', edge: '#f4cfd7'},
    sand: {label: 'sand', mat: '#cdb99a', edge: '#e6d8c2'},
  } as Record<string, Palette>,
};
const matId = (p: string) => `dt-mat-${p}`;

/* ---------------- checked tablecloth: crossing bands, a woven texture, soft folds ---------------- */

const gingham = {
  label: 'Checked tablecloth',
  defaultPalette: 'red',
  palettes: {
    red: {label: 'red', check: '#c8342c', cloth: '#f6f1ea'},
    blue: {label: 'blue', check: '#2f5ea8', cloth: '#f4f4f1'},
    green: {label: 'green', check: '#3f8a4f', cloth: '#f5f3ea'},
    yellow: {label: 'yellow', check: '#e0b12c', cloth: '#fbf7ea'},
    black: {label: 'black', check: '#26262a', cloth: '#f3f1ec'},
  } as Record<string, Palette>,
};
const ginId = (p: string) => `dt-gin-${p}`;

/* ---------------- linen tablecloth: threads both ways, slubs, a few creases ---------------- */

const linen = {
  label: 'Linen tablecloth',
  defaultPalette: 'natural',
  palettes: {
    natural: {label: 'natural', base: '#d6cab3', thread: '#5a4a30', slub: '#fffaee'},
    white: {label: 'white', base: '#f0ede6', thread: '#8a857a', slub: '#ffffff'},
    sage: {label: 'sage', base: '#b8c4ad', thread: '#4a5a40', slub: '#f2f7ec'},
    dusty: {label: 'dusty blue', base: '#a9b8c8', thread: '#3e4c5e', slub: '#eef4fa'},
  } as Record<string, Palette>,
};
const linId = (p: string) => `dt-lin-${p}`;

/* ---------------- cork: coarse granules and pits ---------------- */

const cork = {
  label: 'Cork',
  defaultPalette: 'natural',
  palettes: {
    natural: {label: 'natural', base: '#b8875a', dark: '#543013', light: '#eec794', pit: '#331c0c'},
    dark: {label: 'dark', base: '#7a5234', dark: '#2e1a0c', light: '#b98a5c', pit: '#1c0f06'},
  } as Record<string, Palette>,
};
const corkId = (p: string) => `dt-cork-${p}`;

/* ---------------- terrazzo stone: a mottled ground, pores, small stone flecks ---------------- */

const stone = {
  label: 'Terrazzo stone',
  defaultPalette: 'light',
  palettes: {
    light: {label: 'light', base: '#d4d1cb', mottle: '#8c8780', pore: '#4a4844', f1: '#8e8a84', f2: '#6f6a64', f3: '#b9b3aa', f4: '#2f2c29', f5: '#f3f1ec'},
    warm: {label: 'warm', base: '#ddcdb9', mottle: '#9a8670', pore: '#56493b', f1: '#b07a5a', f2: '#8a6a52', f3: '#e8d8c2', f4: '#3a2c22', f5: '#f6efe4'},
    dark: {label: 'dark', base: '#55575a', mottle: '#2a2b2d', pore: '#1a1b1c', f1: '#8a8c90', f2: '#c9cbce', f3: '#3c3e41', f4: '#efefef', f5: '#a08c74'},
  } as Record<string, Palette>,
};
const stoneId = (p: string) => `dt-stone-${p}`;

/** the stone's aggregate: a 640-unit tile of small chips (most tiny, a few larger), all the stone's colours */
const flecksTile = (id: string, c: Palette) => {
  seed = 73;
  const cols = [c.f1, c.f2, c.f3, c.f4, c.f5, c.f1, c.f3, c.f2];
  let chips = '';
  for (let i = 0; i < 520; i++) {
    const x = R(0, 640), y = R(0, 640), r = rnd() < 0.1 ? R(9, 16) : R(2.5, 7);
    const a0 = R(0, 6.283);
    let d = '';
    for (let k = 0; k < 6; k++) { const a = a0 + (k / 6) * 6.283, q = r * R(0.6, 1.15); d += `${k ? 'L' : 'M'}${f1(x + Math.cos(a) * q)} ${f1(y + Math.sin(a) * q)}`; }
    chips += `<path d="${d}Z" fill="${cols[Math.floor(rnd() * cols.length)]}" opacity="${R(0.6, 0.95).toFixed(2)}"/>`;
  }
  return `<pattern id="${id}" width="640" height="640" patternUnits="userSpaceOnUse" patternTransform="rotate(7)">${chips}</pattern>`;
};

/* ---------------- oak boards: straight grain, cathedral figures of nested arches, rays, knots ---------------- */

const oak = {
  label: 'Oak boards',
  defaultPalette: 'natural',
  palettes: {
    natural: {label: 'natural oak', b1: '#b88a58', b2: '#c39563', b3: '#ae8150', b4: '#bd8f5c', figure: '#6b4423', grain: '#5c3a1c'},
    honey: {label: 'honey', b1: '#c9944a', b2: '#d4a256', b3: '#bf8a42', b4: '#cf9b50', figure: '#7a4a16', grain: '#6a3e12'},
    walnut: {label: 'walnut', b1: '#5a3d2a', b2: '#634431', b3: '#523726', b4: '#5e402c', figure: '#2a180c', grain: '#24150a'},
    whitewashed: {label: 'white-washed', b1: '#ddd3c4', b2: '#e4dbcd', b3: '#d6cbba', b4: '#e0d6c8', figure: '#9a8a74', grain: '#8a7a64'},
    ebony: {label: 'ebony', b1: '#2b2623', b2: '#312b27', b3: '#26211e', b4: '#2e2825', figure: '#0e0b09', grain: '#0b0908'},
  } as Record<string, Palette>,
};
const oakId = (p: string) => `dt-oak-${p}`;

/* ---------------- the tops ---------------- */

export const DESK_TOPS: Record<string, DeskTop> = {
  laminate: {
    ...laminate,
    tone: (p) => pick(laminate, p)[1].base,
    defs: (p) => { const [n, c] = pick(laminate, p), id = lamId(n);
      return noise(`${id}-dark`, '1.4', 1, 21, c.dark, 2.4, -1.45) + noise(`${id}-light`, '1.2', 1, 22, c.light, 2.2, -1.4) + noise(`${id}-mottle`, '0.0025', 3, 23, c.dark, 0.5, -0.2); },
    svg: (p) => { const [n, c] = pick(laminate, p), id = lamId(n);
      return full(c.base) + over(`${id}-mottle`) + over(`${id}-dark`) + over(`${id}-light`); },
  },

  'desk-mat': {
    ...mat,
    tone: (p) => pick(mat, p)[1].mat,
    defs: (p) => { const [n, c] = pick(mat, p), id = matId(n);
      return noise(`${id}-oak`, '0.0018 0.06', 3, 31, '#73502a', 1.3, -0.42) + noise(`${id}-grain`, '0.9', 2, 32, '#000000', 0.5, -0.15) +
        noise(`${id}-sheen`, '0.002', 2, 33, c.edge, 0.35, -0.12) + `<filter id="${id}-shadow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="10"/></filter>`; },
    svg: (p) => {
      const [n, c] = pick(mat, p), id = matId(n);
      const m = {x: -1170, y: -70, w: 2340, h: 1480, r: 22};
      const box = (dx: number, dy: number, extra: string, inset = 0) => `<rect x="${m.x + inset + dx}" y="${m.y + inset + dy}" width="${m.w - 2 * inset}" height="${m.h - 2 * inset}" rx="${m.r - inset}" ${extra}/>`;
      return full('#cfae84') + over(`${id}-oak`) +
        box(6, 12, `fill="#000" opacity=".35" filter="url(#${id}-shadow)"`) + box(0, 0, `fill="${c.mat}"`) + box(0, 0, `fill="#fff" filter="url(#${id}-sheen)"`) +
        box(0, 0, `fill="#fff" filter="url(#${id}-grain)"`) + box(0, 0, `fill="none" stroke="${c.edge}" stroke-width="5" stroke-opacity=".7"`, 3) +
        box(0, 0, 'fill="none" stroke="#000" stroke-width="3" stroke-opacity=".25"', 12);
    },
  },

  gingham: {
    ...gingham,
    tone: (p) => pick(gingham, p)[1].cloth,
    defs: (p) => { const [n, c] = pick(gingham, p), id = ginId(n);
      return `<pattern id="${id}-check" width="140" height="140" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)">
        <rect width="140" height="140" fill="${c.cloth}"/><rect width="70" height="140" fill="${c.check}" opacity=".55"/><rect width="140" height="70" fill="${c.check}" opacity=".55"/></pattern>` +
        noise(`${id}-weave`, '0.32 0.32', 2, 41, '#33201a', 0.8, -0.3, 'turbulence') + noise(`${id}-hi`, '0.5', 1, 42, '#ffffff', 0.9, -0.55) + BLUR; },
    svg: (p) => {
      const [n] = pick(gingham, p), id = ginId(n);
      seed = 43;
      let folds = '';
      for (let i = 0; i < 4; i++) {
        const x = -1900 + i * 1150 + R(-200, 200);
        folds += crease(`M${f1(x)} -1000 C${f1(x + R(-160, 160))} 200 ${f1(x + R(-160, 160))} 1200 ${f1(x + R(-120, 120))} 2400`, R(26, 44));
      }
      folds += crease(`M-2400 ${f1(R(150, 300))} C-800 ${f1(R(100, 400))} 800 ${f1(R(100, 400))} 2400 ${f1(R(150, 350))}`, 30, 0.12, 0.1);
      return full(`url(#${id}-check)`) + over(`${id}-weave`) + over(`${id}-hi`) + folds;
    },
  },

  linen: {
    ...linen,
    tone: (p) => pick(linen, p)[1].base,
    defs: (p) => { const [n, c] = pick(linen, p), id = linId(n);
      // a plain weave: an 8-unit tile of threads going over and under each other, low in contrast
      // (the eye reads it as cloth at any size), the odd thicker thread (slub) faint, a soft mottle
      const weave = `<pattern id="${id}-weave" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="${c.base}"/>
        <rect x="0" y="0" width="4" height="4" fill="${c.thread}" opacity=".07"/><rect x="4" y="4" width="4" height="4" fill="${c.thread}" opacity=".07"/>
        <rect x="0" y="0" width="8" height="1" fill="${c.slub}" opacity=".22"/><rect x="0" y="4" width="8" height="1" fill="${c.slub}" opacity=".16"/>
        <rect x="0" y="0" width="1" height="8" fill="${c.thread}" opacity=".08"/><rect x="4" y="0" width="1" height="8" fill="${c.thread}" opacity=".06"/></pattern>`;
      // (no stretched noise: stretched, it reads as brushed metal; the weave and an even mottle only)
      return weave + noise(`${id}-mottle`, '0.003', 3, 54, c.thread, 0.4, -0.16) + noise(`${id}-flecks`, '0.06', 2, 53, c.slub, 1.4, -1.0) + BLUR; },
    svg: (p) => {
      const [n, c] = pick(linen, p), id = linId(n);
      seed = 55;
      let folds = '';
      for (let i = 0; i < 3; i++) {
        const y = -500 + i * 1000 + R(-150, 150);
        folds += crease(`M-2400 ${f1(y)} C-900 ${f1(y + R(-140, 140))} 600 ${f1(y + R(-140, 140))} 2400 ${f1(y + R(-90, 90))}`, R(30, 46), 0.13, 0.16);
      }
      folds += crease(`M${f1(R(-300, 300))} -1000 C${f1(R(-400, 400))} 600 ${f1(R(-400, 400))} 1400 ${f1(R(-300, 300))} 2400`, 26, 0.1, 0.12);
      return full(`url(#${id}-weave)`) + over(`${id}-mottle`) + over(`${id}-flecks`) + folds;
    },
  },

  cork: {
    ...cork,
    tone: (p) => pick(cork, p)[1].base,
    defs: (p) => { const [n, c] = pick(cork, p), id = corkId(n);
      return noise(`${id}-dark`, '0.11', 3, 61, c.dark, 2.2, -1.05) + noise(`${id}-light`, '0.16', 2, 62, c.light, 2.2, -1.2) +
        noise(`${id}-pits`, '0.045', 2, 63, c.pit, 3.2, -2.15) + noise(`${id}-mottle`, '0.004', 3, 64, c.dark, 0.6, -0.2); },
    svg: (p) => { const [n, c] = pick(cork, p), id = corkId(n);
      return full(c.base) + over(`${id}-mottle`) + over(`${id}-light`) + over(`${id}-dark`) + over(`${id}-pits`); },
  },

  terrazzo: {
    ...stone,
    tone: (p) => pick(stone, p)[1].base,
    defs: (p) => { const [n, c] = pick(stone, p), id = stoneId(n);
      return noise(`${id}-mottle`, '0.0035', 4, 71, c.mottle, 0.7, -0.25) + noise(`${id}-pores`, '1.1', 1, 72, c.pore, 2.6, -1.85) + flecksTile(`${id}-flecks`, c); },
    svg: (p) => { const [n, c] = pick(stone, p), id = stoneId(n);
      return full(c.base) + over(`${id}-mottle`) + full(`url(#${id}-flecks)`) + over(`${id}-pores`); },
  },

  oak: {
    ...oak,
    tone: (p) => pick(oak, p)[1].b1,
    defs: (p) => { const [n, c] = pick(oak, p), id = oakId(n);
      // a faint tone drift along each board, oak's open pores (tiny dashes along the grain), and the
      // soft shadow a seam throws on the board below it
      return noise(`${id}-drift`, '0.0007 0.006', 3, 81, c.grain, 0.55, -0.2) + noise(`${id}-pore`, '0.015 0.5', 2, 82, c.grain, 1.4, -0.95) +
        `<linearGradient id="${id}-seam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`; },
    svg: (p) => {
      const [n, c] = pick(oak, p), id = oakId(n);
      seed = 83;
      const tones = [c.b1, c.b2, c.b3, c.b4];
      const BH = 520;
      const [lr, lg, lb] = rgb(c.b1), dark = 0.3 * lr + 0.59 * lg + 0.11 * lb < 0.35;
      let s = full(tones[0]);
      /** a smooth line through points (Catmull-Rom as cubics), whole units */
      const smooth = (pts: [number, number][]) => {
        const r = (v: number) => Math.round(v);
        let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
          d += `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`;
        }
        return d;
      };
      for (let i = 0; i < 7; i++) {
        const y0 = Y0 + i * BH, y1 = y0 + BH;
        s += `<rect x="${X0}" y="${y0}" width="${W}" height="${BH}" fill="${tones[(i * 3) % 4]}"/>`;
        // the board's own slow wave, shared by all its grain so the lines run together
        const a1 = R(5, 12), l1 = R(500, 900), ph1 = R(0, 6.28), a2 = R(2, 5), l2 = R(200, 340), ph2 = R(0, 6.28);
        const wave = (x: number, k: number) => (a1 * Math.sin(x / l1 + ph1) + a2 * Math.sin(x / l2 + ph2)) * (0.75 + 0.25 * Math.min(1, k / 8));
        // the heart line the figure grows from, which way it points, where its arches close
        const heart = y0 + BH * R(0.4, 0.6), dir = rnd() < 0.5 ? 1 : -1;
        const figured = rnd() < 0.8, tip0 = R(-700, 700);
        // the growth rings either side of the heart, unevenly spaced (wide and narrow years)
        const rings: number[] = [];
        for (let d = R(10, 18); d < BH / 2 + 20; d += R(13, 30)) rings.push(d);
        const knot = rnd() < 0.35 ? {x: tip0 - dir * R(900, 1500), y: y0 + R(110, BH - 110), r: R(16, 26)} : null;
        const bend = (x: number, y: number) => {
          if (!knot) return 0;
          const dx = (x - knot.x) / (knot.r * 5), near = Math.max(0, 1 - Math.abs(y - knot.y) / (knot.r * 5));
          return Math.sign(y - knot.y || 1) * knot.r * 1.7 * Math.exp(-dx * dx) * near;
        };
        const nArch = figured ? Math.min(rings.length - 3, Math.floor(R(8, 13))) : 0;
        const tipOf = (k: number) => tip0 + dir * (k + 1) * R(95, 120);
        const late: string[] = [], early: string[] = [];
        const add = (d: string, k: number) => (k % 3 === 2 ? early : late).push(d);
        const straight = (y: number, xa: number, xb: number, k: number) => {
          const lo = Math.min(xa, xb), hi = Math.max(xa, xb), pts: [number, number][] = [];
          for (let x = lo; x < hi + 260; x += 260) { const xx = Math.min(x, hi); pts.push([xx, y + wave(xx, k) + bend(xx, y)]); if (xx === hi) break; }
          if (pts.length > 1) add(smooth(pts), k);
        };
        rings.forEach((r, k) => {
          for (const side of [-1, 1]) {
            const y = heart + side * r;
            if (y < y0 + 12 || y > y1 - 12) continue;
            if (k < nArch) {
              if (side > 0) continue; // the pair is drawn once, as one arch
              // the pair at +-r comes in from the far end, closes in a rounded point on the heart line
              const tip = tipOf(k), pull = r * R(2.8, 3.6), xa = tip - dir * pull, far = dir > 0 ? X0 : X0 + W;
              const top: [number, number][] = [], bot: [number, number][] = [];
              for (let x = far; dir > 0 ? x < xa : x > xa; x += dir * 260) { top.push([x, heart - r + wave(x, k) + bend(x, heart - r)]); bot.push([x, heart + r + wave(x, k) + bend(x, heart + r)]); }
              const arc: [number, number][] = [];
              for (let q = 0; q <= 5; q++) {
                const t = q / 5, x = xa + dir * pull * Math.sin((t * Math.PI) / 2);
                arc.push([x, heart - r * Math.pow(Math.cos((t * Math.PI) / 2), 1.5) + wave(x, k)]);
              }
              const back = [...arc].reverse().slice(1).map(([x, yy]): [number, number] => [x, 2 * (heart + wave(x, k)) - yy]);
              add(smooth([...top, ...arc, ...back, ...bot.reverse()]), k);
              // past the outermost arch the ring's grain carries on straight to the board's end
              // past the outermost arch the rings open out again from the heart line (a reversed arch,
              // as flat-sawn oak alternates its figures), then run straight to the board's end
              if (k === nArch - 1) {
                const x0 = tipOf(nArch - 1) + dir * R(60, 160), end = dir > 0 ? X0 + W : X0, sp = R(95, 120), dk = R(2.8, 3.4);
                for (let j = 0; j < nArch; j++) {
                  // outer rings open first, inner ones later and inside them: nested, never crossing
                  const r = rings[j], xs = x0 + dir * (nArch - 1 - j) * sp, D = r * dk;
                  for (const sd of [-1, 1]) {
                    const pts: [number, number][] = [];
                    for (let q = 0; q <= 5; q++) { const t = q / 5, x = xs + dir * D * t; pts.push([x, heart + sd * r * Math.pow(Math.sin((t * Math.PI) / 2), 0.7) + wave(x, j)]); }
                    for (let x = xs + dir * (D + 260); dir > 0 ? x < end : x > end; x += dir * 260) pts.push([x, heart + sd * r + wave(x, j) + bend(x, heart + sd * r)]);
                    pts.push([end, heart + sd * r + wave(end, j)]);
                    add(smooth(pts), j);
                  }
                }
              }
            } else {
              straight(y, X0, X0 + W, k);
            }
          }
        });
        // the grain: each ring a soft wide band and its sharper core (latewood); earlywood lines finer
        const pl = late.join(''), pe = early.join(''), gid = `${id}-g${i}`;
        // (the rings' path once, unstyled and so unseen, then drawn twice: a soft wide band, its core)
        s += `<path id="${gid}" d="${pl}" fill="none"/>` +
          `<use href="#${gid}" stroke="${c.grain}" stroke-opacity=".07" stroke-width="13" stroke-linejoin="round"/>` +
          `<use href="#${gid}" stroke="${c.grain}" stroke-opacity=".26" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>` +
          // dark wood shows its rings by their sheen: a faint light line beside each
          (dark ? `<use href="#${gid}" stroke="#fff" stroke-opacity=".08" stroke-width="2" stroke-linejoin="round" transform="translate(0 4)"/>` : '') +
          `<path d="${pe}" fill="none" stroke="${c.figure}" stroke-opacity=".14" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`;
        if (knot) {
          s += `<ellipse cx="${f1(knot.x)}" cy="${f1(knot.y)}" rx="${f1(knot.r * 1.5)}" ry="${f1(knot.r)}" fill="${c.figure}" opacity=".55"/>` +
            `<ellipse cx="${f1(knot.x)}" cy="${f1(knot.y)}" rx="${f1(knot.r * 0.8)}" ry="${f1(knot.r * 0.5)}" fill="${c.grain}" opacity=".5"/>` +
            [1.7, 2.4, 3.2].map((m, j) => `<ellipse cx="${f1(knot.x)}" cy="${f1(knot.y)}" rx="${f1(knot.r * m * 1.5)}" ry="${f1(knot.r * m * 0.9)}" fill="none" stroke="${c.grain}" stroke-opacity="${(0.28 - j * 0.07).toFixed(2)}" stroke-width="3"/>`).join('');
        }
        // oak's rays: a few short light dashes across the grain
        let rays = '';
        for (let q = 0; q < 30; q++) rays += `M${Math.round(R(X0, X0 + W))} ${Math.round(R(y0 + 20, y1 - 30))}v${Math.round(R(5, 11))}`;
        s += `<path d="${rays}" stroke="#fff" stroke-opacity=".13" stroke-width="2.6" stroke-linecap="round"/>`;
        // the seam: a fine dark line, a soft shadow on this board, a little light on the edge above
        s += `<rect x="${X0}" y="${y0}" width="${W}" height="16" fill="url(#${id}-seam)"/><rect x="${X0}" y="${y0}" width="${W}" height="3" fill="#000" opacity=".42"/>` +
          `<rect x="${X0}" y="${y0 - 2}" width="${W}" height="2" fill="#fff" opacity=".14"/>`;
      }
      return s + over(`${id}-drift`) + over(`${id}-pore`);
    },
  },
};

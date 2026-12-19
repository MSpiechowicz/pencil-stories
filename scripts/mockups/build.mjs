// Builds the mockup page: one HTML file that shows what the book template can do and what is
// proposed for it, step by step, on the real desk scene with real story drawings.
//
//   npm run mockups              build out/mockups/index.html (renders the BookLab clip once)
//   npm run mockups -- --clips   render the BookLab clip again (after changing the page turns)
//   npm run mockups -- --no-clips  skip the clip (the "already there" section then says so)
//   npm run mockups -- --open    open the page when it is built
//
// What comes from where:
// - the desks, the covers, the props and their layouts: the real code (src/book/desk.ts,
//   props.ts, theme.ts, bundled through scripts/mockups/real.ts). Each desk with its own layout,
//   each cover colour and type, the ribbons and the band are drawn here once and saved as pictures
//   (the wood and leather filters are too slow to animate live in a browser); the prop shuffle of
//   section 3b runs live in the page on the same bundled code, so the page shows what a film with
//   those settings would draw;
// - the drawings: scripts/mockups/export-story.ts;
// - the page itself (layout, the step player and every animation): scripts/mockups/template.html.
//
// Needs Chrome or Chromium (set CHROME=/path/to/it if it is not found) and ffmpeg.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const OUT = join(ROOT, 'out', 'mockups');
const CACHE = join(OUT, '.cache');
const ARGS = new Set(process.argv.slice(2));
mkdirSync(CACHE, {recursive: true});
const bin = (name) => join(ROOT, 'node_modules', '.bin', name);
const log = (s) => console.log(`mockups: ${s}`);

const CHROME = process.env.CHROME || ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser'].find((c) => {
  try { execFileSync('which', [c], {stdio: 'ignore'}); return true; } catch { return false; }
});
if (!CHROME) throw new Error('Chrome or Chromium not found. Set CHROME=/path/to/chrome.');

/* ---------------- the real scene code ---------------- */
// src/book/desk.ts (desks, covers, the desk's own pieces), props.ts (the prop library, the hand
// layouts and the seeded shuffle) and theme.ts (a whole scene for a film's settings), bundled once
// for this build and once into the page, where the prop shuffle of section 3b runs live.
const realEsm = join(CACHE, 'real.mjs'), realPage = join(CACHE, 'real.js');
execFileSync(bin('esbuild'), [join(HERE, 'real.ts'), '--bundle', '--format=esm', `--outfile=${realEsm}`, '--log-level=warning']);
execFileSync(bin('esbuild'), [join(HERE, 'real.ts'), '--bundle', '--format=iife', '--global-name=REAL', `--outfile=${realPage}`, '--log-level=warning']);
const R = await import(pathToFileURL(realEsm).href + `?t=${Date.now()}`);

/** each desk as section 3 shows it: its cover colour, cover type and paper */
const THEMES = {
  walnut: {cover: 'brown', material: 'leather', paper: 'plain'},
  kitchen: {cover: 'teal', material: 'cloth', paper: 'ruled'},
  office: {cover: 'navy', material: 'leather', paper: 'margin'},
  teen: {cover: 'lilac', material: 'print', paper: 'ruled'},
};

/* ---------------- pictures ---------------- */

const PW = 1000, PH = 1300, T0 = 5;
const VW = (1460 * 16) / 9, VH = 1460, CY = PH / 2 + 10;
const blockShape = (side, t) => { const out = side === 'left' ? -1 : 1; const xo = out * PW;
  return `M0 0 L${xo} 0 L${xo + out * t} ${t * 0.5} L${xo + out * t} ${PH} A${t} ${t} 0 0 ${out > 0 ? 1 : 0} ${xo} ${PH + t} L${xo * 0.3} ${PH + t} C${xo * 0.14} ${PH + t} ${xo * 0.06} ${PH + T0} 0 ${PH + T0} Z`; };
const block = (side, t) => { const out = side === 'left' ? -1 : 1; const xo = out * PW; let s = `<path d="${blockShape(side, t)}" fill="#e7e0cf"/>`;
  for (let k = 3; k < t; k += 3) { const k0 = (T0 * k) / t;
    s += `<path d="M0 ${PH + k0} C${xo * 0.06} ${PH + k0} ${xo * 0.14} ${PH + k} ${xo * 0.3} ${PH + k} L${xo} ${PH + k} A${k} ${k} 0 0 ${out > 0 ? 0 : 1} ${xo + out * k} ${PH} L${xo + out * k} ${k * 0.5 + 6}" fill="none" stroke="#cbbfa4" stroke-width="1.4" opacity="${0.85 * Math.min(1, (t - k) / 3)}"/>`; }
  return s; };
/** the page stacks' shadow and the two stacks, as the film draws them under the pages */
const STACKS = `<g transform="translate(8 12)" opacity="0.55" filter="url(#dk-cast)"><path d="${blockShape('left', 13)}" fill="#120a05"/><path d="${blockShape('right', 26)}" fill="#120a05"/></g>`;
/** a real scene (theme.ts sceneSVG: desk, props, the book's shadow, boards, band; the ribbon) with
 *  the page stacks, as the film draws everything under the pages */
const bookOf = (sc) => `${sc.desk}${sc.book ?? ""}${STACKS}${sc.ribbon}${block('left', 13)}${block('right', 26)}`;
/** draw SVG content at the film's 16:9 framing (`ext`: that much more of the desk round it, for a
 *  close look at something at the picture's edge) and save it as a picture */
const picture = (name, content, {width = 3840, alpha = false, ext = 1} = {}) => {
  const height = Math.round(width * 9 / 16);
  const html = join(CACHE, `${name}.html`), png = join(CACHE, `${name}.png`);
  writeFileSync(html, `<!doctype html><html><body style="margin:0;background:${alpha ? 'transparent' : '#000'}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${-VW * ext / 2} ${CY - VH * ext / 2} ${VW * ext} ${VH * ext}" width="${width}" height="${height}"><defs>${R.DESK_DEFS}</defs>${content}</svg></body></html>`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', ...(alpha ? ['--default-background-color=00000000'] : []),
    `--window-size=${width},${height}`, `--screenshot=${png}`, pathToFileURL(html).href], {stdio: 'ignore'});
  if (alpha) { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, join(OUT, `${name}.png`)]); return `${name}.png`; }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-q:v', '2', join(OUT, `${name}.jpg`)]);
  return `${name}.jpg`;
};

/* ---------------- build ---------------- */

log('story drawings');
const exportJs = join(CACHE, 'export-story.mjs');
execFileSync(bin('esbuild'), [join(HERE, 'export-story.ts'), '--bundle', '--platform=node', '--format=esm', `--outfile=${exportJs}`, '--log-level=warning']);
execFileSync('node', [exportJs, join(CACHE, 'story.json')]);

const scene = {themes: {}, covers: {}, materials: {}, books: {}, ribbons: {},
  // the desk's definitions; every prop drawing brings its own (props.ts PROP_DEFS)
  defs: R.DESK_DEFS, vignette: R.VIGNETTE,
  // the objects the shuffle deals on each desk, for the clickable list (the drawings come live from REAL)
  lib: {items: R.PROP_LIBRARY.filter((i) => i.desks.length).map((i) => ({id: i.id, label: i.label, themes: i.desks}))}};
// the desk eraser itself, without the crumbs lying round it, for the eraser to pick up and rub with
scene.eraser = R.eraser(0, 0, 0).replace(/<g class="dk-crumbs">[\s\S]*?<\/g>/, '');
if (scene.eraser.includes('dk-crumbs')) throw new Error('scripts/mockups/build.mjs: could not separate the eraser from its crumbs; eraser() in src/book/desk.ts changed');
scene.shav = [[1150, 1045, 40, 200, 250], [1238, 1068, 33, 80, 210], [1108, 1008, 29, 310, 230], [1264, 902, 29, 140, 260], [1196, 1118, 34, 20, 240], [1118, 872, 25, 250, 200], [1258, 1004, 26, 330, 220]]
  .map(([x, y, r, rot, span]) => ({x, y, svg: R.shaving(x, y, r, rot, span)}));
for (const [name, T] of Object.entries(THEMES)) {
  log(`desk: ${R.DESKS[name].label}`);
  scene.themes[name] = {label: R.DESKS[name].label, cover: T.cover, material: T.material, paper: T.paper,
    // the desk with its own layout and the book, exactly as a film with these settings draws it
    bg: picture(`bg-${name}`, bookOf(R.sceneSVG({desk: name, cover: {color: T.cover, type: T.material}}, 0))),
    bare: picture(`bare-${name}`, R.planksOf(name))};
}
for (const [mat, M] of Object.entries(R.COVER_TYPES)) {
  log(`covers: ${M.label}`);
  scene.materials[mat] = {label: M.label};
  for (const [name, C] of Object.entries(R.COVERS)) {
    scene.covers[name] = {label: C.label, swatch: C.leather};
    scene.books[`${name}-${mat}`] = picture(`book-${name}-${mat}`, `${R.bookShadowSVG(-R.BW, 2 * R.BW)}${R.boardsSVG(name, mat)}${STACKS}${block('left', 13)}${block('right', 26)}`, {width: 2560, alpha: true});
    // the ribbon marker's tail below the pages, one picture per cover colour (the ribbon is dyed to match)
    if (mat === 'leather') scene.ribbons[name] = picture(`ribbon-${name}`, `<clipPath id="th-rib"><rect x="-200" y="${PH + 6}" width="400" height="600"/></clipPath><g clip-path="url(#th-rib)">${R.ribbonSVG(name)}</g>`, {width: 2560, alpha: true});
    // the elastic band's two ends, where they show above and below the pages, as their own picture
    scene.band ??= picture('band', `<clipPath id="th-band"><rect x="-2400" y="-1000" width="4800" height="1000"/><rect x="-2400" y="${PH + 28}" width="4800" height="1000"/></clipPath><g clip-path="url(#th-band)">${R.BAND_SVG}</g>`, {width: 2560, alpha: true});
  }
}

// section 5c: the office and teen desks without their phone (the page draws the real phone live on
// top, so it can buzz and its screen can light up), the phone's drawing with its shadows, and where it lies
scene.phones = {};
for (const desk of ['office', 'teen']) {
  log(`phone: ${desk}`);
  const T = THEMES[desk], spots = R.spotsOf(desk, null), ph = spots.find((s) => s.id.startsWith('phone'));
  const rest = spots.filter((s) => s !== ph);
  const placed = R.placedProps(desk, null).find((p) => p.id === ph.id);
  scene.phones[desk] = {spot: ph, at: {x: placed.x, y: placed.y, rot: placed.rot},
    bg: picture(`bg-${desk}-nophone`, bookOf(R.sceneSVG({desk, cover: {color: T.cover, type: T.material}, props: rest, sheetsListed: true}, 0))),
    svg: R.propsSVG(desk, {props: [ph], sheetsListed: true})};
}

// sections 5f and 5g: today's walnut desk laid out by hand (theme.ts sceneSVG with `props`), with
// the object that moves left out of the picture and drawn live by the page from the same code:
// - 5f: the stained sheet turned so one corner lies free in the picture (the desk's own sheets all
//   reach under the book or out of the frame), for that corner to lift in a draught;
// - 5g: the mug moved to the right of the book, on the ruled notes (the shavings, eraser and pencil
//   that lie there today left out), for its coffee to go down and leave a ring.
{
  const W = R.spotsOf('walnut', null), cover = {color: 'brown', type: 'leather'};
  const at = (props, id) => R.placedProps('walnut', {props, sheetsListed: true}).find((p) => p.id === id);
  log('draught: walnut desk, a sheet with a free corner');
  const sheet = {id: 'sheet-stained', x: -1560, y: 1117, rot: 25};
  const dProps = W.map((s) => (s.id === 'sheet-stained' ? sheet : s));
  const sp = at(dProps, 'sheet-stained');
  scene.draught = {bg: picture('bg-draught', bookOf(R.sceneSVG({desk: 'walnut', cover, props: dProps, sheetsListed: true}, 0))),
    // the sheet's top left corner, its turn and size (props.ts placedProps), and its drawing
    at: {x: sp.x, y: sp.y, rot: sp.rot, w: sp.box[2], h: sp.box[3]}, svg: R.propsSVG('walnut', {props: [sheet], sheetsListed: true})};
  log('coffee: walnut desk, the mug on the notes');
  const mug = {id: 'mug', x: 1262, y: 1050, rot: 0};
  const rest = W.filter((s) => !['mug', 'shavings', 'eraser', 'pencil'].includes(s.id));
  const m = at([...rest, mug], 'mug');
  // (the mug lies at the 16:9 picture's right edge: the picture takes in 1.4 times as much desk, so
  // the close-up can show the whole mug as a 9:16 film would)
  scene.coffee = {ext: 1.4, bg: picture('bg-coffee', bookOf(R.sceneSVG({desk: 'walnut', cover, props: rest, sheetsListed: true}, 0)), {ext: 1.4, width: 5376}),
    at: {x: m.x, y: m.y}, svg: R.propsSVG('walnut', {props: [mug], sheetsListed: true})};
}

const font = join(CACHE, 'caveat.woff2');
if (!existsSync(font)) {
  log('handwriting font');
  const mod = readFileSync(join(ROOT, 'node_modules', '@remotion', 'google-fonts', 'dist', 'esm', 'Caveat.mjs'), 'utf8');
  const url = mod.match(/latin: "(https:\/\/fonts\.gstatic\.com[^"]+)"/)?.[1];
  if (!url) throw new Error('Caveat font URL not found in @remotion/google-fonts');
  writeFileSync(font, Buffer.from(await (await fetch(url)).arrayBuffer()));
}

const clip = join(OUT, 'book-lab.mp4');
if (!ARGS.has('--no-clips') && (ARGS.has('--clips') || !existsSync(clip))) {
  log('BookLab clip (the real page turns and tears; a few minutes)');
  execFileSync(bin('remotion'), ['render', 'BookLab', clip, '--scale=0.5', '--crf=22', '--muted', '--log=error'], {cwd: ROOT, stdio: 'inherit'});
}
scene.clip = existsSync(clip) ? 'book-lab.mp4' : null;

// section 7: the brush laying the drawings down in paint (src/pencil/paint.ts), rendered by the real
// Sandbox composition on the canvas, once per paint; rendered at twice the size and cut to the
// drawing, so the strokes show at their real detail; and the three side by side
const PAINTS = ['watercolour', 'gouache', 'oil'];
const paintClip = (p) => join(OUT, `paint-${p}.mp4`);
if (!ARGS.has('--no-clips') && (ARGS.has('--clips') || PAINTS.some((p) => !existsSync(paintClip(p))))) {
  for (const p of PAINTS) {
    log(`paint clip: ${p}`);
    const props = join(CACHE, `paint-${p}.json`), raw = join(CACHE, `paint-${p}-raw.mp4`);
    writeFileSync(props, JSON.stringify({mainObject: {kind: 'canvas'}, camera: {mode: 'locked'},
      drawing: {character: 'grandma', size: 1.5, characterX: 260, handwriting: 'One more plate.', tool: 'brush', paint: p,
        objects: [{object: 'kitchen-table', x: 640, y: 1150, size: 1}, {object: 'present', x: 760, y: 640, size: 0.7}, {object: 'heart', x: 560, y: 470, size: 0.7}]}}));
    execFileSync(bin('remotion'), ['render', 'Sandbox', raw, `--props=${props}`, '--scale=2', '--crf=16', '--muted', '--frames=0-224', '--log=error'], {cwd: ROOT, stdio: 'inherit'});
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-vf', 'crop=2134:1200:870:500,scale=1920:1080:flags=lanczos', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', paintClip(p)]);
  }
  log('paint clip: side by side');
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...PAINTS.flatMap((p) => ['-i', paintClip(p)]), '-filter_complex',
    '[0]crop=640:1080:380:0[a];[1]crop=640:1080:380:0[b];[2]crop=640:1080:380:0[c];[a][b][c]hstack=3', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(OUT, 'paint-compare.mp4')]);
}
// and the whole scene: the Christmas desk (section 3c's objects), the canvas painted in gouache, washed
// clean with water and a scrubbing sponge (section 6's wipe), and painted again
const paintScene = join(OUT, 'paint-scene.mp4');
if (!ARGS.has('--no-clips') && (ARGS.has('--clips') || !existsSync(paintScene))) {
  log('paint clip: the whole scene');
  const props = join(CACHE, 'paint-scene.json');
  writeFileSync(props, JSON.stringify({mainObject: {kind: 'canvas'}, camera: {mode: 'locked'},
    desk: {desk: 'walnut', objects: {layout: 'shuffled', seed: 3, alwaysOn: ['candy-cane', 'present', 'pine-sprig', 'bauble', 'fairy-lights'], neverOn: ['eraser', 'shavings', 'pencil']},
      baubleColour: 'gold', presentPaper: 'green', presentRibbon: 'gold', lightBulbs: 'warm white'},
    pageMoves: {moves: [{move: 'tear or wipe', side: 'left', wipe: {cleaner: 'sponge', style: 'scrub', water: true}}], holdAfterDrawing: 40},
    drawing: {character: 'grandma', size: 1.5, characterX: 260, handwriting: 'One more plate.', tool: 'brush', paint: 'gouache',
      objects: [{object: 'kitchen-table', x: 640, y: 1150, size: 1}, {object: 'present', x: 760, y: 640, size: 0.7}, {object: 'heart', x: 560, y: 470, size: 0.7}]}}));
  execFileSync(bin('remotion'), ['render', 'Sandbox', paintScene, `--props=${props}`, '--crf=20', '--muted', '--log=error'], {cwd: ROOT, stdio: 'inherit'});
}
scene.paint = PAINTS.every((p) => existsSync(paintClip(p))) ? {clips: Object.fromEntries(PAINTS.map((p) => [p, `paint-${p}.mp4`])), compare: existsSync(join(OUT, 'paint-compare.mp4')) ? 'paint-compare.mp4' : null,
  scene: existsSync(paintScene) ? 'paint-scene.mp4' : null} : null;

// a tile of plain random noise for the stages' dither (uniform per pixel, no pattern: a filter's
// noise drawn by the GPU can come out in stripes)
const noise = join(CACHE, 'noise.png');
if (!existsSync(noise)) {
  const raw = join(CACHE, 'noise.raw');
  writeFileSync(raw, Buffer.from(Array.from({length: 256 * 256}, () => Math.floor(Math.random() * 256))));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', '256x256', '-i', raw, noise]);
}
const b64 = (f) => readFileSync(f).toString('base64');
let html = readFileSync(join(HERE, 'template.html'), 'utf8');
for (const [k, v] of Object.entries({FONT: b64(font), NOISE: b64(noise), GRAIN: b64(join(ROOT, 'public', 'paper-grain.png')), STORY: readFileSync(join(CACHE, 'story.json'), 'utf8'), SCENE: JSON.stringify(scene), REAL: readFileSync(realPage, 'utf8')})) html = html.split(`{{${k}}}`).join(v);
const page = join(OUT, 'index.html');
writeFileSync(page, html);
log(`built ${page}`);
if (ARGS.has('--open')) execFileSync(process.platform === 'darwin' ? 'open' : 'xdg-open', [page], {stdio: 'ignore'});

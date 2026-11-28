// What a book film draws on (pure, no React): the leather notebook of every film so far, or one of
// five other surfaces from the approved mockup (scripts/mockups/template.html, buildSurfaces,
// "section 6"): a pile of loose sheets, a top-bound wire pad, a sketchbook open flat with its wire
// down the middle, a large art book, or a stretched canvas. Each keeps the same four moves the
// steps already ask for (a plain turn, a flip-through, a bulk turn, a tear), in its own way; the
// renderer is Surfaces.tsx. Here: the settings, where a surface puts its pages (for the cameras),
// how far it reaches over the desk (for the objects round it) and how long a canvas wipe takes
// (for the schedule).
// Scene units as in Book.tsx: the spine of the notebook is x = 0, its pages run y = 0..1300; the
// locked 16:9 frame spans x -1298..1298, y -70..1390.
import type {Side} from './timeline';

export type SurfaceKind = 'notebook' | 'sheets' | 'pad' | 'sketchbook' | 'artbook' | 'canvas';
/** the board of the pads and the art book: 'own' is each one's own (the pad kraft, the sketchbook
 *  black, the art book a near-black linen) */
export type SurfaceColor = 'own' | 'kraft' | 'black' | 'navy' | 'red' | 'green' | 'grey' | 'mustard';
export const SURFACE_COLORS: Record<Exclude<SurfaceColor, 'own'>, string> = {
  kraft: '#8a6a45', black: '#26221f', navy: '#2b3a55', red: '#8c2f2b', green: '#3f5a45', grey: '#6d6f72', mustard: '#c9a24a',
};
/** what the board is made of: 'own' (the sketchbooks card, the art book linen), plain card, linen,
 *  pebbled, or the films' own leather (desk.ts dk-leather and dk-pores) with stitching */
export type SurfaceTexture = 'own' | 'card' | 'linen' | 'pebbled' | 'leather';

/** what wipes a canvas clean: a chamois (soft leather cloth), a sponge, a squeegee, a wide brush, a roller */
export type Cleaner = 'chamois' | 'sponge' | 'squeegee' | 'brush' | 'roller';
/** How a canvas is wiped clean (its "tear"). Defaults: a chamois in straight passes across from the
 *  left, top band first, medium size, dry. */
export type Wipe = {
  cleaner?: Cleaner;
  /** where it comes in: 'left' / 'right' (passes across, the first going that way) or 'top' /
   *  'bottom' (passes up and down) */
  from?: 'left' | 'right' | 'top' | 'bottom';
  /** which band goes first: 'near' the top (or left) one, 'far' the bottom (or right) one */
  begins?: 'near' | 'far';
  /** how big the cleaner is: 'large' 2 passes, 'medium' 3, 'small' 4 (the same size whichever way it runs) */
  size?: 'large' | 'medium' | 'small';
  /** 'straight' passes, or 'scrub': by hand, one or two unhurried back-strokes a pass, drifting a
   *  little off the line, leaning slowly */
  style?: 'straight' | 'scrub';
  /** three pools of water thrown on first; the drawing softens under them, then the cleaner takes both */
  water?: boolean;
};

/**
 * The surface a film draws on (BookFilm.surface). Nothing set, or kind 'notebook': the leather
 * notebook exactly as always. Every other field has a quiet default and only matters to the kinds
 * named in its comment. A step's `tear` may override `cut` and `wipe` for that tear.
 */
export type Surface = {
  kind: SurfaceKind;
  /** pad, sketchbook, art book: the board's colour and surface. Default: each one's own. */
  cover?: {color?: SurfaceColor; texture?: SurfaceTexture};
  /** pad, sketchbook, art book: sheets in the block at the start (how thick its stepped edges are);
   *  by default, like the notebook, a little more than the story ever turns */
  pages?: number;
  /** loose sheets: each lies at its own slight angle and is drawn on as it lies ('loose', default),
   *  or all lie dead straight */
  lie?: 'loose' | 'straight';
  /** loose sheets: the side of the picture finished sheets are laid on, half out of the frame.
   *  Default 'right'. */
  pile?: 'left' | 'right';
  /** loose sheets: a tear rips the sheet 'down' the middle (halves off left and right, default) or
   *  'across' (the top half up, the bottom half down) */
  cut?: 'down' | 'across';
  /** canvas: the drawing is one 'page' in the middle (default; a spread's left and right items on
   *  it together), or the 'spread', its two pages side by side across the whole width */
  drawing?: 'page' | 'spread';
  /** canvas: how a tear wipes it clean */
  wipe?: Wipe;
};

/** a surface other than the notebook, or null */
export const surfaceOf = (s?: Surface | null): Surface | null => (s && s.kind !== 'notebook' ? s : null);
/** surfaces with one page per spread: a spread's left and right items are drawn on that one page */
export const singlePage = (s: Surface) => s.kind === 'sheets' || s.kind === 'pad' || (s.kind === 'canvas' && s.drawing !== 'spread');

/** where a page's drawing (1000 x 1300 in its own units) lies in the scene: origin x, y and scale */
export type Place = {x: number; y: number; s: number};
export type Pages = Record<Side, Place>;
/** where each side's drawing lies (the same place twice on a one-page surface) */
export const pagesOf = (s: Surface): Pages => {
  const one = (p: Place): Pages => ({left: p, right: p});
  switch (s.kind) {
    case 'sheets': return one({x: -500, y: 10, s: 1});
    case 'pad': return one({x: -480, y: 45, s: 0.96});
    case 'sketchbook': return {left: {x: -1000, y: 30, s: 1}, right: {x: 0, y: 30, s: 1}};
    // the plate sits 60 in from the page's spine edge on a 1130-wide page, the book drawn at 0.9
    case 'artbook': return {left: {x: -954, y: 60, s: 0.9}, right: {x: 54, y: 60, s: 0.9}};
    case 'canvas': return s.drawing === 'spread' ? {left: {x: -880, y: 101, s: 0.86}, right: {x: 20, y: 101, s: 0.86}} : one({x: -430, y: 90, s: 0.86});
    default: return {left: {x: -1000, y: 0, s: 1}, right: {x: 0, y: 0, s: 1}};
  }
};

/** what a surface covers on the desk: x out to the left and right of the middle, and its y range
 *  (props.ts keeps every object clear of it) */
export type Reach = {l: number; r: number; y0: number; y1: number};
export const reachOf = (s: Surface): Reach => {
  switch (s.kind) {
    // the working pile in the middle, the finished pile at the picture's edge on its side
    case 'sheets': return s.pile === 'left' ? {l: 1870, r: 560, y0: -20, y1: 1350} : {l: 560, r: 1870, y0: -20, y1: 1350};
    case 'pad': return {l: 520, r: 540, y0: -40, y1: 1350};
    case 'sketchbook': return {l: 1040, r: 1050, y0: -5, y1: 1400};
    case 'artbook': return {l: 1068, r: 1080, y0: -45, y1: 1345};
    case 'canvas': return {l: 905, r: 930, y0: 55, y1: 1290};
    default: return {l: 1056, r: 1056, y0: -34, y1: 1356};
  }
};

/** the wipe's settings with their defaults */
export const wipeOf = (w: Wipe = {}): Required<Wipe> => ({cleaner: 'chamois', from: 'left', begins: 'near', size: 'medium', style: 'straight', water: false, ...w});
/** frames a canvas wipe takes: 2.4 s straight, 3.2 s scrubbed by hand, half a second more with water */
export const wipeFrames = (w: Wipe = {}) => {
  const o = wipeOf(w);
  return (o.style === 'scrub' ? 96 : 72) + (o.water ? 15 : 0);
};

/** The page stacks' edge thickness under a two-page book (Book.tsx, Surfaces.tsx stackT). The block
 *  is thin (a few sheet edges in all) and the film opens it part way through: it is split between
 *  the two sides, from 30/70 before the first turn to 70/30 once every sheet the film turns lies on
 *  the left, so neither side ever carries the whole block: `min + block * share`, 7 to 13 units,
 *  two to four edges a side. */
export const STACK = {min: 3, block: 14, from: 0.3, span: 0.4};

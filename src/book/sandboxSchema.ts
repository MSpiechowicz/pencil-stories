// The settings of the book sandbox (Sandbox.tsx), as a zod schema: Remotion Studio's props panel
// turns it into the settings panel. One top-level group per family, in this order: main object, page
// moves, drawing, pencil tricks, camera, light, desk, ambient. Where a parent choice decides which
// settings apply (the main object's kind, each page move, the light's mood and source, the camera's
// mode, the desk objects' layout), the group is a discriminated union: Studio shows a dropdown for
// the choice and only that choice's settings under it.
// Every choice and its allowed values come from the renderer's own code (the lists are read from
// desk.ts, mood.ts, ambient.ts, props.ts, surface.ts and stick.ts where they exist as values), and
// every field has a default: the defaults are the quiet look (a plain brown leather notebook, one
// page change, the man drawn, every effect off).
import {z} from 'zod';
import {zColor} from '@remotion/zod-types';
import {COVERS, COVER_TYPES, DESKS} from './desk';
import {SPOTS} from './mood';
import {WINDOWS} from './ambient';
import {PROP_LIBRARY, isLooseSheet, type PropId} from './props';
import {LIBRARY_IDS} from '../pencil/library';
import {DESK_TOPS} from './deskTops';
import {SURFACE_COLORS} from './surface';
import {STICK_POSES} from '../pencil/stick';

/** an enum from the keys of one of the code's own tables */
const keysOf = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const num = (min: number, max: number, step: number, def: number, what: string) => z.number().min(min).max(max).multipleOf(step).describe(what).default(def);
const choice = <const T extends readonly [string, ...string[]]>(values: T, def: T[number], what: string) => z.enum(values).describe(what).default(def as never);
const flag = (def: boolean, what: string) => z.boolean().describe(what).default(def);
/** (coverage pass) fields added later inside array items and union variants are optional, with the
 *  default named in their description and applied by Sandbox.tsx: settings built as literals of the
 *  older shape (src/sandbox) stay valid, in the type as well as at runtime */
const numOpt = (min: number, max: number, step: number, def: number, what: string) => z.number().min(min).max(max).multipleOf(step).describe(`${what} (default ${def})`).optional();
const choiceOpt = <const T extends readonly [string, ...string[]]>(values: T, def: T[number], what: string) => z.enum(values).describe(`${what} (default ${def})`).optional();
const flagOpt = (what: string) => z.boolean().describe(`${what} (default off)`).optional();
/** a group whose every field has a default, defaulting to those (zod 4's .default() does not parse
 *  its value, so the group's default is the parsed empty group) */
const group = <T extends z.ZodType>(schema: T) => schema.default(schema.parse({}) as never);

/* ---------------- 1. main object ---------------- */

const PAPER = ['ruled', 'margin', 'plain', 'grid', 'dots'] as const;
const paper = (def: (typeof PAPER)[number] = 'ruled') =>
  choice(PAPER, def, "the pages' paper: ruled (rules and a red margin), margin (only the red margin), plain, grid (squared) or dots");
const BOARD_COLORS = ['own', ...keysOf(SURFACE_COLORS)] as const;
const BOARD_TEXTURES = ['own', 'card', 'linen', 'pebbled', 'leather'] as const;
const board = () => ({
  boardColor: choice(BOARD_COLORS, 'own', "the board's colour; 'own' is this kind's own (pad kraft, sketchbook black, art book near-black linen)"),
  boardTexture: choice(BOARD_TEXTURES, 'own', "what the board is made of; 'own' is this kind's own"),
  startingPages: num(0, 60, 1, 0, 'sheets in the block at the start (how thick its stepped edges are); 0 = a little more than the film ever turns'),
});

export const mainObjectSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('notebook'),
    coverColor: choice(keysOf(COVERS), 'brown', "the leather journal's cover colour (the ribbon is dyed to match)"),
    coverMaterial: choice(keysOf(COVER_TYPES), 'leather', 'leather (grain, stitching, brass corners), cloth, card or printed card'),
    coverScuffs: flag(false, 'pale worn patches on the cover boards'),
    elasticBand: flag(true, 'the elastic band across the right board'),
    ribbonMarker: flag(true, 'the ribbon marker coming out between the pages'),
    ribbonOffset: num(-120, 120, 1, 36, 'how far off the spine the ribbon comes out, px: + right, - left (a real one is never dead in the middle)'),
    sheetsInBook: num(0, 80, 1, 0, "sheets in the whole book (the page stacks' full thickness); 0 = a little more than the film ever turns"),
    paper: paper(),
  }),
  z.object({
    kind: z.literal('loose sheets'),
    lie: choice(['loose', 'straight'], 'loose', 'each sheet at its own slight angle, or all dead straight'),
    finishedPileSide: choice(['right', 'left'], 'right', 'the side of the picture finished sheets are laid on'),
    tearCut: choice(['down', 'across'], 'down', "a tear rips the sheet down the middle or across (a tear move may override it)"),
    paper: paper(),
  }),
  z.object({kind: z.literal('one-page pad'), ...board(), paper: paper()}),
  z.object({kind: z.literal('two-page sketchbook'), ...board(), paper: paper('plain')}),
  z.object({kind: z.literal('art book'), ...board(), paper: paper('plain')}),
  z.object({
    kind: z.literal('canvas'),
    drawingWidth: choice(['page', 'spread'], 'page', "one page in the middle (a spread's two pages drawn on it together), or the spread's two pages side by side across the whole canvas"),
  }),
]).describe('what the film draws on, and that kind\'s own settings');

/* ---------------- 2. page moves ---------------- */

const direction = choice(['forward', 'back'], 'forward', 'forward or back through the book');
/** a move's own 16:9 camera while its step plays (arrival to the end of its hold), over the film's
 *  (timeline.ts Step.camera); 'as the film' leaves it to the camera group */
export const moveCameraSchema = z.discriminatedUnion('camera', [
  z.object({camera: z.literal('as the film')}),
  z.object({
    camera: z.literal('own'),
    zoom: z.discriminatedUnion('zoom', [
      z.object({zoom: z.literal('auto')}),
      z.object({zoom: z.literal('fixed'), magnification: num(1, 2.5, 0.05, 1.4, 'over the locked frame')}),
    ]).default({zoom: 'auto'}),
    tiltDegrees: num(-5, 5, 0.1, 1.5, 'tilt the frame settles at on a page'),
    speed: choice(['slow', 'normal', 'fast'], 'normal', 'how long a move takes'),
    focus: choice(['the pencil', 'the character', 'the handwriting', 'a page point'], 'the pencil', 'what it frames'),
    // (new, coverage pass) the rest of the step camera: -1 = as the film's camera (or the default)
    arc: numOpt(-1, 3, 0.1, -1, "how much a sideways move breathes out and dips; -1 = as the film's"),
    drift: numOpt(-1, 3, 0.1, -1, "the slow float while holding; -1 = as the film's"),
    leadFrames: numOpt(-1, 60, 1, -1, "frames it looks ahead of the pencil; -1 = as the film's"),
    pointPage: choiceOpt(['left', 'right'], 'left', "focus 'a page point' only: on which page"),
    pointX: numOpt(0, 1000, 10, 500, "focus 'a page point' only: x on the page (0..1000)"),
    pointY: numOpt(0, 1300, 10, 650, "focus 'a page point' only: y on the page (0..1300)"),
  }),
]).describe("16:9 only: this move's own camera while its page plays, over the film's").default({camera: 'as the film'});
const moveCamera = moveCameraSchema;
/** (new, coverage pass) a step's own timing, over pageMoves' and drawing's film-wide values */
const stepTiming = () => ({
  hold: numOpt(-1, 600, 1, -1, 'frames this page stays after its drawing; -1 = pageMoves > holdAfterDrawing'),
  pause: numOpt(-1, 120, 1, -1, 'frames between arriving and the first stroke; -1 = pageMoves > pauseBeforeDrawing'),
  drawingSpeed: numOpt(0, 6, 0.25, 0, "this page's drawing speed; 0 = drawing > drawingSpeed"),
});
export const wipeSchema = z.object({
  cleaner: choice(['chamois', 'sponge', 'squeegee', 'brush', 'roller'], 'chamois', 'what wipes the canvas clean'),
  from: choice(['left', 'right', 'top', 'bottom'], 'left', 'where it comes in (left/right: passes across; top/bottom: passes up and down)'),
  begins: choice(['near', 'far'], 'near', 'which band goes first: near = the top (or left) one, far = the bottom (or right) one'),
  size: choice(['large', 'medium', 'small'], 'medium', 'large 2 passes, medium 3, small 4'),
  style: choice(['straight', 'scrub'], 'straight', 'straight passes, or scrubbed by hand'),
  water: flag(false, 'three pools of water thrown on first'),
}).describe('canvas only: how the wipe cleans it');
const wipe = group(wipeSchema);

export const moveSchema = z.discriminatedUnion('move', [
  z.object({
    move: z.literal('page change'),
    direction,
    spreads: num(1, 8, 1, 1, 'spreads to travel (turned one sheet at a time unless "asOneBlock")'),
    framesPerTurn: num(8, 120, 1, 34, 'frames per page turn'),
    framesBetweenTurns: num(0, 60, 1, 2, 'frames between turns when several pages are turned in a row'),
    asOneBlock: flag(false, 'reach the spread in ONE turn of a block of pages (the step\'s "jump")'),
    camera: moveCamera,
    ...stepTiming(),
  }),
  z.object({
    move: z.literal('flip-through'),
    direction,
    spreads: num(1, 12, 1, 3, 'spreads to travel'),
    sheets: num(1, 40, 1, 18, 'sheets that fan past'),
    pagesPerSheet: num(1, 6, 1, 2, 'pages of the stacks each fanning sheet stands for'),
    frames: num(10, 240, 1, 75, 'length of the whole flip-through, frames'),
    camera: moveCamera,
    ...stepTiming(),
  }),
  z.object({
    move: z.literal('bulk turn'),
    direction,
    spreads: num(1, 12, 1, 3, 'spreads to travel'),
    pages: num(0, 60, 1, 0, 'pages in the block; 0 = as many as the stacks need'),
    frames: num(10, 240, 1, 54, 'frames the block takes'),
    camera: moveCamera,
    ...stepTiming(),
  }),
  z.object({
    move: z.literal('tear or wipe'),
    side: choice(['right', 'left'], 'right', 'two-page objects: the page torn out (one-page objects tear their one sheet)'),
    frames: num(0, 300, 1, 0, 'length; 0 = the code\'s own (96 for a tear; a canvas wipe\'s own length from its settings)'),
    cut: choice(['as main object', 'down', 'across'], 'as main object', 'loose sheets only: this tear\'s cut'),
    wipe,
    camera: moveCamera,
    ...stepTiming(),
  }),
]);

export const pageMovesSchema = z.object({
  moves: z.array(moveSchema).describe('the moves the test film plays, in order; each lands on a fresh page that is drawn again')
    .default([{move: 'page change', direction: 'forward', spreads: 1, framesPerTurn: 34, framesBetweenTurns: 2, asOneBlock: false, camera: {camera: 'as the film'}}]),
  firstPage: group(z.object({camera: moveCamera, ...stepTiming()})).describe('(new) the first page\'s own camera and timing, like a move\'s'),
  holdAfterDrawing: num(0, 300, 1, 45, 'frames each page stays after its drawing'),
  pauseBeforeDrawing: num(0, 120, 1, 10, 'frames between arriving on a page and the first stroke'),
  endFrames: num(1, 300, 1, 30, 'frames after the last move before the film ends'),
  endCard: group(z.object({
    on: flag(false, "the closing card over the end (Book's outroText)"),
    title: z.string().describe('its title').default('Day one. Again.'),
    subtitle: z.string().describe('its smaller line; empty = none').default(''),
  })),
});

/* ---------------- 3. drawing ---------------- */

const MOODS_STICK = ['neutral', 'smile', 'grin', 'sad', 'crushed', 'determined', 'worried', 'closed'] as const;
export const drawingSchema = z.object({
  character: choice(['man', 'woman', 'daughter', 'grandpa', 'grandma', 'teacher', 'young mother', 'baby', 'friend', 'husband', 'none'], 'man', "the stories' characters: the man (Day One), the woman and her daughter (Missing Piece), Grandma and the teacher (Twelve Notes), Grandpa (Never Too Late), the young mother, her baby, her friend and her husband (Still Me; the young mother in the 'cradle' pose holds the baby)"),
  expression: choice(MOODS_STICK, 'neutral', 'the face'),
  pose: choice(keysOf(STICK_POSES), 'stand', 'the body (stick.ts poses)'),
  size: num(0.4, 2.5, 0.05, 1, "1 = as the stories draw them (the daughter at the stories' 1.3)"),
  mirror: flag(false, 'face the other way'),
  inkColour: choice(['ink', 'red'], 'ink', 'pencil grey, or the red the stories use for the family'),
  characterPage: choice(['left', 'right'], 'left', 'two-page objects: the page the character is drawn on (the handwriting goes on the other)'),
  handwriting: z.string().describe('a line of handwriting; empty = none').default(''),
  handwritingSize: num(30, 160, 2, 80, 'letter size'),
  handwritingColour: choice(['ink', 'red'], 'ink', 'pencil grey or red'),
  drawingSpeed: num(0.25, 6, 0.25, 1, '1 = the stories\' speed; >1 draws faster'),
  shakiness: num(0, 1, 0.05, 0, "(new) a shaky hand: every drawn line wanders a little off its course (0 steady, as the stories; 1 a beginner's hand); handwriting stays as it is"),
  shakinessAtEnd: num(-1, 1, 0.05, -1, '(new) how shaky the last page move draws, the moves between eased from shakiness to it (a hand getting steadier page by page); -1 = the same as shakiness'),
  tool: choice(['pencil', 'brush'], 'pencil', '(new) what draws: the pencil (like the desk\'s) or a fine brush'),
  toolSize: num(0.5, 2, 0.05, 1, '(new) how big the drawing tool is (1: as the films have it)'),
  // the brush's paint (pencil/paint.ts): each paint's own defaults where a value is -1
  paint: choice(['pencil lines', 'watercolour', 'gouache', 'oil'], 'gouache', "(new) the brush only: what it lays down: the pencil's lines as before, or paint (see-through watercolour, matt gouache, thick oil)"),
  paintLine: choice(['umber', 'indigo', 'ivory black', 'sepia', 'as drawn'], 'umber', "(new) what the pencil-grey lines become in paint (other colours stay as drawn)"),
  brushWidth: num(-1, 5, 0.1, -1, "(new) how wide the brush strokes are against the pencil line (1: as wide); -1 = the paint's own (watercolour 2.2, gouache 2, oil 2.5)"),
  brushTaper: num(-1, 1, 0.05, -1, "(new) how pointed the strokes' ends are (0 round, 1 long points); -1 = the paint's own"),
  brushPressure: num(-1, 1, 0.05, -1, '(new) how much each stroke swells and thins along its way; -1 = the paint\'s own'),
  bristles: num(-1, 1, 0.05, -1, '(new) how many bristle streaks show in a stroke; -1 = the paint\'s own'),
  dryBrush: num(-1, 1, 0.05, -1, '(new) how soon a long stroke runs dry and breaks into strands; -1 = the paint\'s own'),
  paintOpacity: num(-1, 1, 0.05, -1, '(new) how thickly the paint covers (watercolour is see-through); -1 = the paint\'s own'),
  paintEdge: num(-1, 1, 0.05, -1, "(new) the darker rim where the pigment collects (watercolour's look); -1 = the paint's own"),
  impasto: num(-1, 1, 0.05, -1, "(new) thick paint standing off the canvas: a light edge towards the light, a dark one away (oil's look); -1 = the paint's own"),
  paintFills: choice(['brushed', 'flat'], 'brushed', '(new) filled shapes painted in strokes across them, or laid flat'),
  paintSeed: num(1, 99, 1, 1, '(new) another pattern of the same strokes'),
  // the stick figure's own options (stick.ts), over the character's
  hair: choice(['as the character', 'tufts', 'long', 'pigtails', 'side', 'none'], 'as the character', "the main character's hair"),
  glasses: flag(false, 'round glasses'),
  tie: flag(false, 'a tie'),
  coat: flag(false, 'a white medical coat with a stethoscope'),
  staffBadge: flag(false, 'a staff badge on the chest'),
  objects: z.array(z.object({
    object: choice(LIBRARY_IDS, 'teacup', 'what to draw: any object from the drawing library (pencil/library.ts)'),
    page: choice(['character page', 'other page'], 'character page', "two-page objects: the main character's page, or the facing one"),
    x: num(120, 880, 5, 500, 'where its middle stands across the page'),
    y: num(200, 1250, 5, 1100, 'where it stands (its bottom), down the page'),
    size: num(0.2, 3, 0.05, 1, "1: its natural size in the library"),
    mirror: flag(false, 'facing the other way'),
  })).describe('(new) objects from the drawing library on the page, drawn after the characters').default([]),
  speech: group(z.object({
    kind: choice(['none', 'speech bubble', 'thought cloud'], 'none', '(new) a speech bubble or a thought cloud over a character (pencil/bubbles.ts, as the stories draw them)'),
    who: choice(['main character', 'first companion'], 'main character', 'whose head it rises from (a companion on the same page)'),
    line1: z.string().describe('its first line').default(''),
    line2: z.string().describe('its second line; empty = none').default(''),
    size: num(30, 90, 2, 48, 'letter size'),
    lastLineRed: flag(false, 'the last line in red (as the stories mark the line that matters)'),
  })).describe('(new) words over a character: a speech bubble or a thought cloud'),
  companions: z.array(z.object({
    character: choice(['man', 'woman', 'daughter', 'grandpa', 'grandma', 'teacher', 'young mother', 'baby', 'friend', 'husband'], 'woman', 'who'),
    page: choice(['same page', 'other page'], 'same page', 'two-page objects: beside the main character, or on the facing page'),
    expression: choice(MOODS_STICK, 'neutral', 'the face'),
    pose: choice(keysOf(STICK_POSES), 'stand', 'the body'),
    mirror: flag(false, 'face the other way'),
    // (new, coverage pass) each companion's own place, size, ink and stick options
    size: numOpt(0, 2.5, 0.05, 0, "1 = as the stories draw them; 0 = the main character's size"),
    x: numOpt(0, 1000, 10, 0, 'x of the feet on its page (0..1000); 0 = spread out automatically'),
    y: numOpt(0, 1300, 10, 0, 'y of the feet on its page (0..1300); 0 = 1100'),
    inkColour: choiceOpt(['as the main character', 'ink', 'red'], 'as the main character', 'its colour'),
    hair: choiceOpt(['as the character', 'tufts', 'long', 'pigtails', 'side', 'none'], 'as the character', 'hair'),
    glasses: flagOpt('round glasses'),
    tie: flagOpt('a tie'),
    coat: flagOpt('a white medical coat'),
    staffBadge: flagOpt('a staff badge'),
  })).describe('more characters drawn on the same spread (after the main one)').default([]),
  // (new, coverage pass) where the main character stands, and the rest of stick.ts's options
  characterX: num(0, 1000, 10, 0, 'x of the feet on the page (0..1000); 0 = the middle, or spread out with companions'),
  characterY: num(0, 1300, 10, 0, 'y of the feet on the page (0..1300); 0 = 1100, as the stories'),
  skirt: choice(['as the character', 'yes', 'no'], 'as the character', 'a skirt (the woman and daughter have one)'),
  child: choice(['as the character', 'yes', 'no'], 'as the character', "a child's body (shorter, head as big; the daughter is one)"),
  tieColour: choice(['ink', 'red'], 'ink', "the tie's colour (tie on only)"),
  lineWeight: choice(['as the stories', 'grows with size'], 'as the stories', 'the same pen at every size (the stories), or bolder lines on a bigger figure'),
  headOnly: flag(false, 'only the head (face and hair)'),
  rightPageFirst: flag(false, "two-page objects: draw the right page before the left (the step's rightFirst)"),
  handwritingTilt: num(-20, 20, 1, 0, 'the handwritten line turned by this many degrees'),
  // (new, coverage pass) the rest of a text item's options (draw.ts DrawItem)
  handwritingX: num(0, 1000, 10, 150, 'x of the line on its page (its start, or its middle when centred)'),
  handwritingY: num(0, 1300, 10, 300, 'y of its baseline'),
  handwritingCentred: flag(false, 'x is the middle of the line'),
  handwritingWeight: choice(['bold', 'medium'], 'bold', 'Caveat 700 or 500'),
  moreLines: z.array(z.object({
    text: z.string().describe('the line').default('another line'),
    page: choice(['as handwriting', 'other page'], 'as handwriting', "two-page objects: the handwriting's page or the facing one"),
    x: num(0, 1000, 10, 150, 'x'), y: num(0, 1300, 10, 450, 'baseline y'),
    size: num(30, 160, 2, 60, 'letter size'),
    colour: choice(['ink', 'red'], 'ink', 'pencil grey or red'),
    tilt: num(-20, 20, 1, 0, 'degrees'),
    centred: flag(false, 'x is the middle of the line'),
  })).describe('more handwritten lines, drawn after the first').default([]),
});

/* ---------------- 4. pencil tricks ---------------- */

const on = (what: string) => flag(false, what);
const target = choice(['character', 'handwriting', 'main character only', 'everything on the page', 'an area'], 'character',
  "what it works on (skipped if that is not drawn): character = every figure on the main character's page (with same-page companions); main character only = without them; everything on the page = figures and lines on that page; an area = the area fields");
/** (new, coverage pass) a trick's own page: -1 = pencilTricks > onPage */
const trickPage = () => num(-1, 20, 1, -1, 'the page this trick runs on: -1 = as onPage; 0 = the first page, n = the page move n lands on');
/** (new, coverage pass) target 'an area': a box on one page */
const area = () => ({
  areaPage: choice(['left', 'right'], 'left', "target 'an area' only: two-page objects: on which page"),
  areaX: num(0, 1000, 10, 120, "target 'an area' only: its left"), areaY: num(0, 1300, 10, 540, 'its top'),
  areaW: num(20, 1000, 10, 500, 'its width'), areaH: num(20, 1300, 10, 250, 'its height'),
});
export const pencilTricksSchema = z.object({
  onPage: num(0, 20, 1, 0, 'the page the tricks run on: 0 = the first page, n = the page move n lands on'),
  eraser: group(z.object({
    on: on('the desk eraser rubs the target out'),
    target,
    pattern: choice(['chaotic', 'rows'], 'chaotic', 'scrubs in patches, or tidy rows'),
    seed: num(1, 99, 1, 4, 'which chaotic run'),
    trace: flag(true, 'a faint ghost and a graphite smudge stay'),
    crumbs: flag(true, 'rubber crumbs'),
    frames: num(30, 400, 1, 140, 'frames'),
    onPage: trickPage(),
    ...area(),
    writeOver: z.string().describe('a line the pencil writes over the rubbed-out spot afterwards; empty = none').default(''),
  })),
  highlighter: group(z.object({
    on: on('a marker sweeps over the handwriting (skipped without handwriting)'),
    part: z.string().describe('the part of the line to mark (its first occurrence); empty = the whole line').default(''),
    colour: zColor().describe('marker ink: yellow #ffe14d, green #a5e86c, pink #ff9ec4, blue #8fd4ff, orange #ffb65c').default('#ffe14d'),
    frames: num(20, 200, 1, 60, 'frames'),
    onPage: trickPage(),
    partFrom: num(0, 200, 1, 0, 'mark characters partFrom..partTo-1 of the line instead of `part`; both 0 = use `part`'),
    partTo: num(0, 200, 1, 0, 'end of that range (exclusive)'),
  })),
  wash: group(z.object({
    on: on('watercolour bleeds into a shape near the character (skipped without one)'),
    shape: choice(['ground under the feet', 'round the figure'], 'ground under the feet', 'a pencilled patch of ground under the feet, or an unoutlined oval round the figure'),
    colour: zColor().default('#f4b53f'),
    from: choice(['left', 'right', 'top', 'bottom', 'centre', 'random'], 'left', 'where the water starts'),
    seed: num(0, 99, 1, 0, 'the bleed pattern; 0 = from the shape'),
    strength: num(0.05, 1, 0.05, 0.5, 'pigment strength'),
    roughEdge: flag(false, 'the paint strays a little over the outline'),
    frames: num(20, 300, 1, 100, 'frames'),
    onPage: trickPage(),
  })),
  scribble: group(z.object({
    on: on('an angry zigzag and one hard slash cross the target out'),
    target,
    shakeFrame: flag(false, 'shake the whole frame while scribbling'),
    seed: num(1, 99, 1, 5, 'which zigzag'),
    colour: choice(['as the target', 'ink', 'red'], 'as the target', 'the scribble\'s colour'),
    frames: num(20, 200, 1, 56, 'frames'),
    onPage: trickPage(),
    ...area(),
  })),
}).describe('on one page (the first unless onPage says otherwise), after its drawing, in this order: highlighter, wash, scribble, eraser');

/* ---------------- 5. camera ---------------- */

export const cameraSchema = z.discriminatedUnion('mode', [
  z.object({mode: z.literal('locked')}),
  z.object({
    mode: z.literal('planned'),
    zoom: z.discriminatedUnion('zoom', [
      z.object({zoom: z.literal('auto')}).describe('closer on big handwriting, wider on drawings'),
      z.object({zoom: z.literal('fixed'), magnification: num(1, 2.5, 0.05, 1.4, 'over the locked frame (1.4 = a view 1/1.4 as wide)')}),
    ]).describe('how close').default({zoom: 'auto'}),
    tiltDegrees: num(-5, 5, 0.1, 1.5, 'tilt the frame settles at on a page, mirrored on the facing page'),
    speed: choice(['slow', 'normal', 'fast'], 'normal', 'how long a move takes'),
    arc: num(0, 3, 0.1, 1, 'how much a sideways move breathes out and dips; 0 = straight slide'),
    drift: num(0, 3, 0.1, 1, 'the slow float while holding; 0 = still'),
    leadFrames: num(0, 60, 1, 10, 'frames the camera looks ahead of the pencil'),
    stayInForWipes: z.boolean().default(false).describe('stay in while a canvas is wiped, instead of pulling back to the whole desk each time'),
    focus: z.discriminatedUnion('frames', [
      z.object({frames: z.literal('the pencil')}),
      z.object({frames: z.literal('the character')}),
      z.object({frames: z.literal('the handwriting')}),
      z.object({frames: z.literal('a page point'), page: choice(['left', 'right'], 'left', 'on which page'),
        x: num(0, 1000, 10, 500, 'x on the page (0..1000)'), y: num(0, 1300, 10, 650, 'y on the page (0..1300)')}),
    ]).describe('what it frames').default({frames: 'the pencil'}),
  }),
]).describe('16:9 (Sandbox) only: the tall layout has its own automatic camera. The planned camera stays in the locked frame for about two seconds round every move and the film\'s start and end, so it only pushes in on a page held long enough: raise pageMoves > holdAfterDrawing (150 or more) to see it');

/* ---------------- 6. light ---------------- */

const spot = z.discriminatedUnion('place', [
  z.object({place: z.literal('varied')}).describe("each named mood its own spot (your own look: top left)"),
  z.object({place: z.literal('spot'), spot: choice(keysOf(SPOTS), 'top left', 'a spot round the frame')}),
  z.object({place: z.literal('point'), x: num(-3000, 3000, 10, -1100, 'book units, the spine at 0'), y: num(-2000, 3000, 10, -300, 'book units, the pages 0..1300')}),
]);
const look = z.discriminatedUnion('mood', [
  // the named moods of mood.ts MOODS (a literal each, so Studio lists them in the dropdown)
  z.object({mood: z.literal('day')}), z.object({mood: z.literal('lamp')}), z.object({mood: z.literal('night')}),
  z.object({mood: z.literal('low')}), z.object({mood: z.literal('grey')}), z.object({mood: z.literal('dawn')}),
  z.object({
    mood: z.literal('custom'),
    poolRadius: num(500, 5000, 50, 2500, 'radius of the pool of light'),
    centreColour: zColor().describe('multiplied over the scene at the light (white = no change)').default('#fff1d6'),
    edgeColour: zColor().describe('multiplied over the scene at the pool\'s edge').default('#96643c'),
    glowColour: zColor().describe('screened glow').default('#ffb45e'),
    glowStrength: num(0, 1, 0.01, 0.2, 'how strong the glow is'),
    desaturation: num(0, 1, 0.01, 0, 'grey wash over everything'),
  }),
]);
const lightLook = {
  look: look.describe("a named mood (mood.ts MOODS), or 'custom' with your own colours").default({mood: 'day'}),
  comesFrom: spot.describe('where the light sits').default({place: 'varied'}),
  aim: z.discriminatedUnion('aim', [
    z.object({aim: z.literal('auto')}).describe('the pool aimed at the middle of the book'),
    z.object({aim: z.literal('degrees'), degrees: num(-180, 180, 1, 45, '0 = to the right, 90 = down')}),
  ]).describe('which way the pool of light is thrown').default({aim: 'auto'}),
};
const lightChange = {
  atMove: num(1, 20, 1, 1, 'as this page move (1 = the first) begins'),
  ...lightLook,
  fadeFrames: num(24, 400, 1, 80, 'frames the change takes'),
  leadFrames: num(-120, 120, 1, 0, 'frames the change starts before the move (negative: after)'),
};
export const lightSchema = z.discriminatedUnion('light', [
  z.object({light: z.literal('none')}).describe('no mood light: no light layers, shadows as always'),
  z.object({
    light: z.literal('mood light'),
    ...lightLook,
    change: z.discriminatedUnion('change', [
      z.object({change: z.literal('none')}),
      z.object({change: z.literal('at a move'), ...lightChange}),
    ]).describe('a later change of the light').default({change: 'none'}),
    moreChanges: z.array(z.object(lightChange)).describe('(new) further changes of the light, each at its own move (after `change` at the same move)').default([]),
  }),
]);

/* ---------------- 7. desk ---------------- */

const PROP_IDS = PROP_LIBRARY.map((p) => p.id) as [PropId, ...PropId[]];
const propId = z.enum(PROP_IDS);
/** the desk top: the desk's own wood, or another texture in one of its colours (deskTops.ts) */
const topSchema = z.discriminatedUnion('texture', [
  z.object({texture: z.literal("desk's own wood")}).describe("the desk's own planks"),
  ...Object.entries(DESK_TOPS).map(([id, t]) => z.object({texture: z.literal(id),
    colour: choice(Object.keys(t.palettes) as [string, ...string[]], t.defaultPalette, `${t.label}: its colour`)}).describe(t.label)),
] as unknown as [z.ZodObject<{texture: z.ZodLiteral<string>}>, ...z.ZodObject<{texture: z.ZodLiteral<string>; colour: z.ZodDefault<z.ZodEnum<Record<string, string>>>}>[]]);
export const deskSchema = z.object({
  desk: choice(keysOf(DESKS), 'walnut', 'walnut desk, kitchen table, office desk or teenager\'s desk'),
  top: topSchema.describe("(new) what the desk's top is: its own wood, or a laminate, a desk mat, a tablecloth, cork, terrazzo or oak, each in its colours").default({texture: "desk's own wood"}),
  objects: z.discriminatedUnion('layout', [
    z.object({layout: z.literal("desk's own")}).describe("the desk's own hand-laid objects"),
    z.object({
      layout: z.literal('shuffled'),
      seed: num(1, 999, 1, 1, 'same seed, same desk'),
      alwaysOn: z.array(propId).describe('always on the desk (any object, from any desk; the tea light only this way)').default([]),
      neverOn: z.array(propId).describe('never on the desk').default([]),
    }),
    z.object({
      layout: z.literal('by hand'),
      placed: z.array(z.object({object: propId, x: num(-4000, 4000, 1, 1200, 'book units, the spine at 0'), y: num(-2000, 3000, 1, 600, 'book units'), turnDegrees: num(-180, 180, 1, 0, 'degrees'),
        size: numOpt(0.3, 3, 0.01, 1, '(new) bigger or smaller, about its middle'),
        hidden: flagOpt('(new) taken off the desk but kept in the list, to put back'),
        locked: flagOpt('(new) cannot be moved, turned or resized in the sandbox')}))
        .describe('each object where you put it (pushed clear of the main object)').default([{object: 'mug', x: -1330, y: 1430, turnDegrees: 0}]),
      named: z.array(propId).describe('more objects, dealt into free places').default([]),
      seed: num(1, 999, 1, 1, 'how the named ones are dealt'),
    }),
  ]).default({layout: "desk's own"}),
  tallObjects: choice(['above and below', 'beside, as 16:9'], 'above and below',
    "(new) 9:16 only: the objects above and below the main object, built from the 16:9 layout (the right side's above, the left side's below, each turned a quarter, the same gap to the cover), or beside it as in 16:9 (mostly out of the narrow frame)"),
  sketchSmudges: choice(['as drawn', 'none', 'light', 'heavy'], 'as drawn',
    "(new) the pencil sketches ('sketch-cup', 'sketch-chair', 'sketch-sparrow'): graphite rubbed off by the hand and a thumb; 'as drawn' is each one's own (the chair heavy, the others light)"),
  sketchCreased: choice(['as drawn', 'flat', 'creased'], 'as drawn', "(new) the pencil sketches crumpled and smoothed out again; 'as drawn': only the ruined chair"),
  badgePhoto: choice(['man', 'woman'], 'man', 'office staff badge: whose photo'),
  coffeeSpill: flag(false, 'the mug has left coffee beside it'),
  waxSpill: flag(false, 'the tea light has spilt wax round it'),
  waxSeed: num(1, 99, 1, 1, 'how the wax lies'),
  watchDial: choice(['cream', 'white', 'black'], 'cream', "the watch's dial (the 'watch' or 'pocket-watch' object)"),
  watchStrap: choice(['tan', 'brown', 'black'], 'tan', "the wristwatch's leather strap"),
  caneStripes: choice(['red', 'green'], 'red', "the candy cane's stripes (the 'candy-cane' object)"),
  presentPaper: choice(['red', 'green', 'kraft', 'navy'], 'red', "the wrapped present's paper (the 'present' object)"),
  presentRibbon: choice(['gold', 'white', 'red', 'green'], 'gold', "the wrapped present's ribbon"),
  sprigCone: flag(true, "the pine sprig has its cone on it (the 'pine-sprig' object)"),
  baubleColour: choice(['red', 'gold', 'green', 'blue'], 'red', "the glass bauble's colour (the 'bauble' object)"),
  lightBulbs: choice(['multicolour', 'warm white', 'cool white'], 'multicolour', "the fairy lights' bulbs (the 'fairy-lights' object)"),
  lightsOn: flag(true, "the fairy lights are lit, the pack's switch on (a move can switch them: ambient, a later change)"),
  lightsTwinkle: flag(true, 'each bulb swells and dims on its own slow rhythm (off: all steady)'),
  // the ten desk things (things.ts): each object's own looks, shown in the "Desk things" group
  glassesFrame: choice(['tortoiseshell', 'black', 'wire'], 'tortoiseshell', "the reading glasses' frame (the 'glasses' object)"),
  glassesPose: choice(['open', 'folded'], 'open', 'the reading glasses lie open or folded'),
  envelopeStamp: choice(['domestic', 'airmail'], 'domestic', "the envelope's stamp (the 'envelope' object)"),
  envelopeAddress: choice(['handwritten', 'typed'], 'handwritten', "the envelope's address"),
  envelopeSeal: choice(['sealed', 'torn'], 'sealed', 'the envelope sealed, or torn open along its mouth'),
  keysCount: choice(['2', '3', '5'], '3', "how many keys are on the ring (the 'keys' object)"),
  keysFob: choice(['plain', 'house tag', 'car fob'], 'house tag', 'what hangs on the keys'),
  plantKind: choice(['succulent', 'cactus', 'trailing'], 'succulent', "the small plant (the 'potted-plant' object)"),
  plantPot: choice(['terracotta', 'white', 'sage'], 'terracotta', "the plant's pot"),
  moneyCoins: choice(['3', '6'], '6', "how many of the six coins lie there (the 'money' object)"),
  moneyNote: choice(['none', '10', '20', '50'], '20', "the banknote's value, or none"),
  moneyCurrency: choice(['euro', 'invented'], 'euro', 'the euro, or an invented currency (its own colours and motifs, the value in words)'),
  postcardSide: choice(['picture', 'written'], 'picture', "the postcard's picture side or its written side (the 'postcard' object)"),
  postcardPicture: choice(['sea', 'mountains', 'city'], 'sea', "the postcard's picture"),
  calculatorReceipt: choice(['short', 'long', 'none'], 'short', "the strip of receipt paper beside the calculator (the 'calculator' object)"),
  calculatorDisplay: z.string().describe("the number on the calculator's screen").default('128.50'),
  exerciseCover: choice(['blue', 'green', 'red', 'yellow'], 'blue', "the school exercise book's cover (the 'exercise-book' object)"),
  exerciseOpen: flag(false, 'the exercise book lies open on a page with a short test and its grade'),
  exercisePaper: choice(['squared', 'ruled'], 'squared', "the exercise book's paper (when open)"),
  exerciseGrade: choice(['1', '2', '3', '4', '5', '6', 'Not yet'], '5', "the grade in red pen (when open)"),
  exerciseScale: choice(['polish', 'german'], 'polish', 'how the grade reads: polish (6 best) or german (1 best); the mark is drawn the same'),
  matchboxBox: choice(['open', 'closed'], 'open', "the matchbox's tray pushed open, or shut (the 'matchbox' object)"),
  matchboxBurnt: flag(true, 'a burnt match lies beside the matchbox'),
  hourglassSand: choice(['gold', 'white', 'red'], 'gold', "the hourglass's sand (the 'hourglass' object)"),
  hourglassAmount: choice(['even', 'left', 'right'], 'even', 'how the sand lies between the two bulbs'),
  // a baby on the way (baby.ts): shown in the "Baby" group
  ultrasoundFrames: choice(['1', '3'], '3', "how many scan frames the ultrasound has (the 'ultrasound' object)"),
  ultrasoundCurl: flag(true, 'the baby on the scan curled up'),
  testLines: choice(['one', 'two'], 'two', "the lines on the pregnancy test (the 'pregnancy-test' object)"),
  sockKind: choice(['socks', 'booties'], 'socks', "knitted socks or booties (the 'baby-socks' object)"),
  sockColour: choice(['white', 'mint', 'pink', 'blue', 'yellow'], 'mint', "the socks' yarn"),
  pacifierColour: choice(['mint', 'pink', 'blue', 'clear'], 'mint', "the pacifier's colour (the 'pacifier' object)"),
  rattleKind: choice(['ring', 'beads', 'flower'], 'ring', "the rattle (the 'rattle' object)"),
  bottleMilk: choice(['full', 'half', 'empty'], 'half', "the milk in the baby bottle (the 'baby-bottle' object)"),
  bandColour: choice(['white', 'pink', 'blue'], 'pink', "the hospital wristband's colour (the 'hospital-band' object)"),
  onesieColour: choice(['white', 'mint', 'yellow', 'grey'], 'white', "the onesie's colour (the 'onesie' object)"),
  onesiePrint: choice(['none', 'star', 'moon', 'smile', 'balloon'], 'star', "what is printed on the onesie"),
  hatColour: choice(['white', 'mint', 'pink', 'blue', 'yellow'], 'yellow', "the knitted hat's yarn (the 'baby-hat' object)"),
  toyKind: choice(['bunny', 'bear'], 'bunny', "the soft toy (the 'soft-toy' object)"),
}).describe("the desk's own objects change only with 'shuffled' or 'by hand' (or the coffee/wax options) on the walnut desk");

/* ---------------- 8. ambient ---------------- */

const TIME = /^\d{1,2}:\d{2}(:\d{2})?$/;
const TIME_OR_KEEP = /^(keep|\d{1,2}:\d{2}(:\d{2})?)$/;
/** when an effect happens: `count` times spread over the film from a seed, or each time the
 *  character / the handwriting starts being drawn (its story mark) */
const when = (count: number, max: number) => z.discriminatedUnion('timing', [
  z.object({timing: z.literal('spread over the film'), count: num(1, max, 1, count, 'how many times'), seed: num(1, 99, 1, 1, 'where in the film')}),
  z.object({timing: z.literal('when the character is drawn')}),
  z.object({timing: z.literal('when the handwriting is drawn')}),
]).describe('when it happens').default({timing: 'spread over the film', count, seed: 1});
/** when, with its seed a setting of its own (the effect's shape or where it falls): `count` times spread
 *  over the film, or each time the character / the handwriting starts being drawn */
const whenOnly = (count: number, max: number) => z.discriminatedUnion('timing', [
  z.object({timing: z.literal('spread over the film'), count: num(1, max, 1, count, 'how many times')}),
  z.object({timing: z.literal('when the character is drawn')}),
  z.object({timing: z.literal('when the handwriting is drawn')}),
]).describe('when it happens').default({timing: 'spread over the film', count});
const SHEET_CHOICES = ['first one that fits', ...PROP_LIBRARY.filter((i) => isLooseSheet(i.id)).map((i) => i.id)] as [string, ...string[]];
const ambientChange = {
  atMove: num(1, 20, 1, 1, 'as this page move (1 = the first) begins'),
  steam: choice(['keep', 'off', 'on'], 'keep', "the mug's steam from then on"),
  windowLight: choice(['keep', 'off', 'on'], 'keep', 'the window light from then on'),
  rain: choice(['keep', 'none', 'light', 'medium', 'heavy'], 'keep', 'the rain from then on'),
  snow: choiceOpt(['keep', 'none', 'light', 'medium', 'heavy'], 'keep', "(new) the snow from then on (needs the window's weather snow); the ridge on the panes holds when it stops"),
  teaLight: choice(['keep', 'out', 'burns'], 'keep', 'the tea light from then on'),
  fadeFrames: num(24, 400, 1, 60, "frames the levels take to change (the tea light's at least 150)"),
  // (new, coverage pass) a step may also change the window light's colour, and have shavings,
  // lightning and moth flights of its own, within that move's step
  windowColour: z.discriminatedUnion('colour', [
    z.object({colour: z.literal('keep')}),
    z.object({colour: z.literal('own'), value: zColor().default('#fff4dc')}),
  ]).describe("the window light's colour from then on (needs the window)").default({colour: 'keep'}),
  shavings: num(0, 30, 1, 0, "shavings dropping during this move's step (needs the desk pencil); 0 = none"),
  lightning: num(0, 10, 1, 0, 'lightning strikes during this step (needs the window); 0 = none'),
  moths: num(0, 10, 1, 0, 'moth flights during this step (needs the tea light burning); 0 = none'),
  seed: num(1, 99, 1, 1, 'where in the step they happen'),
  watchTime: z.string().regex(TIME_OR_KEEP).describe("(new) the story's new time, HH:MM: the watch's hands swing forward to it as this move begins ('keep': no change) (default keep)").optional(),
  watchSwingFrames: numOpt(12, 300, 1, 48, '(new) frames the hands take to swing forward'),
  beam: choiceOpt(['keep', 'off', 'on'], 'keep', '(new) the light beam from then on'),
  dust: choiceOpt(['keep', 'off', 'on'], 'keep', '(new) the dust motes from then on'),
  phoneBeats: numOpt(0, 10, 1, 0, "(new) times the phone lights up during this step (needs the office or teen desk's phone); 0 = none"),
  fairyLights: choiceOpt(['keep', 'off', 'on'], 'keep', "(new) the fairy lights from then on (needs the 'fairy-lights' object on the desk): the bulbs ease on or out, the pack's switch slides"),
  fairyTwinkle: choiceOpt(['keep', 'off', 'on'], 'keep', '(new) the fairy lights twinkling from then on (off: steady)'),
  clouds: numOpt(0, 10, 1, 0, "(new) cloud shadows passing during this step (the cloud's settings; a daylight mood); 0 = none"),
  flickers: numOpt(0, 10, 1, 0, "(new) times the lamp dips during this step (the flicker's settings; a dark mood); 0 = none"),
  draughts: numOpt(0, 10, 1, 0, "(new) draughts lifting a corner during this step (the draught's settings); 0 = none"),
  coffeeRings: numOpt(0, 5, 1, 0, "(new) times the mug is set down and leaves a fresh ring during this step (needs the coffee); 0 = none"),
};
export const ambientSchema = z.object({
  steam: group(z.object({on: on('steam rising from the mug (if one is on the desk)'), strength: num(0.1, 2, 0.05, 1, '1 = the mockup\'s look')})),
  shavings: group(z.object({on: on("pencil shavings dropping from the desk pencil's tip"), when: when(6, 30), radius: num(50, 600, 10, 230, 'they land within this of the tip')})),
  window: group(z.object({
    on: on('light through a window across the desk'),
    at: z.discriminatedUnion('place', [
      z.object({place: z.literal('preset'), preset: choice(keysOf(WINDOWS), 'top left', 'where the light falls')}),
      z.object({place: z.literal('custom'), x: num(-3000, 3000, 10, -1180, "the light's top-left corner"), y: num(-2000, 2000, 10, -560, ''),
        angle: num(-180, 180, 1, 20, 'turned, degrees'), size: num(0.2, 3, 0.05, 1, '1: about 1340 x 1140 units of light'), skew: num(-60, 60, 1, -14, 'slant, degrees'),
        fromTheRight: flagOpt('(new) the window mirrored across the middle of the picture, its light coming from the right')}),
    ]).default({place: 'preset', preset: 'top left'}),
    shape: choice(['four panes', 'six panes', 'arched', 'round', 'blinds'], 'four panes', 'the window'),
    strength: num(0, 1, 0.01, 0.16, 'how bright'),
    colour: z.discriminatedUnion('from', [
      z.object({from: z.literal("the mood's glow")}).describe("the mood light's glow, paled"),
      z.object({from: z.literal('own'), colour: zColor().default('#fff4dc')}),
    ]).describe("the light's colour").default({from: "the mood's glow"}),
    rain: choice(['none', 'light', 'medium', 'heavy'], 'none', 'rain on the glass (weather rain)'),
    seed: num(1, 99, 1, 23, 'how the drops lie and run'),
    weather: choice(['rain', 'snow'], 'rain', 'what falls past the glass: rain, or snow (the light turns cooler and a little brighter; the rain setting is then not used)'),
    snowAmount: choice(['light', 'medium', 'heavy'], 'medium', 'how much snow falls (weather snow)'),
    wind: choice(['still', 'gentle', 'gusty'], 'gentle', "the snow's wind: the fall slants and sways more, gusts push it (weather snow)"),
    flakeSize: choice(['fine', 'mixed', 'large'], 'mixed', 'the snowflakes: tiny, mixed or large (weather snow)'),
    settle: flag(true, "a thin ridge of snow builds along each pane's lower edge as the film goes on, flakes sinking into it (weather snow)"),
    snowSeed: num(1, 99, 1, 1, 'how the flakes are dealt (weather snow)'),
  })),
  storm: group(z.object({on: on('lightning (needs the window)'), when: when(2, 10), strength: num(0.1, 2, 0.05, 1, 'flash strength')})),
  teaLight: group(z.object({on: on('the tea light burns and becomes the light source (needs the tea light on the desk: desk > shuffled or by hand, with "candle")'), strength: num(0.1, 1, 0.05, 1, 'how strongly it burns')})),
  moth: group(z.object({on: on('a moth circles the burning tea light'), when: when(1, 10), frames: num(60, 900, 10, 300, 'each flight, frames')})),
  watch: group(z.object({
    time: z.string().regex(TIME).describe("the time the watch shows as the film begins, HH:MM or HH:MM:SS (needs the 'watch' or 'pocket-watch' object on the desk)").default('21:40'),
    seconds: choice(['tick', 'sweep', 'off'], 'tick', 'the second hand: ticks once a second, sweeps smoothly, or is left off'),
  })),
  beam: group(z.object({
    on: on('a beam of light through the air from a window, across the desk and the book'),
    from: choice(['top left', 'left', 'top', 'top right'], 'top left', 'where it comes from (from the right, its slant mirrors)'),
    angle: num(5, 85, 1, 34, 'its slant, degrees'),
    width: num(150, 1400, 10, 560, 'how wide, book units'),
    strength: num(0.05, 1, 0.05, 0.5, 'how bright'),
    colour: zColor().describe("its colour (dawn's warm light; daylight #fff6e8; moonlight #cfe0ff)").default('#ffe7bf'),
  })),
  dust: group(z.object({
    on: on("dust motes in the light: in the beam while it is on, otherwise in the mood light's pool"),
    count: num(5, 200, 1, 60, 'how many specks'),
    size: num(0.4, 2, 0.05, 1, 'how big'),
    drift: choice(['still', 'slow', 'draught'], 'slow', 'still air, slow, or a draught that pushes them one way and back'),
    nearMotes: flag(true, 'a few out-of-focus ones near the camera'),
    seed: num(1, 99, 1, 3, 'how the specks are dealt'),
  })),
  phone: group(z.object({
    on: on("the phone lights up on a story beat: it buzzes, its screen wakes with a message, then dims and goes dark (needs the 'phone' or 'phone-teen' object on the desk)"),
    when: when(1, 10),
    message: choice(['message', 'missed call', 'reminder'], 'message', 'what arrives'),
    buzz: flag(true, 'it buzzes twice, moving a little on the desk'),
    glow: num(0, 1, 0.05, 0.35, 'the pool of its light on the desk round it; 0 = none'),
    litFrames: num(30, 600, 1, 96, 'frames the screen stays lit before it dims'),
    clock: flag(true, "its lock screen shows the story's time (the watch's)"),
  })),
  cloud: group(z.object({
    on: on("a cloud's shadow crosses the desk, the book and the page by day (needs a daylight mood, or none: a dark mood leaves it out)"),
    when: whenOnly(1, 10),
    size: choice(['small', 'big'], 'big', 'a small cloud or a big one'),
    strength: num(0.05, 0.6, 0.01, 0.24, 'how dark its shade: 0.14 faint, 0.24 soft, 0.36 deep'),
    speed: choice(['slow', 'drifting'], 'slow', 'slow (14 seconds across) or drifting (8)'),
    from: choice(['left', 'right'], 'left', 'the side it comes in from'),
    seed: num(1, 99, 1, 3, 'its shape (and, spread over the film, where it falls)'),
  })),
  flicker: group(z.object({
    on: on('the lamp dips for a moment: the light dims and warms, every shadow where it was (needs a dark mood: lamp, night, low or the tea light)'),
    when: whenOnly(1, 10),
    kind: choice(['flicker', 'sag', 'brown-out'], 'flicker', 'a flicker (three quick dips and a small one), a slow sag, or a brown-out that holds before it recovers'),
    depth: num(0.1, 1, 0.05, 0.6, 'how far it dips: 0.35 slight, 0.6 noticeable, 0.9 deep'),
    seed: num(1, 99, 1, 1, 'where in the film (spread over the film)'),
  })),
  draught: group(z.object({
    on: on('a draught lifts the free corner of a loose sheet, or the page corner: it curls, wavers and settles back, its shadow growing under it'),
    when: whenOnly(1, 10),
    what: choice(['a loose sheet', 'the page corner'], 'a loose sheet', "a loose sheet's free corner (the sheet must lie so one corner is in the picture and off the book: desk > by hand), or the right page's outer bottom corner (never across a page turn)"),
    sheet: choice(SHEET_CHOICES, 'first one that fits', 'which loose sheet (a loose sheet)'),
    corner: choice(['top right', 'top left', 'bottom right', 'bottom left'], 'top right', "the sheet's corner that lifts"),
    lift: num(0.1, 1, 0.05, 0.5, 'how high: 0.3 slight, 0.5 noticeable, 0.7 high'),
    size: num(0.3, 2, 0.05, 1, 'how large the corner is: 0.75 small, 1 medium, 1.35 large'),
    gust: choice(['one lift', 'flutter'], 'one lift', 'one lift (a rise, a waver, a settle, a small second lift) or a flutter'),
    seed: num(1, 99, 1, 1, 'where in the film (spread over the film)'),
  })),
  coffee: group(z.object({
    on: on("the coffee in the mug goes down, with the inside of the cup showing what it leaves (needs the mug on the desk; it is drawn live: desk > by hand puts it where you like)"),
    from: num(0, 1, 0.01, 0.92, 'how full as the film begins (1: to the rim)'),
    to: num(0, 1, 0.01, 0, 'how full at the end (0: drunk to the dregs)'),
    drain: choice(["with the story's time", 'a sip on each story mark'], "with the story's time", "with the story's time (like the watch: full at the film's start time, gone at the time below; a move that jumps the watch forward drops the level with it) or a sip each time the character or the handwriting starts being drawn"),
    emptyAt: z.string().regex(TIME_OR_KEEP).describe("with the story's time: when it is gone, HH:MM ('keep': the story's time at the film's last frame)").default('keep'),
    sipOn: choice(['the character is drawn', 'the handwriting is drawn', 'both'], 'both', 'a sip on each story mark: on which'),
    steam: flag(true, "steam while it is hot: strong at first, thinning as it cools and as the level falls, none once the cup is empty (replaces the plain steam setting for the mug)"),
    cools: choice(['slow', 'fast'], 'slow', 'slowly (warm to the end) or fast (cold halfway)'),
    tide: flag(true, 'the marks the coffee leaves inside the cup (a mottled film, a soft band at its old top line), and the dregs at the bottom'),
    ring: flag(true, 'the mug is set down a little way off and leaves a fresh ring where it stood, wet at first, drying (needs room in the picture, off the book; with no hand in the picture, best across a page turn)'),
    ringWhen: whenOnly(1, 5),
    ringSeed: num(1, 99, 1, 1, 'where in the film the ring comes (spread over the film)'),
  })),
  change: z.discriminatedUnion('change', [
    z.object({change: z.literal('none')}),
    z.object({change: z.literal('at a move'), ...ambientChange}),
  ]).describe('a later change of the levels (steam, window light, rain, tea light), easing over fadeFrames').default({change: 'none'}),
  moreChanges: z.array(z.object(ambientChange)).describe('(new) further changes, each at its own move (merged over `change` if at the same move)').default([]),
}).describe('each off by default; every effect follows its object on the desk and is left out without it');

/* ---------------- the framing ---------------- */

/** how much of the desk the picture shows, over the camera (locked or planned): the desk is drawn
 *  far enough round for the widest framing */
export const framingSchema = z.object({
  zoom: num(0.6, 1.6, 0.01, 1, 'below 1 shows more of the desk, above 1 less (1: as always)'),
  x: num(-600, 600, 1, 0, 'shift the picture across, book units'),
  y: num(-400, 400, 1, 0, 'shift the picture down, book units'),
}).describe('(new) the framing of the whole picture');

/* ---------------- the main object's place ---------------- */

/** where the main object lies on the desk and how big it is (about its middle); the desk and its
 *  objects stay where they are and keep clear of it */
export const mainPlaceSchema = z.object({
  x: num(-700, 700, 1, 0, 'across, book units (0: the middle of the picture)'),
  y: num(-400, 400, 1, 0, 'down, book units (0: where it always lies)'),
  size: num(0.5, 1.3, 0.01, 1, 'bigger or smaller (1: as always)'),
  locked: flag(false, 'cannot be moved or resized in the sandbox'),
}).describe('(new) the main object moved and resized on the desk');

/* ---------------- the whole panel ---------------- */

export const sandboxSchema = z.object({
  mainObject: mainObjectSchema.default(mainObjectSchema.parse({kind: 'notebook'})),
  mainPlace: group(mainPlaceSchema),
  pageMoves: group(pageMovesSchema),
  drawing: group(drawingSchema),
  pencilTricks: group(pencilTricksSchema),
  camera: cameraSchema.default({mode: 'locked'}),
  framing: group(framingSchema),
  light: lightSchema.default({light: 'none'}),
  desk: group(deskSchema),
  ambient: group(ambientSchema),
});
export type SandboxProps = z.infer<typeof sandboxSchema>;
export type SandboxInput = z.input<typeof sandboxSchema>;
/** every setting at its default: the quiet look */
export const SANDBOX_DEFAULTS: SandboxProps = sandboxSchema.parse({});

// The look of the book's world, film-wide (pure, no React): which desk, which cover (colour, what it
// is made of, the elastic band and the ribbon marker) and what lies on the desk. Builds the fixed
// SVG text the book renderer draws under the pages, once per look and light (see desk.ts `lit`).
// With nothing set it is exactly today's scene: walnut, brown leather, band and ribbon, the desk's
// own things where they always were, byte for byte the same text.
import {BAND_SVG, BW, DESKS, bookShadowSVG, boardsSVG, deskDefs, deskSVG, deskSVGAt, lit, planksOf, ribbonSVG, walnutThingsSVG, type CoverColor, type CoverType, type DeskName} from './desk';
import {DESK_TOPS} from './deskTops';
import {clearOf, placedProps, propsSVG, spotsOf, walnutAt, type PropsSpec} from './props';
import {reachOf, surfaceOf, type Reach, type Surface} from './surface';
import {isPlaced, placePoint, type Place} from './camera';

/** the notebook's cover: its colour, what it is made of, and whether it has the elastic band and
 *  the ribbon marker (`ribbonX`: how far off the spine it comes out, px, + right, - left).
 *  `scuffs`: pale worn patches on the boards. Defaults: brown leather, band and ribbon on, the
 *  ribbon on the spine, no scuffs. */
export type Cover = {color?: CoverColor; type?: CoverType; band?: boolean; ribbon?: boolean; ribbonX?: number; scuffs?: boolean};
/** the film-wide settings of the scene (fields of BookFilm, see Book.tsx) */
/** `surface`: what the film draws on (surface.ts); nothing set, the notebook */
/** `place`: the main object moved and resized on the desk (camera.ts Place); nothing set, where it always lies */
/** `top`: another desk top under everything (deskTops.ts: its id and colour); nothing set, the desk's own wood */
export type DeskTopChoice = {id: string; palette: string};
export type SceneSettings = PropsSpec & {desk?: DeskName; cover?: Cover; surface?: Surface; place?: Place; top?: DeskTopChoice};

type Look = {desk: DeskName; cover: Required<Cover>; props: PropsSpec | null; surface?: Surface; place?: Place; top?: DeskTopChoice};
const lookOf = (s: SceneSettings): Look => {
  const props: PropsSpec = {props: s.props, propSeed: s.propSeed, propsOn: s.propsOn, propsOff: s.propsOff, propOptions: s.propOptions, ...(s.sheetsListed ? {sheetsListed: true} : {}),
    ...(s.liveProps?.length ? {liveProps: s.liveProps} : {})};
  const any = s.props !== undefined || s.propSeed !== undefined || s.propsOn !== undefined || s.propsOff !== undefined;
  return {
    desk: s.desk ?? 'walnut',
    cover: {color: s.cover?.color ?? 'brown', type: s.cover?.type ?? 'leather', band: s.cover?.band ?? true, ribbon: s.cover?.ribbon ?? true, ribbonX: s.cover?.ribbonX ?? 0, scuffs: s.cover?.scuffs ?? false},
    // the badge photo alone changes nothing unless a badge lies on the desk: keep it with the props
    props: any || s.propOptions ? props : null,
    // only a surface other than the notebook changes the scene
    ...(surfaceOf(s.surface) ? {surface: s.surface} : {}),
    // only a main object moved or resized changes the scene
    ...(isPlaced(s.place) ? {place: s.place} : {}),
    ...(s.top && DESK_TOPS[s.top.id] ? {top: s.top} : {}),
  };
};

/** what the main object covers on the desk: the notebook's or another surface's reach, moved and
 *  resized with it (props.ts keeps every object clear of it) */
const reachFor = (l: Look): Reach | null => {
  const surf = surfaceOf(l.surface);
  if (!surf && !l.place) return null;
  // loose sheets laid out by hand: objects keep clear only of the working pile in the middle and stay
  // where they are put (finished sheets are laid on top of what lies on their side, as paper would be);
  // laid out by the desk or a shuffle, they keep clear of the finished pile too
  const r = surf ? (surf.kind === 'sheets' && l.props?.sheetsListed ? {l: 560, r: 560, y0: -20, y1: 1350} : reachOf(surf)) : {l: 1056, r: 1056, y0: -34, y1: 1356};
  const p = l.place;
  return p ? {l: r.l * p.size - p.x, r: r.r * p.size + p.x, y0: placePoint(p, 0, r.y0).y, y1: placePoint(p, 0, r.y1).y} : r;
};
/** what lies on the desk: today's walnut desk as it always was, or the planks and the props; with
 *  the main object moved or another surface, everything kept clear of what it covers */
const deskOf = (l: Look) => {
  const reach = reachFor(l);
  // the desk top: the desk's own wood, or another (deskTops.ts) in its colour
  const top = l.top ? DESK_TOPS[l.top.id].svg(l.top.palette) : null;
  const build = () => l.desk === 'walnut' && !l.props
    ? (top ? top + walnutThingsSVG(reach ? walnutAt : undefined) : reach ? deskSVGAt(walnutAt) : deskSVG())
    : (top ?? planksOf(l.desk)) + propsSVG(l.desk, l.props ?? {});
  return reach ? clearOf(reach, build) : build();
};

/** the fixed drawings of one scene: the definitions, everything under the page stacks (desk,
 *  props, the book's shadow, the boards, the band's ends), and the ribbon */
export type SceneSVG = {defs: string; desk: string; book: string; ribbon: string};
const CACHE = new Map<string, SceneSVG>();
/**
 * The scene for these settings with every shadow turned by `turn` radians (0: as always). Built as
 * text the first time and kept: a held light costs nothing, a moving one a few milliseconds a
 * frame (the planks are reused); the last few dozen are kept.
 */
export const sceneSVG = (s: SceneSettings, turn: number): SceneSVG => {
  const l = lookOf(s);
  const key = `${JSON.stringify(l)}|${turn}`;
  let v = CACHE.get(key);
  if (!v) {
    // a surface other than the notebook draws itself (Surfaces.tsx): no boards, band or ribbon here
    const surf = surfaceOf(l.surface);
    // `book`: the notebook's shadow, boards and the band's ends, laid with the main object (Book.tsx)
    const defs = deskDefs() + (l.top ? DESK_TOPS[l.top.id].defs(l.top.palette) : '');
    v = lit(turn, () => (surf ? {defs, desk: deskOf(l), book: '', ribbon: ''} : {
      defs,
      desk: deskOf(l),
      book: bookShadowSVG(-BW, 2 * BW) + boardsSVG(l.cover.color, l.cover.type, l.cover.scuffs) + (l.cover.band ? BAND_SVG : ''),
      ribbon: l.cover.ribbon ? ribbonSVG(l.cover.color, l.cover.ribbonX) : '',
    }));
    if (CACHE.size > 32) CACHE.delete(CACHE.keys().next().value!);
    CACHE.set(key, v);
  }
  return v;
};

/** the colour behind the scene (it never shows, but a frame edge may): the desk's middle tone */
export const deskTone = (s: SceneSettings) => (s.top && DESK_TOPS[s.top.id] ? DESK_TOPS[s.top.id].tone(s.top.palette) : DESKS[s.desk ?? 'walnut'].tones[1]);

/** what lies on the desk these settings draw as objects laid by their middles, loose sheets
 *  included (props.ts spotsOf), clear of the main object: where a desk "by hand" starts from */
export const deskSpots = (s: SceneSettings, asHand = false) => {
  const l = lookOf(s);
  // `asHand`: kept clear as they will be once laid out by hand (loose sheets: of the working pile only)
  const reach = reachFor(asHand && l.props ? {...l, props: {...l.props, sheetsListed: true}} : asHand ? {...l, props: {sheetsListed: true}} : l);
  return reach ? clearOf(reach, () => spotsOf(l.desk, l.props)) : spotsOf(l.desk, l.props);
};

/** where the objects lie on the desk these settings draw (props.ts placedProps), for the ambient
 *  effects that follow them; `walnut`: today's own walnut layout (its pencil is longer) */
export const deskLayout = (s: SceneSettings) => {
  const l = lookOf(s);
  const reach = reachFor(l);
  return {walnut: l.desk === 'walnut' && !l.props, objects: reach ? clearOf(reach, () => placedProps(l.desk, l.props)) : placedProps(l.desk, l.props)};
};

// The look of the book's world, film-wide (pure, no React): which desk, which cover (colour, what it
// is made of, the elastic band and the ribbon marker) and what lies on the desk. Builds the fixed
// SVG text the book renderer draws under the pages, once per look and light (see desk.ts `lit`).
// With nothing set it is exactly today's scene: walnut, brown leather, band and ribbon, the desk's
// own things where they always were, byte for byte the same text.
import {BAND_SVG, BW, DESKS, bookShadowSVG, boardsSVG, deskDefs, deskSVG, deskSVGAt, lit, planksOf, ribbonSVG, walnutThingsSVG, type CoverColor, type CoverType, type DeskName} from './desk';
import {DESK_TOPS} from './deskTops';
import {clearAboveBelow, clearOf, placedProps, propsSVG, spotsOf, walnutAt, type PropSpot, type PropsSpec} from './props';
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
/** `tallObjects`: in the 9:16 picture, the desk's objects 'above and below' the main object (the
 *  default) or 'beside' it as in 16:9 (mostly out of the narrow frame). `tall` is set by the
 *  renderer (Book.tsx) for the 9:16 layout, never by a film. */
export type TallObjects = 'above and below' | 'beside';
export type SceneSettings = PropsSpec & {desk?: DeskName; cover?: Cover; surface?: Surface; place?: Place; top?: DeskTopChoice;
  tallObjects?: TallObjects; tall?: boolean};

type Look = {desk: DeskName; cover: Required<Cover>; props: PropsSpec | null; surface?: Surface; place?: Place; top?: DeskTopChoice;
  /** the objects were moved above and below the main object (9:16): keep them clear of it from there */
  tall?: true};

/** the notebook's own reach (props.ts COVER_EDGE and its height), when nothing else sets one */
const NOTEBOOK_REACH: Reach = {l: 1056, r: 1056, y0: -34, y1: 1356};

/**
 * The 9:16 desk, built from the 16:9 one: the arrangement turned a quarter turn about the main
 * object, the right side's objects above it, the left side's below it, each keeping its gap to the
 * main object's edge, the order along the side becoming the order along the edge (top of the side to
 * the left), and each object turned with it (so a pencil lies along the edge). One arrangement for
 * both pictures; the shadows still follow the light (they are drawn outside each object's turn).
 */
const tallSpot = (r: Reach) => (s: PropSpot): PropSpot => {
  const mid = (r.y0 + r.y1) / 2;
  const right = s.x >= 0;
  const gap = right ? s.x - r.r : -s.x - r.l;
  // the same gap to the edge it had beside it; a long object (a badge on its lanyard) turned towards
  // the main object is moved further out, straight away from it
  return clearAboveBelow({...s, x: Math.round(alongTall(s.y - mid) * 1000) / 1000, y: right ? r.y0 - gap : r.y1 + gap, rot: (s.rot ?? 0) - 90}, r);
};
/** where a place along the side lands along the edge: as it is near the middle, the far ends eased
 *  in (half as far beyond TALL_EASE), so the farthest things (the mug in its corner) stay inside the
 *  9:16 picture pulled back to the whole spread (about +-1075 across) and keep their order */
const TALL_EASE = 500;
const alongTall = (a: number) => (Math.abs(a) <= TALL_EASE ? a : Math.sign(a) * (TALL_EASE + (Math.abs(a) - TALL_EASE) * 0.5));
const lookOf = (s: SceneSettings): Look => {
  const l = wideLookOf(s);
  if (!s.tall || s.tallObjects === 'beside') return l;
  // everything that lies on the desk in 16:9 (loose sheets, the walnut desk's own things), clear of
  // the main object, turned round it; then laid as a list of its own
  const reach = reachFor(l) ?? NOTEBOOK_REACH;
  const spots = clearOf(reach, () => spotsOf(l.desk, l.props)).map(tallSpot(reach));
  const o = l.props ?? {};
  return {...l, tall: true, props: {props: spots, sheetsListed: true, ...(o.propOptions ? {propOptions: o.propOptions} : {}), ...(o.liveProps ? {liveProps: o.liveProps} : {})}};
};
const wideLookOf = (s: SceneSettings): Look => {
  const props: PropsSpec = {props: s.props, propSeed: s.propSeed, propsOn: s.propsOn, propsOff: s.propsOff, propOptions: s.propOptions, ...(s.sheetsListed ? {sheetsListed: true} : {}),
    ...(s.liveProps?.length ? {liveProps: s.liveProps} : {})};
  const any = s.props !== undefined || s.propSeed !== undefined || s.propsOn !== undefined || s.propsOff !== undefined;
  // an object drawn live (ambient.ts: the mug with its coffee) has to be left out of the desk drawing, which
  // the walnut desk's own layout cannot do: it is laid out as the list of the same objects instead (only
  // when asked for, so no other film changes)
  const live = !!s.liveProps?.length && (s.desk ?? 'walnut') === 'walnut' && !any;
  return {
    desk: s.desk ?? 'walnut',
    cover: {color: s.cover?.color ?? 'brown', type: s.cover?.type ?? 'leather', band: s.cover?.band ?? true, ribbon: s.cover?.ribbon ?? true, ribbonX: s.cover?.ribbonX ?? 0, scuffs: s.cover?.scuffs ?? false},
    // the badge photo alone changes nothing unless a badge lies on the desk: keep it with the props
    props: live ? {...props, props: spotsOf('walnut', null), sheetsListed: true} : any || s.propOptions ? props : null,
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
  // objects above and below the notebook (9:16): kept clear of it by its own reach, top and bottom too
  if (!surf && !l.place) return l.tall ? NOTEBOOK_REACH : null;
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
export type SceneSVG = {defs: string; desk: string; book: string; ribbon: string;
  /** the bare desk top (planks or another top) without anything on it: drawn mirrored beyond its
   *  edges where a tall picture sees past y -1000..2400 (Book.tsx) */
  top: string};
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
    const top = l.top ? DESK_TOPS[l.top.id].svg(l.top.palette) : planksOf(l.desk);
    v = lit(turn, () => (surf ? {defs, desk: deskOf(l), book: '', ribbon: '', top} : {
      defs,
      top,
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

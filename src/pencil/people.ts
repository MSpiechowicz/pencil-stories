// The stories' recurring people (pure, no React), shared by every story and the sandbox's characters.
// Built on stick.ts; each keeps the look it was first drawn with, so the films that use them are
// unchanged: Grandma and the teacher ("Twelve Notes"), Grandpa ("Never Too Late").
import type {DrawItem} from './draw';
import {INK, PAPER} from './art';
import {STICK_POSES, stick} from './stick';
import {circ, place} from './geo';

type StickO = Partial<Parameters<typeof stick>[0]>;
const f1 = (n: number) => n.toFixed(1);

/** Grandma: grey hair pulled into a bun, glasses, a walking stick in her right hand */
export const grandma = (x: number, y: number, o: StickO = {}): DrawItem[] => {
  const s = o.s ?? 0.92;
  const hy = y - 281 * s; // head centre
  const m = o.flip ? -1 : 1;
  return [
    {d: circ(x, hy - 52 * s, 20 * s), fill: '#c9cdd3', w: 4.5},
    ...stick({x, y, hair: 'none', glasses: true, skirt: true, mood: 'smile', ink: 1, s, ...o}),
    {d: `M${f1(x - 44 * s)} ${f1(hy - 4 * s)} C${f1(x - 50 * s)} ${f1(hy - 56 * s)} ${f1(x + 50 * s)} ${f1(hy - 56 * s)} ${f1(x + 44 * s)} ${f1(hy - 4 * s)} C${f1(x + 30 * s)} ${f1(hy - 36 * s)} ${f1(x - 30 * s)} ${f1(hy - 36 * s)} ${f1(x - 44 * s)} ${f1(hy - 4 * s)} Z`, fill: '#c9cdd3', w: 4.5},
    {d: `M${f1(x + m * 50 * s)} ${f1(y - 122 * s)} L${f1(x + m * 64 * s)} ${y} M${f1(x + m * 50 * s)} ${f1(y - 122 * s)} q${f1(m * -16 * s)} ${f1(-14 * s)} ${f1(m * -26 * s)} ${f1(2 * s)}`, color: '#7a4a2e', w: 6},
  ];
};
/** her teacher: long hair, glasses and a plum dress from the shoulders to below the knees (drawn
 *  over the stick body, so she reads apart from Mom at a glance) */
export const DRESS = '#8a6fb5';
export const teacher = (x: number, y: number, o: StickO = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const body = stick({x, y, hair: 'long', glasses: true, mood: 'smile', ink: 1, ...o});
  if (o.headOnly) return body;
  const P = (d: string) => place(d, {x, y, s});
  return [
    ...body,
    {d: P('M-14 -234 L14 -234 L27 -204 L21 -152 L60 -74 Q0 -62 -60 -74 L-21 -152 L-27 -204 Z'), fill: DRESS, w: 5},
    {d: P('M-21 -152 Q0 -146 21 -152'), w: 3.5},
  ];
};

/** Grandpa ("Never Too Late"): bald on top with grey hair round the sides (Grandma's grey),
 *  round glasses, and a buttoned brown cardigan (stick.ts `cardigan`, under his arms, so his hands
 *  always show), so he reads apart from the stories' other men */
export const GREY_HAIR = '#c9cdd3'; // Grandma's grey
export const CARDIGAN = '#9c7b55';
export const grandpa = (x: number, y: number, o: StickO = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const pose = STICK_POSES[(typeof o.pose === 'string' ? o.pose : 'stand') as keyof typeof STICK_POSES] ?? STICK_POSES.stand;
  const hd = {x: pose.neck.x + (pose.headOffset?.x ?? 0), y: pose.neck.y - 46 + (pose.headOffset?.y ?? 0)}; // head centre, feet at 0
  const H = (d: string) => place(place(d, {x: hd.x, y: hd.y}), {x, y, s, flip: o.flip});
  const body = stick({x, y, hair: 'none', glasses: true, mood: 'neutral', ink: 1, cardigan: CARDIGAN, ...o});
  const w = 4.5; // the same pen as his face and head, whatever his size (stick ink 1)
  const out: DrawItem[] = [...body];
  // fluffy grey hair round the sides of his head
  out.push({d: H('M-41 -24 C-49 -27 -56 -20 -53 -12 C-62 -8 -62 3 -55 7 C-61 13 -58 23 -49 24 C-48 30 -41 31 -39 27 C-45 12 -45 -6 -39 -17 Z M41 -24 C49 -27 56 -20 53 -12 C62 -8 62 3 55 7 C61 13 58 23 49 24 C48 30 41 31 39 27 C45 12 45 -6 39 -17 Z'), color: INK, fill: GREY_HAIR, w});
  // seen from the side he keeps his glasses too: one round lens over the eye, its arm back to the ear
  // (stick.ts draws glasses only on a front-facing head)
  if (pose.side) out.push({d: H('M8 -4 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M8 -6 L-30 -10'), w: 4});
  return out;
};
/** Grandpa's head alone, big (centre cx, cy; radius R), as stickHead draws other heads: same hair, same glasses */
export const grandpaHead = (cx: number, cy: number, R: number, o: StickO = {}): DrawItem[] => {
  const s = R / 46;
  return grandpa(cx, cy + 281 * s, {...o, s, headOnly: true});
};

/* ---------------- "Still Me": the young mother, her baby, her friend, her husband ---------------- */

/** the head centre of a stick figure in `pose`, feet at 0 (before scaling) */
const headOf = (pose: string | undefined) => {
  const p = STICK_POSES[(pose ?? 'stand') as keyof typeof STICK_POSES] ?? STICK_POSES.stand;
  return {x: p.neck.x + (p.headOffset?.x ?? 0), y: p.neck.y - 46 + (p.headOffset?.y ?? 0), side: p.side};
};
/** the young mother's hair: dark brown, a cap over the crown, tied up in a messy bun with strays */
export const MOM_HAIR = '#6b4a3a';
/** her sage cardigan (stick.ts `cardigan`), so she reads apart from the other stories' women */
export const SAGE = '#9db8a0';
/** the swaddling blanket */
export const BLANKET = '#bfe3d0';
/** how the young mother's hair is drawn (mockup options; one is chosen for the film):
 *  'cap'    a filled cap over the crown (the first version: reads as a hat);
 *  'parted' filled, parted off-centre, the hairline sweeping lower across the forehead, strands
 *           combed back to the bun and a loose wisp by the temple;
 *  'lines'  no fill: only the outline, the parting and the combed-back strands, like the stories'
 *           other hair (stick.ts HAIR_LONG), the bun drawn as a coil;
 *  'soft'   as 'parted' in a lighter, softer brown */
export type MomHairStyle = 'cap' | 'parted' | 'lines' | 'soft';
const MOM_HAIR_LIGHT = '#86624b';
const momHair = (hx: number, hy: number, at: (d: string) => string, side: boolean, style: MomHairStyle, ink = 1, hairColor?: string, lineColor = INK): DrawItem[] => {
  const H = (d: string) => at(place(d, {x: hx, y: hy}));
  // side on, the hair's top runs lower over the back of the head (y -43 under the bun, against -52
  // from the front), so the bun sits lower there: the hair hides its base the same way in both views
  const bun = circ(side ? -14 : 0, side ? -52 : -60, 17);
  if (style === 'cap') return [
    {d: H(side ? 'M-44 -2 C-48 -54 40 -60 46 -14 C30 -34 -10 -38 -44 -2 Z' : 'M-44 -4 C-50 -56 50 -56 44 -4 C30 -36 -30 -36 -44 -4 Z'), fill: MOM_HAIR, w: 4.5},
    {d: H(bun), fill: MOM_HAIR, w: 4.5},
    {d: H(side ? 'M-40 -20 C-50 -12 -52 2 -46 12 M-2 -66 C8 -70 10 -62 4 -58' : 'M-38 -28 C-50 -20 -52 -4 -46 8 M14 -66 C24 -70 26 -60 18 -56'), w: 3},
  ];
  // the hair: close round the head (not a wide helmet), a side-swept fringe from a high parting at
  // x 12 down across the forehead to the left temple, strands following the sweep, a tie on the bun
  const mass = side
    ? 'M-48 8 C-56 -50 30 -64 48 -16 C38 -30 22 -38 6 -37 C-12 -35 -30 -22 -40 -2 C-43 2 -46 6 -48 8 Z'
    : 'M-48 2 C-54 -30 -34 -52 -2 -52 C30 -52 50 -34 47 -16 C42 -26 30 -40 12 -44 C4 -36 -12 -31 -26 -29 C-36 -25 -44 -12 -48 2 Z';
  const strands = side
    ? 'M6 -37 C-6 -46 -12 -52 -14 -56 M-22 -30 C-26 -42 -22 -50 -16 -56'
    : 'M12 -44 C0 -49 -20 -47 -34 -36 M12 -44 C24 -47 34 -41 40 -30';
  // the hair tie round the bun's base, under the bun: just above where the hair covers its lower part
  // (front: the bun r 17 round y -60, the hair at -52; side: round y -52, the hair at -43, sloping
  // down towards the back of the head, so the tie follows that slope)
  const flyaway = side ? 'M-29 -45 Q-15 -41 -1 -50' : 'M-15 -56 Q0 -51 15 -56';
  const coil = side ? 'M-22 -56 C-14 -48 -6 -52 -8 -60' : 'M-8 -66 C0 -56 10 -60 8 -70';
  const k = ink;
  if (style === 'lines') return [
    {d: H(mass), w: 4.5 * k},
    {d: H(strands), w: 3 * k},
    {d: H(`${bun} ${coil}`), w: 4.5 * k, fill: PAPER},
    {d: H(flyaway), w: 2.5 * k},
  ];
  const col = hairColor ?? (style === 'soft' ? '#9a7158' : MOM_HAIR_LIGHT);
  return [
    {d: H(bun), fill: col, w: 4.5 * k, color: lineColor},
    {d: H(coil), w: 2.5 * k, color: '#3b2a22', opacity: 0.75},
    {d: H(mass), fill: col, w: 4.5 * k, color: lineColor},
    {d: H(strands), w: 2.5 * k, color: '#3b2a22', opacity: 0.75},
    {d: H(flyaway), w: 3.5 * k, color: '#c0605a'},
  ];
};
/** the young mother ("Still Me"): hair tied up in a messy bun, a sage cardigan */
/** what she wears (mockup options; one is chosen for the film): 'cardigan' the sage cardigan;
 *  'none' nothing, like the stories' plain stick figures; 'sage' / 'lilac' a simple dress in that colour */
export type MomOutfit = 'cardigan' | 'none' | 'sage' | 'lilac' | 'tracksuit';
export const MOM_OUTFIT: MomOutfit = 'tracksuit'; // chosen by the user, 2026-12-06 (lilac, as a tracksuit)
export const MOM_SUIT = '#c9b6dc';
const MOM_DRESS = {sage: '#b5cdb7', lilac: '#c9b6dc'} as const;
export const mother = (x: number, y: number, o: StickO & {hairStyle?: MomHairStyle; hairColor?: string; outfit?: MomOutfit} = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const {hairStyle = 'parted', hairColor, outfit = MOM_OUTFIT, ...so} = o;
  const hd = headOf(so.pose as string);
  const at = (d: string) => place(d, {x, y, s, flip: so.flip});
  const wear = outfit === 'cardigan' ? {cardigan: SAGE} : outfit === 'none' ? {} : outfit === 'tracksuit' ? {tracksuit: MOM_SUIT} : {skirt: true, skirtFill: MOM_DRESS[outfit]};
  const body = stick({x, y, hair: 'none', mood: 'neutral', ink: 1, ...wear, ...so});
  // the hair after the head, so it sits on it
  return [...body, ...momHair(hd.x, hd.y, at, hd.side, hairStyle, so.ink ?? 1, hairColor, so.color ?? INK)];
};
/** her head alone, big (centre cx, cy; radius R) */
export const motherHead = (cx: number, cy: number, R: number, o: StickO & {hairStyle?: MomHairStyle} = {}): DrawItem[] => {
  const s = R / 46;
  return mother(cx, cy + 281 * s, {...o, s, headOnly: true});
};

/**
 * A baby swaddled in a blanket, lying (centre x, y, the head on the right; `flip` puts it on the
 * left). The blanket wraps the head too, like a hood, so the bundle reads as one soft cocoon and not
 * a ball on a sausage; the face sits in the hood's opening, turned along the body: the top of the head
 * points away from the blanket, the chin towards it. Closed eyes by default (asleep), dots when awake.
 */
export const baby = (x: number, y: number, o: {s?: number; flip?: boolean; rot?: number; awake?: boolean; crying?: boolean; smile?: boolean; blanket?: string} = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const P = (d: string) => place(place(d, {rot: o.rot ?? 0}), {x, y, s, flip: o.flip});
  // the face, top of the head to the right (+x): eyes nearer the forehead, mouth nearer the chin
  const eyes = o.crying ? 'M58 -16 L52 -10 M58 4 L52 10'
    : o.awake ? `${circ(55, -9, 2.6)} ${circ(55, 9, 2.6)}`
    : 'M57 -15 Q52 -10 57 -5 M57 5 Q52 10 57 15';
  // a smile: a wider curve, its corners turned up towards the forehead
  const mouth = o.crying ? 'M40 -6 Q30 0 40 6 Q44 0 40 -6 Z' : o.smile ? 'M43 -10 Q27 0 43 10' : 'M40 -5 Q35 0 40 5';
  return [
    // the cocoon: body and hood in one outline
    {d: P('M-72 4 C-76 -26 -40 -40 12 -40 C54 -40 88 -30 90 -2 C92 26 58 40 12 38 C-40 36 -68 30 -72 4 Z'), fill: o.blanket ?? BLANKET, w: 5},
    // the blanket's wrap: one fold across the body, the hood's rim round the face
    {d: P('M-40 -34 C-24 -6 -4 16 8 36 M-58 -22 C-46 0 -38 18 -34 32'), w: 3.5},
    {d: P('M26 -30 C18 -14 18 14 26 30'), w: 3.5},
    // the face in the hood's opening, the cheeks, a tiny nose, a curl of hair at the forehead
    {d: P('M28 0 C28 -22 46 -28 60 -26 C74 -22 78 -10 78 0 C78 10 74 22 60 26 C46 28 28 22 28 0 Z'), fill: PAPER_SKIN, w: 4.5},
    {d: P(`${circ(44, -15, 5)} ${circ(44, 15, 5)}`), fill: '#f2b8b0', fillOpacity: 0.7, w: 0.1},
    {d: P(eyes), w: 3},
    {d: P('M47 -2 Q45 0 47 2'), w: 2.5},
    {d: P(mouth), w: 3, ...(o.crying ? {fill: '#b4544a'} : {})},
    {d: P('M74 -6 C82 -8 82 2 76 2'), w: 3},
  ];
};
const PAPER_SKIN = '#fffdf8';
/**
 * The mother holding the baby across her chest (stick.ts pose 'cradle'): her body, the bundle over
 * her arms, and her front forearm over the bundle, its hand on the blanket.
 */
export const babyInArms = (x: number, y: number, o: StickO & {outfit?: MomOutfit; sleeve?: string; awake?: boolean; crying?: boolean; blanket?: string; hairStyle?: MomHairStyle; who?: (x: number, y: number, o: StickO) => DrawItem[]} = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const m = o.flip ? -1 : 1;
  const who = o.who ?? mother;
  const c = o.color ?? INK;
  const P = (d: string) => place(d, {x, y, s, flip: o.flip});
  // the shoulders: the cardigan's corners for her, the neck for a plain stick man
  const outfit = who === mother ? (o.outfit ?? MOM_OUTFIT) : 'none';
  // the shoulders: the cardigan's or the top's corners for her, the neck for a plain stick man
  const [sx, sy] = outfit === 'cardigan' ? [30, -221] : outfit === 'tracksuit' ? [26, -211] : [0, -221];
  const suit = outfit === 'tracksuit' ? MOM_SUIT : undefined;
  // an arm path, as a sleeve when she wears the tracksuit
  const arm = (d: string): DrawItem[] => suit
    ? [{d: P(d), w: 6.5 + 11, color: c}, {d: P(d), w: 8.5, color: suit}]
    : [{d: P(d), w: 6.5, color: c}];
  // both arms go down behind the bundle and out under it, a hand under each side of it
  // (the user's layout: the left hand under its lower left, the right hand under its right side)
  const arms = [-1, 1].map((g) => `M${g * sx} ${sy} L${g * 52} -128 L${g * 36} -146`).join(' ');
  return [
    ...who(x, y, {...o, pose: 'cradle', noArms: true}),
    ...arm(arms),
    ...baby(x - m * 4 * s, y - 180 * s, {s: 0.78 * s, flip: o.flip, rot: -4, awake: o.awake, crying: o.crying, blanket: o.blanket}),
    {d: P(`${circ(-34, -150, 10)} ${circ(34, -150, 10)}`), fill: PAPER, w: 4.5, color: c},
  ];
};




/** how her friend is told apart (mockup options; one is chosen for the film):
 *  'scarf' a mustard scarf wrapped round the neck, its two ends hanging down the front;
 *  'dress' a coral dress from the shoulders to the knees (drawn over the stick body, like the teacher's);
 *  'bob'   an auburn bob cut at the chin, and a coral cardigan */
export type FriendLook = 'scarf' | 'dress' | 'bob' | 'first';
export const CORAL = '#e58a6f';
export const AUBURN = '#a0522d';
export const MUSTARD = '#d9a441';
export const friend = (x: number, y: number, o: StickO & {look?: FriendLook} = {}): DrawItem[] => {
  const s = o.s ?? 1;
  const look = o.look ?? 'dress';
  const hd = headOf(o.pose as string);
  const at = (d: string) => place(d, {x, y, s, flip: o.flip});
  const H = (d: string) => at(place(d, {x: hd.x, y: hd.y}));
  const {look: _l, ...so} = o;
  if (look === 'bob') {
    const body = stick({x, y, hair: 'none', mood: 'smile', ink: 1, cardigan: CORAL, ...so});
    // the bob over the head: a cap over the crown falling straight to the chin on both sides, a fringe
    return [...body, {d: H('M-48 22 C-58 -40 -40 -62 0 -62 C40 -62 58 -40 48 22 L36 22 C38 -6 34 -22 22 -28 C8 -20 -10 -22 -24 -30 C-34 -22 -38 -4 -36 22 Z'), fill: AUBURN, w: 4.5}];
  }
  const body = stick({x, y, hair: 'long', skirt: look !== 'dress', mood: 'smile', ink: 1, ...so});
  if (o.headOnly) return body;
  if (look === 'dress') return [...body,
    {d: at('M-14 -234 L14 -234 L27 -204 L21 -152 L60 -74 Q0 -62 -60 -74 L-21 -152 L-27 -204 Z'), fill: CORAL, w: 5},
    {d: at('M-21 -152 Q0 -146 21 -152'), w: 3.5}];
  // the first version, kept for the mockup's "before"
  if (look === 'first') return [...body, {d: place(place('M-22 6 C-10 16 10 16 22 6 L24 16 C10 26 -10 26 -24 16 Z M14 18 L22 52 L32 48 L22 16', {x: hd.x, y: hd.y + 46}), {x, y, s, flip: o.flip}), fill: MUSTARD, w: 4}];
  // the scarf: a soft band under the chin, wider than the neck, and two flat ends down the front
  return [...body,
    {d: at('M-30 -240 C-14 -230 14 -230 30 -240 C34 -232 32 -222 28 -216 C12 -208 -12 -208 -28 -216 C-32 -222 -34 -232 -30 -240 Z'), fill: MUSTARD, w: 4},
    {d: at('M6 -214 L2 -164 L18 -162 L20 -214 Z M18 -214 L26 -170 L40 -174 L30 -216 Z'), fill: MUSTARD, w: 4},
    {d: at('M4 -164 L4 -156 M10 -163 L10 -155 M16 -162 L16 -154 M28 -171 L30 -163 M34 -172 L36 -164'), w: 2.5}];
};
/** her husband: short side-parted hair, a navy jumper */
/** her husband: the stories' usual stick man (three hairs, no clothes), as in the earlier films */
export const husband = (x: number, y: number, o: StickO = {}): DrawItem[] =>
  stick({x, y, hair: 'tufts', mood: 'smile', ink: 1, ...o});

// Ink-cartoon stick figures: big round head, expressive face, single-line body,
// mitten hands, outlined shoes. Drawn by the pencil in a natural order:
// head → face → hair → body → arms → hands → legs → shoes.
import type {DrawItem, Pt} from './draw';
import {circ, ellipse, place, rr} from './geo';
import {DESK_TOP, INK, PAPER, RED, chairBackrest, desk, laptopBack} from './art';

const P = (x: number, y: number): Pt => ({x, y});
type Limb = [Pt, Pt, Pt]; // shoulder/hip → elbow/knee → hand/foot

type Pose = {
  side: boolean;
  neck: Pt; // bottom of the head / top of the body line
  hip: Pt;
  armB: Limb; armF: Limb;
  legB?: Limb; legF?: Limb;
  headOffset?: Pt; // head centre relative to neck (default straight up)
};

const S = (n: Pt) => P(n.x, n.y + 14);
const mk = (neck: Pt, hip: Pt, armB: [Pt, Pt], armF: [Pt, Pt], legB?: [Pt, Pt], legF?: [Pt, Pt], side = false, headOffset?: Pt): Pose => ({
  side, neck, hip, headOffset,
  armB: [S(neck), ...armB], armF: [S(neck), ...armF],
  legB: legB && [hip, ...legB], legF: legF && [hip, ...legF],
});

const N = P(0, -235);
const H = P(0, -125);
const LEGS: [[Pt, Pt], [Pt, Pt]] = [[P(-16, -62), P(-24, -8)], [P(16, -62), P(24, -8)]];

export const STICK_POSES = {
  stand: mk(N, H, [P(-36, -172), P(-48, -122)], [P(36, -172), P(48, -122)], ...LEGS),
  // both fists on the hips (at the sides of the waist, beside a skirt), elbows out, feet apart: defiant
  akimbo: mk(N, H, [P(-72, -192), P(-54, -152)], [P(72, -192), P(54, -152)], [P(-22, -62), P(-34, -8)], [P(22, -62), P(34, -8)]),
  // "stop": one hand raised palm-out towards the left, the other fist on the hip, feet apart
  stop: mk(N, H, [P(-84, -204), P(-134, -238)], [P(72, -192), P(54, -152)], [P(-22, -62), P(-34, -8)], [P(22, -62), P(34, -8)]),
  // a child reaching up to hold a grown-up's hand (her left hand at adult-hand height when drawn at 1.3x)
  reachParent: mk(N, H, [P(-50, -196), P(-86, -151)], [P(36, -172), P(48, -122)], ...LEGS),
  handOnHip: mk(N, H, [P(-36, -172), P(-48, -122)], [P(46, -182), P(16, -134)], ...LEGS),
  cheer: mk(N, H, [P(-52, -262), P(-66, -318)], [P(52, -262), P(66, -318)], [P(-22, -62), P(-34, -8)], [P(22, -62), P(34, -8)]),
  despair: mk(N, H, [P(-60, -250), P(-44, -292)], [P(60, -250), P(44, -292)], ...LEGS),
  holdHands: mk(N, H, [P(-48, -190), P(-80, -164)], [P(48, -190), P(80, -164)], ...LEGS),
  holdFamily: mk(N, H, [P(-48, -190), P(-80, -164)], [P(46, -172), P(70, -114)], ...LEGS),
  reachUp: mk(N, H, [P(-50, -205), P(-86, -193)], [P(36, -172), P(48, -122)], ...LEGS),
  // one arm stretched up and out to the side, the hand above head height (reaching a high shelf), the other hanging
  reachHigh: mk(N, H, [P(-58, -240), P(-96, -276)], [P(36, -172), P(48, -122)], ...LEGS), // as long as the other arm, the elbow out wide so it clears the head and its hair
  // one arm reaching straight out to the side at shoulder height (taking something off a shelf), the other hanging
  reachOut: mk(N, H, [P(-60, -224), P(-112, -232)], [P(36, -172), P(48, -122)], ...LEGS),
  hug: mk(N, H, [P(-56, -214), P(-96, -206)], [P(56, -214), P(96, -206)], ...LEGS),
  // holding a baby across the chest (people.ts babyInArms draws the bundle and the front forearm
  // over it): one hand under the bundle's middle, the other cradling the head end
  // holding a baby on both forearms: elbows out at the sides, the hands meeting under it
  cradle: mk(N, H, [P(-62, -152), P(-10, -128)], [P(62, -152), P(10, -128)], ...LEGS),
  // seated at a table (furniture.ts kitchenTable): elbows out, the hands resting on the table top in front
  atTable: mk(N, P(0, -140), [P(-60, -176), P(-36, -186)], [P(60, -176), P(36, -186)]),
  // the same seat for a child drawn with small hands (o.hands < 1): arms straight from the shoulders
  // to the table, so the upper arm never runs past a small hand like an extra finger
  atTableChild: mk(N, P(0, -140), [P(-20, -204), P(-40, -186)], [P(20, -204), P(40, -186)]),
  // seated on the edge of a bed or a bench (seat 110 over the floor), seen from the front: knees a
  // little apart, shins straight down to the floor, hands resting on the knees
  // kneeling on the floor, seen from the front, the front hand reaching down and out to the side
  // (to something lying on the floor beside him): knees on the floor, the back arm hanging
  // dozing off where he sits on a bed's edge: the head dropped to one side, both hands in the lap
  // (holding the open book he was reading)
  sitDoze: mk(P(0, -222), P(0, -112), [P(-40, -170), P(-16, -126)], [P(40, -170), P(16, -126)], [P(-30, -98), P(-32, -8)], [P(30, -98), P(32, -8)]),
  // sitting on the floor, seen from the front, the legs stretched out towards us (short, ending in
  // the shoes' soles), the
  // back hand in the lap, the front hand reaching out and a little down to the side
  crossLegReach: mk(P(0, -118), P(0, -12), [P(-40, -70), P(-24, -30)], [P(62, -94), P(120, -94)], [P(-24, -8), P(-46, -4)], [P(24, -8), P(46, -4)]),
  // a grown-up kneeling to a child's height and hugging him with both arms (he stands on her right,
  // -x): one arm round his shoulders, one round his middle, both hands at his far side
  kneelHug: mk(P(0, -176), P(0, -70), [P(-50, -128), P(-118, -112)], [P(-44, -92), P(-116, -78)], [P(-30, -32), P(-36, -6)], [P(30, -32), P(36, -6)]),
  // a grown-up kneeling just behind a child standing 50 to her right (-x), her cheek by his: the far
  // arm behind his back and out round his far side, the near one round his front, both hands on his
  // tummy; legs hidden behind him (draw her clipped round him, see Love Multiplies' hug)
  kneelBehind: mk(P(0, -150), P(0, -54), [P(-100, -128), P(-64, -98)], [P(8, -106), P(-36, -96)]),
  // sitting on the floor, legs out towards us (as crossLegReach), the hands resting by the knees
  sitFloor: mk(P(0, -118), P(0, -12), [P(-40, -70), P(-36, -30)], [P(40, -70), P(36, -30)], [P(-24, -8), P(-46, -4)], [P(24, -8), P(46, -4)]),
  // a grown-up sitting on the floor with a child on her lap (between her legs): her legs out to both
  // sides of him, ending in their soles; draw her with noArms and her arms round him by hand
  sitFloorBehind: mk(P(0, -140), P(0, -24), [P(-60, -100), P(-30, -60)], [P(60, -100), P(30, -60)], [P(-56, -16), P(-92, -6)], [P(56, -16), P(92, -6)]),
  // a grown-up kneeling with both arms open wide and up, ready to catch a child in a hug
  kneelOpen: mk(P(0, -176), P(0, -70), [P(-52, -190), P(-90, -212)], [P(52, -190), P(90, -212)], [P(-30, -32), P(-36, -6)], [P(30, -32), P(36, -6)]),
  kneelReach: mk(P(0, -172), P(0, -66), [P(-40, -128), P(-44, -86)], [P(60, -150), P(100, -130)], [P(-30, -30), P(-36, -6)], [P(30, -30), P(36, -6)]),
  sitEdge: mk(P(0, -222), P(0, -112), [P(-44, -170), P(-34, -118)], [P(44, -170), P(34, -118)], [P(-30, -98), P(-32, -8)], [P(30, -98), P(32, -8)]),
  atDesk: mk(N, P(0, -140), [P(-52, -176), P(-30, -150)], [P(52, -176), P(30, -150)]),
  walk: mk(P(6, -235), H, [P(-14, -180), P(-30, -134)], [P(24, -182), P(36, -138)], [P(-14, -64), P(-34, -8)], [P(18, -64), P(32, -6)], true),
  carry: mk(P(4, -235), H, [P(30, -190), P(70, -176)], [P(36, -186), P(76, -170)], [P(-14, -64), P(-30, -8)], [P(18, -64), P(30, -6)], true),
  run: mk(P(22, -232), P(0, -128), [P(-22, -196), P(-52, -176)], [P(50, -200), P(68, -230)], [P(-40, -80), P(-88, -66)], [P(52, -92), P(44, -6)], true),
  // defeated: sitting on the floor against a wall, legs stretched out, arms limp, head hanging
  slump: mk(P(6, -124), P(0, -14), [P(14, -68), P(34, -24)], [P(22, -70), P(44, -26)], [P(70, -34), P(132, -8)], [P(80, -42), P(146, -8)], true, P(16, 16)),
} satisfies Record<string, Pose>;

export type StickMood = 'laugh' | 'smile' | 'grin' | 'sad' | 'crushed' | 'neutral' | 'determined' | 'worried' | 'closed';

/* face parts, authored for head radius 46 centred at 0,0 */
const faceFront = (m: StickMood): {eyes: string; lines: string} => {
  const eyesOpen = `${ellipse(-15, -4, 5.5, 9)} ${ellipse(15, -4, 5.5, 9)}`;
  const closed = 'M-22 -2 Q-15 5 -8 -2 M8 -2 Q15 5 22 -2';
  switch (m) {
    case 'smile': return {eyes: eyesOpen, lines: 'M-24 -24 Q-15 -31 -6 -25 M6 -25 Q15 -31 24 -24 M-22 14 Q0 32 22 14'};
    case 'laugh': return {eyes: '', lines: 'M-26 -4 Q-16 -18 -6 -4 M6 -4 Q16 -18 26 -4 M-23 10 Q0 46 23 10 Z'};
    case 'grin': return {eyes: eyesOpen, lines: 'M-24 -25 Q-15 -33 -6 -26 M6 -26 Q15 -33 24 -25 M-24 12 Q0 40 24 12 Z'};
    case 'sad': return {eyes: eyesOpen, lines: 'M-26 -20 L-7 -28 M7 -28 L26 -20 M-16 24 Q0 12 16 24'};
    case 'crushed': return {eyes: closed, lines: 'M-26 -18 L-7 -26 M7 -26 L26 -18 M-14 26 Q0 16 14 26'};
    case 'worried': return {eyes: eyesOpen, lines: 'M-25 -22 Q-16 -30 -7 -28 M7 -28 Q16 -30 25 -22 M-12 22 Q-4 18 0 22 Q4 26 12 22'};
    case 'determined': return {eyes: eyesOpen, lines: 'M-26 -28 L-7 -20 M7 -20 L26 -28 M-12 20 L12 18'};
    case 'closed': return {eyes: closed, lines: 'M-12 20 Q0 26 12 20'};
    default: return {eyes: eyesOpen, lines: 'M-24 -24 Q-15 -30 -6 -25 M6 -25 Q15 -30 24 -24 M-10 20 L10 20'};
  }
};
const faceSide = (m: StickMood): {eyes: string; lines: string} => {
  const eye = ellipse(20, -4, 5.5, 9);
  switch (m) {
    case 'laugh': case 'smile': case 'grin': return {eyes: eye, lines: 'M10 -24 Q20 -31 30 -24 M8 16 Q24 30 40 12'};
    case 'sad': case 'crushed': return {eyes: m === 'crushed' ? '' : eye, lines: `${m === 'crushed' ? 'M12 -2 Q20 5 28 -2 ' : ''}M10 -22 L30 -28 M16 24 Q26 16 38 22`};
    case 'determined': return {eyes: eye, lines: 'M10 -28 L30 -20 M16 20 L36 18'};
    case 'closed': return {eyes: '', lines: 'M12 -2 Q20 5 28 -2 M18 20 Q26 24 34 18'};
    default: return {eyes: eye, lines: 'M10 -24 Q20 -30 30 -24 M18 20 L34 19'};
  }
};
const HAIR = 'M-8 -45 C-14 -60 -6 -68 2 -72 M2 -46 C4 -64 16 -68 24 -66 M-18 -42 C-28 -54 -26 -62 -20 -68';
const HAIR_LONG = 'M-44 -12 C-54 -66 54 -66 44 -12 C46 22 54 44 62 62 M-44 -12 C-46 22 -54 44 -62 62 M-40 -24 C-22 -42 22 -42 40 -24';
const PIGTAILS = 'M-30 -36 C-20 -48 20 -48 30 -36';
/** slicked, side-parted hair: a cap over the crown with the fringe swept across, and the parting */
const HAIR_SIDE = 'M-46 -6 C-52 -50 -16 -66 14 -60 C38 -56 50 -38 46 -8 C40 -28 30 -36 14 -38 C-6 -40 -28 -34 -46 -6 Z';
const HAIR_SIDE_PART = 'M-16 -58 C-20 -50 -22 -44 -24 -36';
/** round glasses over the eyes */
const GLASSES = 'M-28 -4 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M2 -4 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M-2 -6 Q0 -9 2 -6 M-28 -8 L-44 -12 M28 -8 L44 -12';

const mitten = (hand: Pt, from: Pt, s: number) => {
  const a = (Math.atan2(hand.y - from.y, hand.x - from.x) * 180) / Math.PI;
  return place(`${ellipse(6, 0, 12, 9)} M2 -8 L-4 -14`, {x: hand.x, y: hand.y, rot: a, s: Math.min(1, s * 1.15)});
};
const SHOE = 'M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z';

export const stick = (o: {
  x: number; y: number; s?: number; pose?: keyof typeof STICK_POSES; flip?: boolean;
  color?: string; mood?: StickMood; hair?: 'tufts' | 'long' | 'pigtails' | 'side' | 'none';
  tie?: boolean; tieColor?: string; glasses?: boolean;
  /** line weight factor; by default lines grow with `s` (bigger figure, bolder pen). Pass 1 to
   *  draw with the same pen whatever the size, so figures of different sizes match. */
  ink?: number;
  /** leave the arms out (a caller draws its own, e.g. babyInArms: behind and in front of the baby) */
  noArms?: boolean;
  /** the colour of the side-parted hair's parting line (default the paper's; 'none' leaves it out) */
  partColor?: string;
  /** pigtail buns filled with paper, so a coloured background (e.g. a sticky note) does not show
   *  through them; off by default so existing films and brand art are unchanged */
  solidBuns?: boolean; badge?: boolean; skirt?: boolean; skirtFill?: string; child?: boolean; speed?: number;
  /** a knee-length white medical coat (doctor, dentist), with a red stethoscope */
  coat?: boolean;
  /** a buttoned cardigan in this colour, under the arms */
  cardigan?: string;
  /** a tracksuit in this colour: a zipped top, sleeves round the arms, trousers round the legs */
  tracksuit?: string;
  /** a T-shirt in this colour (front view): a round collar, short sleeves over the upper arms, sized
   *  to the body (a child's is a child's); `tshirtStripes` adds horizontal stripes in that colour */
  tshirt?: string;
  tshirtStripes?: string;
  /** only the head (face + hair), e.g. for the channel avatar */
  headOnly?: boolean;
  /** size of the hands (mittens) against the figure's own scale; 1 = as always. A child drawn
   *  bigger (s 1.3) beside grown-ups needs smaller ones, so they match a grown-up's hands. */
  hands?: number;
}): DrawItem[] => {
  const pose: Pose = STICK_POSES[o.pose ?? 'stand'];
  const child = !!o.child;
  // children: shorter body and limbs, head almost as big
  const k = child ? 0.58 : 1;
  const s = o.s ?? 1;
  const c = o.color ?? INK;
  const W = 6.5 * (o.ink ?? Math.max(0.75, s));
  const base = {x: o.x, y: o.y, s, flip: o.flip};
  const at = (d: string) => place(d, base);
  const sc = (p: Pt) => P(p.x * k, p.y * k);
  const r = child ? 34 : 46;
  const neck = sc(pose.neck);
  const hip = sc(pose.hip);
  const head = P(neck.x + (pose.headOffset?.x ?? 0) * k, neck.y - r + (pose.headOffset?.y ?? 0) * k);
  // hair and face lines grow with the figure when it is drawn bigger than normal (avatar),
  // so they keep the same weight relative to the head outline; normal/smaller sizes are unchanged
  const up = o.ink ?? Math.max(1, s);
  const hd = (d: string, extra: Partial<DrawItem> = {}): DrawItem => ({
    d: at(place(d, {x: head.x, y: head.y, s: r / 46, flip: false})), color: c, speed: o.speed ?? 45, ...extra,
    w: (extra.w ?? 4.5) * up,
  });
  const line = (pts: Pt[], extra: Partial<DrawItem> = {}): DrawItem => ({
    d: at(pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ')), color: c, w: W, speed: o.speed, ...extra,
  });
  // a sleeve or trouser leg: a thick outlined band along the limb, `t` of the way to its end
  const tube = (l: Pt[], t: number): DrawItem[] => {
    const end = P(l[1].x + (l[2].x - l[1].x) * t, l[1].y + (l[2].y - l[1].y) * t);
    const d = at(`M${l[0].x} ${l[0].y} L${l[1].x} ${l[1].y} L${end.x} ${end.y}`);
    return [{d, color: c, w: W + 11, speed: o.speed}, {d, color: o.tracksuit, w: W + 2, speed: o.speed}];
  };
  const out: DrawItem[] = [];

  // head and face
  if (o.hair === 'long') out.push(hd(HAIR_LONG, {w: 5}));
  out.push({d: at(circ(head.x, head.y, r)), color: c, w: W, fill: PAPER, speed: o.speed});
  const face = pose.side ? faceSide(o.mood ?? 'neutral') : faceFront(o.mood ?? 'neutral');
  if (face.eyes) out.push(hd(face.eyes, {fill: c, w: 3}));
  out.push(hd(face.lines, {w: 5, fill: o.mood === 'grin' && !pose.side ? PAPER : undefined}));
  if ((o.hair ?? 'tufts') === 'tufts') out.push(hd(HAIR, {w: 5}));
  if (o.hair === 'side') { out.push(hd(HAIR_SIDE, {w: 5, fill: c})); if (o.partColor !== 'none') out.push(hd(HAIR_SIDE_PART, {w: 3, color: o.partColor ?? PAPER})); }
  if (o.glasses && !pose.side) out.push(hd(GLASSES, {w: 4}));
  if (o.hair === 'pigtails') {
    out.push(hd(PIGTAILS, {w: 5}), hd(`${circ(-56, -10, 12)} ${circ(56, -10, 12)}`, {w: 5, fill: o.solidBuns ? PAPER : undefined}));
    out.push(hd('M-46 -22 L-38 -14 L-46 -6 Z M46 -22 L38 -14 L46 -6 Z', {color: RED, fill: RED, w: 3}));
  }

  if ((o.pose ?? 'stand') === 'slump') out.push({d: at(`M${hip.x - 26} ${hip.y + 12} Q${hip.x} ${hip.y - 8} ${hip.x + 30} ${hip.y + 12}`), color: c, w: W, speed: o.speed});
  if (o.headOnly) return out;

  // body
  const bodyTop = P(neck.x, neck.y + 2);
  out.push({d: at(`M${bodyTop.x} ${bodyTop.y} Q${(bodyTop.x + hip.x) / 2 + 3} ${(bodyTop.y + hip.y) / 2} ${hip.x} ${hip.y}`), color: c, w: W, speed: o.speed});
  if (o.tie && !pose.side) {
    out.push({d: at(`M${neck.x - 7} ${neck.y + 4} L${neck.x + 7} ${neck.y + 4} L${neck.x + 4} ${neck.y + 13} L${neck.x - 4} ${neck.y + 13} Z M${neck.x - 4} ${neck.y + 13} L${neck.x - 10} ${neck.y + 62} L${neck.x} ${neck.y + 74} L${neck.x + 10} ${neck.y + 62} L${neck.x + 4} ${neck.y + 13}`), color: o.tieColor ?? RED, w: 4.5, fill: PAPER});
  }
  if (o.badge && !pose.side) out.push({d: at(rr(neck.x + 14, neck.y + 40, 18, 22, 3)), color: RED, w: 4});
  if (o.coat && !pose.side) {
    const nx = neck.x;
    const ny = neck.y + 6;
    const hy = hip.y + 70 * k; // hem, around the knees
    out.push(
      {d: at(`M${nx - 24} ${ny} L${nx - 44} ${ny + 30} L${nx - 52} ${hy} L${nx + 52} ${hy} L${nx + 44} ${ny + 30} L${nx + 24} ${ny} Z`), color: c, w: 5, fill: PAPER},
      {d: at(`M${nx - 24} ${ny} L${nx} ${ny + 56} L${nx + 24} ${ny} M${nx} ${ny + 56} L${nx} ${hy}`), color: c, w: 4},
      {d: at(`${rr(nx - 40, ny + 40, 22, 20, 3)} M${nx - 33} ${ny + 40} L${nx - 33} ${ny + 30}`), color: c, w: 3.5},
      {d: at(`M${nx - 20} ${ny + 4} Q${nx - 26} ${ny + 60} ${nx - 6} ${ny + 70} M${nx + 20} ${ny + 4} Q${nx + 26} ${ny + 60} ${nx + 14} ${ny + 76}`), color: RED, w: 3.5},
      {d: at(circ(nx + 14, ny + 82, 7)), color: RED, w: 3.5, fill: PAPER},
    );
  }
  // a buttoned cardigan (its colour), shoulders to just below the hips, open at the neck: under the
  // arms, so hands on hips or crossed arms stay in front of it (Grandpa, people.ts)
  const cardAt = out.length; // where the cardigan goes: a side view's far arm is drawn behind it
  if (o.cardigan) {
    const nx = neck.x, ny = neck.y + 12, hx = hip.x, hy = hip.y + 12;
    if (pose.side) out.push({d: at(`M${nx - 20} ${ny} L${nx + 20} ${ny} L${hx + 26} ${hy} L${hx - 26} ${hy} Z`), color: c, w: 5, fill: o.cardigan});
    else out.push(
      {d: at(`M${nx - 30} ${ny} L${nx - 8} ${ny} L${nx} ${ny + 26} L${nx + 8} ${ny} L${nx + 30} ${ny} L${hx + 36} ${hy} L${hx - 36} ${hy} Z`), color: c, w: 5, fill: o.cardigan},
      {d: at(`M${nx} ${ny + 26} L${hx} ${hy}`), color: c, w: 3.5},
      {d: at([0.35, 0.58, 0.81].map((t) => `M${(nx + (hx - nx) * t - 9).toFixed(1)} ${(ny + (hy - ny) * t).toFixed(1)} a4 4 0 1 0 0.1 0`).join(' ')), color: c, w: 3, fill: '#5a4630'},
    );
  }
  // the tracksuit top: shoulders to just below the hips, a zip down the middle, a ribbed hem; seen
  // from the front the sleeves and trouser legs go in under it (spliced in at suitAt)
  const suitAt = out.length;
  if (o.tracksuit) {
    const nx = neck.x, ny = neck.y + 8, hx = hip.x, hy = hip.y + 14, w0 = pose.side ? 20 : 30, w1 = pose.side ? 22 : 32;
    out.push(
      {d: at(`M${nx - w0} ${ny + 10} L${nx} ${ny + 2} L${nx + w0} ${ny + 10} L${hx + w1} ${hy} L${hx - w1} ${hy} Z`), color: c, w: 5, fill: o.tracksuit},
      {d: at(`${pose.side ? '' : `M${nx} ${ny + 2} L${hx} ${hy} `}M${hx - w1 + 2} ${hy - 8} L${hx + w1 - 2} ${hy - 8}`), color: c, w: 3},
    );
  }
  if (o.skirt) out.push({d: at(`M${neck.x - 12} ${neck.y + 52 * k} L${hip.x - 42 * k} ${hip.y + 26 * k} L${hip.x + 42 * k} ${hip.y + 26 * k} L${neck.x + 12} ${neck.y + 52 * k} Z`), color: c, w: 5, fill: o.skirtFill ?? PAPER});

  // arms + mitten hands
  const sleeves: {sg: number; S: Pt; u: Pt; n: Pt; hw: number}[] = [];
  for (const arm of o.noArms ? [] : [pose.armB, pose.armF]) {
    const a = arm.map(sc);
    // in a coat the arms come out of the coat's shoulders (its outer corners), not from the neck
    if (o.coat && !pose.side) {
      const sg = a[1].x < neck.x ? -1 : 1;
      // exactly at the coat's shoulder corner (the coat outline turns down there: ny + 30, x 44)
      a[0] = P(neck.x + sg * 44, neck.y + 36);
      // arms hanging at the sides swing out so they clear the coat's edge all the way down
      if (Math.abs(a[2].x - neck.x) < 60) {
        a[1] = P(neck.x + sg * 66, a[1].y);
        a[2] = P(neck.x + sg * 76, a[2].y);
      }
    }
    // seen from the side in a cardigan, the arms come out of its shoulder, below the collar (not the neck)
    // (its top is at ny + 12, so the arm starts well inside it, under the shoulder line)
    if (o.cardigan && !o.coat && pose.side) a[0] = P(neck.x, neck.y + 34 * k);
    // in a cardigan the same: out of its shoulder corners (x 30, ny + 12), clear of its sides (36 at the hips)
    if (o.cardigan && !o.coat && !pose.side) {
      const sg = a[1].x < neck.x ? -1 : 1;
      a[0] = P(neck.x + sg * 30, neck.y + 14);
      if (Math.abs(a[1].x - neck.x) < 44) a[1] = P(neck.x + sg * 46, a[1].y);
      // (not when cradling a baby: that hand stays hidden under the baby, the hand over it is drawn by babyInArms)
      if (Math.abs(a[2].x - neck.x) < 52 && o.pose !== 'cradle') {
        const raised = a[2].y <= a[1].y; // resting on a table in front, above the elbow
        a[2] = P(neck.x + sg * 54, a[2].y);
        // a raised hand pushed out would leave the elbow's corner poking out under it like a second
        // finger: the arm goes straight from the shoulder to the hand instead
        if (raised) a[1] = P((a[0].x + a[2].x) / 2, (a[0].y + a[2].y) / 2);
      }
    }
    if (o.tracksuit && !pose.side) {
      const sg = a[1].x < neck.x ? -1 : 1;
      a[0] = P(neck.x + sg * 26, neck.y + 24);
      if (Math.abs(a[1].x - neck.x) < 46) a[1] = P(neck.x + sg * 48, a[1].y);
      if (Math.abs(a[2].x - neck.x) < 54) a[2] = P(neck.x + sg * 56, a[2].y);
    }
    if (o.tracksuit && pose.side) a[0] = P(neck.x, neck.y + 26);
    // in a T-shirt the arms leave its shoulder corners and hang clear of its sides
    if (o.tshirt && !pose.side) {
      const sg = a[1].x < neck.x ? -1 : 1, sw = 40 * k;
      a[0] = P(neck.x + sg * sw, neck.y + 10 * k);
      if (Math.abs(a[1].x - neck.x) < sw + 18 * k) a[1] = P(neck.x + sg * (sw + 18 * k), a[1].y);
      if (Math.abs(a[2].x - neck.x) < sw + 22 * k && o.pose !== 'cradle') a[2] = P(neck.x + sg * (sw + 24 * k), a[2].y);
      // arms raised over the head: the hands well out to the sides, clear of the (big) child's head
      const raised = a[2].y < neck.y - r;
      if (raised && Math.abs(a[2].x - neck.x) < r + 40 * k) {
        // a wide "hooray" V: the elbow out to the side at the shoulders, the hand up and well out
        a[1] = P(neck.x + sg * (sw + 40 * k), neck.y - 8 * k);
        a[2] = P(neck.x + sg * (r + 72 * k), neck.y - r * 1.6);
      }
      // the sleeve runs from the shoulder corner along the upper arm; its top edge leaves the corner,
      // the arm itself leaves the sleeve's middle (hidden in it, out of its open end)
      // the sleeve follows the upper arm; with the elbow close to the shoulder (an arm held straight
      // out) it aims at the hand instead, so it lies along the arm and doesn't droop below it
      const S = a[0], near = Math.hypot(a[1].x - S.x, a[1].y - S.y) < 60 * k, T = near ? a[2] : a[1];
      const L = Math.hypot(T.x - S.x, T.y - S.y) || 1;
      // a raised arm: the sleeve still goes out (a little up) from the shoulder, not up past the
      // chin; the arm rises out of its open end (the sleeve, drawn after, hides the arm inside it)
      let u = P((T.x - S.x) / L, (T.y - S.y) / L);
      if (u.y < -0.3) u = P(sg * Math.sqrt(1 - 0.09), -0.3);
      const cands = [P(-u.y, u.x), P(u.y, -u.x)];
      const n = cands.sort((p1, p2) => (p2.x * sg - p2.y * 0.01) - (p1.x * sg - p1.y * 0.01))[0];
      const hw = 15 * k;
      sleeves.push({sg, S, u, n, hw});
      a[0] = P(S.x - n.x * hw, S.y - n.y * hw);
      // a raised arm leaves through the sleeve's open end (not up through the shoulder): it starts
      // just inside the end, bends at an elbow out past it, and rises to the hand
      if (raised) {
        const end = P(a[0].x + u.x * 38 * k, a[0].y + u.y * 38 * k);
        a[0] = end;
        a[1] = P(end.x + sg * 18 * k, end.y - 22 * k);
      }
    }
    const drawn = [line(a), ...(o.tracksuit ? tube(a, 0.8) : []), {d: at(mitten(a[2], a[1], o.hands ?? 1)), color: c, w: 4.5, fill: PAPER, speed: o.speed ?? 45}];
    // seen from the side, the far arm swings behind the cardigan: only the near one crosses it
    // in the tracksuit both sleeves go in under the top from the front; from the side only the far one
    if (o.tracksuit && (!pose.side || arm === pose.armB)) out.splice(suitAt, 0, ...drawn);
    else if (o.cardigan && !o.coat && pose.side && arm === pose.armB) out.splice(cardAt, 0, ...drawn);
    else out.push(...drawn);
  }
  // the T-shirt over the arms' tops, as one outline: collar, shoulder, along the top of the sleeve,
  // across its open end, back under it to the armpit, down the side to the hem, and the same on the
  // other side. Filled first, the stripes (clipped to it) next, the outline last, over the stripes.
  if (o.tshirt && !pose.side) {
    const sw = 40 * k, top = neck.y + 4 * k, hem = hip.y + 14 * k, hw = 34 * k, len = 44 * k;
    const side = (sg: number) => {
      const sl = sleeves.find((x) => x.sg === sg);
      const S = P(neck.x + sg * sw, neck.y + 10 * k);
      if (!sl) return {out: [S], back: [] as Pt[]};
      const {u, n} = sl, h2 = 2 * sl.hw;
      const Et = P(S.x + u.x * len, S.y + u.y * len), Eb = P(Et.x - n.x * h2, Et.y - n.y * h2);
      // the armpit: under the shoulder on the body's side, at least a sleeve's width down
      const A = P(neck.x + sg * (sw - 4 * k), Math.max(S.y + h2 * 0.9, Math.min(Eb.y, S.y + h2 * 1.6)));
      return {out: [S, Et, Eb, A], back: []};
    };
    const L = side(-1).out, Rt = side(1).out;
    const pt = (q: Pt) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    const shirt = `M${pt(P(neck.x - 12 * k, top))} L${[...L].map(pt).join(' L')} L${pt(P(hip.x - hw, hem))} L${pt(P(hip.x + hw, hem))} L${[...Rt].reverse().map(pt).join(' L')} L${pt(P(neck.x + 12 * k, top))} Q${pt(P(neck.x, top + 14 * k))} ${pt(P(neck.x - 12 * k, top))} Z`;
    out.push({d: at(shirt), color: o.tshirt, w: 0.1, fill: o.tshirt, speed: o.speed});
    if (o.tshirtStripes) {
      const ys = [0.34, 0.58, 0.82].map((t) => top + (hem - top) * t);
      out.push({d: at(ys.map((y) => `M${neck.x - sw - 30} ${y.toFixed(1)} L${neck.x + sw + 30} ${y.toFixed(1)}`).join(' ')), color: o.tshirtStripes, w: 7 * k + 2, clip: at(shirt), speed: o.speed});
    }
    out.push({d: at(shirt), color: c, w: 4.5, speed: o.speed});
  }
  // legs + shoes
  for (const [leg, back] of [[pose.legB, true], [pose.legF, false]] as const) {
    if (!leg) continue;
    const l = leg.map(sc);
    if (o.tracksuit && !pose.side) {
      // each leg from its own side of the hips (not both from the middle), its top under the top's hem
      const sg = l[2].x < hip.x ? -1 : 1;
      l[0] = P(hip.x + sg * 15, hip.y);
      if (Math.abs(l[1].x - hip.x) < 17) l[1] = P(hip.x + sg * 17, l[1].y);
      out.splice(suitAt, 0, line(l), ...tube(l, 0.82));
    } else if (o.tracksuit) {
      // seen from the side: the trouser legs go in under the top's hem too
      out.splice(suitAt, 0, line(l), ...tube(l, 0.82));
    } else if (o.pose === 'crossLegReach' || o.pose === 'sitFloor' || o.pose === 'sitFloorBehind') {
      // sitting with the legs out in front, towards us: each short (foreshortened) leg from its own side
      // of the hips, ending in the sole of its shoe, an upright oval facing us
      const sg = l[1].x < hip.x ? -1 : 1;
      l[0] = P(hip.x + sg * 14 * k, hip.y);
      out.push(line(l));
      const fx = l[2].x + sg * 6 * k, fy = l[2].y - 16 * k, rx = 18 * k, ry = 26 * k;
      out.push({d: at(`M${fx - rx} ${fy} A${rx} ${ry} 0 1 0 ${fx + rx} ${fy} A${rx} ${ry} 0 1 0 ${fx - rx} ${fy} Z`), color: c, w: 4.5, fill: PAPER, speed: o.speed ?? 45});
      continue;
    } else out.push(line(l));
    const dir = pose.side ? 1 : back ? -1 : 1;
    // a foot kicked up behind (the run's back leg) points its toe down, as a foot pushing off does
    const rot = pose.side && back && leg[2].y < -30 ? 90 : 0;
    out.push({d: at(place(SHOE, {x: l[2].x, y: l[2].y, flip: dir < 0, rot, s: child ? 0.8 : 1})), color: c, w: 4.5, fill: PAPER, speed: o.speed ?? 45});
  }
  return out;
};

/** Small, quick crowd figure in the same ink style (2 strokes). */
export const tinyStick = (x: number, y: number, s = 0.42, color = INK, speed = 160): DrawItem[] => [
  {d: place(circ(0, -281, 46), {x, y, s}), color, w: 5, fill: PAPER, speed},
  {d: place('M0 -233 L0 -125 M0 -221 L-30 -170 L-40 -126 M0 -221 L30 -170 L40 -126 M0 -125 L-16 -62 L-26 -6 M0 -125 L16 -62 L26 -6', {x, y, s}), color, w: 5, speed},
];

/** A whole row of crowd figures as two strokes (heads, then bodies) so the pencil sweeps it quickly. */
export const crowdRow = (xs: number[], y: number, s = 0.42, color = INK, speed = 420): DrawItem[] => [
  {d: xs.map((x) => place(circ(0, -281, 46), {x, y, s})).join(' '), color, w: 5, fill: PAPER, speed},
  {d: xs.map((x) => place('M0 -233 L0 -125 M0 -221 L-30 -170 L-40 -126 M0 -221 L30 -170 L40 -126 M0 -125 L-16 -62 L-26 -6 M0 -125 L16 -62 L26 -6', {x, y, s})).join(' '), color, w: 5, speed},
];

/** Little motion / emotion marks (the curved strokes around cartoon figures). */
export const marks = (x: number, y: number, s = 1, color = INK): DrawItem => ({
  d: place('M0 0 Q-8 -10 -2 -20 M14 -4 Q10 -16 16 -26 M-14 6 Q-24 0 -26 -10', {x, y, s}), color, w: 4, speed: 50,
});

export {RED, PAPER};

/** Just the head of a standing figure, centred at (cx, cy) with head radius R — same drawing as the videos. */
export const stickHead = (cx: number, cy: number, R: number, o: {color?: string; mood?: StickMood; hair?: 'tufts' | 'long' | 'pigtails'; child?: boolean}): DrawItem[] => {
  const r = o.child ? 34 : 46;
  const k = o.child ? 0.58 : 1;
  const s = R / r;
  const localY = STICK_POSES.stand.neck.y * k - r; // head centre relative to the feet
  return stick({x: cx, y: cy - localY * s, s, color: o.color, mood: o.mood, hair: o.hair, child: o.child, headOnly: true});
};

/**
 * A person seated at a desk, seen from the front: chair back, the chair's stem, base and wheels and
 * the person's legs and shoes under the desk, the person, the desk, the laptop seen from behind.
 * The same construction as the brand banner (src/brand/Brand.tsx), here for any scale `s` (the
 * banner uses s = 0.5); x = the person, ground = the floor line.
 */
export const seatedAtDesk = (o: {x: number; ground: number; s?: number; person?: Partial<Parameters<typeof stick>[0]>}): DrawItem[] => {
  const s = o.s ?? 1;
  const f = s / 0.62; // leg/chair offsets were designed at scale 0.62
  const px = o.x;
  const G = o.ground;
  const top = G - DESK_TOP * s;
  const personY = top + 98 * s;
  const slabBottom = top + 22 * s;
  const shoe = 'M-6 -7 C-6 -16 22 -16 32 -5 C34 2 28 6 -6 6 Z';
  // long hair falls to the shoulders: a narrower chair back sits between the strands
  const back = o.person?.hair === 'long'
    ? [{d: place(rr(-44, -150, 88, 118, 18), {x: px, y: personY - 92 * s, s}), w: 6.5 * Math.max(0.75, s)},
      {d: place(rr(-32, -138, 64, 92, 12), {x: px, y: personY - 92 * s, s}), w: 4.5 * Math.max(0.75, s)}]
    : chairBackrest({x: px, y: personY - 92 * s, s});
  return [
    ...back,
    {d: `M${px} ${slabBottom + 26 * f} L${px} ${G - 20 * f} M${px - 62 * f} ${G - 20 * f} L${px + 62 * f} ${G - 20 * f}`, w: 5},
    {d: `${circ(px - 62 * f, G - 10 * f, 8 * f)} ${circ(px + 62 * f, G - 10 * f, 8 * f)}`, w: 4, fill: PAPER},
    {d: `M${px - 12 * f} ${slabBottom + 2} L${px - 24 * f} ${slabBottom + 30 * f} L${px - 32 * f} ${G - 9 * f} M${px + 12 * f} ${slabBottom + 2} L${px + 24 * f} ${slabBottom + 30 * f} L${px + 32 * f} ${G - 9 * f}`, w: 6},
    {d: `${place(shoe, {x: px - 30 * f, y: G - 6 * f, s: 0.62 * f, flip: true})} ${place(shoe, {x: px + 30 * f, y: G - 6 * f, s: 0.62 * f})}`, fill: PAPER, w: 4},
    ...stick({x: px, y: personY, s, pose: 'atDesk', ...o.person}),
    ...desk({x: px + 100 * s, y: G, s}),
    ...laptopBack({x: px, y: top, s: 0.72 * s}),
  ];
};

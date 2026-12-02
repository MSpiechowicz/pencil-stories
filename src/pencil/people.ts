// The stories' recurring people (pure, no React), shared by every story and the sandbox's characters.
// Built on stick.ts; each keeps the look it was first drawn with, so the films that use them are
// unchanged: Grandma and the teacher ("Twelve Notes"), Grandpa ("Never Too Late").
import type {DrawItem} from './draw';
import {INK} from './art';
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

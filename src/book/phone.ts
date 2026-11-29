// A phone on the desk that lights up on a story beat (pure, no React), ported from the approved
// mockup (scripts/mockups/template.html, section 5c, buildPhone). The phone is the desk's own
// ('phone', 'phone-teen' in props.ts): asleep its screen is black glass with a soft sheen from the
// side that faces the light. On a beat (ambient.ts) it buzzes, its screen wakes with a message
// sliding in over an older one, stays lit, dims as a phone does before it sleeps, and goes dark.
// - The phone's own coordinates (props.ts phone): 250 x 500, the screen x 12..238, y 12..488.
// - The lit screen is a light, not lit by one: ambient.ts draws it over the mood light, with a soft
//   pool of its colour on the desk round it; the body and the sleeping glass stay under the light.
// - A buzz moves the phone a little along its length, never turning it: one way on one frame, the
//   other on the next (at 30 frames a second, a blur of motion with no in-between pose).
import {shadowAt} from './desk';

/** the screen's outline in the phone's drawing */
export const SCREEN = 'M42 12 H208 Q238 12 238 42 V458 Q238 488 208 488 H42 Q12 488 12 458 V42 Q12 12 42 12Z';
/** the point of the phone's drawing that goes where it is placed (props.ts item c) */
export const PHONE_C: [number, number] = [125, 250];
/** each phone's lock screen gradient (props.ts PROP_DEFS) and the colour of its light */
export const PHONE_TINT: Record<string, {grad: string; glow: string}> = {phone: {grad: 'pr-screen', glow: '#9fc0ff'}, 'phone-teen': {grad: 'pr-screenT', glow: '#f6b9dc'}};
export const PHONE_IDS = Object.keys(PHONE_TINT);

export type PhoneMessage = 'message' | 'missed call' | 'reminder';
const ICONS: Record<PhoneMessage, [string, string]> = {
  message: ['#34c759', '<path transform="translate(0 -4.5)" d="M-9 -6 h18 a4 4 0 0 1 4 4 v8 a4 4 0 0 1 -4 4 h-9 l-6 5 v-5 h-3 a4 4 0 0 1 -4 -4 v-8 a4 4 0 0 1 4 -4Z" fill="#fff"/>'],
  // a phone handset (the usual call glyph)
  'missed call': ['#d2463c', '<path transform="translate(-10.2 -10.2) scale(.85)" fill="#fff" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>'],
  reminder: ['#ff9f0a', '<path d="M0 -10 a7 7 0 0 1 7 7 v5 l3 3 h-20 l3 -3 v-5 a7 7 0 0 1 7 -7Z M-3 7 a3 3 0 0 0 6 0Z" fill="#fff"/>'],
};

const f2 = (v: number) => v.toFixed(2);
const f4 = (v: number) => v.toFixed(4);

/** the glass's sheen, a soft fade across the screen from the side facing the light; (ux, uy): the
 *  direction the light comes from, in the phone's own coordinates. The gradient's id carries its
 *  direction, so two phones lit the same way share one, and differently lit ones never clash. */
export const sheen = (ux: number, uy: number): string => {
  const n = Math.hypot(ux, uy) || 1, x = ux / n, y = uy / n;
  const id = `ph-sheen-${Math.round(x * 100)}_${Math.round(y * 100)}`;
  return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f2(125 + x * 300)}" y1="${f2(250 + y * 300)}" x2="${f2(125 - x * 300)}" y2="${f2(250 - y * 300)}">` +
    '<stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".22" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#fff" stop-opacity=".015"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    `<path d="${SCREEN}" fill="url(#${id})"/>`;
};

/** the sleeping screen: black glass, its sheen, the camera's cut-out */
export const sleepingScreen = (ux: number, uy: number) =>
  `<path d="${SCREEN}" fill="#06080b"/>${sheen(ux, uy)}<rect x="96" y="24" width="58" height="16" rx="8" fill="#05070a"/>`;

/** the lock screen, lit (the caller sets how bright): the story's time, the new message sliding in
 *  (`slide` 0..1) above an older one (an email), the home bar, the sheen and the cut-out */
export const litScreen = (id: string, message: PhoneMessage, clock: string | null, slide: number, ux: number, uy: number) => {
  const [ic, glyph] = ICONS[message];
  return `<path d="${SCREEN}" fill="url(#${PHONE_TINT[id].grad})" stroke="url(#${PHONE_TINT[id].grad})" stroke-width="2.4"/>` +
    (clock ? `<text x="125" y="130" font-family="Arial, Helvetica, sans-serif" font-size="58" font-weight="300" fill="#fff" text-anchor="middle">${clock}</text><rect x="86" y="146" width="78" height="7" rx="3.5" fill="#fff" opacity=".55"/>` : '') +
    `<g transform="translate(0 ${f4(-46 * (1 - slide))})" opacity="${f4(slide)}"><rect x="28" y="170" width="194" height="70" rx="16" fill="#fff" opacity=".24"/><g transform="translate(59 205)"><rect x="-17" y="-17" width="34" height="34" rx="9" fill="${ic}"/>${glyph}</g>
      <rect x="88" y="190" width="96" height="9" rx="4.5" fill="#fff" opacity=".9"/><rect x="88" y="208" width="120" height="8" rx="4" fill="#fff" opacity=".55"/></g>` +
    `<rect x="28" y="252" width="194" height="70" rx="16" fill="#fff" opacity=".14"/><rect x="42" y="268" width="34" height="34" rx="9" fill="#4a8fd8"/>` +
    `<g transform="translate(59 285)"><rect x="-10" y="-7" width="20" height="14" rx="2.4" fill="#fff"/><path d="M-9 -5.5 L0 1.5 L9 -5.5" fill="none" stroke="#4a8fd8" stroke-width="1.8" stroke-linejoin="round"/></g>` +
    `<rect x="88" y="272" width="80" height="9" rx="4.5" fill="#fff" opacity=".7"/><rect x="88" y="290" width="110" height="8" rx="4" fill="#fff" opacity=".4"/>` +
    `<rect x="86" y="468" width="78" height="6" rx="3" fill="#fff" opacity=".55"/>${sheen(ux, uy)}<rect x="96" y="24" width="58" height="16" rx="8" fill="#05070a"/>`;
};

/** where the light comes from, in a turned object's own coordinates: the shadows fall along
 *  shadowAt(26, 40, turn) on the desk, the light comes the other way */
export const lightIn = (rot: number, turn: number): [number, number] => {
  const [sx, sy] = shadowAt(26, 40, turn), a = (-rot * Math.PI) / 180;
  return [-(sx * Math.cos(a) - sy * Math.sin(a)), -(sx * Math.sin(a) + sy * Math.cos(a))];
};

/* ---------------- a beat ---------------- */

export type PhoneBeat = {f: number; message: PhoneMessage; buzz: boolean; glow: number; lit: number; clock: boolean};
/** frames: the two buzzes' length and gap, the screen waking, dimming and going dark */
const B = {pulse: 9, gap: 13.5, wake: 13.5, slideIn: 13.5, dim: 12, dark: 15, dimmed: 48};
/** how long a beat lasts, from its frame until the screen is dark */
export const beatFrames = (b: PhoneBeat) => 1.5 + B.wake + b.lit + B.dim + B.dimmed + B.dark;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => { const c = clamp(t, 0, 1); return c < 0.5 ? 2 * c * c : 1 - (-2 * c + 2) ** 2 / 2; };
const pulse = (f: number, a: number) => { const k = (f - a) / B.pulse; return k > 0 && k < 1 ? Math.sin(Math.PI * k) ** 2 : 0; };

/** a beat at frame `frame`: how far the phone is moved along its length, how bright the screen
 *  is (0..1) and how far the message has slid in (0..1) */
export const beatAt = (b: PhoneBeat, frame: number) => {
  const env = b.buzz ? pulse(frame, b.f) + pulse(frame, b.f + B.gap) : 0;
  const shake = 1.4 * env * (Math.round(frame) % 2 === 0 ? 1 : -1);
  const w0 = b.f + 1.5, dim = w0 + b.lit;
  const level = ease((frame - w0) / B.wake) * (1 - 0.55 * ease((frame - dim) / B.dim)) * (1 - ease((frame - dim - B.dimmed) / B.dark));
  return {shake, level, slide: ease((frame - w0 - 6) / B.slideIn)};
};

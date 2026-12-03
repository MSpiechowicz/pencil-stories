// What belongs to an object on the desk: the settings that only show with it (wax round the tea
// light, steam from the mug, shavings from the pencil...). One table, used by the object's settings
// in the panel, its right-click menu and nowhere else, so they always say the same thing.
import type {P} from './model';
import {PROP_LIBRARY, isLooseSheet} from '../book/props';

export type Link = {label: string; get: (p: P) => boolean; set: (d: P, on: boolean) => void; hint?: string};
export const LINKS: Record<string, Link[]> = {
  candle: [
    {label: 'Burning (lights the desk)', get: (p) => p.ambient.teaLight.on, set: (d, v) => { d.ambient.teaLight.on = v; }},
    {label: 'Spilt wax round it', get: (p) => p.desk.waxSpill, set: (d, v) => { d.desk.waxSpill = v; }},
    {label: 'A moth round the flame', get: (p) => p.ambient.moth.on, set: (d, v) => { d.ambient.moth.on = v; if (v) d.ambient.teaLight.on = true; }, hint: 'needs it burning'},
  ],
  mug: [
    {label: 'Steam rising', get: (p) => p.ambient.steam.on, set: (d, v) => { d.ambient.steam.on = v; }},
    {label: 'Coffee spilt beside it', get: (p) => p.desk.coffeeSpill, set: (d, v) => { d.desk.coffeeSpill = v; }},
    {label: 'Coffee going down', get: (p) => p.ambient.coffee.on, set: (d, v) => { d.ambient.coffee.on = v; }, hint: "with the story's time; its steam follows its heat"},
  ],
  pencil: [
    {label: 'Shavings from its tip', get: (p) => p.ambient.shavings.on, set: (d, v) => { d.ambient.shavings.on = v; }},
  ],
  watch: [
    {label: 'Black dial (off: cream)', get: (p) => p.desk.watchDial === 'black', set: (d, v) => { d.desk.watchDial = v ? 'black' : 'cream'; }},
    {label: 'Second hand ticking (off: none)', get: (p) => p.ambient.watch.seconds !== 'off', set: (d, v) => { d.ambient.watch.seconds = v ? 'tick' : 'off'; }},
  ],
  'pocket-watch': [
    {label: 'Black dial (off: cream)', get: (p) => p.desk.watchDial === 'black', set: (d, v) => { d.desk.watchDial = v ? 'black' : 'cream'; }},
    {label: 'Seconds hand ticking (off: none)', get: (p) => p.ambient.watch.seconds !== 'off', set: (d, v) => { d.ambient.watch.seconds = v ? 'tick' : 'off'; }},
  ],
  'fairy-lights': [
    {label: 'Lit (off: dark bulbs)', get: (p) => p.desk.lightsOn, set: (d, v) => { d.desk.lightsOn = v; }},
    {label: 'Twinkling (off: steady)', get: (p) => p.desk.lightsTwinkle, set: (d, v) => { d.desk.lightsTwinkle = v; }},
  ],
  'pine-sprig': [
    {label: 'A pine cone on it', get: (p) => p.desk.sprigCone, set: (d, v) => { d.desk.sprigCone = v; }},
  ],
  glasses: [
    {label: 'Folded (off: open)', get: (p) => p.desk.glassesPose === 'folded', set: (d, v) => { d.desk.glassesPose = v ? 'folded' : 'open'; }},
  ],
  envelope: [
    {label: 'Torn open (off: sealed)', get: (p) => p.desk.envelopeSeal === 'torn', set: (d, v) => { d.desk.envelopeSeal = v ? 'torn' : 'sealed'; }},
    {label: 'Airmail stamp (off: domestic)', get: (p) => p.desk.envelopeStamp === 'airmail', set: (d, v) => { d.desk.envelopeStamp = v ? 'airmail' : 'domestic'; }},
  ],
  postcard: [
    {label: 'Written side (off: the picture)', get: (p) => p.desk.postcardSide === 'written', set: (d, v) => { d.desk.postcardSide = v ? 'written' : 'picture'; }},
  ],
  money: [
    {label: 'A banknote with the coins', get: (p) => p.desk.moneyNote !== 'none', set: (d, v) => { d.desk.moneyNote = v ? '20' : 'none'; }},
    {label: 'Invented currency (off: euro)', get: (p) => p.desk.moneyCurrency === 'invented', set: (d, v) => { d.desk.moneyCurrency = v ? 'invented' : 'euro'; }},
  ],
  calculator: [
    {label: 'A receipt beside it', get: (p) => p.desk.calculatorReceipt !== 'none', set: (d, v) => { d.desk.calculatorReceipt = v ? 'short' : 'none'; }},
  ],
  'exercise-book': [
    {label: 'Lying open (off: closed)', get: (p) => p.desk.exerciseOpen, set: (d, v) => { d.desk.exerciseOpen = v; }},
  ],
  matchbox: [
    {label: 'Tray open (off: closed)', get: (p) => p.desk.matchboxBox === 'open', set: (d, v) => { d.desk.matchboxBox = v ? 'open' : 'closed'; }},
    {label: 'A burnt match beside it', get: (p) => p.desk.matchboxBurnt, set: (d, v) => { d.desk.matchboxBurnt = v; }},
  ],
  ultrasound: [
    {label: 'Three frames (off: one)', get: (p) => p.desk.ultrasoundFrames === '3', set: (d, v) => { d.desk.ultrasoundFrames = v ? '3' : '1'; }},
    {label: 'The baby curled up', get: (p) => p.desk.ultrasoundCurl, set: (d, v) => { d.desk.ultrasoundCurl = v; }},
  ],
  'pregnancy-test': [
    {label: 'Two lines (off: one)', get: (p) => p.desk.testLines === 'two', set: (d, v) => { d.desk.testLines = v ? 'two' : 'one'; }},
  ],
  'baby-socks': [
    {label: 'Booties (off: socks)', get: (p) => p.desk.sockKind === 'booties', set: (d, v) => { d.desk.sockKind = v ? 'booties' : 'socks'; }},
  ],
  'soft-toy': [
    {label: 'A bear (off: a bunny)', get: (p) => p.desk.toyKind === 'bear', set: (d, v) => { d.desk.toyKind = v ? 'bear' : 'bunny'; }},
  ],
  phone: [
    {label: 'Lights up on a story beat', get: (p) => p.ambient.phone.on, set: (d, v) => { d.ambient.phone.on = v; }},
    {label: 'Buzzes', get: (p) => p.ambient.phone.buzz, set: (d, v) => { d.ambient.phone.buzz = v; }, hint: 'when it lights up'},
  ],
  'phone-teen': [
    {label: 'Lights up on a story beat', get: (p) => p.ambient.phone.on, set: (d, v) => { d.ambient.phone.on = v; }},
    {label: 'Buzzes', get: (p) => p.ambient.phone.buzz, set: (d, v) => { d.ambient.phone.buzz = v; }, hint: 'when it lights up'},
  ],
  badge: [
    {label: "Photo: the woman (off: the man)", get: (p) => p.desk.badgePhoto === 'woman', set: (d, v) => { d.desk.badgePhoto = v ? 'woman' : 'man'; }},
  ],
};
// each loose sheet: a draught may lift its free corner (it needs the corner in the picture and off the book)
for (const i of PROP_LIBRARY) if (isLooseSheet(i.id)) LINKS[i.id] = [
  {label: "A draught lifts its corner", get: (p) => p.ambient.draught.on && p.ambient.draught.sheet === i.id,
    set: (d, v) => { d.ambient.draught.on = v; if (v) { d.ambient.draught.what = 'a loose sheet'; d.ambient.draught.sheet = i.id; } }, hint: 'a free corner, in the picture and off the book'},
];

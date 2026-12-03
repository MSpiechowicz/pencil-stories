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

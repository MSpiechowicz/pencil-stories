// The library of drawings (pure, no React): every reusable object the films have drawn, in one place,
// so a new story or the sandbox can put any of them on a page without drawing it again. Each entry
// names its object, its kind and the film it was first drawn for, and makes it at its own size;
// `placeObject` stands it on the page: its bottom middle at (x, ground), `size` times its natural
// width (LIBRARY_WIDTH). Improve an object where it is defined and every film and the sandbox get it.
//
// Grow it: when a story draws something that could come back (a piece of furniture, an animal, a
// thing on a table), put it in the engine (objects.ts, furniture.ts, art.ts, people.ts) and add it here.
import {getBoundingBox} from '@remotion/paths';
import type {DrawItem} from './draw';
import {place} from './geo';
import {books, box, calendar, cloud, clock, desk, door, envelope, heart, house, lamp, laptop, monitor, moon, mug, officeChair, photoFrame, plant, sun, windowFrame} from './art';
import {armchair, cupboardOpen, fridge, frame, kitchenTable, shelfWithBooks, table} from './furniture';
import {bakery, bench, bridge, car, christmasWafer, cottage, doorway, easel, plateSet, snowfall, days, dog, feederWindow, kidPicture, loop, newspaper, openNovel, pencil, present, sketchbookClosed, sketchbookOpen, sparrow, teacup, television, windowView} from './objects';
import {bed, glass, nightWindow as nightWindowDayOne, phone as phoneDayOne, scoreboard, stairs, storm, tally, wallCalendar} from '../stories/day-one/story';
import {nightWindow as nightWindowMP, alarm, basket, bookPile, dinnerTable, loosePiece, puzzle, stopSign, stove, tooth, towels, washer} from '../stories/missing-piece/story';
import {curtains, grandWithHer, phone as phoneTwelve, practiceCard, sickBed, staff, star, upright} from '../stories/twelve-notes/story';

export type LibraryKind = 'home' | 'furniture' | 'kitchen' | 'outdoors' | 'animals' | 'paper & writing' | 'music' | 'office' | 'symbols';
type Entry = {id: string; label: string; kind: LibraryKind; film: string; make: () => DrawItem[]; width: number};
const e = (id: string, label: string, kind: LibraryKind, film: string, width: number, make: () => DrawItem[]): Entry => ({id, label, kind, film, width, make});
const one = (it: DrawItem): DrawItem[] => [it];

export const LIBRARY: Entry[] = [
  // the home
  e('cottage', 'cottage at night', 'home', 'Never Too Late', 520, () => cottage(0, 0)),
  e('house', 'house (simple)', 'home', 'Laid Off', 420, () => house({x: 0, y: 0}, true)),
  e('window-view', 'window with a view', 'home', 'Never Too Late', 250, () => windowView(0, 0)),
  e('window-feeder', 'window, bird feeder and sparrow', 'home', 'Never Too Late', 250, () => feederWindow(0, 0)),
  e('window', 'window frame', 'home', 'Laid Off', 220, () => windowFrame({x: 0, y: 0})),
  e('night-window', 'night window (moon)', 'home', 'The Missing Piece', 240, () => nightWindowMP(0, 0, 1)),
  e('night-window-storm', 'night window', 'home', 'Day One', 240, () => nightWindowDayOne(0, 0)),
  e('door', 'door', 'home', 'Laid Off', 160, () => door({x: 0, y: 0})),
  e('doorway', 'front door in its frame (people-sized)', 'home', 'One More Plate', 240, () => doorway(0, 0)),
  e('doorway-open', 'front door open, the hall lit', 'home', 'One More Plate', 340, () => doorway(0, 0, 1, {open: true})),
  e('doorway-swing', 'the shut door opening: hall, swung door and light only, painted over \'doorway\' (place at G+34)', 'home', 'One More Plate', 340, () => doorway(0, 0, 1, {swing: true})),
  e('curtains', 'stage curtains', 'home', 'Twelve Notes', 600, () => curtains(-300, 300, 0)),
  e('bed', 'bed', 'home', 'Day One', 520, () => bed(0, 0)),
  e('sick-bed', 'bed with someone ill in it', 'home', 'Twelve Notes', 520, () => sickBed(0, 0)),
  e('washer', 'washing machine', 'home', 'The Missing Piece', 220, () => washer(0, 0)),
  e('basket', 'laundry basket', 'home', 'The Missing Piece', 200, () => basket(0, 0)),
  e('towels', 'folded towels', 'home', 'The Missing Piece', 200, () => towels(0, 0, true)),
  e('television', 'old television', 'home', 'Never Too Late', 240, () => television(0, 0)),
  // furniture
  e('armchair', 'armchair', 'furniture', 'Never Too Late', 320, () => armchair(0, 0)),
  e('cupboard', 'cupboard, doors open', 'furniture', 'Never Too Late', 560, () => cupboardOpen(-180, -560, 360, 540, [140, 290, 420])),
  e('shelf-books', 'wall shelf with books', 'furniture', 'Never Too Late', 440, () => shelfWithBooks(0, 0)),
  e('kitchen-table', 'kitchen table', 'furniture', 'Never Too Late', 600, () => kitchenTable({x0: -300, x1: 300, g: 0})),
  e('table', 'table (plain)', 'furniture', 'Never Too Late', 600, () => table(-300, 300, -220)),
  e('dinner-table', 'dinner table, laid', 'furniture', 'The Missing Piece', 700, () => dinnerTable(0)),
  e('fridge', 'fridge', 'furniture', 'Never Too Late', 300, () => fridge(-150, -440, 300, 440)),
  e('frame', 'picture frame', 'furniture', 'Never Too Late', 300, () => frame(-150, -250, 300, 250)),
  e('photo-frame', 'photo frame', 'furniture', 'Laid Off', 160, () => photoFrame({x: 0, y: 0})),
  e('desk', 'office desk', 'office', 'Laid Off', 400, () => desk({x: 0, y: 0})),
  e('office-chair', 'office chair', 'office', 'Laid Off', 160, () => officeChair({x: 0, y: 0})),
  e('upright-piano', 'upright piano', 'music', 'Twelve Notes', 420, () => upright(0, 0)),
  e('grand-piano', 'grand piano, a girl playing', 'music', 'Twelve Notes', 600, () => grandWithHer(0, 0)),
  // the kitchen and the table top
  e('teacup', 'teacup and saucer', 'kitchen', 'Never Too Late', 220, () => teacup(0, 0, 1, {steam: true})),
  e('teacup-empty', 'teacup, empty', 'kitchen', 'Never Too Late', 220, () => teacup(0, 0, 1, {empty: true})),
  e('mug', 'mug', 'kitchen', 'Laid Off', 80, () => mug({x: 0, y: 0})),
  e('glass', 'glass of water', 'kitchen', 'Day One', 80, () => glass(0, 0)),
  e('stove', 'stove', 'kitchen', 'The Missing Piece', 300, () => stove(0, 0)),
  e('alarm-clock', 'alarm clock', 'home', 'The Missing Piece', 140, () => alarm(0, 0, 1, 7, 0)),
  e('wall-clock', 'wall clock', 'home', 'Laid Off', 100, () => clock(0, 0, 1, 3, 0)),
  e('plant', 'potted plant', 'home', 'Laid Off', 100, () => plant({x: 0, y: 0})),
  e('lamp', 'desk lamp', 'office', 'Laid Off', 120, () => lamp({x: 0, y: 0})),
  // paper, writing, drawing
  e('sketchbook', 'sketchbook, closed', 'paper & writing', 'Never Too Late', 300, () => sketchbookClosed(-150, -220, 300, 220)),
  e('sketchbook-gift', 'sketchbook with a red bow', 'paper & writing', 'Never Too Late', 300, () => sketchbookClosed(-150, -220, 300, 220, {bow: true})),
  e('sketchbook-open', 'sketchbook, open', 'paper & writing', 'Never Too Late', 500, () => sketchbookOpen(-250, -320, 500, 320)),
  e('pencil', 'pencil', 'paper & writing', 'Never Too Late', 300, () => pencil(0, 0, 300, -30)),
  e('newspaper', 'newspaper', 'paper & writing', 'Never Too Late', 200, () => newspaper(0, 0)),
  e('kid-picture', "child's drawing (house)", 'paper & writing', 'Never Too Late', 170, () => kidPicture(-85, -150, 170, 150, 'house')),
  e('kid-picture-sun', "child's drawing (sun)", 'paper & writing', 'Never Too Late', 150, () => kidPicture(-75, -130, 150, 130, 'sun')),
  e('books', 'pile of books', 'paper & writing', 'Laid Off', 200, () => books({x: 0, y: 0})),
  e('open-book', 'open book lying on a table', 'paper & writing', 'Still Me', 200, () => openNovel(0, 0, 200)),
  e('book-pile', 'school books', 'paper & writing', 'The Missing Piece', 260, () => bookPile(0, 0)),
  e('envelope', 'envelope', 'paper & writing', 'Laid Off', 160, () => envelope({x: 0, y: 0})),
  e('calendar', 'desk calendar', 'paper & writing', 'Laid Off', 140, () => calendar({x: 0, y: 0})),
  e('wall-calendar', 'wall calendar, days crossed', 'paper & writing', 'Day One', 420, () => wallCalendar(0, 0, 420, {days: 14, cross: 9})),
  e('calendar-christmas', 'wall calendar, December, the 24th marked', 'paper & writing', 'One More Plate', 420, () => wallCalendar(0, 0, 420, {month: 'DECEMBER', strokes: Array.from({length: 23}, (_, i) => i), crosses: [23]})),
  e('days', 'a week, every day crossed', 'paper & writing', 'Never Too Late', 630, () => days(0, 0, 7, 7, 90)),
  e('practice-card', 'practice chart with stars', 'paper & writing', 'Twelve Notes', 640, () => practiceCard(0, 0, 80, 'sssssss')),
  e('staff', 'music staff, notes', 'music', 'Twelve Notes', 700, () => staff(0, 0, 700)),
  e('scoreboard', 'scoreboard', 'symbols', 'Day One', 360, () => scoreboard(0, 0, 3, 2)),
  e('tally', 'tally marks', 'symbols', 'Day One', 200, () => tally(0, 0, 7)),
  e('present', 'wrapped present', 'home', 'Never Too Late', 320, () => present(0, 0)),
  // One More Plate (Christmas)
  e('plate', 'plate on a table (seen from the side, empty)', 'kitchen', 'One More Plate', 224, () => plateSet(0, 0)),
  e('plate-waiting', 'the empty plate that waits (side, warm rays)', 'kitchen', 'One More Plate', 224, () => plateSet(0, 0, 1, {glow: true})),
  e('plate-food', 'plate with food (side)', 'kitchen', 'One More Plate', 224, () => plateSet(0, 0, 1, {food: true})),
  e('plate-above', 'plate, fork and knife (from above)', 'kitchen', 'One More Plate', 312, () => plateSet(0, 0, 1, {view: 'above'})),
  e('plate-waiting-above', 'the plate that waits, from above (warm rays)', 'kitchen', 'One More Plate', 312, () => plateSet(0, 0, 1, {view: 'above', glow: true})),
  e('wafer', 'Christmas wafer (oplatek)', 'kitchen', 'One More Plate', 300, () => christmasWafer(0, 0)),
  e('wafer-broken', 'Christmas wafer, broken in two', 'kitchen', 'One More Plate', 316, () => christmasWafer(0, 0, 1, {broken: true})),
  e('easel', 'easel with a blank canvas', 'furniture', 'One More Plate', 280, () => easel(0, 0)),
  e('easel-painted', 'easel, the table painted on its canvas', 'furniture', 'One More Plate', 280, () => easel(0, 0, 1, {canvas: 'painted'})),
  e('easel-family', 'easel, three people and four plates (one empty) painted on its canvas', 'furniture', 'One More Plate', 280, () => easel(0, 0, 1, {canvas: 'family'})),
  e('snow', 'falling snow with a drift', 'outdoors', 'One More Plate', 600, () => snowfall(0, 0)),
  e('snow-falling', 'falling snow (no drift)', 'outdoors', 'One More Plate', 600, () => snowfall(0, 0, 600, 420, {drift: false})),
  e('car', 'small car', 'outdoors', 'One More Plate', 360, () => car(0, 0)),
  e('car-snow', 'small car in the snow, lights on', 'outdoors', 'One More Plate', 400, () => car(0, 0, 1, {snow: true, lights: true})),
  e('puzzle', 'jigsaw puzzle, a piece missing', 'home', 'The Missing Piece', 420, () => puzzle(0, 0, 100, 4)),
  e('puzzle-piece', 'one jigsaw piece', 'home', 'The Missing Piece', 120, () => loosePiece(0, 0, 100, 0)),
  e('box', 'cardboard box', 'office', 'Laid Off', 220, () => box({x: 0, y: 0})),
  e('laptop', 'laptop', 'office', 'Laid Off', 220, () => laptop({x: 0, y: 0})),
  e('monitor', 'computer screen', 'office', 'Laid Off', 220, () => monitor({x: 0, y: 0})),
  e('phone', 'phone', 'office', 'Day One', 90, () => phoneDayOne(0, 0)),
  e('phone-screen', 'phone, a heart on its screen', 'office', 'Twelve Notes', 90, () => phoneTwelve(0, 0, 1, 'heart')),
  e('tooth', 'tooth', 'symbols', 'The Missing Piece', 90, () => tooth(0, 0)),
  // outdoors
  e('bench', 'park bench', 'outdoors', 'Never Too Late', 220, () => bench(0, 0)),
  e('bakery', 'bakery', 'outdoors', 'Never Too Late', 260, () => bakery(0, 0)),
  e('bridge', 'old bridge over a stream', 'outdoors', 'Never Too Late', 520, () => bridge(0, 0)),
  e('stairs', 'stairs', 'outdoors', 'Day One', 400, () => stairs(0, 0)),
  e('sun', 'sun', 'outdoors', 'Laid Off', 160, () => sun(0, 0, 60)),
  e('cloud', 'cloud', 'outdoors', 'Laid Off', 280, () => one({d: cloud(0, 0, 280, 120), w: 5})),
  e('moon', 'moon', 'outdoors', 'Laid Off', 60, () => one(moon(0, 0, 1))),
  e('storm', 'storm cloud and lightning', 'outdoors', 'Day One', 280, () => storm(0, 0)),
  // animals
  e('dog', 'dog', 'animals', 'Never Too Late', 300, () => dog(0, 0)),
  e('sparrow', 'sparrow', 'animals', 'Never Too Late', 100, () => sparrow(0, 0)),
  // symbols
  e('heart', 'heart', 'symbols', 'Laid Off', 80, () => one(heart(0, 0, 1))),
  e('star', 'star', 'symbols', 'Twelve Notes', 60, () => one(star(0, 0, 30))),
  e('stop-sign', 'stop sign', 'symbols', 'The Missing Piece', 160, () => stopSign(0, 0, 70)),
  e('loop-arrow', 'round arrow (the same again)', 'symbols', 'Never Too Late', 460, () => loop(0, 0, 230)),
];

export const LIBRARY_IDS = LIBRARY.map((x) => x.id) as [string, ...string[]];
export const LIBRARY_WIDTH: Record<string, number> = Object.fromEntries(LIBRARY.map((x) => [x.id, x.width]));

/** the box an item takes (paths by their outline, text roughly by its letters) */
const boxOf = (items: DrawItem[]) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of items) {
    if (it.d) { try { const b = getBoundingBox(it.d); x0 = Math.min(x0, b.x1); y0 = Math.min(y0, b.y1); x1 = Math.max(x1, b.x2); y1 = Math.max(y1, b.y2); } catch { /* skip */ } }
    else if (it.text !== undefined && it.x !== undefined && it.y !== undefined) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); y1 = Math.max(y1, it.y); y0 = Math.min(y0, it.y - (it.size ?? 56)); }
  }
  return {x0, y0, x1, y1};
};

/**
 * A library object standing on the page: its bottom middle at (x, ground), `size` times its natural
 * width; `flip` mirrors it. Pen widths stay as drawn (the films' one ink), handwriting moves with it.
 */
export const placeObject = (id: string, x: number, ground: number, size = 1, flip = false): DrawItem[] => {
  const entry = LIBRARY.find((l) => l.id === id);
  if (!entry) return [];
  const items = entry.make();
  const b = boxOf(items);
  if (!isFinite(b.x0)) return items;
  const k = (entry.width * size) / Math.max(1, b.x1 - b.x0);
  const cx = (b.x0 + b.x1) / 2;
  const tf = (d: string) => place(place(d, {x: -cx, y: -b.y1}), {x, y: ground, s: k, flip});
  return items.map((it) => {
    if (it.d) return {...it, d: tf(it.d), ...(it.clip ? {clip: tf(it.clip)} : {})};
    if (it.text !== undefined && it.x !== undefined && it.y !== undefined)
      return {...it, x: x + (flip ? -1 : 1) * (it.x - cx) * k, y: ground + (it.y - b.y1) * k, size: (it.size ?? 56) * k};
    return it;
  });
};

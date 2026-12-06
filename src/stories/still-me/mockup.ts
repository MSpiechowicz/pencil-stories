// Mockups of fixes for "Still Me", drawn by the real engine on the film's own scene (rendered as
// stills of the StillMeMockup-<name> compositions): each fix before and after, for the user to pick.
import {schedule} from '../../book/timeline';
import type {BookFilm} from '../../book/Book';
import {sandboxScene} from '../../book/Sandbox';
import type {DrawItem} from '../../pencil/draw';
import {INK, RED} from '../../pencil/art';
import {baby, babyInArms, friend, mother, motherHead} from '../../pencil/people';
import {mirror} from '../../pencil/furniture';
/** thin a small drawing's lines, as story.ts does */
const fade = (items: DrawItem[], k: number): DrawItem[] => items.map((i) => (i.w ? {...i, w: i.w * k} : i));
import scene from '../../../scenes/still-me.json';

const C = (text: string, x: number, y: number, size = 54, color = INK): DrawItem => ({text, x, y, size, color, center: true});
const floor = (y: number): DrawItem => ({d: `M140 ${y} L860 ${y}`, w: 5});

const PAGES: Record<string, [DrawItem[], DrawItem[]]> = {
  // 1: the friend's look — left: as it was, beside the mother; right: A, B, C
  friend: [
    [C('before', 500, 230, 60, RED), ...mother(330, 1000, {mood: 'smile'}), ...friend(670, 1000, {look: 'first', flip: true}), floor(1000)],
    [...friend(230, 1000, {look: 'scarf'}), C('A  scarf', 230, 1110, 46, RED),
      ...friend(500, 1000, {look: 'dress'}), C('B  dress', 500, 1110, 46, RED),
      ...friend(770, 1000, {look: 'bob'}), C('C  bob', 770, 1110, 46, RED),
      floor(1000)],
  ],
  // 2: the mother's hair — left: before (the cap), big and at the film's size; right: three new ones
  hair: [
    [...motherHead(500, 470, 170, {mood: 'sad'}),
      ...mother(220, 1180, {pose: 'walk', mood: 'smile', s: 0.9}), ...mother(500, 1180, {pose: 'run', mood: 'grin', s: 0.9}), ...babyInArms(780, 1180, {mood: 'smile', s: 0.9})],
    [...mirror(500, 560, 280, 340, motherHead(500, 580, 140, {mood: 'sad'})),
      ...mother(220, 1220, {mood: 'sad', s: 1}), ...fade(mother(450, 1220, {mood: 'sad', s: 0.75}), 0.85), ...fade(mother(630, 1220, {mood: 'sad', s: 0.52, color: '#7b8087', cardigan: '#bccdbd', hairColor: '#ad8f7b'}), 0.65), ...fade(mother(770, 1220, {mood: 'sad', s: 0.32, color: '#a3a8ae', cardigan: '#d6e1d6', hairColor: '#cfbbad'}), 0.5)],
  ],
  // what she wears: A nothing (like the other stick figures), B a sage dress, C a lilac dress
  outfit: [
    [...mother(200, 1000, {mood: 'smile', outfit: 'none'}), ...babyInArms(400, 1000, {mood: 'smile', outfit: 'none'}),
      ...mother(650, 1000, {mood: 'smile', outfit: 'sage'}), ...babyInArms(830, 1000, {mood: 'smile', outfit: 'sage'}),
      C('A  nothing', 300, 1130, 44, RED), C('B  sage dress', 740, 1130, 44, RED)],
    [...mother(220, 1000, {mood: 'smile'}), ...babyInArms(440, 1000, {mood: 'smile'}),
      ...mother(660, 1000, {pose: 'walk', mood: 'smile', s: 0.9}), ...mother(820, 1000, {pose: 'run', mood: 'grin', s: 0.8}),
      C('tracksuit', 500, 1130, 44, RED)],
  ],
  // 3: the baby redrawn: a hooded swaddle, the face turned along the body — asleep, awake, crying; in her arms
  baby: [
    [...baby(500, 470, {s: 2.6}), C('asleep', 500, 640, 44, RED),
      ...baby(330, 900, {s: 1.8, awake: true}), C('awake', 330, 1020, 44, RED),
      ...baby(690, 900, {s: 1.8, crying: true}), C('crying', 690, 1020, 44, RED)],
    [...babyInArms(500, 1150, {mood: 'smile', s: 1.9})],
  ],
};

const SET = sandboxScene(scene, {atmosphere: true});
const film = ([left, right]: [DrawItem[], DrawItem[]]): BookFilm => {
  const S = schedule([{id: 'm', spread: 0, hold: 10, speed: 8, left, right}]);
  return {...SET, S, spreads: 1, outro: 0, total: S.end + 2};
};
export const STILL_ME_MOCKUPS: Record<string, BookFilm> = Object.fromEntries(Object.entries(PAGES).map(([k, v]) => [k, film(v)]));

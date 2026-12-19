// The book sandbox: every visual setting of the book renderer in one place, on the real code. Open
// "Sandbox" (16:9) or "SandboxTall" (9:16) in Remotion Studio (`npm run sandbox`): the props panel
// on the right is the settings panel (sandboxSchema.ts, one group per family), and every change
// rebuilds the test film below and plays it in the real Book renderer.
// The test film: the first page is drawn (the chosen character, the line of handwriting, then the
// pencil tricks), then each page move plays in order and lands on a page that is drawn again.
// No narration, no music.
import {shaky} from '../pencil/shaky';
import type {Paint} from '../pencil/paint';
import React from 'react';
import {getBoundingBox} from '@remotion/paths';
import type {CalculateMetadataFunction} from 'remotion';
import {textWidth, writtenWidth, type DrawItem} from '../pencil/draw';
import {INK, RED} from '../pencil/art';
import {circ, ellipse} from '../pencil/geo';
import {man} from '../stories/day-one/story';
import {girl, mom} from '../stories/missing-piece/story';
import {baby, babyInArms, friend, grandma, grandpa, husband, mother, teacher} from '../pencil/people';
import {headTop, wordsOver} from '../pencil/bubbles';
import {placeObject} from '../pencil/library';
import {schedule, type Camera, type Side, type Step} from './timeline';
import {Book, type BookFilm, type BookLayout} from './Book';
import type {Surface, Wipe} from './surface';
import type {Light} from './mood';
import type {Ambient, Moments} from './ambient';
import type {PropId, PropSpot, PropsSpec} from './props';
import type {SceneSettings} from './theme';
import {sandboxSchema, type SandboxProps} from './sandboxSchema';
import {CONTENT_X0, CONTENT_X1, keepInside} from './contentArea';

type P = SandboxProps;

/* ---------------- the main object ---------------- */

const KIND = {'loose sheets': 'sheets', 'one-page pad': 'pad', 'two-page sketchbook': 'sketchbook', 'art book': 'artbook', canvas: 'canvas'} as const;

/** the surface (undefined: the notebook), the paper and the notebook's own settings */
const objectOf = (m: P['mainObject']): {surface?: Surface; paper?: BookFilm['paper']; sheets?: number; cover?: SceneSettings['cover']} => {
  switch (m.kind) {
    case 'notebook':
      return {paper: m.paper, sheets: m.sheetsInBook || undefined,
        cover: {color: m.coverColor, type: m.coverMaterial, band: m.elasticBand, ribbon: m.ribbonMarker, ribbonX: m.ribbonOffset, scuffs: m.coverScuffs}};
    case 'loose sheets':
      return {paper: m.paper, surface: {kind: 'sheets', lie: m.lie, pile: m.finishedPileSide, cut: m.tearCut}};
    case 'canvas':
      return {surface: {kind: 'canvas', drawing: m.drawingWidth}};
    default:
      return {paper: m.paper, surface: {kind: KIND[m.kind], cover: {color: m.boardColor as never, texture: m.boardTexture}, ...(m.startingPages ? {pages: m.startingPages} : {})}};
  }
};
/** one page per spread: the left and right items go on that one page together */
const onePage = (s?: Surface) => !!s && (s.kind === 'sheets' || s.kind === 'pad' || (s.kind === 'canvas' && s.drawing !== 'spread'));

/* ---------------- what is drawn ---------------- */

const colourOf = (c: 'ink' | 'red') => (c === 'red' ? RED : INK);

type Who = 'man' | 'woman' | 'daughter' | 'grandpa' | 'grandma' | 'teacher' | 'young mother' | 'baby' | 'friend' | 'husband';
type StickO = Record<string, unknown>;
/** one of the stories' characters exactly as the stories draw it (their own helpers), feet at (x, y) */
const figure = (who: Who, x: number, o: StickO, s: number, y = 1100) =>
  who === 'man' ? man(x, y, {...o, s})
    : who === 'woman' ? mom(x, y, {...o, s})
    : who === 'grandpa' ? grandpa(x, y, {...o, s})
    // Grandma at the size Twelve Notes draws her (0.92), her bun above her head
    : who === 'grandma' ? grandma(x, y, {...o, s: 0.92 * s})
    : who === 'teacher' ? teacher(x, y, {...o, s})
    // Still Me: in the 'cradle' pose the young mother holds the baby
    : who === 'young mother' ? (o.pose === 'cradle' ? babyInArms(x, y, {...o, s}) : mother(x, y, {...o, s}))
    // the baby swaddled, lying on the floor line, a little bigger than in her arms
    : who === 'baby' ? baby(x, y - 34 * 1.6 * s, {s: 1.6 * s, awake: true, flip: o.flip as boolean | undefined})
    : who === 'friend' ? friend(x, y, {...o, s})
    : who === 'husband' ? husband(x, y, {...o, s})
    // the daughter at the size the stories draw her beside her mother (s 1.3)
    // (her hands smaller than the figure's scale gives, so they match a grown-up's beside her)
    : girl(x, y, {hands: 0.7, ...o, s: 1.3 * s});
/** the top of a character's head as `figure` draws it (feet at y, the sandbox size s): bubbles end above it */
const topOf = (who: Who, y: number, s: number, o: StickO) => {
  const child = who === 'daughter' || o.child === true;
  const k = who === 'daughter' ? 1.3 * s : who === 'grandma' ? 0.92 * s : s;
  const hair = (o.hair as string | undefined) ?? (who === 'man' ? 'tufts' : who === 'daughter' ? 'pigtails' : 'none');
  if (who === 'baby') return y - 110 * s;
  // the young mother's bun stands about as high as tufts
  return headTop(y, k, child, hair === 'tufts' || who === 'young mother') - (who === 'grandma' ? 26 * k : 0);
};
/** where the figures on one page stand: one in the middle (x 500), more spread across it */
const figureX = (i: number, n: number) => 500 + (i - (n - 1) / 2) * Math.min(300, 700 / Math.max(1, n - 1));
type Companion = P['drawing']['companions'][number];
/** the stick options both the main character and a companion may set (only those changed, so the
 *  stories' own defaults stay as they are) */
const stickOptions = (c: {hair?: string; glasses?: boolean; tie?: boolean; coat?: boolean; staffBadge?: boolean}): StickO => ({
  ...(c.hair && c.hair !== 'as the character' ? {hair: c.hair} : {}), ...(c.glasses ? {glasses: true} : {}), ...(c.tie ? {tie: true} : {}),
  ...(c.coat ? {coat: true} : {}), ...(c.staffBadge ? {badge: true} : {})});
/** the main character's own options beyond the shared ones */
const mainOptions = (d: P['drawing']): StickO => ({
  ...(d.skirt === 'yes' ? {skirt: true} : d.skirt === 'no' ? {skirt: false} : {}),
  ...(d.child === 'yes' ? {child: true} : d.child === 'no' ? {child: false} : {}),
  ...(d.tie && d.tieColour === 'red' ? {tieColor: RED} : {}),
  // the stories draw every figure with the same pen (ink 1); without it lines grow with the size
  ...(d.lineWeight === 'grows with size' ? {ink: undefined} : {}),
  ...(d.headOnly ? {headOnly: true} : {}),
});
/** the main character (its first item carries the mark 'character'), with any companions on the
 *  same page beside it; `others`: the companions drawn on the facing page; `main`: the main
 *  character's own items */
const characterItems = (d: P['drawing'], one = false): {here: DrawItem[]; others: DrawItem[]; main: DrawItem[]} => {
  const companions = d.companions ?? [];
  const same = companions.filter((c) => one || c.page === 'same page');
  const other = companions.filter((c) => !one && c.page === 'other page');
  const color = colourOf(d.inkColour);
  const n = (d.character === 'none' ? 0 : 1) + same.length;
  const here: DrawItem[] = [];
  let main: DrawItem[] = [];
  let k = 0;
  // where each figure on this page stands and the top of its head, for a speech bubble
  const heads: {x: number; top: number}[] = [];
  if (d.character !== 'none') {
    const o: StickO = {mood: d.expression, pose: d.pose, flip: d.mirror, color, speed: undefined, ...stickOptions(d), ...mainOptions(d)};
    const auto = n > 1 ? figureX(k++, n) : 500;
    // every figure kept inside the page's content area (contentArea.ts), whatever its x or size
    main = keepInside(figure(d.character, d.characterX || auto, o, d.size, d.characterY || 1100)).map((it, j) => (j ? it : {...it, mark: 'character'}));
    heads.push({x: d.characterX || auto, top: topOf(d.character, d.characterY || 1100, d.size, o)});
    here.push(...main);
  }
  const companion = (c: Companion, auto: number) => keepInside(figure(c.character, c.x || auto,
    {mood: c.expression, pose: c.pose, flip: c.mirror, color: !c.inkColour || c.inkColour === 'as the main character' ? color : colourOf(c.inkColour),
      speed: undefined, ...stickOptions(c)}, c.size || d.size, c.y || 1100));
  for (const c of same) {
    const auto = figureX(k++, n);
    here.push(...companion(c, auto));
    heads.push({x: c.x || auto, top: topOf(c.character, c.y || 1100, c.size || d.size, stickOptions(c))});
  }
  const others = other.flatMap((c, i) => companion(c, figureX(i, other.length)));
  // a speech bubble or thought cloud over the main character or the first companion on its page
  const sp = d.speech;
  const head = sp && sp.kind !== 'none' && sp.line1.trim() ? heads[d.character === 'none' ? 0 : sp.who === 'main character' ? 0 : 1] : undefined;
  if (sp && head) {
    const lines = [sp.line1, sp.line2].filter((t) => t.trim()).map((t, i, a): [string, number, string?] => [t, sp.size, sp.lastLineRed && i === a.length - 1 ? RED : undefined]);
    const items = wordsOver(head.x, head.top, lines, {thought: sp.kind === 'thought cloud', x0: CONTENT_X0, x1: CONTENT_X1});
    here.push(...items.map((it, j) => (j ? it : {...it, mark: 'speech'})));
  }
  return {here, others, main};
};
const textOf = (d: P['drawing'], text: string, x: number, y: number, size: number, color: string, tilt: number, centred: boolean, mark?: string): DrawItem =>
  ({text, x, y, size, color, ...(mark ? {mark} : {}), ...(tilt ? {rot: tilt} : {}), ...(centred ? {center: true} : {}),
    ...(d.handwritingWeight === 'medium' ? {weight: 500} : {})});
const handwritingItem = (d: P['drawing']): DrawItem[] =>
  d.handwriting.trim() ? [textOf(d, d.handwriting, d.handwritingX ?? 150, d.handwritingY ?? 300, d.handwritingSize, colourOf(d.handwritingColour),
    d.handwritingTilt ?? 0, !!d.handwritingCentred, 'handwriting')] : [];
/** the further lines: on the handwriting's page, or the facing one */
const moreLineItems = (d: P['drawing']) => (d.moreLines ?? []).filter((l) => l.text.trim()).map((l) => ({
  other: l.page === 'other page', item: textOf(d, l.text, l.x, l.y, l.size, colourOf(l.colour), l.tilt, l.centred)}));

/* ---------------- the page decides where writing may go ---------------- */

const PW = 1000;
/** the part of a page writing may take (page units, across): the shared content area (contentArea.ts),
 *  the same on both pages so a spread is symmetric about the spine and its red margins */
const writable = (_side: Side, _paper: BookFilm['paper'], _one: boolean): [number, number] => [CONTENT_X0, CONTENT_X1];
/**
 * A line of handwriting kept inside its page's writable part: moved in if it starts outside it,
 * moved back if it runs past the margin, and if it is longer than the room, wrapped onto the next
 * ruled lines (72 apart) word by word; only a single word wider than the room is made smaller.
 */
const fitText = (it: DrawItem, side: Side, paper: BookFilm['paper'], one: boolean): DrawItem[] => {
  if (it.text === undefined || it.x === undefined) return [it];
  const [a, b] = writable(side, paper, one), room = b - a, size = it.size ?? 56;
  // the font's real widths (draw.ts writtenWidth)
  const width = (t: string, sz = size) => writtenWidth({text: t, size: sz});
  /** where the lines go across: one left edge (or one centre) for all of them, from the widest */
  const across = (widest: number) => it.center ? Math.max(a + widest / 2, Math.min(b - widest / 2, it.x!)) : Math.max(a, Math.min(b - widest, it.x!));
  if (width(it.text) <= room) return [{...it, x: across(width(it.text))}];
  // wrap word by word onto the following ruled lines (one rule apart, two for very big writing)
  const step = 72 * Math.max(1, Math.ceil((size * 0.85) / 72));
  const out: string[] = [];
  let cur = '';
  for (const word of it.text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (width(next) <= room || !cur) cur = next; else { out.push(cur); cur = word; }
  }
  if (cur) out.push(cur);
  const sizes = out.map((t) => (width(t) > room ? (size * room) / width(t) : size));
  const x = across(Math.max(...out.map((t, i) => width(t, sizes[i]))));
  return out.map((t, i) => {
    const item: DrawItem = {...it, text: t, y: it.y! + i * step, size: sizes[i], x};
    // only the first piece keeps the line's mark (what the tricks and the narration aim at)
    return i === 0 ? item : (({mark: _m, ...rest}) => rest)(item);
  });
};

type Box = {x: number; y: number; w: number; h: number};
/** the box round a list of items (the area the eraser and the scribble work on): paths by their
 *  bounding box, lines of text roughly by their letters */
const boxOf = (items: DrawItem[], withText = false): Box | null => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const it of items) {
    if (it.d) {
      const b = getBoundingBox(it.d);
      x0 = Math.min(x0, b.x1); y0 = Math.min(y0, b.y1); x1 = Math.max(x1, b.x2); y1 = Math.max(y1, b.y2);
    } else if (withText && it.text !== undefined) {
      const size = it.size ?? 56, w = textWidth(it), a = Math.abs(((it.rot ?? 0) * Math.PI) / 180);
      const tx = it.center ? it.x! - w / 2 : it.x!;
      x0 = Math.min(x0, tx); x1 = Math.max(x1, tx + w);
      y0 = Math.min(y0, it.y! - size * 0.92 - Math.sin(a) * w); y1 = Math.max(y1, it.y! + size * 0.42 + Math.sin(a) * w);
    }
  }
  return Number.isFinite(x0) ? {x: x0 - 8, y: y0 - 8, w: x1 - x0 + 16, h: y1 - y0 + 16} : null;
};

/** one trick, on the page it runs on (0 = the first, n = the page move n lands on) and its side */
type Trick = {page: number; side: Side; items: DrawItem[]};
type Where = {figSide: Side; textSide: Side; one: boolean; texts: DrawItem[]; lines: {side: Side; item: DrawItem}[]};
/** the tricks after a page's drawing, each on the page and side holding its target, skipped when
 *  the target is not drawn: highlighter, wash, scribble, eraser */
const trickItems = (t: P['pencilTricks'], d: P['drawing'], figs: {here: DrawItem[]; main: DrawItem[]}, w: Where): Trick[] => {
  const out: Trick[] = [];
  const pageOf = (own: number | undefined) => (own === undefined || own < 0 ? (t.onPage ?? 0) : own);
  const mainBox = boxOf(figs.main);
  const allBox = boxOf(figs.here);
  type Target = P['pencilTricks']['eraser']['target'];
  type Area = {areaPage?: Side; areaX?: number; areaY?: number; areaW?: number; areaH?: number};
  /** what an eraser or scribble works on, and on which side; null: not drawn */
  const targetOf = (which: Target, a: Area): {side: Side; tg: Box | 'handwriting'} | null => {
    switch (which) {
      // (as always) the figures on the main character's page, companions beside it included
      case 'character': return allBox ? {side: w.figSide, tg: allBox} : null;
      case 'main character only': return mainBox ? {side: w.figSide, tg: mainBox} : null;
      case 'handwriting': return w.texts.length ? {side: w.textSide, tg: 'handwriting'} : null;
      case 'everything on the page': {
        const b = boxOf([...figs.here, ...(w.textSide === w.figSide ? w.texts : []), ...w.lines.filter((l) => l.side === w.figSide).map((l) => l.item)], true);
        return b ? {side: w.figSide, tg: b} : null;
      }
      case 'an area': return {side: w.one ? 'left' : (a.areaPage ?? 'left'), tg: {x: a.areaX ?? 120, y: a.areaY ?? 540, w: a.areaW ?? 500, h: a.areaH ?? 250}};
      default: return null;
    }
  };
  if (t.highlighter.on && w.texts.length) {
    const h = t.highlighter;
    const len = w.texts[0].text!.length;
    const range: [number, number] | null = (h.partTo ?? 0) > (h.partFrom ?? 0) ? [Math.min(len, h.partFrom ?? 0), Math.min(len, h.partTo ?? 0)] : null;
    out.push({page: pageOf(h.onPage), side: w.textSide, items: [{highlight: {target: 'handwriting', color: h.colour, frames: h.frames,
      ...(range && range[1] > range[0] ? {part: range} : h.part ? {part: h.part} : {})}}]});
  }
  // the wash works round the figures on the main character's page (as always)
  const washBox = allBox;
  if (t.wash.on && washBox) {
    const ws = {color: t.wash.colour, from: t.wash.from, opacity: t.wash.strength, rough: t.wash.roughEdge, frames: t.wash.frames, ...(t.wash.seed ? {seed: t.wash.seed} : {})};
    const cx = washBox.x + washBox.w / 2;
    const page = pageOf(t.wash.onPage);
    if (t.wash.shape === 'ground under the feet') {
      const ry = 34, rx = Math.max(140, washBox.w * 0.9), cy = washBox.y + washBox.h - 6;
      out.push({page, side: w.figSide, items: [{d: ellipse(cx, cy, rx, ry), w: 5, mark: 'ground', speed: 60}, {wash: {target: 'ground', ...ws}}]});
    } else {
      const r = Math.max(washBox.w, washBox.h) * 0.62;
      out.push({page, side: w.figSide, items: [{wash: {target: {d: circ(cx, washBox.y + washBox.h / 2, r)}, ...ws}}]});
    }
  }
  if (t.scribble.on) {
    const x = targetOf(t.scribble.target, t.scribble);
    if (x) out.push({page: pageOf(t.scribble.onPage), side: x.side, items: [{scribble: {target: x.tg, shake: t.scribble.shakeFrame, seed: t.scribble.seed, frames: t.scribble.frames,
      ...(t.scribble.colour === 'as the target' ? {} : {color: colourOf(t.scribble.colour)})}}]});
  }
  if (t.eraser.on) {
    const e = t.eraser;
    const x = targetOf(e.target, e);
    if (x) {
      const items: DrawItem[] = [{erase: {target: x.tg, pattern: e.pattern, seed: e.seed, trace: e.trace, crumbs: e.crumbs, frames: e.frames}}];
      // the pencil writes over the rubbed-out spot: where the line was, or across the middle of the box
      const over = (e.writeOver ?? '').trim();
      if (over) {
        const color = colourOf(d.handwritingColour);
        items.push(x.tg === 'handwriting'
          ? {...w.texts[0], text: over, mark: undefined}
          : textOf(d, over, x.tg.x + x.tg.w / 2, x.tg.y + x.tg.h / 2 + d.handwritingSize * 0.35, d.handwritingSize, color, 0, true));
      }
      out.push({page: pageOf(e.onPage), side: x.side, items});
    }
  }
  return out;
};

/* ---------------- camera, light, desk, ambient ---------------- */

const cameraOf = (c: P['camera']): Camera | undefined => {
  if (c.mode === 'locked') return undefined;
  const f = c.focus;
  const focus: Camera['focus'] = f.frames === 'the pencil' ? undefined : f.frames === 'a page point' ? {side: f.page, x: f.x, y: f.y}
    : {mark: f.frames === 'the character' ? 'character' : 'handwriting'};
  return {zoom: c.zoom.zoom === 'auto' ? 'auto' : c.zoom.magnification, angle: c.tiltDegrees, speed: c.speed, arc: c.arc, drift: c.drift, lead: c.leadFrames, ...(c.stayInForWipes ? {throughTears: true} : {}), ...(focus ? {focus} : {})};
};

/** a move's (or the first page's) own camera, over the film's, or none. Every field it sets
 *  overrides the film camera's; arc, drift and lead at -1 keep the film's. */
const moveCameraOf = (c: P['pageMoves']['moves'][number]['camera'] | undefined): Camera | undefined => {
  if (!c || c.camera === 'as the film') return undefined;
  const focus: Camera['focus'] = c.focus === 'the pencil' ? undefined
    : c.focus === 'a page point' ? {side: c.pointPage ?? 'left', x: c.pointX ?? 500, y: c.pointY ?? 650}
      : {mark: c.focus === 'the character' ? 'character' : 'handwriting'};
  const own = (v: number | undefined) => (v === undefined || v < 0 ? undefined : v);
  const arc = own(c.arc), drift = own(c.drift), lead = own(c.leadFrames);
  return {zoom: c.zoom.zoom === 'auto' ? 'auto' : c.zoom.magnification, angle: c.tiltDegrees, speed: c.speed,
    ...(arc !== undefined ? {arc} : {}), ...(drift !== undefined ? {drift} : {}), ...(lead !== undefined ? {lead} : {}),
    // 'the pencil' says so even over a film camera framing something else
    ...(focus ? {focus} : {focus: undefined})};
};

type AmbientChange = Extract<P['ambient']['change'], {change: 'at a move'}> | P['ambient']['moreChanges'][number];
/** the ambient changes at their moves, in move order: `change`, then `moreChanges` */
const ambientChanges = (a: P['ambient']): AmbientChange[] =>
  [...(a.change && a.change.change === 'at a move' ? [a.change] : []), ...(a.moreChanges ?? [])];
/** a later change of the ambient levels, as one move's step begins. `win`: the window light's level
 *  before it (a step's window settings without a strength would reset it to the default). */
const ambientChangeOf = (a: P['ambient'], c: AmbientChange, win: number): Ambient => {
  const out: Ambient = {fade: c.fadeFrames};
  if (c.steam !== 'keep') out.steam = c.steam === 'on' ? (a.steam.on ? a.steam.strength : 1) : 0;
  const colour = c.windowColour && c.windowColour.colour === 'own' ? c.windowColour.value : undefined;
  const snow = c.snow && c.snow !== 'keep' ? c.snow : undefined;
  if (c.windowLight !== 'keep' || c.rain !== 'keep' || snow || colour) {
    out.window = {strength: c.windowLight === 'keep' ? win : c.windowLight === 'on' ? (a.window.on ? a.window.strength : 0.16) : 0};
    if (c.rain !== 'keep') out.window.rain = c.rain === 'none' ? 0 : c.rain;
    // (a window that is not on from the start takes its weather from here: the first given holds)
    if (a.window.weather === 'snow') out.window = {...out.window, weather: 'snow', snow: {wind: a.window.wind, size: a.window.flakeSize, settle: a.window.settle, seed: a.window.snowSeed}};
    if (snow) out.window.snow = {...out.window.snow, amount: snow === 'none' ? 0 : snow};
    if (colour) out.window.color = colour;
  }
  if (c.teaLight !== 'keep') out.candle = c.teaLight === 'burns' ? (a.teaLight.on ? a.teaLight.strength : 1) : 0;
  // shavings, lightning and moths of the step's own, spread over it from the seed
  if (c.shavings) out.shavings = {count: c.shavings, seed: c.seed ?? 1, ...(a.shavings.on ? {radius: a.shavings.radius} : {})};
  if (c.lightning) out.storm = {count: c.lightning, seed: c.seed ?? 1, ...(a.storm.on ? {strength: a.storm.strength} : {})};
  if (c.moths) out.moth = {count: c.moths, seed: c.seed ?? 1, ...(a.moth.on ? {frames: a.moth.frames} : {})};
  const beamOf = (on: boolean) => ({...(a.beam ? {from: a.beam.from, angle: a.beam.angle, width: a.beam.width, color: a.beam.colour} : {}), strength: on ? (a.beam?.on ? a.beam.strength : 0.5) : 0});
  if (c.beam && c.beam !== 'keep') out.beam = beamOf(c.beam === 'on');
  if (c.dust && c.dust !== 'keep') out.dust = {...(a.dust ? {count: a.dust.count, size: a.dust.size, drift: a.dust.drift, near: a.dust.nearMotes, seed: a.dust.seed} : {}), strength: c.dust === 'on' ? 1 : 0};
  if (c.phoneBeats) { const ph = a.phone ?? {message: 'message', buzz: true, glow: 0.35, litFrames: 96, clock: true};
    out.phone = {count: c.phoneBeats, seed: c.seed ?? 1, message: ph.message, buzz: ph.buzz, glow: ph.glow, lit: ph.litFrames, clock: ph.clock}; }
  if (c.watchTime && c.watchTime !== 'keep') out.watch = {time: c.watchTime, ...(c.watchSwingFrames ? {jump: c.watchSwingFrames} : {})};
  // clouds, lamp dips, draughts and rings of the step's own, spread over it from the seed (the settings of the
  // effect as set for the film, else its defaults)
  if (c.clouds) out.cloud = {count: c.clouds, seed: c.seed ?? 1, ...(a.cloud ? {size: a.cloud.size, strength: a.cloud.strength, speed: a.cloud.speed, from: a.cloud.from} : {})};
  if (c.flickers) out.flicker = {count: c.flickers, seed: c.seed ?? 1, ...(a.flicker ? {kind: a.flicker.kind, depth: a.flicker.depth} : {})};
  if (c.draughts) out.draught = {count: c.draughts, seed: c.seed ?? 1, ...(a.draught ? draughtLook(a.draught) : {})};
  if (c.coffeeRings) out.coffee = {ring: {count: c.coffeeRings, seed: c.seed ?? 1}};
  if ((c.fairyLights && c.fairyLights !== 'keep') || (c.fairyTwinkle && c.fairyTwinkle !== 'keep')) out.lights = {
    ...(c.fairyLights && c.fairyLights !== 'keep' ? {on: c.fairyLights === 'on'} : {}), ...(c.fairyTwinkle && c.fairyTwinkle !== 'keep' ? {twinkle: c.fairyTwinkle === 'on'} : {})};
  return out;
};

type Look = Pick<Extract<P['light'], {light: 'mood light'}>, 'look' | 'comesFrom' | 'aim'>;
const lookOf = (l: Look): Light => ({
  mood: l.look.mood === 'custom'
    ? {r: l.look.poolRadius, c0: l.look.centreColour, c1: l.look.edgeColour, g: l.look.glowColour, ga: l.look.glowStrength, d: l.look.desaturation}
    : l.look.mood,
  from: l.comesFrom.place === 'varied' ? 'varied' : l.comesFrom.place === 'spot' ? l.comesFrom.spot : {x: l.comesFrom.x, y: l.comesFrom.y},
  angle: l.aim.aim === 'auto' ? 'auto' : l.aim.degrees,
});

/** the ten desk things' looks (things.ts): the choices that are numbers or a yes/no there are turned into them here */
const thingsOf = (d: P['desk']) => ({
  glasses: {frame: d.glassesFrame ?? 'tortoiseshell', pose: d.glassesPose ?? 'open'},
  envelope: {stamp: d.envelopeStamp ?? 'domestic', address: d.envelopeAddress ?? 'handwritten', seal: d.envelopeSeal ?? 'sealed'},
  keys: {keys: Number(d.keysCount ?? '3') as 2 | 3 | 5, fob: d.keysFob ?? 'house tag'},
  'potted-plant': {plant: d.plantKind ?? 'succulent', pot: d.plantPot ?? 'terracotta'},
  money: {coins: Number(d.moneyCoins ?? '6') as 3 | 6, note: (d.moneyNote ?? '20') === 'none' ? false : (Number(d.moneyNote ?? '20') as 10 | 20 | 50), currency: d.moneyCurrency ?? 'euro'},
  postcard: {side: d.postcardSide ?? 'picture', picture: d.postcardPicture ?? 'sea'},
  calculator: {receipt: d.calculatorReceipt ?? 'short', display: d.calculatorDisplay ?? '128.50'},
  'exercise-book': {cover: d.exerciseCover ?? 'blue', open: d.exerciseOpen ?? false, paper: d.exercisePaper ?? 'squared', grade: d.exerciseGrade ?? '5', scale: d.exerciseScale ?? 'polish'},
  matchbox: {box: d.matchboxBox ?? 'open', burnt: d.matchboxBurnt ?? true},
  hourglass: {sand: d.hourglassSand ?? 'gold', amount: d.hourglassAmount ?? 'even'},
}) as const;
/** a baby on the way's looks (baby.ts) */
const babyOf = (d: P['desk']) => ({
  ultrasound: {frames: d.ultrasoundFrames ?? '3', curl: d.ultrasoundCurl ?? true}, 'pregnancy-test': {lines: d.testLines ?? 'two'},
  'baby-socks': {kind: d.sockKind ?? 'socks', colour: d.sockColour ?? 'mint'}, pacifier: {colour: d.pacifierColour ?? 'mint'}, rattle: {kind: d.rattleKind ?? 'ring'},
  'baby-bottle': {milk: d.bottleMilk ?? 'half'}, 'hospital-band': {colour: d.bandColour ?? 'pink'}, onesie: {colour: d.onesieColour ?? 'white', print: d.onesiePrint ?? 'star'},
  'baby-hat': {colour: d.hatColour ?? 'yellow'}, 'soft-toy': {kind: d.toyKind ?? 'bunny'},
}) as const;
/** whether any option differs from the defaults (the settings left out give them) */
const changed = (a: object, b: object) => JSON.stringify(a) !== JSON.stringify(b);

const deskOf = (d: P['desk']): SceneSettings => {
  const watch = {dial: d.watchDial ?? 'cream', strap: d.watchStrap ?? 'tan'} as const;
  // the Christmas objects' looks (xmas.ts); the lights' `on` and `twinkle` are how they begin
  const xmas = {
    'candy-cane': {stripes: d.caneStripes ?? 'red'}, present: {paper: d.presentPaper ?? 'red', ribbon: d.presentRibbon ?? 'gold'}, 'pine-sprig': {cone: d.sprigCone ?? true},
    bauble: {colour: d.baubleColour ?? 'red'}, 'fairy-lights': {bulbs: d.lightBulbs ?? 'multicolour', on: d.lightsOn ?? true, twinkle: d.lightsTwinkle ?? true},
  } as const;
  const things = thingsOf(d), baby = babyOf(d);
  // the pencil sketches' look, over each one's own (sketches.ts)
  const sk = {...(d.sketchSmudges && d.sketchSmudges !== 'as drawn' ? {smudges: d.sketchSmudges} : {}), ...(d.sketchCreased && d.sketchCreased !== 'as drawn' ? {creased: d.sketchCreased === 'creased'} : {})};
  const sketches = Object.keys(sk).length ? {'sketch-cup': sk, 'sketch-chair': sk, 'sketch-sparrow': sk} : {};
  const options: PropsSpec['propOptions'] = {badge: d.badgePhoto, coffee: d.coffeeSpill, wax: d.waxSpill ? d.waxSeed : false, watch, ...xmas, ...things, ...baby, ...sketches};
  const xmasLook = xmas['candy-cane'].stripes !== 'red' || xmas.present.paper !== 'red' || xmas.present.ribbon !== 'gold' || !xmas['pine-sprig'].cone || xmas.bauble.colour !== 'red' ||
    xmas['fairy-lights'].bulbs !== 'multicolour' || !xmas['fairy-lights'].on || !xmas['fairy-lights'].twinkle;
  // the badge alone changes nothing (theme.ts keeps the desk's own layout); coffee, wax, the watch's look, the Christmas objects', the desk things' and the baby things' do
  const anyOption = d.coffeeSpill || d.waxSpill || d.badgePhoto !== 'man' || watch.dial !== 'cream' || watch.strap !== 'tan' || xmasLook || changed(things, thingsOf({} as P['desk'])) || changed(baby, babyOf({} as P['desk'])) || Object.keys(sk).length > 0;
  const o = d.objects;
  const props: PropsSpec = o.layout === 'shuffled'
    ? {propSeed: o.seed, ...(o.alwaysOn.length ? {propsOn: o.alwaysOn as PropId[]} : {}), ...(o.neverOn.length ? {propsOff: o.neverOn as PropId[]} : {})}
    : o.layout === 'by hand'
      // by hand: exactly the list (hidden ones left out, each at its size), its sheets only those listed
      ? {props: [...o.placed.filter((p) => !p.hidden).map((p): PropSpot => ({id: p.object as PropId, x: p.x, y: p.y, rot: p.turnDegrees, ...(p.size && p.size !== 1 ? {scale: p.size} : {})})),
        ...(o.named as PropId[])], propSeed: o.seed, sheetsListed: true}
      : {};
  // the walnut desk's own layout is drawn by desk.ts as it always was: spill and badge options need
  // a layout of objects (shuffled or by hand), so they are left out there rather than failing
  const own = o.layout === "desk's own" && d.desk === 'walnut';
  const top = d.top.texture !== "desk's own wood" ? {top: {id: d.top.texture, palette: (d.top as {colour?: string}).colour ?? ''}} : {};
  return {desk: d.desk, ...props, ...(anyOption && !own ? {propOptions: options} : {}), ...top,
    ...(d.tallObjects === 'beside, as 16:9' ? {tallObjects: 'beside' as const} : {})};
};

type When = P['ambient']['moth']['when'];
const momentsOf = (w: When): Moments =>
  w.timing === 'spread over the film' ? {count: w.count, seed: w.seed} : {marks: [w.timing === 'when the character is drawn' ? 'character' : 'handwriting']};
/** the same for a `when` whose seed is a setting of its own (the cloud's, the lamp's, the draught's, the ring's) */
const momentsWith = (w: P['ambient']['cloud']['when'], seed: number): Moments =>
  w.timing === 'spread over the film' ? {count: w.count, seed} : {marks: [w.timing === 'when the character is drawn' ? 'character' : 'handwriting']};
/** a draught's look (what lifts, how) from its settings */
const draughtLook = (d: P['ambient']['draught']) => ({
  what: d.what === 'the page corner' ? 'page' as const : 'sheet' as const, ...(d.sheet !== 'first one that fits' ? {sheet: d.sheet} : {}),
  corner: d.corner, lift: d.lift, size: d.size, gust: d.gust,
});

/** `timed`: with the animation too (shavings falling, the moth); without, only the atmosphere
 *  (steam, the window light with its rain, lightning, the tea light burning) */
const ambientOf = (a: P['ambient'], timed = true): Ambient | undefined => {
  const out: Ambient = {};
  if (a.steam.on) out.steam = a.steam.strength;
  if (timed && a.shavings.on) out.shavings = {...momentsOf(a.shavings.when), radius: a.shavings.radius};
  if (a.window.on) {
    const w = a.window;
    out.window = {at: w.at.place === 'preset' ? w.at.preset : {x: w.at.x, y: w.at.y, angle: w.at.angle, size: w.at.size, skew: w.at.skew, ...(w.at.fromTheRight ? {mirror: true} : {})},
      shape: w.shape, strength: w.strength, seed: w.seed, ...(w.colour.from === 'own' ? {color: w.colour.colour} : {}),
      // what falls: snow (its own settings; no rain) or the rain
      ...(w.weather === 'snow'
        ? {weather: 'snow', snow: {amount: w.snowAmount, wind: w.wind, size: w.flakeSize, settle: w.settle, seed: w.snowSeed}}
        : w.rain === 'none' ? {} : {rain: w.rain})};
  }
  if (a.storm.on) out.storm = {...momentsOf(a.storm.when), strength: a.storm.strength};
  if (a.teaLight.on) out.candle = a.teaLight.strength;
  if (timed && a.moth.on) out.moth = {...momentsOf(a.moth.when), frames: a.moth.frames};
  if (a.beam?.on) out.beam = {from: a.beam.from, angle: a.beam.angle, width: a.beam.width, strength: a.beam.strength, color: a.beam.colour};
  if (a.dust?.on) out.dust = {count: a.dust.count, size: a.dust.size, drift: a.dust.drift, near: a.dust.nearMotes, seed: a.dust.seed};
  if (timed && a.phone?.on) out.phone = {...momentsOf(a.phone.when), message: a.phone.message, buzz: a.phone.buzz, glow: a.phone.glow, lit: a.phone.litFrames, clock: a.phone.clock};
  // a cloud's shadow, the lamp dipping, a draught lifting a corner, the coffee going down: all happen over time
  if (timed && a.cloud?.on) out.cloud = {...momentsWith(a.cloud.when, a.cloud.seed), size: a.cloud.size, strength: a.cloud.strength, speed: a.cloud.speed, from: a.cloud.from};
  if (timed && a.flicker?.on) out.flicker = {...momentsWith(a.flicker.when, a.flicker.seed), kind: a.flicker.kind, depth: a.flicker.depth};
  if (timed && a.draught?.on) out.draught = {...momentsWith(a.draught.when, a.draught.seed), ...draughtLook(a.draught)};
  if (timed && a.coffee?.on) {
    const c = a.coffee, marks = c.sipOn === 'both' ? ['character', 'handwriting'] : [c.sipOn === 'the character is drawn' ? 'character' : 'handwriting'];
    out.coffee = {from: c.from, to: c.to, cools: c.cools, tide: c.tide, steam: c.steam, ...(c.drain === 'a sip on each story mark' ? {drain: 'marks' as const, marks} : {drain: 'time' as const, ...(c.emptyAt !== 'keep' ? {empty: c.emptyAt} : {})}),
      ...(c.ring ? {ring: momentsWith(c.ringWhen, c.ringSeed)} : {})};
  }
  // the watch's time is part of the look (its hands are drawn whenever it is on the desk)
  const w = a.watch ?? {time: '21:40', seconds: 'tick'};
  if (w.time !== '21:40' || w.seconds !== 'tick') out.watch = {time: w.time, seconds: w.seconds};
  return Object.keys(out).length ? out : undefined;
};

/* ---------------- the film ---------------- */

const isFx = (it: DrawItem) => !!(it.erase || it.highlight || it.wash || it.scribble);
/** the schedule, never throwing on a settings object: should a trick still miss its target, the
 *  film is built again without the tricks (and, failing that, as one empty page) */
const safeSchedule = (steps: Step[], surface?: Surface) => {
  try {
    return {S: schedule(steps, [], {}, {surface}), steps};
  } catch {
    const plain = steps.map((st) => ({...st, left: st.left?.filter((it) => !isFx(it)), right: st.right?.filter((it) => !isFx(it))}));
    try {
      return {S: schedule(plain, [], {}, {surface}), steps: plain};
    } catch {
      const one: Step[] = [{id: 'first page', spread: steps[0]?.spread ?? 0, hold: 45}];
      return {S: schedule(one, [], {}, {surface}), steps: one};
    }
  }
};

/* ---------------- the scene: the film-level look, for a story to use ---------------- */

/** everything a BookFilm takes film-wide (the look of the scene), without the schedule */
export type SandboxScene = Omit<BookFilm, 'S' | 'spreads' | 'outro' | 'total' | 'voice' | 'music'>;
/** a saved sandbox scene file (scenes/<name>.json): the settings under `settings` */
export type SandboxSceneFile = {name?: string; savedAt?: string; layout?: string; atmosphere?: boolean; settings: unknown};
const isFile = (input: unknown): input is SandboxSceneFile =>
  !!input && typeof input === 'object' && 'settings' in input && !('mainObject' in input);
/** the settings of a settings object or of a saved scene file */
const settingsOf = (input: unknown): unknown => (isFile(input) ? input.settings : input);
/** the set (always), the atmosphere (`atmosphere`: the mood light and the standing ambient life)
 *  and, for the test film (`animated`), the animation on top: the film camera, shavings, the moth */
const sceneOf = (p: P, {atmosphere = false, animated = false}: {atmosphere?: boolean; animated?: boolean} = {}): SandboxScene => {
  const obj = objectOf(p.mainObject);
  const L = p.light;
  const camera = animated ? cameraOf(p.camera) : undefined;
  const ambient = atmosphere || animated ? ambientOf(p.ambient, animated) : undefined;
  return {
    ...(obj.paper ? {paper: obj.paper} : {}), ...(obj.sheets ? {sheets: obj.sheets} : {}), ...(obj.cover ? {cover: obj.cover} : {}),
    ...(obj.surface ? {surface: obj.surface} : {}),
    ...((atmosphere || animated) && L.light === 'mood light' ? {light: lookOf(L)} : {}),
    ...(camera ? {camera} : {}),
    // the framing goes with the camera: a film using a saved scene chooses its own
    ...(animated && (p.framing.zoom !== 1 || p.framing.x || p.framing.y) ? {framing: {zoom: p.framing.zoom, x: p.framing.x, y: p.framing.y}} : {}),
    ...(ambient ? {ambient} : {}),
    ...deskOf(p.desk),
    // the main object moved or resized on the desk (part of the set)
    ...(p.mainPlace.x || p.mainPlace.y || p.mainPlace.size !== 1 ? {place: {x: p.mainPlace.x, y: p.mainPlace.y, size: p.mainPlace.size}} : {}),
  };
};
/**
 * The scene these settings (or a saved scene file {name, savedAt, layout, atmosphere, settings})
 * describe, exactly as sandboxFilm puts it on the test film.
 * - Always, the set: the desk and every object on it (hand-placed x/y/turn, the shuffle's seed,
 *   always/never on, coffee, wax, badge photo), the main object or surface with its cover and
 *   options, paper, sheet count, band, ribbon. An object stays in the set even when its effect is
 *   atmosphere (the mug and the tea light lie there either way).
 * - With `atmosphere` (default: a file's own `atmosphere` flag, else off), the atmosphere: the mood
 *   light (look, where it comes from, aim) and the standing ambient life (steam, the window with its
 *   place, shape, strength, colour and rain, lightning, the tea light burning). Without it those
 *   fields are absent, so the film's own choices apply.
 * - Never the animation, which the film chooses: the camera, shavings falling, the moth, light or
 *   ambient changes at a move; nor the test film itself (moves, drawing, tricks, end card).
 * A story spreads it into its own film:
 *
 *   import scene from '../../../scenes/kitchen-night.json';
 *   const look = sandboxScene(scene); // or sandboxScene(scene, {atmosphere: false}) for the set alone
 *   const S = schedule(STEPS, NARRATION, VOICE, {surface: look.surface}); // a canvas wipe's length needs it
 *   export const FILM: BookFilm = {...look, S, spreads: 8, outro: 90, total: S.end + 90};
 *
 * The end card is a prop of <Book>, not of the film: sandboxOutroText(scene) gives it.
 */
export const sandboxScene = (input: unknown, opts: {atmosphere?: boolean} = {}): SandboxScene =>
  sceneOf(sandboxSchema.parse(settingsOf(input) ?? {}), {atmosphere: opts.atmosphere ?? (isFile(input) ? !!input.atmosphere : false)});
/** the end card (Book's outroText) these settings ask for, or undefined */
export const sandboxOutroText = (input: unknown): {title: string; sub?: string} | undefined => {
  const card = sandboxSchema.parse(settingsOf(input) ?? {}).pageMoves.endCard;
  return card.on && card.title.trim() ? {title: card.title, ...(card.subtitle.trim() ? {sub: card.subtitle} : {})} : undefined;
};

/** The test film for these settings (or a saved scene file): the steps, the schedule and the BookFilm. */
export const sandboxFilm = (input: unknown): BookFilm => {
  const p = sandboxSchema.parse(settingsOf(input) ?? {});
  const obj = objectOf(p.mainObject);
  const one = onePage(obj.surface);
  const moves = p.pageMoves.moves;
  // start far enough into the book that every move back has pages to go to
  let pos = 0, low = 0;
  for (const m of moves) if (m.move !== 'tear or wipe') { pos += (m.direction === 'back' ? -1 : 1) * m.spreads; low = Math.min(low, pos); }
  const start = -low;

  const figs = characterItems(p.drawing, one);
  const fig = figs.here;
  const textRaw = handwritingItem(p.drawing);
  const figSide: Side = one ? 'left' : p.drawing.characterPage;
  const textSide: Side = one ? 'left' : figSide === 'left' ? 'right' : 'left';
  const otherSide: Side = figSide === 'left' ? 'right' : 'left';
  const otherText: Side = one ? 'left' : textSide === 'left' ? 'right' : 'left';
  // every line of writing kept inside its page (the main object decides the room, see fitText)
  const text = textRaw.flatMap((t) => fitText(t, textSide, obj.paper, one));
  const lines = moreLineItems(p.drawing).flatMap((l) => {
    const side = l.other ? otherText : textSide;
    return fitText(l.item, side, obj.paper, one).map((item) => ({side, item}));
  });
  // the pencil tricks, each on its own page: the first (0) or the one page move n lands on
  const tricks = trickItems(p.pencilTricks, p.drawing, figs, {figSide, textSide, one, texts: text, lines});
  const tricksOn = (page: number) => tricks.filter((t) => t.page === page);
  /** a fresh page's drawing, on both sides or just the torn one, and the page's tricks (on a side
   *  not drawn again they work on what it still has) */
  const pageItems = (sides: Side[], page: number, fresh = true) => {
    const out: {left: DrawItem[]; right: DrawItem[]} = {left: [], right: []};
    if (fresh) for (const s of sides) {
      if (s === figSide) out[s].push(...fig);
      if (s === otherSide && figs.others.length) out[s].push(...figs.others);
      // objects from the drawing library on this page
      for (const ob of p.drawing.objects ?? []) {
        const side = one ? figSide : ob.page === 'other page' ? otherSide : figSide;
        if (side === s) out[s].push(...keepInside(placeObject(ob.object, ob.x, ob.y, ob.size, ob.mirror)));
      }
      if (s === textSide) out[s].push(...text);
      for (const l of lines) if (l.side === s) out[s].push(l.item);
    }
    for (const t of tricksOn(page)) out[t.side].push(...t.items);
    return out;
  };
  const base = {hold: p.pageMoves.holdAfterDrawing, pause: p.pageMoves.pauseBeforeDrawing, speed: p.drawing.drawingSpeed,
    ...(p.drawing.rightPageFirst && !one ? {rightFirst: true} : {})};
  /** a step's own timing and camera over the film's */
  type Own = {hold?: number; pause?: number; drawingSpeed?: number; camera?: P['pageMoves']['moves'][number]['camera']};
  const own = (o: Own | undefined): Partial<Step> => {
    const cam = moveCameraOf(o?.camera);
    return {...((o?.hold ?? -1) >= 0 ? {hold: o!.hold} : {}), ...((o?.pause ?? -1) >= 0 ? {pause: o!.pause} : {}),
      ...((o?.drawingSpeed ?? 0) > 0 ? {speed: o!.drawingSpeed} : {}), ...(cam ? {camera: cam} : {})};
  };
  const steps: Step[] = [{id: 'first page', spread: start, ...base, ...own(p.pageMoves.firstPage), ...pageItems(['left', 'right'], 0)}];
  const drawn = new Set<number>([start]);
  let at = start;
  moves.forEach((m, i) => {
    const id = `move ${i + 1}`;
    if (m.move === 'tear or wipe') {
      const cut = m.cut === 'as main object' ? undefined : m.cut;
      const wipe: Wipe | undefined = obj.surface?.kind === 'canvas' ? m.wipe : undefined;
      // a one-page object tears its one sheet; a canvas wipe clears both sides of a spread drawing
      const sides: Side[] = one || obj.surface?.kind === 'canvas' ? ['left', 'right'] : [m.side];
      const items = pageItems(sides, i + 1);
      // tricks on the side not torn work on what it still has
      steps.push({id, spread: at, ...base, ...own(m), tear: {side: m.side, ...(m.frames ? {frames: m.frames} : {}), ...(cut ? {cut} : {}), ...(wipe ? {wipe} : {})}, ...items});
      return;
    }
    const sign = m.direction === 'back' ? -1 : 1;
    at += sign * m.spreads;
    const move: Partial<Step> = m.move === 'page change'
      ? {flip: m.framesPerTurn, flipGap: m.framesBetweenTurns, ...(m.asOneBlock ? {jump: true} : {})}
      : m.move === 'flip-through'
        ? {flipThrough: {sheets: m.sheets, perSheet: m.pagesPerSheet, frames: m.frames}}
        : {bulk: {frames: m.frames, ...(m.pages ? {pages: m.pages} : {})}};
    // a page seen before keeps its drawing (tricks asked for on it work on what is there); a new one is drawn
    const fresh = !drawn.has(at);
    drawn.add(at);
    steps.push({id, spread: at, ...base, ...move, ...own(m), ...pageItems(['left', 'right'], i + 1, fresh)});
  });
  // later changes of the ambient levels, each as its move's step begins (two at one move merge)
  const A = p.ambient;
  let win = A.window.on ? A.window.strength : 0;
  for (const c of ambientChanges(A).slice().sort((x, y) => x.atMove - y.atMove)) {
    const step = steps[Math.min(steps.length - 1, c.atMove)];
    const ch = ambientChangeOf(A, c, win);
    if (ch.window?.strength !== undefined) win = ch.window.strength;
    const was = step.ambient;
    step.ambient = was ? {...was, ...ch, ...(was.window || ch.window ? {window: {...was.window, ...ch.window}} : {})} : ch;
  }
  // the light: from frame 0, and changes as moves' steps begin (a later one at the same move wins)
  const L = p.light;
  if (L.light === 'mood light') {
    for (const c of [...(L.change.change === 'at a move' ? [L.change] : []), ...(L.moreChanges ?? [])]) {
      const step = steps[Math.min(steps.length - 1, c.atMove)];
      step.light = {...lookOf(c), moodFade: c.fadeFrames, moodLead: c.leadFrames};
    }
  }
  // a shaky hand: each step's drawings redrawn as unsteady as its place between the first page and
  // the last move asks (shaky.ts; the same wobble every frame, handwriting left as it is)
  const sh0 = p.drawing.shakiness, sh1 = p.drawing.shakinessAtEnd < 0 ? sh0 : p.drawing.shakinessAtEnd;
  if (sh0 > 0 || sh1 > 0) steps.forEach((st, i) => {
    const k = steps.length > 1 ? i / (steps.length - 1) : 0, a = sh0 + (sh1 - sh0) * k;
    if (st.left) st.left = shaky(st.left, a, i);
    if (st.right) st.right = shaky(st.right, a, i);
  });
  const {S, steps: used} = safeSchedule(steps, obj.surface);
  return {
    S, spreads: Math.max(...used.map((s) => s.spread)) + 1, outro: p.pageMoves.endFrames, total: S.end + p.pageMoves.endFrames,
    ...sceneOf(p, {atmosphere: true, animated: true}),
    // the drawing tool: the pencil as always, or a fine brush, at its size
    ...(p.drawing.tool !== 'pencil' || p.drawing.toolSize !== 1 ? {tool: {kind: p.drawing.tool, size: p.drawing.toolSize, ...paintFrom(p.drawing)}} : {}),
  };
};

/** the brush's paint from the drawing settings (none for 'pencil lines'); -1 keeps the paint's own value */
const paintFrom = (d: P['drawing']): {paint?: Paint} => {
  if (d.tool !== 'brush' || d.paint === 'pencil lines') return {};
  const own = (v: number) => (v < 0 ? undefined : v);
  const paint: Paint = {style: d.paint, line: d.paintLine, fills: d.paintFills, seed: d.paintSeed,
    width: own(d.brushWidth), taper: own(d.brushTaper), pressure: own(d.brushPressure), bristles: own(d.bristles), dryness: own(d.dryBrush),
    opacity: own(d.paintOpacity), edge: own(d.paintEdge), impasto: own(d.impasto)};
  for (const k of Object.keys(paint) as (keyof Paint)[]) if (paint[k] === undefined) delete paint[k];
  return {paint};
};

/** the composition's length follows the film these settings build */
export const sandboxMetadata: CalculateMetadataFunction<SandboxProps> = ({props}) => ({durationInFrames: sandboxFilm(props).total});

export const Sandbox: React.FC<SandboxProps & {layout?: BookLayout}> = ({layout = 'wide', ...props}) => {
  const key = JSON.stringify(props);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const film = React.useMemo(() => sandboxFilm(props), [key]);
  const card = props.pageMoves?.endCard;
  return <Book film={film} layout={layout} {...(card?.on && card.title.trim() ? {outroText: {title: card.title, ...(card.subtitle.trim() ? {sub: card.subtitle} : {})}} : {})} />;
};
export const SandboxTall: React.FC<SandboxProps> = (props) => <Sandbox {...props} layout="tall" />;

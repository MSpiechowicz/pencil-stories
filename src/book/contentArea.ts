// The part of a page that text and drawings may take, the same on every page so a spread is
// symmetric: on ruled and margin paper the red margin sits 96-99 in from each page's OUTER edge
// (Book.tsx), so both pages keep x 120..880 — 21 past the red margin, 120 from the spine. Without a
// red margin (plain, grid, dots) the same area keeps the spreads alike. A one-page object (a pad,
// loose sheets, a canvas) has no spine side and uses the same area.
import type {DrawItem} from '../pencil/draw';
import {writtenWidth} from '../pencil/draw';
import {getBoundingBox, translatePath} from '@remotion/paths';

export const CONTENT_X0 = 120;
export const CONTENT_X1 = 880;

/** the across extent of one drawn item (paths by their bounding box, text by its letters), or null */
export const itemSpan = (it: DrawItem): [number, number] | null => {
  if (it.erase || it.highlight || it.wash || it.scribble) return null;
  if (it.text !== undefined && it.x !== undefined) {
    const w = writtenWidth({text: it.text, size: it.size ?? 56});
    return it.center ? [it.x - w / 2, it.x + w / 2] : [it.x, it.x + w];
  }
  if (!it.d) return null;
  try { const b = getBoundingBox(it.d); return [b.x1 - (it.w ?? 5) / 2, b.x2 + (it.w ?? 5) / 2]; } catch { return null; }
};

/** the items that reach outside the content area by more than `slack` units, with how far */
export const outsideContent = (items: DrawItem[], slack = 4): {item: DrawItem; from: number; to: number}[] =>
  items.flatMap((item) => {
    const s = itemSpan(item);
    return s && (s[0] < CONTENT_X0 - slack || s[1] > CONTENT_X1 + slack) ? [{item, from: s[0], to: s[1]}] : [];
  });

/** a group of items (one figure, one drawing) moved sideways just enough to sit inside the content
 *  area; wider than the area: centred on it */
export const keepInside = (items: DrawItem[]): DrawItem[] => {
  let x0 = Infinity, x1 = -Infinity;
  for (const it of items) { const s = itemSpan(it); if (s) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[1]); } }
  if (!Number.isFinite(x0)) return items;
  const dx = x1 - x0 > CONTENT_X1 - CONTENT_X0 ? (CONTENT_X0 + CONTENT_X1) / 2 - (x0 + x1) / 2
    : x0 < CONTENT_X0 ? CONTENT_X0 - x0 : x1 > CONTENT_X1 ? CONTENT_X1 - x1 : 0;
  if (Math.abs(dx) < 0.5) return items;
  return items.map((it) => ({...it,
    ...(it.d ? {d: translatePath(it.d, dx, 0)} : {}),
    ...(it.text !== undefined && it.x !== undefined ? {x: it.x + dx} : {}),
    ...(it.pivot ? {pivot: {x: it.pivot.x + dx, y: it.pivot.y}} : {})}));
};

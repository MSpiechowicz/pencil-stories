// The tool that draws on the pages: a pencil like the desk's own (yellow, facets, metal ferrule,
// pink eraser, bare-wood cone, graphite point) or a fine brush (lacquered handle, crimped ferrule,
// a pointed tip wet with ink), its point where the drawing is, held leaning up and to the right,
// lit from the top left, with its own soft shadow on the paper that falls further from it the
// higher it lifts off the page.
//
// It is drawn once, over the whole main object (Book.tsx ToolLayer), never inside a page: a page
// drawn later (the facing page, a ring binding, a surface's next layer) can never cover it. The
// pages that draw (Book.tsx Page, Surfaces.tsx Ink) only say where its point is, in book units,
// through ToolCtx while they render; the layer after them draws it.
import React from 'react';
import {shadowAt} from './desk';
import {INK} from '../pencil/art';
import type {Paint} from '../pencil/paint';

/** which tool, and how big (1: the pencil as the films have it, 0.5 to 2); a brush with `paint`
 *  lays the drawings down in paint (pencil/paint.ts) instead of pencil lines */
export type Tool = {kind?: 'pencil' | 'brush'; size?: number; paint?: Paint};
export type ToolPt = {x: number; y: number};
/** the points the pages put the tool at this frame (book units), collected while they render */
export const ToolCtx = React.createContext<{pts: ToolPt[]} | null>(null);

const ANGLE = -62; // leaning up and to the right, as a right hand holds it
const n2 = (v: number) => v.toFixed(2);

/** the pencil along +x from its point at 0 (the desk pencil's drawing, reversed) */
const PENCIL = (() => {
  const cone = 80, body = 270, fer = 46, era = 52, w = 14;
  const b0 = cone, b1 = cone + body, f1 = b1 + fer, e1 = f1 + era;
  return {len: e1, svg: `
    <path d="M${b0} ${-w} L0 0 L${b0} ${w}Z" fill="#e7c9a0"/>
    <path d="M${b0} ${-w} Q${b0 - 6} ${-w / 2} ${b0} 0 Q${b0 - 6} ${w / 2} ${b0} ${w}" fill="#e2a22c"/>
    <path d="M${b0} ${-w} L0 0 L${b0} ${-w / 3}Z" fill="#fff" opacity=".22"/>
    <path d="M28 -5 L0 0 L28 5Z" fill="#33363b"/><path d="M28 -5 L0 0 L28 -1.5Z" fill="#6a6e75"/>
    <rect x="${b0}" y="${-w}" width="${body}" height="${2 * w}" fill="#e2a22c"/>
    <rect x="${b0}" y="${-w}" width="${body}" height="9" fill="#fff" opacity=".24"/>
    <rect x="${b0}" y="${w - 9}" width="${body}" height="9" fill="#000" opacity=".13"/>
    <path d="M${b0} ${-w / 3} H${b1} M${b0} ${w / 3} H${b1}" stroke="#b87f17" stroke-opacity=".45" stroke-width="1.6"/>
    <rect x="${b1}" y="${-w}" width="${fer}" height="${2 * w}" fill="#b9bcc0"/>
    <rect x="${b1}" y="${-w}" width="${fer}" height="8" fill="#fff" opacity=".4"/>
    <rect x="${b1 + 6}" y="${-w}" width="4" height="${2 * w}" fill="#8f9398"/><rect x="${f1 - 10}" y="${-w}" width="4" height="${2 * w}" fill="#8f9398"/>
    <rect x="${f1 - 2}" y="${-w}" width="${era + 2}" height="${2 * w}" rx="8" fill="#e58a8a"/>
    <rect x="${f1}" y="${-w}" width="${era - 6}" height="8" rx="4" fill="#fff" opacity=".28"/>`};
})();

/** the fine brush along +x from its point at 0, its tip wet with `ink` */
const BRUSH = (ink: string) => {
  const tip = 72, fer = 58, handle = 330;
  const f0 = tip, f1 = tip + fer, h1 = f1 + handle;
  return {len: h1, svg: `
    <path d="M0 0 C18 -2 40 -9 ${f0} -8 L${f0} 8 C40 9 18 2 0 0Z" fill="#c9a46a"/>
    <path d="M0 0 C14 -1.5 26 -5 38 -6 L38 6 C26 5 14 1.5 0 0Z" fill="${ink}"/>
    <path d="M6 -0.6 C20 -3 34 -6 ${f0} -6.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" fill="none"/>
    <rect x="${f0}" y="-9" width="${fer}" height="18" rx="2" fill="#b9bcc0"/>
    <rect x="${f0}" y="-9" width="${fer}" height="5" fill="#fff" opacity=".45"/>
    <path d="M${f0 + 14} -9 V9 M${f0 + 20} -9 V9" stroke="#8f9398" stroke-width="1.6"/>
    <path d="M${f1} -10 L${h1 - 30} -6.5 Q${h1} -6 ${h1} 0 Q${h1} 6 ${h1 - 30} 6.5 L${f1} 10Z" fill="#8a2f2a"/>
    <path d="M${f1} -10 L${h1 - 30} -6.5 L${h1 - 30} -3.5 L${f1} -5Z" fill="#fff" opacity=".28"/>
    <path d="M${f1} 6 L${h1 - 30} 4 L${h1 - 30} 6.5 L${f1} 10Z" fill="#000" opacity=".18"/>`};
};

/** the tool with its point at x, y (book units); `turn`: the light's turn (desk.ts shadowAt) */
export const ToolAt: React.FC<{x: number; y: number; tool?: Tool; turn: number; ink?: string}> = ({x, y, tool, turn, ink = INK}) => {
  const s = Math.min(2, Math.max(0.5, tool?.size ?? 1));
  const t = tool?.kind === 'brush' ? BRUSH(ink) : PENCIL;
  const a = (ANGLE * Math.PI) / 180;
  // the shadow: the tool's outline on the paper, leaving the point and falling further off along
  // it as it rises from the page (a skewed band, blurred)
  const L = t.len * s, hw = (tool?.kind === 'brush' ? 9 : 14) * s;
  const [sx, sy] = shadowAt(22 * s, 30 * s, turn);
  const ax = Math.cos(a), ay = Math.sin(a), nx = -ay, ny = ax;
  const P = (along: number, side: number, k: number) => `${n2(x + ax * along + nx * side + sx * k)} ${n2(y + ay * along + ny * side + sy * k)}`;
  const shadow = `M${P(0, 0, 0)} L${P(L * 0.17, -hw, 0.17)} L${P(L, -hw, 1)} L${P(L, hw, 1)} L${P(L * 0.17, hw, 0.17)}Z`;
  return (
    <g pointerEvents="none">
      <path d={shadow} fill="#1a1008" opacity={0.26} filter="url(#dk-cast)" />
      <g transform={`translate(${n2(x)} ${n2(y)}) rotate(${ANGLE}) scale(${n2(s)})`} dangerouslySetInnerHTML={{__html: t.svg}} />
    </g>
  );
};

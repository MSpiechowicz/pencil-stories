// The eraser and the marker of the pencil's tricks (effects.ts), drawn over the open book so they
// pass over the facing page and the gutter like real objects. The eraser is the very one lying on
// the desk (desk.ts eraserBody, without its crumbs), its rubbing end on the eraser's run; the marker
// is the mockup's. Both glide in from below the page and away again, fading at the far ends, a
// little bigger while in the air, and cast their shadows away from the scene's light.
import React from 'react';
import type {Pt, Slot} from './draw';
import {eraserPose, markerPose, tint, type Pose} from './effects';
import {fxOf} from './FxLayer';
import {eraserBody, shadowAt} from '../book/desk';

/** the mockup's marker colours: ink and the body that goes with it */
const BODY: Record<string, string> = {'#ffe14d': '#f3c91c', '#a5e86c': '#6fc234', '#ff9ec4': '#ee5f98', '#8fd4ff': '#3d9fe0', '#ffb65c': '#ee8a1c'};
const n4 = (v: number) => v.toFixed(4);

const Eraser: React.FC<{p: Pose; dx: number; turn: number}> = ({p, dx, turn}) => {
  // the eraser's middle sits 92 units from its bare (rubbing) end, along its length
  const a = (p.rot * Math.PI) / 180;
  const x = dx + p.x + 92 * Math.cos(a);
  const y = p.y + 92 * Math.sin(a);
  return (
    <g transform={`translate(${n4(x)} ${n4(y)}) scale(${n4(1 + 0.05 * p.lift)})`} opacity={n4(p.opacity)}
      dangerouslySetInnerHTML={{__html: eraserBody(Number(p.rot.toFixed(4)), turn)}} />
  );
};

const Marker: React.FC<{p: Pose; dx: number; turn: number; color: string}> = ({p, dx, turn, color}) => {
  // the shadow falls away from the light on the page, further while the marker is in the air;
  // written in the marker's own (turned) frame
  const [gx, gy] = shadowAt(8 + 10 * p.lift, 12 + 14 * p.lift, turn);
  const a = (-p.rot * Math.PI) / 180;
  const sx = gx * Math.cos(a) - gy * Math.sin(a);
  const sy = gx * Math.sin(a) + gy * Math.cos(a);
  return (
    <g transform={`translate(${n4(dx + p.x)} ${n4(p.y)}) scale(${n4(1 + 0.05 * p.lift)}) rotate(${n4(p.rot)})`} opacity={n4(p.opacity)}>
      <rect x={34} y={-34} width={330} height={68} rx={18} fill="#1a1008" opacity={0.3} transform={`translate(${n4(sx)} ${n4(sy)})`} filter="url(#dk-cast)" />
      <path d="M0 -20 L34 -30 L34 30 L0 20Z" fill={color} />
      <rect x={34} y={-34} width={56} height={68} rx={6} fill="#3b3b3b" />
      <rect x={90} y={-34} width={274} height={68} rx={16} fill={BODY[color.toLowerCase()] ?? tint(color, '#000000', 0.18)} />
      <rect x={90} y={-34} width={274} height={20} rx={10} fill="#fff" opacity={0.3} />
      <rect x={90} y={16} width={274} height={18} rx={9} fill="#000" opacity={0.12} />
    </g>
  );
};

/**
 * The tools at work on the open spread at `frame`: `pages` are its two pages' slots with each
 * page's x offset in the book; `offY`: how far below the page they come from (page units).
 * Nothing at all when no tool is out.
 */
export const Tools: React.FC<{pages: {slots: Slot[]; dx: number}[]; frame: number; turn: number; offY: number}> = ({pages, frame, turn, offY}) => {
  const out: React.ReactNode[] = [];
  for (const {slots, dx} of pages) {
    for (const s of slots) {
      if (frame < s.start || frame >= s.end || !(s.item.erase || s.item.highlight)) continue;
      const fx = fxOf(slots).get(s);
      if (!fx) continue;
      const off: Pt = {x: fx.box.x1 + 300, y: offY};
      if (fx.kind === 'erase') {
        const p = eraserPose(fx, s, frame, off);
        if (p) out.push(<Eraser key={`e${s.i}`} p={p} dx={dx} turn={turn} />);
      } else if (fx.kind === 'highlight') {
        let p = markerPose(fx, s, frame, off);
        const h = fx.host;
        if (p && h.rot) {
          // on a tilted line the marker turns with it, about the line's pivot
          const px = h.pivot?.x ?? h.x!;
          const py = h.pivot?.y ?? h.y!;
          const r = (h.rot * Math.PI) / 180;
          p = {...p, x: px + (p.x - px) * Math.cos(r) - (p.y - py) * Math.sin(r), y: py + (p.x - px) * Math.sin(r) + (p.y - py) * Math.cos(r), rot: p.rot + h.rot};
        }
        if (p) out.push(<Marker key={`m${s.i}`} p={p} dx={dx} turn={turn} color={fx.o.color ?? '#ffe14d'} />);
      }
    }
  }
  return out.length ? <>{out}</> : null;
};

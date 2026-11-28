// The pencil's tricks drawn on a page (geometry and timing in effects.ts; the eraser and the marker
// themselves are in Tools.tsx, over the whole book). A page with any effect is drawn in two layers:
// under the ink the washes, the highlights and what erasing leaves (a faint ghost and a graphite
// smudge); then the ink in drawing order, with each scribble and each erase's crumbs in its place,
// so whatever is drawn later lies on top. Everything an erase rubs out sits inside that erase's
// mask: white, minus the eraser's run revealed as it goes, minus (at the very end) the whole area,
// so nothing of it is left. Every id carries the page's `idPrefix`.
import React from 'react';
import type {DrawItem, Pt, Slot} from './draw';
import {HAND_FONT} from './fonts';
import {INK} from './art';
import {approxWidth, fxKind, markAt, resolvePage, rubAt, rubU, scribbleAt, seg, smooth, spread, phases, type Fx, type Measure} from './effects';

/* ---------------- measuring handwriting ---------------- */

const WIDTHS = new Map<string, number>();
let ctx: CanvasRenderingContext2D | null | undefined;
let missed = false;
/** the real width of handwriting in the loaded font (as the SVG text will be laid out); before the
 *  font is ready, the average advance, and nothing measured then is kept */
const measure: Measure = Object.assign((s: string, it: DrawItem) => {
  if (!s) return 0;
  const font = `${it.weight ?? 700} ${it.size ?? 56}px "${HAND_FONT}"`;
  const key = `${font}|${s}`;
  const w = WIDTHS.get(key);
  if (w !== undefined) return w;
  if (typeof document === 'undefined') { missed = true; return approxWidth(s, it); }
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx || !document.fonts.check(font)) { missed = true; return approxWidth(s, it); }
  ctx.font = font;
  const m = ctx.measureText(s).width;
  WIDTHS.set(key, m);
  return m;
}, {stable: () => !missed});

/** every effect on a page, against what lies before it (see effects.ts resolvePage) */
export const fxOf = (slots: Slot[]): Map<Slot, Fx> => {
  missed = false;
  return resolvePage(slots, measure);
};

/** where the pencil is on a scribble (for pencilAt), or undefined when the page has none */
export const fxTip = (slots: Slot[]) =>
  slots.some((s) => s.item.scribble)
    ? (s: Slot, f: number): Pt | null => { const e = fxOf(slots).get(s); return e?.kind === 'scribble' ? scribbleAt(e, s, f).tip : null; }
    : undefined;

/** an offset turned with the light (desk.ts shadowAt) */
const sh = (dx: number, dy: number, turn: number) =>
  turn === 0 ? [dx, dy] : [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];
const n4 = (v: number) => v.toFixed(4);
const BIG = {x: -4000, y: -4000, width: 9000, height: 12000};

/** the plain line or text of one slot, as Strokes draws it */
export type StrokeOf = (s: Slot, frame: number, idPrefix: string) => React.ReactNode;

export const FxStrokes: React.FC<{frame: number; slots: Slot[]; idPrefix: string; turn: number; stroke: StrokeOf}> = ({frame, slots, idPrefix: pre, turn, stroke}) => {
  const fx = fxOf(slots);
  // the erases begun by now, by the slots they rub
  const rubbed = new Map<number, Slot[]>();
  for (const s of slots) {
    const e = fx.get(s);
    if (e?.kind !== 'erase' || frame < s.start) continue;
    for (const j of e.hits) rubbed.set(j, [...(rubbed.get(j) ?? []), s]);
  }
  const wrap = (j: number, node: React.ReactNode) =>
    (rubbed.get(j) ?? []).reduce<React.ReactNode>((n, e) => <g mask={`url(#${pre}er${e.i})`}>{n}</g>, node);
  const defs: React.ReactNode[] = [];
  const under: React.ReactNode[] = [];
  const ink: React.ReactNode[] = [];
  slots.forEach((s, j) => {
    if (frame < s.start) return;
    const e = fx.get(s);
    const kind = fxKind(s.item);
    if (!kind) { ink.push(<React.Fragment key={s.i}>{wrap(j, stroke(s, frame, pre))}</React.Fragment>); return; }
    if (!e) return; // its target is not on this page (torn out with an earlier sheet)
    const id = `${pre}${kind[0]}${s.i}`;
    if (e.kind === 'erase') {
      const u = rubU(e, s, frame);
      const at = rubAt(e.rub, u);
      const dash = {strokeDasharray: `${n4(at.len)} ${n4(e.rub.total + 200)}`};
      const trace = e.o.trace !== false;
      defs.push(
        <mask key={`m${s.i}`} id={`${pre}er${s.i}`} maskUnits="userSpaceOnUse" {...BIG}>
          <rect {...BIG} fill="#fff" />
          {at.len > 0.01 && <path d={e.rub.d} fill="none" stroke="#000" strokeWidth={62} strokeLinecap="round" strokeLinejoin="round" {...dash} />}
          {/* the last specks go with the final strokes */}
          <rect x={e.box.x0 - 6} y={e.box.y0 - 6} width={e.box.x1 - e.box.x0 + 12} height={e.box.y1 - e.box.y0 + 12} fill="#000" opacity={n4(smooth(seg(u, 0.86, 1)))} />
        </mask>,
      );
      if (trace) {
        defs.push(<filter key={`f${s.i}`} id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={12} /></filter>);
        const plain = e.hits.filter((h) => !fxKind(slots[h].item));
        under.push(<React.Fragment key={s.i}>{wrap(j, (
          <g key={s.i}>
            <g opacity={n4(0.07 * smooth(seg(u, 0, 0.25)))}>{plain.map((h) => stroke(slots[h], s.start, `${id}g`))}</g>
            {at.len > 0.01 && <path d={e.rub.d} fill="none" stroke={INK} strokeWidth={66} strokeLinecap="round" strokeLinejoin="round" opacity={0.045} filter={`url(#${id}b)`} {...dash} />}
          </g>
        ))}</React.Fragment>);
      }
      if (e.crumbs.length) {
        const {io, work} = phases(e, s.end - s.start);
        if (e.crumbs.some((c) => c.big)) defs.push(<filter key={`c${s.i}`} id={`${id}c`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={2} /></filter>);
        const [ox, oy] = sh(2.5, 3.5, turn);
        ink.push(<React.Fragment key={s.i}>{wrap(j, (
          <g>
            {e.crumbs.map((c, k) => {
              const o = 0.9 * smooth((frame - (s.start + io + c.at * work)) / 6);
              if (o <= 0) return null;
              if (c.r) return <circle key={k} cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r={c.r.toFixed(1)} fill={c.col} opacity={n4(o)} />;
              return (
                <g key={k} opacity={n4(o)}>
                  {c.big && <path d={c.d} fill="none" stroke="#2a1c10" strokeOpacity={0.4} strokeWidth={c.sw.toFixed(1)} strokeLinecap="round" transform={`translate(${n4(ox)} ${n4(oy)})`} filter={`url(#${id}c)`} />}
                  <path d={c.d} fill="none" stroke={c.col} strokeWidth={c.sw.toFixed(1)} strokeLinecap="round" />
                  {c.big && <path d={c.d} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={(c.sw * 0.3).toFixed(1)} strokeLinecap="round" transform="translate(-1 -1.4)" />}
                </g>
              );
            })}
          </g>
        ))}</React.Fragment>);
      }
    } else if (e.kind === 'highlight') {
      const p = markAt(e, s, frame);
      const h = e.host;
      const turnText = h.rot ? `rotate(${h.rot} ${h.pivot?.x ?? h.x} ${h.pivot?.y ?? h.y})` : undefined;
      if (p > 0) {
        under.push(<React.Fragment key={s.i}>{wrap(j, (
          <path key={s.i} d={e.mk.d} fill="none" stroke={e.o.color ?? '#ffe14d'} strokeWidth={e.mk.w} opacity={0.72} transform={turnText}
            strokeDasharray={`${n4(p * e.mk.len)} ${n4(e.mk.len + 20)}`} style={{mixBlendMode: 'multiply'}} />
        ))}</React.Fragment>);
      }
    } else if (e.kind === 'wash') {
      const {d, bb, o, R, seed} = e.wg;
      const a = seg(frame - s.start, 0, s.end - s.start);
      const r = R * spread(a);
      const color = e.o.color ?? '#f4b53f';
      const reg = (p: number) => ({filterUnits: 'userSpaceOnUse', x: bb.x0 - p, y: bb.y0 - p, width: bb.x1 - bb.x0 + 2 * p, height: bb.y1 - bb.y0 + 2 * p});
      defs.push(
        <React.Fragment key={`w${s.i}`}>
          {/* the water: a growing disc, its edge torn by noise (fixed in page space, so it does not boil) */}
          <filter id={`${id}f`} {...reg(160)}>
            <feTurbulence type="fractalNoise" baseFrequency={0.011} numOctaves={3} seed={seed} />
            <feDisplacementMap in="SourceGraphic" scale={110} xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation={5} />
          </filter>
          {/* uneven pigment: a patchy second layer of the same colour */}
          <filter id={`${id}t`} {...reg(20)}>
            <feTurbulence type="fractalNoise" baseFrequency="0.007 0.012" numOctaves={3} seed={seed + 1} />
            <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.9 0 0 0 -0.62" />
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
          {e.o.rough && (
            <filter id={`${id}e`} {...reg(60)}>
              <feTurbulence type="fractalNoise" baseFrequency={0.02} numOctaves={3} seed={seed + 2} />
              <feDisplacementMap in="SourceGraphic" scale={34} xChannelSelector="R" yChannelSelector="G" />
              <feGaussianBlur stdDeviation={2.5} />
            </filter>
          )}
          <mask id={`${id}m`} maskUnits="userSpaceOnUse" {...BIG}>
            <g filter={e.o.rough ? `url(#${id}e)` : undefined}><path d={d} fill="#fff" /></g>
          </mask>
        </React.Fragment>,
      );
      under.push(<React.Fragment key={s.i}>{wrap(j, (
        <g key={s.i} mask={`url(#${id}m)`} style={{mixBlendMode: 'multiply'}}>
          {r > 0.05 && <circle cx={n4(o.x)} cy={n4(o.y)} r={n4(r)} fill={color} opacity={e.o.opacity ?? 0.5} filter={`url(#${id}f)`} />}
          <rect x={bb.x0 - 20} y={bb.y0 - 20} width={bb.x1 - bb.x0 + 40} height={bb.y1 - bb.y0 + 40} fill={color} filter={`url(#${id}t)`} opacity={n4(0.3 * smooth(seg(a, 0.45, 1)))} />
          {/* pigment settling where the water stopped */}
          <path d={d} fill="none" stroke={color} strokeWidth={22} opacity={n4(0.3 * smooth(seg(a, 0.7, 1)))} />
        </g>
      ))}</React.Fragment>);
    } else {
      const {zp, sp} = scribbleAt(e, s, frame);
      const color = e.o.color ?? s.item.color ?? INK;
      const zl = rubAt(e.scr.zig, zp).len;
      ink.push(<React.Fragment key={s.i}>{wrap(j, (
        <g>
          {zl > 0.01 && <path d={e.scr.zig.d} fill="none" stroke={color} strokeWidth={s.item.w ?? 8.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.92}
            strokeDasharray={`${n4(zl)} ${n4(e.scr.zig.total + 50)}`} />}
          {sp > 0 && <path d={e.scr.slashD} fill="none" stroke={color} strokeWidth={11} strokeLinecap="round"
            strokeDasharray={`${n4(sp * e.scr.slashLen)} ${n4(e.scr.slashLen + 50)}`} />}
          {e.scr.dust.map((c, k) => {
            const o = 0.45 * smooth((zp - c.at) / 0.1);
            return o > 0 ? <circle key={k} cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r={c.r.toFixed(1)} fill={color} opacity={n4(o)} /> : null;
          })}
        </g>
      ))}</React.Fragment>);
    }
  });
  return (
    <>
      <defs>{defs}</defs>
      {under}
      {ink}
    </>
  );
};

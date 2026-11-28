// The scene's editing layer, over the real film (Player): click an object or the main object to
// select it; drag it to move it; drag just outside a corner to turn it (Shift: 15° steps); drag a
// corner square to resize it; the button in its middle locks it. Arrows nudge (Shift: 50), +/-
// resize, L locks, Delete takes an object off, Esc lets go. Clicking the scene never plays it.
// Everything is in the film's own book units (model.ts viewAt / toScene), at the film's first
// frame, which is what the stopped player shows.
import React from 'react';
import {placePoint, PLACE_C} from '../book/camera';
import {reachOf, surfaceOf} from '../book/surface';
import {extentOf, hitEntry, viewAt, type Entry, type Info, type P} from './model';
import {LINKS} from './links';

const SCALE = 1.004; // Book.tsx scales the whole picture about its middle
const BOOK_REACH = {l: 1056, r: 1056, y0: -34, y1: 1356};

/* ---------------- the icons and the cursors ---------------- */

const ROT_ICON = (c: string, w = 4.5, hw = 2) => `<path d="M0 -13 A13 13 0 1 1 -11.26 -6.5" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M-7.6 -12.6 L-16.2 -9.3 L-6.3 -3.6Z" fill="${c}" stroke="${c}" stroke-width="${hw}" stroke-linejoin="round"/>`;
const LOCK_ICON = (c: string, open: boolean) => `<rect x="-9" y="-2" width="18" height="14" rx="2.5" fill="${c}"/><path d="${open ? 'M-5.5 -2 V-9 A5.5 5.5 0 0 1 5.5 -9 V-6.5' : 'M-5.5 -2 V-7 A5.5 5.5 0 0 1 5.5 -7 V-2'}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`;
/** the turning and resizing cursors, 44 px, dark with a white outline, set by class */
const CURSOR_CSS = (() => {
  const svg = (inner: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="-22 -22 44 44">${inner}</svg>`)}") 22 22`;
  const rot = `<g transform="translate(1.5 1) scale(.85)">${ROT_ICON('#fff', 9.4, 6.5)}${ROT_ICON('#1f2328', 4.2)}</g>`;
  const dbl = (deg: number) => { const a = (c: string, w: number) => `<g transform="rotate(${deg})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="M-11 -11 L11 11"/><path d="M-11 -2 L-11 -11 L-2 -11 M11 2 L11 11 L2 11"/></g>`; return a('#fff', 8) + a('#1f2328', 3.6); };
  return `.rot-cursor{cursor:${svg(rot)},grab}.rs-nwse{cursor:${svg(dbl(0))},nwse-resize}.rs-nesw{cursor:${svg(dbl(90))},nesw-resize}`;
})();

/* ---------------- the main object's box ---------------- */

/** the main object's body on the desk (book units): the notebook's or the surface's own reach (the
 *  loose sheets' working pile, not their finished pile at the picture's edge), moved and resized */
export const mainBox = (info: Info, p: P) => {
  const surf = surfaceOf(info.film.surface);
  const r = surf ? (surf.kind === 'sheets' ? {l: 560, r: 560, y0: -20, y1: 1350} : reachOf(surf)) : BOOK_REACH;
  const m = {x: p.mainPlace.x, y: p.mainPlace.y, size: p.mainPlace.size};
  const a = placePoint(m, -r.l, r.y0), b = placePoint(m, r.r, r.y1);
  return {x0: a.x, y0: a.y, x1: b.x, y1: b.y, cx: m.x + PLACE_C.x, cy: m.y + PLACE_C.y};
};

export type StageProps = {
  info: Info; p: P; entries: Entry[];
  selected: number | 'main' | null; select: (s: number | 'main' | null) => void;
  /** change one object while dragging (the desk goes "by hand" first) */
  editEntry: (i: number, f: (e: {x: number; y: number; turnDegrees: number; size?: number; hidden?: boolean; locked?: boolean}) => void) => void;
  removeEntry: (i: number) => void;
  restack: (i: number, dir: 1 | -1) => void;
  setMain: (f: (m: P['mainPlace']) => void) => void;
  sceneLocked: boolean;
  /** editing is on (the film stopped, the 16:9 picture) */
  enabled: boolean;
  /** show the selected thing's settings in the panel */
  showSettings: () => void;
  /** change any setting (an object's own properties, links.ts) */
  set: (f: (d: P) => void) => void;
};

export const Stage: React.FC<StageProps> = (props) => {
  const {info, p, entries, selected, select, editEntry, setMain, sceneLocked, enabled} = props;
  const svg = React.useRef<SVGSVGElement>(null);
  const v = viewAt(info, 0);
  const vw = v.w / SCALE, vh = v.h / SCALE;
  const vb = `${v.cx - vw / 2} ${v.cy - vh / 2} ${vw} ${vh}`;
  const k = vw / 2595; // handles keep their size on screen whatever the framing
  const shown = entries.filter((e) => !e.hidden);
  const sel = typeof selected === 'number' ? entries.find((e) => e.i === selected && !e.hidden) : undefined;
  const mainLocked = p.mainPlace.locked || sceneLocked;
  const isLocked = (e: Entry) => e.locked || sceneLocked;

  const toLocal = (ev: {clientX: number; clientY: number}) => {
    const s = svg.current!, pt = s.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(s.getScreenCTM()!.inverse());
  };
  /** follow the pointer until it is let go (one settings change per animation frame) */
  const follow = (move: (q: DOMPoint, ev: PointerEvent) => void) => {
    let raf = 0, last: PointerEvent | null = null;
    const mv = (ev: PointerEvent) => { last = ev; if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (last) move(toLocal(last), last); }); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); cancelAnimationFrame(raf); if (last) move(toLocal(last), last); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };

  /** what is under a scene point: the topmost object (a sheet only where the main object does not
   *  cover it), else the main object, else nothing */
  const under = (q: {x: number; y: number}): {obj?: Entry; main: boolean} => {
    const box = mainBox(info, p);
    const inMain = q.x > box.x0 && q.x < box.x1 && q.y > box.y0 && q.y < box.y1;
    const obj = [...shown].reverse().find((e) => hitEntry(e, q.x, q.y) && !(inMain && isSheet(e)));
    return {obj, main: !obj && inMain};
  };
  const [hover, setHover] = React.useState<number | 'main' | null>(null);
  /** the right-click menu: where it opened (in the picture's box) and on what */
  const [menu, setMenu] = React.useState<{x: number; y: number; on: number | 'main'} | null>(null);
  const onMenu = (ev: React.MouseEvent) => {
    ev.preventDefault();
    if (!enabled) return;
    const u = under(toLocal(ev));
    const on = u.obj ? u.obj.i : u.main ? 'main' : null;
    if (on === null) { setMenu(null); return; }
    select(on);
    // in the window's own coordinates: the picture clips what runs past its edge, the window does not
    setMenu({x: ev.clientX, y: ev.clientY, on});
  };
  /** the menu kept fully on screen: flipped up or left of the pointer when there is no room */
  const menuEl = React.useRef<HTMLDivElement>(null);
  const [menuAt, setMenuAt] = React.useState<{left: number; top: number} | null>(null);
  React.useLayoutEffect(() => {
    if (!menu || !menuEl.current) { setMenuAt(null); return; }
    const r = menuEl.current.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, m = 8;
    const left = menu.x + r.width + m > W ? Math.max(m, menu.x - r.width) : menu.x;
    const top = menu.y + r.height + m > H ? Math.max(m, menu.y - r.height) : menu.y;
    setMenuAt({left, top});
  }, [menu, entries, p]);
  React.useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => { if (!(e.target as HTMLElement).closest?.('.ctx')) setMenu(null); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    window.addEventListener('pointerdown', close); window.addEventListener('keydown', key);
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('keydown', key); };
  }, [menu]);
  const onMove = (ev: React.PointerEvent) => {
    if (!enabled || ev.buttons) return;
    const u = under(toLocal(ev));
    const h = u.obj ? u.obj.i : u.main ? 'main' : null;
    if (h !== hover) setHover(h);
  };

  /* pressing the scene: the topmost object under the pointer, else the main object, else nothing */
  const onDown = (ev: React.PointerEvent) => {
    if (!enabled) return;
    ev.preventDefault();
    const q = toLocal(ev);
    const {obj: hitObj, main: inMain} = under(q);
    if (hitObj) {
      select(hitObj.i);
      if (isLocked(hitObj)) return;
      // the move is added to the object's own place as laid by hand (taken on the first change, after
      // the desk is switched to "by hand"), not to where it is drawn now, which may be pushed aside
      let base: {x: number; y: number} | null = null;
      follow((r) => editEntry(hitObj.i, (x) => { if (!base) base = {x: x.x, y: x.y}; x.x = clampX(base.x + r.x - q.x); x.y = clampY(base.y + r.y - q.y); }));
      return;
    }
    if (inMain) {
      select('main');
      if (mainLocked) return;
      const mx = p.mainPlace.x, my = p.mainPlace.y;
      follow((r) => setMain((m) => { m.x = Math.round(Math.max(-700, Math.min(700, mx + r.x - q.x))); m.y = Math.round(Math.max(-400, Math.min(400, my + r.y - q.y))); }));
      return;
    }
    select(null);
  };
  const turnFrom = (e: Entry) => (ev: React.PointerEvent) => {
    ev.stopPropagation(); ev.preventDefault();
    const q = toLocal(ev), r0 = e.rot, a0 = Math.atan2(q.y - e.y, q.x - e.x) * 180 / Math.PI;
    follow((r, pe) => editEntry(e.i, (x) => {
      let a = r0 + Math.atan2(r.y - e.y, r.x - e.x) * 180 / Math.PI - a0;
      a = ((a + 540) % 360) - 180;
      x.turnDegrees = pe.shiftKey ? Math.round(a / 15) * 15 : Math.round(a);
    }));
  };
  const sizeFrom = (cx: number, cy: number, s0: number, lo: number, hi: number, put: (s: number) => void) => (ev: React.PointerEvent) => {
    ev.stopPropagation(); ev.preventDefault();
    const q = toLocal(ev), d0 = Math.hypot(q.x - cx, q.y - cy) || 1;
    follow((r) => put(Math.round(Math.min(hi, Math.max(lo, s0 * Math.hypot(r.x - cx, r.y - cy) / d0)) * 100) / 100));
  };
  const lockToggle = (f: () => void) => (ev: React.PointerEvent) => { ev.stopPropagation(); ev.preventDefault(); f(); };

  /* keys: arrows nudge, +/- resize, L locks, Delete takes off, Esc lets go */
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (!enabled || selected === null || (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName))) return;
      if (e.key === 'Escape') { select(null); return; }
      const step = e.shiftKey ? 50 : 10;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      if (selected === 'main') {
        if (e.key === 'l' || e.key === 'L') { setMain((m) => { m.locked = !m.locked; }); return; }
        if (mainLocked) return;
        if (dx || dy) { e.preventDefault(); setMain((m) => { m.x = Math.max(-700, Math.min(700, m.x + dx)); m.y = Math.max(-400, Math.min(400, m.y + dy)); }); }
        if (/^[+=-]$/.test(e.key)) setMain((m) => { m.size = Math.round(Math.min(1.3, Math.max(0.5, m.size * (e.key === '-' ? 1 / 1.05 : 1.05))) * 100) / 100; });
        return;
      }
      const ent = entries.find((x) => x.i === selected);
      if (!ent) return;
      if (e.key === 'l' || e.key === 'L') { editEntry(ent.i, (x) => { x.locked = !ent.locked; }); return; }
      if ((e.key === ']' || e.key === '[') && !sceneLocked) { props.restack(ent.i, e.key === ']' ? 1 : -1); return; }
      if (isLocked(ent)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { props.removeEntry(ent.i); select(null); return; }
      if (dx || dy) { e.preventDefault(); editEntry(ent.i, (x) => { x.x = clampX(x.x + dx); x.y = clampY(x.y + dy); }); }
      if (/^[+=-]$/.test(e.key)) editEntry(ent.i, (x) => { x.size = Math.round(Math.min(3, Math.max(0.3, (x.size ?? 1) * (e.key === '-' ? 1 / 1.1 : 1.1))) * 100) / 100; });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ---------------- drawing the selection ---------------- */
  const sw = 4 * k, pad = 14 * k;
  const pill = (x: number, y: number, text: string) => {
    const w = (text.length * 15 + 26) * k;
    return <g transform={`translate(${x} ${y})`} pointerEvents="none"><rect x={-w / 2} y={-20 * k} width={w} height={38 * k} rx={19 * k} fill="#1f2328" opacity={0.85} />
      <text y={7 * k} textAnchor="middle" fontSize={24 * k} fontFamily="system-ui" fontWeight={600} fill="#fff">{text}</text></g>;
  };
  const ARROW = (up: boolean) => `<path d="${up ? 'M-8 4 L0 -5 L8 4' : 'M-8 -4 L0 5 L8 -4'}" fill="none" stroke="#2f5fb3" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  /** the bar in the middle of a selected object: send back, lock, bring forward (upright, its size on screen fixed) */
  const centreBar = (e: Entry) => {
    const press = (f: () => void) => (ev: React.PointerEvent) => { ev.stopPropagation(); ev.preventDefault(); f(); };
    const btn = (x: number, svgInner: string, title: string, onPress: (ev: React.PointerEvent) => void) => (
      <g transform={`translate(${x} 0)`} onPointerDown={onPress} style={{cursor: 'pointer'}}><title>{title}</title><circle r={22} fill="transparent" />
        <g dangerouslySetInnerHTML={{__html: svgInner}} /></g>);
    return <g transform={`translate(${e.x} ${e.y}) scale(${k})`}>
      <rect x={-84} y={-28} width={168} height={56} rx={28} fill="#fff" stroke={e.locked ? '#8a929c' : '#2f5fb3'} strokeWidth={4} opacity={0.97} />
      {btn(-52, ARROW(false), 'Send back ( [ )', press(() => props.restack(e.i, -1)))}
      <line x1={-26} y1={-15} x2={-26} y2={15} stroke="#c9d3e3" strokeWidth={2.5} />
      {btn(0, `<g transform="scale(1.3) translate(0 -1)">${LOCK_ICON(e.locked ? '#5b636d' : '#2f5fb3', !e.locked)}</g>`, e.locked ? 'Unlock (L)' : 'Lock (L)', press(() => editEntry(e.i, (x) => { x.locked = !e.locked; })))}
      <line x1={26} y1={-15} x2={26} y2={15} stroke="#c9d3e3" strokeWidth={2.5} />
      {btn(52, ARROW(true), 'Bring forward ( ] )', press(() => props.restack(e.i, 1)))}
    </g>;
  };
  const lockBtn = (x: number, y: number, locked: boolean, onPress: (ev: React.PointerEvent) => void) => (
    <g transform={`translate(${x} ${y}) scale(${k})`} onPointerDown={onPress} style={{cursor: 'pointer'}}>
      <circle r={30} fill="#fff" stroke={locked ? '#8a929c' : '#2f5fb3'} strokeWidth={4} opacity={0.96} />
      <g transform="scale(1.35) translate(0 -1)" dangerouslySetInnerHTML={{__html: LOCK_ICON(locked ? '#5b636d' : '#2f5fb3', !locked)}} />
    </g>
  );
  const corners = (x0: number, y0: number, x1: number, y1: number) => [[x0, y0, -1, -1, 'nwse'], [x1, y0, 1, -1, 'nesw'], [x1, y1, 1, 1, 'nwse'], [x0, y1, -1, 1, 'nesw']] as const;

  let selection: React.ReactNode = null;
  if (enabled && sel) {
    const [bx0, by0, bx1, by1] = extentOf(sel);
    const x0 = bx0 - pad, y0 = by0 - pad, x1 = bx1 + pad, y1 = by1 + pad;
    const locked = isLocked(sel);
    const a = (sel.rot * Math.PI) / 180;
    const bottom = Math.max(...corners(x0, y0, x1, y1).map(([x, y]) => sel.y + x * Math.sin(a) + y * Math.cos(a)));
    selection = <>
      <g transform={`translate(${sel.x} ${sel.y}) rotate(${sel.rot})`}>
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={6 * k} fill="none" stroke={locked ? '#8a929c' : '#2f5fb3'} strokeWidth={sw} strokeDasharray={locked ? undefined : `${16 * k} ${9 * k}`} />
        {!locked && corners(x0, y0, x1, y1).map(([x, y, dx, dy], j) => <circle key={`t${j}`} className="rot-cursor" cx={x + dx * 34 * k} cy={y + dy * 34 * k} r={52 * k} fill="transparent" onPointerDown={turnFrom(sel)} />)}
        {!locked && corners(x0, y0, x1, y1).map(([x, y, , , c], j) => <rect key={`s${j}`} className={`rs-${c}`} x={x - 13 * k} y={y - 13 * k} width={26 * k} height={26 * k} rx={4 * k} fill="#fff" stroke="#2f5fb3" strokeWidth={sw}
          onPointerDown={sizeFrom(sel.x, sel.y, sel.size, 0.3, 3, (s) => editEntry(sel.i, (x) => { x.size = s; }))} />)}
      </g>
      {!sceneLocked && centreBar(sel)}
      {pill(sel.x, bottom + 44 * k, `${Math.round(sel.rot)}° · ${Math.round(sel.size * 100)}%`)}
    </>;
  } else if (enabled && selected === 'main') {
    const b = mainBox(info, p), x0 = b.x0 - pad, y0 = b.y0 - pad, x1 = b.x1 + pad, y1 = b.y1 + pad;
    const m = p.mainPlace;
    selection = <>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={6 * k} fill="none" stroke={mainLocked ? '#8a929c' : '#2f5fb3'} strokeWidth={sw} strokeDasharray={mainLocked ? undefined : `${16 * k} ${9 * k}`} />
      {!mainLocked && corners(x0, y0, x1, y1).map(([x, y, , , c], j) => <rect key={j} className={`rs-${c}`} x={x - 15 * k} y={y - 15 * k} width={30 * k} height={30 * k} rx={4 * k} fill="#fff" stroke="#2f5fb3" strokeWidth={sw}
        onPointerDown={sizeFrom(b.cx, b.cy, m.size, 0.5, 1.3, (s) => setMain((mm) => { mm.size = s; }))} />)}
      {!sceneLocked && lockBtn(b.cx, b.cy, m.locked, lockToggle(() => setMain((mm) => { mm.locked = !mm.locked; })))}
      {pill(b.cx, y1 + 44 * k, `Main object · ${Math.round(m.size * 100)}% · x ${m.x} y ${m.y}`)}
    </>;
  }

  return <>
    <style>{CURSOR_CSS}</style>
    <svg ref={svg} className={`edit-layer ${enabled ? 'on' : ''} ${sceneLocked ? 'locked' : ''} ${hover !== null ? 'over' : ''}`} viewBox={vb} preserveAspectRatio="none"
      onPointerDown={(e) => { if (e.button === 0) onDown(e); }} onPointerMove={onMove} onPointerLeave={() => setHover(null)} onContextMenu={onMenu}>
      {/* the outline of what the pointer is over (not the selected one: it has its own) */}
      {enabled && typeof hover === 'number' && hover !== selected && (() => {
        const e = shown.find((x) => x.i === hover);
        if (!e) return null;
        const [x0, y0, x1, y1] = extentOf(e);
        return <rect className="hover-box" x={x0} y={y0} width={x1 - x0} height={y1 - y0} transform={`translate(${e.x} ${e.y}) rotate(${e.rot})`} pointerEvents="none" />;
      })()}
      {enabled && hover === 'main' && selected !== 'main' && (() => {
        const b = mainBox(info, p);
        return <rect className="hover-box" x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} pointerEvents="none" />;
      })()}
      {selection}
    </svg>
    {menu && (() => {
      const e = typeof menu.on === 'number' ? entries.find((x) => x.i === menu.on) : undefined;
      const locked = menu.on === 'main' ? mainLocked : !!e && isLocked(e);
      const act = (f: () => void) => () => { f(); setMenu(null); };
      return <div ref={menuEl} className="ctx" style={{position: 'fixed', left: menuAt?.left ?? menu.x, top: menuAt?.top ?? menu.y, visibility: menuAt ? 'visible' : 'hidden'}} role="menu" onContextMenu={(ev) => ev.preventDefault()}>
        <div className="ctx-h">{menu.on === 'main' ? 'Main object' : e ? e.id.replace(/-/g, ' ') : ''}</div>
        <button onClick={act(props.showSettings)}>Settings…</button>
        {e && (LINKS[e.id] ?? []).length > 0 && <div className="ctx-sep" />}
        {e && (LINKS[e.id] ?? []).map((l) => { const on = l.get(p);
          return <button key={l.label} role="menuitemcheckbox" aria-checked={on} onClick={() => props.set((d) => l.set(d, !on))}>
            <span className="ctx-check">{on ? '✓' : ''}</span><span className="ctx-l">{l.label}</span></button>; })}
        <div className="ctx-sep" />
        {e && <><button disabled={sceneLocked} onClick={act(() => props.restack(e.i, 1))}>Bring forward <kbd>]</kbd></button>
          <button disabled={sceneLocked} onClick={act(() => props.restack(e.i, -1))}>Send back <kbd>[</kbd></button></>}
        <button disabled={sceneLocked} onClick={act(() => (menu.on === 'main' ? setMain((m) => { m.locked = !m.locked; }) : e && editEntry(e.i, (x) => { x.locked = !e.locked; })))}>{(menu.on === 'main' ? p.mainPlace.locked : e?.locked) ? 'Unlock' : 'Lock'} <kbd>L</kbd></button>
        {e && <><button disabled={locked} onClick={act(() => { editEntry(e.i, (x) => { x.hidden = true; }); select(null); })}>Hide</button>
          <button className="danger" disabled={locked} onClick={act(() => { props.removeEntry(e.i); select(null); })}>Remove <kbd>Del</kbd></button></>}
        {menu.on === 'main' && <button disabled={locked} onClick={act(() => setMain((m) => { m.x = 0; m.y = 0; m.size = 1; }))}>Centre and full size</button>}
      </div>;
    })()}
  </>;
};

const isSheet = (e: Entry) => e.id === 'drawing' || e.id === 'stickers' || e.id.startsWith('sheet-');
const clampX = (x: number) => Math.round(Math.max(-4000, Math.min(4000, x)));
const clampY = (y: number) => Math.round(Math.max(-2000, Math.min(3000, y)));

// The page's shared state: the settings (one object of the sandbox schema's type), the film they
// build with its frame ranges, and the actions every tab uses (change settings, play a range).
import React from 'react';
import {clone, parse, type Info, type P} from './model';

export type Layout = 'wide' | 'tall';
export type Ctx = {
  p: P;
  info: Info;
  layout: Layout;
  setLayout: (l: Layout) => void;
  /** change the settings on a copy (or return a new object); `focus`: the marker (id prefix) of the
   *  item the change affects, played straight after when "Replay what I change" is on */
  up: (f: (d: P) => void | P, focus?: string) => void;
  /** play one item's frames (marker id prefix) */
  play: (prefix: string) => void;
  /** the desk objects lying on the desk now (ids) */
  has: (id: string) => boolean;
  /** remember a choice's own settings while another choice is picked, and give them back */
  swap: <T extends object>(key: string, cur: T, discr: keyof T, to: string) => T;
};
export const SandboxCtx = React.createContext<Ctx>(null as never);
export const useS = () => React.useContext(SandboxCtx);

/* ---------------- kept across reloads ---------------- */

const KEY = 'pencil-sandbox:v1';
type Saved = {p?: unknown; layout?: Layout; tab?: string; style?: string; sceneLocked?: boolean; memory?: Record<string, Record<string, unknown>>};
export const load = (): Saved => {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as Saved; } catch { return {}; }
};
export const save = (s: Saved) => {
  try { localStorage.setItem(KEY, JSON.stringify({...load(), ...s})); } catch { /* private window */ }
};
export const initialProps = (): P => parse(load().p ?? {});

/** what each choice had, while another is picked (persisted) */
const MEMORY: Record<string, Record<string, unknown>> = load().memory ?? {};
export const swapper = <T extends object>(key: string, cur: T, discr: keyof T, to: string): T => {
  const m = (MEMORY[key] ??= {});
  m[String(cur[discr])] = clone(cur);
  save({memory: MEMORY});
  return (m[to] ? clone(m[to]) : {[discr]: to}) as T;
};

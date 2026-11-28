// Scene codes and scene files, without React (the page and `npm run scene` both use them). A scene
// code is "ps1:" + base64url of the settings' differences from SANDBOX_DEFAULTS (plus the key
// "~atmosphere": true when the scene fixes the atmosphere); a scene file is scenes/<name>.json:
//   {name, savedAt, layout: 'wide' | 'tall', atmosphere: boolean, proposedBy?: 'agent', settings}
// where settings is the full sandbox settings object (sandboxSchema.ts).
import {SANDBOX_DEFAULTS, sandboxSchema} from '../book/sandboxSchema';
import type {SandboxProps as P} from '../book/sandboxSchema';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

type J = unknown;
const isObj = (v: J): v is Record<string, J> => !!v && typeof v === 'object' && !Array.isArray(v);
/** what differs from the defaults (objects key by key, arrays and values whole) */
export const diffOf = (v: J, d: J): J | undefined => {
  if (isObj(v) && isObj(d)) {
    const out: Record<string, J> = {};
    for (const k of Object.keys(v)) {
      if (v[k] === undefined) continue;
      const x = k in d ? diffOf(v[k], d[k]) : v[k];
      if (x !== undefined) out[k] = x;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return JSON.stringify(v) === JSON.stringify(d) ? undefined : v;
};
/** the defaults with the differences put back (a choice's keys the other choice lacks are dropped by the schema) */
export const mergeOn = (d: J, x: J): J => {
  if (x === undefined) return clone(d);
  if (isObj(d) && isObj(x)) {
    const out: Record<string, J> = clone(d) as Record<string, J>;
    for (const k of Object.keys(x)) out[k] = k in d ? mergeOn(d[k], x[k]) : x[k];
    return out;
  }
  return clone(x);
};
export const b64url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
/** the code's flag for "the scene fixes the atmosphere too" (a key the settings never have) */
const ATMO = '~atmosphere';
export const sceneCode = (p: P, atmosphere = false) => `ps1:${b64url(JSON.stringify({...(diffOf(p, SANDBOX_DEFAULTS) as object ?? {}), ...(atmosphere ? {[ATMO]: true} : {})}))}`;
/** the settings of a scene code (and its atmosphere flag), or an error message */
export const fromCode = (code: string): {p: P; atmosphere: boolean} | {error: string} => {
  const c = code.trim();
  if (!c.startsWith('ps1:')) return {error: 'Not a scene code (it starts with "ps1:").'};
  let raw: J;
  try { raw = JSON.parse(unb64url(c.slice(4))); } catch { return {error: 'The code is damaged (it does not decode).'}; }
  if (!isObj(raw)) return {error: 'The code is damaged (no settings in it).'};
  const atmosphere = raw[ATMO] === true;
  delete raw[ATMO];
  const r = sandboxSchema.safeParse(mergeOn(SANDBOX_DEFAULTS, raw));
  return r.success ? {p: r.data, atmosphere} : {error: `The code does not fit the sandbox's settings: ${r.error.issues[0]?.message ?? 'invalid'}`};
};


export const SCENE_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export type SceneFile = {name: string; savedAt: string; layout: 'wide' | 'tall'; atmosphere: boolean; proposedBy?: 'agent'; settings: P};
/** settings from what an agent hands over: a settings object, a scene file's shape, or a ps1: code */
export const settingsFrom = (input: string): {p: P; atmosphere?: boolean; layout?: 'wide' | 'tall'} | {error: string} => {
  const t = input.trim();
  if (t.startsWith('ps1:')) return fromCode(t);
  let v: unknown;
  try { v = JSON.parse(t); } catch { return {error: 'Neither JSON nor a ps1: code.'}; }
  const file = isObj(v) && isObj(v.settings) ? v : null;
  const r = sandboxSchema.safeParse(file ? file.settings : v);
  if (!r.success) return {error: r.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')};
  return {p: r.data, ...(file && typeof file.atmosphere === 'boolean' ? {atmosphere: file.atmosphere} : {}), ...(file && (file.layout === 'tall' || file.layout === 'wide') ? {layout: file.layout} : {})};
};

// The sections' one-click demos for the panel (demos.ts: the approved lab's steps, 2026-11-27
// snapshot), each applied through withDemo so the settings come back filled in and checked.
import type {PanelProps} from './panel';
import {DEMOS, withDemo} from './demos';

export const DEMOS_BY_SECTION: NonNullable<PanelProps['demos']> = Object.fromEntries(
  Object.entries(DEMOS).map(([sec, list]) => [sec, (list ?? []).map((d) => ({id: d.id, label: d.label, note: d.note,
    // put the demo's checked settings in place of the copy being changed
    apply: (p: Parameters<typeof withDemo>[0]) => { const q = withDemo(p, d); for (const k of Object.keys(q) as (keyof typeof q)[]) (p as Record<string, unknown>)[k] = q[k]; }}))]),
);

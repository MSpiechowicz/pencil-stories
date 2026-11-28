// Data for the mockup page (scripts/mockups/build.mjs): a few real spreads from the stories, drawn
// there by a small copy of the pencil, and the BookLab schedule (where each turn and tear starts in
// the rendered BookLab clip).
import {writeFileSync} from 'node:fs';
import {STEPS as DAY_ONE} from '../../src/stories/day-one/story';
import {STEPS as MISSING_PIECE} from '../../src/stories/missing-piece/story';
import {BOOK_LAB} from '../../src/book/BookLab';
import type {Step} from '../../src/book/timeline';
import {stickHead} from '../../src/pencil/stick';

/** every item of the chosen steps of one spread, in drawing order, tagged with its page */
const pick = (steps: Step[], spread: number, ids?: string[]) => {
  const out: object[] = [];
  for (const s of steps) {
    if (s.spread !== spread || (ids && !ids.includes(s.id))) continue;
    for (const side of s.rightFirst ? (['right', 'left'] as const) : (['left', 'right'] as const)) for (const it of s[side] ?? []) out.push({side, ...it});
  }
  return out;
};

const KIND = {peel: 'Page turn', riffle: 'Flip-through', bulk: 'Bulk turn'};
const S = BOOK_LAB.S;
const segs = [
  ...S.turns.map((t) => ({kind: t.kind, label: `${KIND[t.kind]} ${t.dir > 0 ? 'forward' : 'back'}`, from: t.start, to: t.end})),
  ...S.tears.map((t) => ({kind: 'tear', label: `Tear out the ${t.side} page`, from: t.start, to: t.end})),
].sort((a, b) => a.from - b.from);

writeFileSync(process.argv[2], JSON.stringify({
  calendar: pick(DAY_ONE, 2, ['calendar', 'day1']),
  forty: pick(DAY_ONE, 8, ['best', 'fall8']),
  low: pick(DAY_ONE, 9, ['low', 'low2', 'low3']),
  mirror: pick(DAY_ONE, 1),
  morning: pick(MISSING_PIECE, 1),
  work: pick(MISSING_PIECE, 2, ['work', 'complaint']),
  lab: {fps: 30, total: BOOK_LAB.total, segs},
  // the films' two main characters, as heads: the man (Day One) and the woman (Missing Piece)
  heads: {man: stickHead(0, 0, 26, {hair: 'tufts', mood: 'neutral'}), woman: stickHead(0, 0, 26, {hair: 'long', mood: 'neutral'})},
}));

import { aiProvenanceOf, countBlockingPairs } from '../round-report.js';
import type { JdId, StudentId } from '../types.js';
import { prdPairs, prdSnapshot } from './prd-snapshot.js';

// US-6.5 AC-3: the close report counts the blocking pairs of each published round against its own
// snapshot, after the center's manual adjustments (BR-10).
const held = (entries: Record<JdId, StudentId[]>) => new Map(Object.entries(entries));

describe('close report facts of a published round (US-6.5)', () => {
  it('GĐ10 the engine result of the PRD example has no blocking pair', () => {
    expect(countBlockingPairs(prdSnapshot(), held({ A: ['Bình'], B: ['Chi', 'An'], C: ['Dũng'] }))).toBe(0);
  });

  it('BR-10 manual adjustment can create blocking pairs and is counted', () => {
    // The center gave An's seat at B to Dũng (S_final 65 < An's 80 at B): An, B blocks; C is now free,
    // but nobody prefers it to what they hold.
    expect(countBlockingPairs(prdSnapshot(), held({ A: ['Bình'], B: ['Chi', 'Dũng'], C: [] }))).toBe(1);
    // Also removing Bình from A leaves A free: An, Bình and Chi each block with A; Bình with C too.
    expect(countBlockingPairs(prdSnapshot(), held({ A: [], B: ['Chi', 'Dũng'], C: [] }))).toBe(5);
  });

  it('BR-17 lists each model and prompt version the rounds rest on once', () => {
    const second = prdSnapshot({
      roundNo: 2,
      pairs: prdPairs().map((pair) => ({ ...pair, matching: null, grading: [{ model: 'claude-opus-5-5', promptVersion: 'grader/v2' }] })),
    });
    expect(aiProvenanceOf([prdSnapshot(), second])).toEqual([
      { model: 'claude-opus-5-5', promptVersion: 'grader/v1' },
      { model: 'claude-opus-5-5', promptVersion: 'grader/v2' },
      { model: 'gemini-3.8-flash', promptVersion: 'matching/v1' },
    ]);
  });
});

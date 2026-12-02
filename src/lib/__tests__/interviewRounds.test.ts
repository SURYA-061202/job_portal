import { describe, it, expect } from 'vitest';
import { getPostRounds, getRoundLabel, getRoundNumberFromStatus, DEFAULT_TOTAL_ROUNDS, MAX_TOTAL_ROUNDS } from '../interviewRounds';

describe('getPostRounds', () => {
  it('falls back to four rounds for legacy posts', () => {
    const r = getPostRounds({});
    expect(r).toHaveLength(DEFAULT_TOTAL_ROUNDS);
    expect(r.map(x => x.roundNumber)).toEqual([1, 2, 3, 4]);
  });
  it('handles null/undefined posts', () => {
    expect(getPostRounds(null)).toHaveLength(4);
    expect(getPostRounds(undefined)).toHaveLength(4);
  });
  it('uses totalRounds and merges configured names', () => {
    const r = getPostRounds({ totalRounds: 3, rounds: [{ roundNumber: 2, name: ' Technical ' }] });
    expect(r).toEqual([{ roundNumber: 1, name: '' }, { roundNumber: 2, name: 'Technical' }, { roundNumber: 3, name: '' }]);
  });
  it('caps at the maximum', () => expect(getPostRounds({ totalRounds: 99 })).toHaveLength(MAX_TOTAL_ROUNDS));
  it('uses configured length when totalRounds is missing', () =>
    expect(getPostRounds({ rounds: [{ roundNumber: 1, name: 'A' }, { roundNumber: 2, name: 'B' }] })).toHaveLength(2));
});

describe('getRoundLabel / getRoundNumberFromStatus', () => {
  it('labels named and unnamed rounds', () => {
    expect(getRoundLabel({ roundNumber: 2, name: 'Technical Screen' })).toBe('Round 2: Technical Screen');
    expect(getRoundLabel({ roundNumber: 2, name: '' })).toBe('Interview Round 2');
  });
  it('parses round status', () => {
    expect(getRoundNumberFromStatus('round3')).toBe(3);
    expect(getRoundNumberFromStatus('ROUND10')).toBe(10);
    expect(getRoundNumberFromStatus('shortlisted')).toBeNull();
    expect(getRoundNumberFromStatus(null)).toBeNull();
  });
});

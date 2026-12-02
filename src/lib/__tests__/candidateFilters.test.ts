import { describe, it, expect } from 'vitest';
import { parseExperienceYears, experienceBucket, candidateCity, hasActiveFilters, matchesCandidateFilters } from '../candidateFilters';
import type { Candidate } from '@/types';

const cand = (extras: Record<string, unknown> = {}) => ({ profileExtras: extras }) as unknown as Candidate;

describe('parseExperienceYears', () => {
  it.each([['3', 3], ['3 years', 3], ['2.5 yrs', 2.5], ['Fresher', null], ['', null], [null, null], [undefined, null]])(
    '%s -> %s', (raw, out) => expect(parseExperienceYears(raw)).toBe(out));
});

describe('experienceBucket', () => {
  it.each([[0, '0-1'], [1, '0-1'], [2, '1-3'], [4, '3-5'], [8, '5-10'], [15, '10+'], ['n/a', 'unknown']])(
    '%s -> %s', (raw, b) => expect(experienceBucket(raw)).toBe(b));
});

describe('candidateCity', () => {
  it('uses the first location segment', () => expect(candidateCity(cand({ location: 'Chennai, Tamilnadu' }))).toEqual({ key: 'chennai', label: 'Chennai' }));
  it('treats Bengaluru and Bangalore as one place', () =>
    expect(candidateCity(cand({ location: 'Bengaluru' }))?.key).toBe('bangalore'));
  it('is null with no location', () => expect(candidateCity(cand({}))).toBeNull());
});

describe('filters', () => {
  it('hasActiveFilters ignores empty selections', () => {
    expect(hasActiveFilters({})).toBe(false);
    expect(hasActiveFilters({ city: [] })).toBe(false);
    expect(hasActiveFilters({ city: ['chennai'] })).toBe(true);
  });
  it('matches everything when no filter is selected', () => expect(matchesCandidateFilters(cand(), {})).toBe(true));
});

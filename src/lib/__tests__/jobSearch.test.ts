import { describe, it, expect } from 'vitest';
import { compileKeywords, searchJob, byRelevance } from '../jobSearch';
import { candidateMatchesSearch } from '../candidateMatch';
import type { Candidate, RecruitmentRequest } from '@/types';

const job = (o: Partial<RecruitmentRequest>) => o;

describe('searchJob', () => {
  const post = job({ jobTitle: 'BIM Coordinator', description: 'Clash detection with Navisworks', location: 'Chennai' });
  it('finds keywords in the post', () => expect(searchJob(post, compileKeywords(['navisworks']))?.matched).toEqual(['navisworks']));
  it('returns null when nothing matches', () => expect(searchJob(post, compileKeywords(['zzzxyz']))).toBeNull());
  it('is case-insensitive', () => expect(searchJob(post, compileKeywords(['BIM']))).not.toBeNull());
  it('ranks posts with more matched keywords first', () => {
    const k = compileKeywords(['bim', 'chennai']);
    const a = searchJob(post, k)!;
    const b = searchJob(job({ jobTitle: 'BIM Engineer' }), k)!;
    expect([b, a].sort(byRelevance)[0]).toBe(a);
  });
});

describe('candidateMatchesSearch', () => {
  const c = { name: 'Emma Smith', role: 'BIM Engineer', email: 'e@x.com', education: [{ institution: 'GCE Salem', field: 'CSE' }] } as unknown as Candidate;
  it('matches everything on empty term', () => expect(candidateMatchesSearch(c, '')).toBe(true));
  it('matches name, role and education', () => {
    expect(candidateMatchesSearch(c, 'emma')).toBe(true);
    expect(candidateMatchesSearch(c, 'bim')).toBe(true);
    expect(candidateMatchesSearch(c, 'salem')).toBe(true);
  });
  it('rejects non-matches', () => expect(candidateMatchesSearch(c, 'plumber')).toBe(false));
});

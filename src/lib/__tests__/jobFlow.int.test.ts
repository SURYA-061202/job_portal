import { describe, it, expect } from 'vitest';
import { isPostOpen } from '../postLifecycle';
import { compileKeywords, searchJob, byRelevance } from '../jobSearch';
import { getApplicationStatusInfo } from '../applicationStatus';
import { getPostRounds, getRoundNumberFromStatus } from '../interviewRounds';
import type { RecruitmentRequest } from '@/types';

/** The job-seeker listing pipeline: open posts -> keyword search -> ranked results. */
describe('job listing pipeline', () => {
  const past = new Date(Date.now() - 86400000);
  const future = new Date(Date.now() + 10 * 86400000);
  const posts = [
    { id: '1', jobTitle: 'BIM Coordinator', description: 'Revit and Navisworks', status: 'active', expiresAt: future },
    { id: '2', jobTitle: 'BIM Modeler', description: 'Revit', status: 'active', expiresAt: future },
    { id: '3', jobTitle: 'BIM Manager', description: 'Revit Navisworks', status: 'expired', expiresAt: past },
    { id: '4', jobTitle: 'BIM Lead', description: 'Revit Navisworks', status: 'paused', expiresAt: future },
    { id: '5', jobTitle: 'Site Engineer', description: 'Civil works', status: 'active', expiresAt: future },
  ] as unknown as RecruitmentRequest[];

  it('hides closed/paused/expired posts, then ranks matches by relevance', () => {
    const compiled = compileKeywords(['revit', 'navisworks']);
    const ranked = posts
      .filter(isPostOpen)
      .map(p => ({ p, hit: searchJob(p, compiled) }))
      .filter((x): x is { p: RecruitmentRequest; hit: NonNullable<typeof x.hit> } => !!x.hit)
      .sort((a, b) => byRelevance(a.hit, b.hit))
      .map(x => x.p.id);
    expect(ranked).toEqual(['1', '2']);
  });

  it('a recruiter status maps to a candidate-facing label and a pipeline round', () => {
    const status = 'round2';
    expect(getApplicationStatusInfo(status)?.label).toBe('Interview Round 2');
    const rounds = getPostRounds({ totalRounds: 3 });
    expect(rounds.some(r => r.roundNumber === getRoundNumberFromStatus(status))).toBe(true);
  });
});

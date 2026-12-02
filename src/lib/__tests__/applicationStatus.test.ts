import { describe, it, expect } from 'vitest';
import { getApplicationStatusInfo as info } from '../applicationStatus';

describe('getApplicationStatusInfo', () => {
  it('returns null with no status', () => {
    expect(info(null)).toBeNull();
    expect(info('')).toBeNull();
  });
  it.each([['round2_rejected'], ['rejected'], ['declined'], ['DECLINED']])('%s -> Not Selected', s =>
    expect(info(s)?.label).toBe('Not Selected'));
  it.each([['selected'], ['hired']])('%s -> Selected', s => expect(info(s)?.label).toBe('Selected'));
  it('maps offer states', () => {
    expect(info('offer')?.label).toBe('Offer Sent');
    expect(info('offer_sent')?.label).toBe('Offer Sent');
    expect(info('offer_accepted')?.label).toBe('Offer Accepted');
    expect(info('offer_declined')?.label).toBe('Offer Declined');
  });
  it('labels numbered interview rounds', () => expect(info('round3')?.label).toBe('Interview Round 3'));
  it('labels legacy technical/hr rounds', () => {
    expect(info('technical')?.label).toBe('Interview Round');
    expect(info('hr')?.label).toBe('Interview Round');
  });
  it('maps shortlisted', () => expect(info('shortlisted')?.label).toBe('Shortlisted'));
  it('defaults unknown values to Applied', () => expect(info('pending')?.label).toBe('Applied'));
});

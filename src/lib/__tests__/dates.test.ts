import { describe, it, expect } from 'vitest';
import { toDate, toMillis } from '../dates';

describe('toDate', () => {
  it('returns null for null/undefined', () => {
    expect(toDate(null as never)).toBeNull();
    expect(toDate(undefined)).toBeNull();
  });
  it('passes Date through', () => {
    const d = new Date('2026-01-01T00:00:00Z');
    expect(toDate(d)).toBe(d);
  });
  it('parses ISO strings and epoch millis', () => {
    expect(toDate('2026-01-01T00:00:00Z')?.getTime()).toBe(Date.UTC(2026, 0, 1));
    expect(toDate(1000)?.getTime()).toBe(1000);
  });
  it('rejects unparsable strings', () => expect(toDate('not a date')).toBeNull());
  it('supports Firestore Timestamp shapes', () => {
    expect(toDate({ toDate: () => new Date(5) } as never)?.getTime()).toBe(5);
    expect(toDate({ toMillis: () => 7 } as never)?.getTime()).toBe(7);
    expect(toDate({ seconds: 2, nanoseconds: 5e8 } as never)?.getTime()).toBe(2500);
  });
});

describe('toMillis', () => {
  it('is 0 for unusable values (safe for sorting)', () => expect(toMillis(undefined)).toBe(0));
  it('returns epoch millis', () => expect(toMillis(1234)).toBe(1234));
});

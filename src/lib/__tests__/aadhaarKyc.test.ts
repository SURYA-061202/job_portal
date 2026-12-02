import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/firebase', () => ({ functions: {}, auth: {}, db: {} }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => vi.fn() }));

import { isAadhaarVerified } from '../aadhaarKyc';

describe('isAadhaarVerified', () => {
  const profile = { firstName: 'Emma', lastName: 'Smith', mobile: '+91 80981 82153', aadhaarKyc: { status: 'verified', name: 'emma smith', mobile: '8098182153' } };
  it('is true while name and mobile still match', () => expect(isAadhaarVerified(profile as never)).toBe(true));
  it('is false when the name changes', () => expect(isAadhaarVerified({ ...profile, lastName: 'Jones' } as never)).toBe(false));
  it('is false when the mobile changes', () => expect(isAadhaarVerified({ ...profile, mobile: '9999999999' } as never)).toBe(false));
  it('is false when not verified or missing', () => {
    expect(isAadhaarVerified({ ...profile, aadhaarKyc: { status: 'pending' } } as never)).toBe(false);
    expect(isAadhaarVerified(null)).toBe(false);
    expect(isAadhaarVerified(undefined)).toBe(false);
  });
});

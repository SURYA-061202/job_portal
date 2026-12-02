import { describe, it, expect } from 'vitest';
import { errorMessage, errorCode } from '../errors';

describe('errorMessage', () => {
  it('reads Error instances', () => expect(errorMessage(new Error('boom'))).toBe('boom'));
  it('passes strings through', () => expect(errorMessage('plain')).toBe('plain'));
  it('reads message from plain objects', () => expect(errorMessage({ message: 'obj' })).toBe('obj'));
  it('returns empty for null/undefined', () => {
    expect(errorMessage(null)).toBe('');
    expect(errorMessage(undefined)).toBe('');
  });
  it('ignores non-string message', () => expect(errorMessage({ message: 5 })).toBe(''));
});

describe('errorCode', () => {
  it('reads Firebase-style codes', () => expect(errorCode({ code: 'permission-denied' })).toBe('permission-denied'));
  it('returns empty when absent or wrong type', () => {
    expect(errorCode({})).toBe('');
    expect(errorCode({ code: 42 })).toBe('');
    expect(errorCode(null)).toBe('');
  });
});

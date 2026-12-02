import { describe, it, expect, vi, afterEach } from 'vitest';
import { timeAgo, stripEmoji, initials } from '../format';

afterEach(() => vi.useRealTimers());

describe('timeAgo', () => {
  const now = new Date('2026-06-01T12:00:00Z').getTime();
  const at = (secondsAgo: number) => now - secondsAgo * 1000;
  it('handles missing dates', () => expect(timeAgo(undefined)).toBe('Recently'));
  it('formats each range', () => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    expect(timeAgo(at(10))).toBe('Just now');
    expect(timeAgo(at(240))).toBe('4m ago');
    expect(timeAgo(at(3 * 3600))).toBe('3h ago');
    expect(timeAgo(at(2 * 86400))).toBe('2d ago');
  });
  it('falls back to a locale date after a week', () => {
    vi.useFakeTimers(); vi.setSystemTime(now);
    expect(timeAgo(at(10 * 86400))).toBe(new Date(at(10 * 86400)).toLocaleDateString());
  });
});

describe('stripEmoji', () => {
  it('removes emoji and tidies spaces', () => expect(stripEmoji('Congratulations! 🎉')).toBe('Congratulations!'));
  it('handles null/empty', () => {
    expect(stripEmoji(null)).toBe('');
    expect(stripEmoji(undefined)).toBe('');
  });
  it('leaves plain text unchanged', () => expect(stripEmoji('Interview Invitation')).toBe('Interview Invitation'));
});

describe('initials', () => {
  it('takes up to two capitals', () => expect(initials('emma smith jones')).toBe('ES'));
  it('handles single and blank names', () => {
    expect(initials('Emma')).toBe('E');
    expect(initials('   ')).toBe('?');
  });
});

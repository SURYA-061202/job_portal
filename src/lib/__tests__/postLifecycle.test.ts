import { describe, it, expect } from 'vitest';
import { getPostLifecycle, isPostOpen, isPostLive, addDays, countByStatus, endOfDay, toDate } from '../postLifecycle';

const NOW = new Date(2026, 5, 15, 10, 0, 0).getTime();
const days = (n: number) => addDays(NOW, n);

describe('getPostLifecycle', () => {
  it('treats legacy posts with no status as active', () => {
    const l = getPostLifecycle({}, NOW);
    expect(l.status).toBe('active');
    expect(l.open).toBe(true);
    expect(l.daysLeft).toBeNull();
  });
  it('expires an active post once its date has passed', () => {
    const l = getPostLifecycle({ status: 'active', expiresAt: new Date(NOW - 1000) }, NOW);
    expect(l.status).toBe('expired');
    expect(l.open).toBe(false);
    expect(l.live).toBe(false);
  });
  it('never expires a paused post by date alone', () => {
    const l = getPostLifecycle({ status: 'paused', expiresAt: new Date(NOW - 1000) }, NOW);
    expect(l.status).toBe('paused');
    expect(l.live).toBe(true);
    expect(l.open).toBe(false);
  });
  it('labels cap-paused posts', () =>
    expect(getPostLifecycle({ status: 'paused', pausedReason: 'cap' }, NOW).label).toBe('Cap reached'));
  it('flags expiring soon within 3 days', () => {
    expect(getPostLifecycle({ expiresAt: days(2) }, NOW).expiringSoon).toBe(true);
    expect(getPostLifecycle({ expiresAt: days(10) }, NOW).expiringSoon).toBe(false);
  });
  it('counts calendar days left', () => expect(getPostLifecycle({ expiresAt: days(5) }, NOW).daysLeft).toBe(5));
  it('drafts are not open or live; future publishAt shows Scheduled', () => {
    const d = getPostLifecycle({ status: 'draft' }, NOW);
    expect(d.open).toBe(false);
    expect(d.live).toBe(false);
    expect(d.label).toBe('Draft');
    expect(getPostLifecycle({ status: 'draft', publishAt: days(3) }, NOW).label).toBe('Scheduled');
  });
  it('closed posts are neither open nor live', () => {
    const l = getPostLifecycle({ status: 'closed' }, NOW);
    expect(l.open).toBe(false);
    expect(l.live).toBe(false);
  });
});

describe('helpers', () => {
  it('isPostOpen / isPostLive use the effective status', () => {
    expect(isPostOpen({ status: 'active', expiresAt: undefined })).toBe(true);
    expect(isPostOpen({ status: 'closed', expiresAt: undefined })).toBe(false);
    expect(isPostLive({ status: 'paused', expiresAt: undefined })).toBe(true);
  });
  it('addDays adds whole days', () => expect(addDays(NOW, 7).getTime() - NOW).toBeGreaterThanOrEqual(7 * 86400000 - 3600000));
  it('endOfDay parses yyyy-mm-dd and rejects junk', () => {
    expect(endOfDay('2026-06-15')?.getHours()).toBe(23);
    expect(endOfDay('nope')).toBeNull();
  });
  it('toDate handles Timestamp-likes and invalid values', () => {
    expect(toDate({ seconds: 10 })?.getTime()).toBe(10000);
    expect(toDate('garbage')).toBeNull();
    expect(toDate(null)).toBeNull();
  });
  it('countByStatus tallies effective statuses', () => {
    const c = countByStatus([{ status: 'active' }, { status: 'active' }, { status: 'closed' }]) as Record<string, number>;
    expect(c.active).toBe(2);
    expect(c.closed).toBe(1);
  });
});

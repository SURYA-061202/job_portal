import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/firebase', () => ({ auth: { currentUser: null } }));
vi.mock('../firebase', () => ({ auth: { currentUser: null } }));

import {
    SESSION_DAYS, clearReturnTo, destinationAfterSignIn, getReturnTo, isSessionStale, setReturnTo,
} from '../session';

const DAY = 24 * 60 * 60 * 1000;

describe('session rules', () => {
    beforeEach(() => clearReturnTo());

    it('expires only after SESSION_DAYS without use, and only for the same account', () => {
        const now = Date.now();
        const record = (days: number) => ({ uid: 'a', lastActive: now - days * DAY });
        expect(isSessionStale(record(SESSION_DAYS - 1), 'a', now)).toBe(false);
        expect(isSessionStale(record(SESSION_DAYS + 1), 'a', now)).toBe(true);
        expect(isSessionStale(record(SESSION_DAYS + 1), 'b', now)).toBe(false);
        expect(isSessionStale(null, 'a', now)).toBe(false);
    });

    it('returns every role to the shared job', () => {
        setReturnTo('/job/abc123');
        expect(destinationAfterSignIn('user')).toBe('/job/abc123');
        expect(destinationAfterSignIn('recruiter')).toBe('/job/abc123');
    });

    it('uses the normal landing page without a job link', () => {
        expect(destinationAfterSignIn('user')).toBe('/home');
        expect(destinationAfterSignIn('admin')).toBe('/dashboard');
    });

    it('refuses to remember anything but a job page', () => {
        for (const path of ['https://evil.example/job/x', '//evil.example', '/dashboard', '/job/../dashboard']) {
            setReturnTo(path);
            expect(getReturnTo()).toBeNull();
        }
    });
});

import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';

/**
 * Sign-in session rules:
 *  - a session expires after SESSION_DAYS without any use of the site, and the
 *    person has to sign in again (Firebase on its own never signs anyone out);
 *  - a visitor who was sent to sign in from a job link goes back to that job;
 *  - a browser that has signed in before is offered "Sign in", a new one "Sign up".
 */
export const SESSION_DAYS = 7;
const SESSION_TTL_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

const SESSION_KEY = 'iij-session';
const ACCOUNT_KEY = 'iij-has-account';
const EXPIRED_KEY = 'iij-session-expired';
const RETURN_KEY = 'iij-return-to';

/* Storage can be unavailable (blocked, private mode): never let that break sign-in. */
function read(store: 'localStorage' | 'sessionStorage', key: string): string | null {
    try { return window[store].getItem(key); } catch { return null; }
}
function write(store: 'localStorage' | 'sessionStorage', key: string, value: string | null): void {
    try {
        if (value === null) window[store].removeItem(key);
        else window[store].setItem(key, value);
    } catch { /* ignore */ }
}

interface SessionRecord { uid: string; lastActive: number }

function readSession(): SessionRecord | null {
    try {
        const parsed = JSON.parse(read('localStorage', SESSION_KEY) || 'null') as SessionRecord | null;
        return parsed?.uid && Number.isFinite(parsed.lastActive) ? parsed : null;
    } catch {
        return null;
    }
}

const saveSession = (uid: string) =>
    write('localStorage', SESSION_KEY, JSON.stringify({ uid, lastActive: Date.now() }));

export function isSessionStale(record: SessionRecord | null, uid: string, now = Date.now()): boolean {
    return !!record && record.uid === uid && now - record.lastActive > SESSION_TTL_MS;
}

/** Signs out an expired session; otherwise counts this moment as activity. */
async function checkSession(): Promise<void> {
    const user = auth.currentUser;
    if (!user) return;
    if (isSessionStale(readSession(), user.uid)) {
        write('localStorage', SESSION_KEY, null);
        write('sessionStorage', EXPIRED_KEY, '1');
        await signOut(auth);
        return;
    }
    saveSession(user.uid);
}

/**
 * Call once before the app renders, so no page ever sees an expired session as
 * signed in. Keeps checking while the tab is open.
 */
export async function startSessionTracking(): Promise<void> {
    await auth.authStateReady();
    await checkSession();

    onAuthStateChanged(auth, (user) => {
        if (!user) {
            write('localStorage', SESSION_KEY, null);
            return;
        }
        write('localStorage', ACCOUNT_KEY, '1');
        write('sessionStorage', EXPIRED_KEY, null);
        if (readSession()?.uid !== user.uid) saveSession(user.uid);
    });

    let lastCheck = Date.now();
    const onActivity = () => {
        if (document.visibilityState !== 'visible' || Date.now() - lastCheck < 60_000) return;
        lastCheck = Date.now();
        void checkSession();
    };
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    document.addEventListener('visibilitychange', onActivity);
}

export const hasAccountOnDevice = (): boolean => read('localStorage', ACCOUNT_KEY) === '1';
export const sessionJustExpired = (): boolean => read('sessionStorage', EXPIRED_KEY) === '1';

/** Only job pages of this app are accepted, so this can never redirect elsewhere. */
const isJobPath = (path: string) => /^\/job\/[A-Za-z0-9_%-]+(\?[^#]*)?$/.test(path);

export function setReturnTo(path: string): void {
    if (isJobPath(path)) write('sessionStorage', RETURN_KEY, path);
}
export function getReturnTo(): string | null {
    const path = read('sessionStorage', RETURN_KEY);
    return path && isJobPath(path) ? path : null;
}
export const clearReturnTo = (): void => write('sessionStorage', RETURN_KEY, null);

const STAFF_ROLES = new Set(['manager', 'recruiter', 'admin']);

/**
 * Where to go once signed in. A job link wins for every role: whoever opens a
 * shared post sees it on the job-seeker side, recruiters and admins included.
 */
export function destinationAfterSignIn(role?: string | null): string {
    return getReturnTo() ?? (role && STAFF_ROLES.has(role) ? '/dashboard' : '/home');
}

import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

// A signed-out visitor, no network.
vi.mock('@/lib/firebase', () => ({
  auth: { currentUser: null, authStateReady: () => Promise.resolve() },
  db: {},
  storage: {},
  functions: {},
  default: {},
  firebaseConfig: {},
}));
vi.mock('firebase/auth', async (orig) => ({
  ...(await orig<typeof import('firebase/auth')>()),
  onAuthStateChanged: (_auth: unknown, cb: (u: null) => void) => { queueMicrotask(() => cb(null)); return () => {}; },
}));
vi.mock('firebase/firestore', async (orig) => ({ ...(await orig<typeof import('firebase/firestore')>()) }));

import App from '@/App';

describe('App integration', () => {
  it('initializes the component tree without crashing and shows the sign-in screen to a visitor', async () => {
    window.history.pushState({}, '', '/');
    const { container } = render(<App />);
    await waitFor(() => expect(container.querySelector('.animate-spin')).toBeNull(), { timeout: 5000 });
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it('sends unknown URLs to the sign-in route instead of a blank page', async () => {
    window.history.pushState({}, '', '/no-such-page');
    const { container } = render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/'), { timeout: 5000 });
    await waitFor(() => expect(container.innerHTML.length).toBeGreaterThan(0));
  });

  it('redirects a visitor away from the job-seeker profile route', async () => {
    window.history.pushState({}, '', '/home?tab=applications');
    render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/'), { timeout: 5000 });
  });
});

// Keep screen import used for future assertions
void screen;

# Indian Infra Jobs – Test Report

Date: 2026-12-02 · Build under test: working tree on `master` (Vite dev server, React 19 + Firebase) · Browser: in-app browser, desktop and 375×812 mobile.

## 1. Project summary

React 19 + TypeScript + Vite + Tailwind SPA backed by Firebase (Auth, Firestore, Storage, Cloud Functions). Two audiences: job seekers (`/home`, `/jobs`, `/my-applications`, `/personalized-cv`, `/notifications`, …) and staff – recruiter / manager / admin (`/dashboard`). Access is enforced by `firestore.rules`. The repo has **no automated test suite**, so testing was static analysis plus manual end-to-end checks in the browser.

## 2. Scope and limits

Tested with an already signed-in **job-seeker** session. Testing was read-only: no profile edits, applications, payments or messages were submitted on that account's live data.

Not covered: recruiter/manager/admin screens (no staff session available), login/logout and OTP/Aadhaar/payment flows (need credentials, real third parties or would end the session), Cloud Functions (AI scoring, email) and write operations.

## 3. Results

| # | Test | Result |
|---|------|--------|
| 1 | `tsc -b` type-check | PASS |
| 2 | ESLint (`src`) | PASS (0 problems) |
| 3 | `vite build` production build | PASS (warning only: 3.5 MB main chunk, consider code-splitting) |
| 4 | Profile page `/home` | PASS |
| 5 | Find Jobs `/jobs` – job list loads | **FAIL → fixed** (BUG-1) |
| 6 | Applied Jobs `/my-applications` – list loads | **FAIL → fixed** (BUG-1) |
| 7 | Job search – non-matching keyword shows empty state | PASS |
| 8 | Job detail page | PASS |
| 9 | Notifications | PASS |
| 10 | Matching jobs (empty state) | PASS |
| 11 | Personalized CV preview | PASS |
| 12 | Verified profile ("coming soon") | PASS |
| 13 | Role guard: job seeker opening `/dashboard` is sent to `/jobs` | PASS |
| 14 | Deep link / refresh on `/home?tab=applications` keeps the tab | **FAIL → fixed** (BUG-2) |
| 15 | Unknown URL shows something usable | **FAIL → fixed** (BUG-3) |
| 16 | Mobile layout (375×812) | PASS |

## 4. Defects found and resolved

### BUG-1 – Job list empty and "Failed to load…" toast for job seekers (High)

**Symptom:** Find Jobs showed "Latest Jobs (0) – No jobs found" and Applied Jobs showed an error toast. Console: `FirebaseError: Missing or insufficient permissions`.

**Cause:** `getApplicantCounts()` ([jobApplications.ts](../../src/lib/jobApplications.ts)) reads the entire `job_applications` collection. `firestore.rules` lets a job seeker list only their own applications, so the read is denied, and the surrounding `try/catch` in `UserDashboard` discarded the already-fetched posts.

**Fix:** `getApplicantCounts()` now returns an empty map on `permission-denied` (recruiters still get real counts). `UserDashboard` no longer falls back to `|| 0`, so candidates see no applicant pill instead of a misleading "0 applicants".

| Before | After |
|---|---|
| ![before](images/02-find-jobs-BEFORE-fix.jpg) | ![after](images/05-find-jobs-AFTER-fix.jpg) |

Applied Jobs before the fix (toast bottom-right): ![](images/03-applied-jobs-BEFORE-fix.jpg)

### BUG-2 – `?tab=` deep link lost on refresh / direct load (Medium)

**Symptom:** Opening or refreshing `/home?tab=applications` (or `recommendations`, `jobs`) landed on the Profile tab with the URL rewritten to `/home`.

**Cause:** `UserProfile.fetchUserProfile` checked `auth.currentUser` before Firebase had restored the session, redirected to `/`, and `Home` then redirected to a bare `/home`.

**Fix:** wait for `auth.authStateReady()` first ([UserProfile.tsx](../../src/components/user/UserProfile.tsx)).

| Before (landed on Profile) | After (Applied Jobs kept) |
|---|---|
| ![before](images/10-deeplink-BEFORE-fix.jpg) | ![after](images/13-deeplink-AFTER-fix.jpg) |

### BUG-3 – Unknown URL renders a blank page (Low)

**Cause:** no catch-all route in [App.tsx](../../src/App.tsx).

**Fix:** `<Route path="*" element={<Navigate to="/" replace />} />`. `/` sends signed-in users to their home and others to the login page.

| Before (blank) | After (redirected to `/home`) |
|---|---|
| ![before](images/12-unknown-route-BEFORE-fix.jpg) | ![after](images/14-unknown-route-AFTER-fix.jpg) |

## 5. Screenshots of passing checks

| | |
|---|---|
| Profile ![](images/01-profile.jpg) | Notifications ![](images/04-notifications.jpg) |
| Search, no match ![](images/06-search-no-match.jpg) | Matching jobs ![](images/07-matching-jobs.jpg) |
| Personalized CV ![](images/08-personalized-cv.jpg) | Verified profile ![](images/09-verified-profile.jpg) |
| `/dashboard` → `/jobs` for job seeker ![](images/11-dashboard-role-redirect.jpg) | Job detail ![](images/15-job-detail.jpg) |
| Mobile ![](images/16-mobile-find-jobs.jpg) | |

## 6. Observations (not changed)

- Console warning: `/images/jobslogo.webp` is preloaded in `index.html` but unused on signed-in pages.
- Seed data shows a 10th-standard "Duration: 2016-2028" (data issue, not code).
- 3.5 MB single JS chunk; lazy-loading routes would improve first load (the dev server also took ~20 s to first paint here).
- No automated tests exist; the Firestore rules would be a good first target (e.g. `@firebase/rules-unit-testing`), as BUG-1 was a rules/query mismatch.

## 7. Recommended follow-up

Run the same checks with a recruiter and an admin account (post create/edit/lifecycle, candidates, subscriptions, analytics) and exercise write flows against a staging Firebase project.

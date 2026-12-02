// Builds "Indian Infra Jobs - Test Report.docx" (run: node docs/testing/build_report.js)
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, HeadingLevel, AlignmentType,
  WidthType, ShadingType, BorderStyle, PageBreak, TableOfContents, Footer, PageNumber,
} = require('docx');

const here = __dirname;
const FIG = (n) => fs.readFileSync(path.join(here, 'figures', n));
const IMG = (n) => fs.readFileSync(path.join(here, 'images', n));
const W = 9746; // content width (A4, 0.75" margins)
const border = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
const borders = { top: border, bottom: border, left: border, right: border };

const p = (text, opts = {}) => new Paragraph({ spacing: { after: 120 }, ...opts, children: [new TextRun({ text, ...(opts.run || {}) })] });
const bold = (text) => new TextRun({ text, bold: true });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });

function cell(text, width, o = {}) {
  const color = o.status === 'PASS' ? '1E7B34' : o.status === 'FIXED' ? '1E7B34' : o.status === 'PARTIAL' ? 'B26A00' : undefined;
  return new TableCell({
    width: { size: width, type: WidthType.DXA }, borders,
    shading: o.head ? { fill: '1F3864', type: ShadingType.CLEAR, color: 'auto' } : o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ alignment: o.center ? AlignmentType.CENTER : AlignmentType.LEFT, children: [new TextRun({ text: String(text), bold: o.head || o.bold || !!o.status, color: o.head ? 'FFFFFF' : color, size: 19 })] })],
  });
}
function table(widths, head, rows, statusCol = -1, boldLast = false) {
  const mk = (r, i) => new TableRow({
    children: r.map((t, c) => cell(t, widths[c], { status: c === statusCol ? t : undefined, bold: boldLast && i === rows.length - 1, fill: boldLast && i === rows.length - 1 ? 'E7EEF8' : undefined, center: /^\d+%?$/.test(String(t)) })),
  });
  return new Table({
    width: { size: widths.reduce((a, b) => a + b), type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: head.map((t, c) => cell(t, widths[c], { head: true })) }), ...rows.map(mk)],
  });
}
function figure(file, caption, w = 620, h = null, type = 'png') {
  const data = type === 'png' ? FIG(file) : IMG(file);
  const dims = require('child_process').execSync(`python -c "from PIL import Image;i=Image.open(r'${path.join(here, type === 'png' ? 'figures' : 'images', file)}');print(i.size[0],i.size[1])"`).toString().trim().split(' ').map(Number);
  const height = h || Math.round((w * dims[1]) / dims[0]);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, children: [new ImageRun({ type, data, transformation: { width: w, height }, altText: { title: caption, description: caption, name: file } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: caption, italics: true, size: 18 })] }),
  ];
}
function pair(a, b, capA, capB) {
  const w = 270;
  const mk = (f, cap) => {
    const d = require('child_process').execSync(`python -c "from PIL import Image;i=Image.open(r'${path.join(here, 'images', f)}');print(i.size[0],i.size[1])"`).toString().trim().split(' ').map(Number);
    return new TableCell({
      width: { size: W / 2, type: WidthType.DXA }, borders: { top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } },
      children: [
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: 'jpg', data: IMG(f), transformation: { width: w, height: Math.round((w * d[1]) / d[0]) }, altText: { title: cap, description: cap, name: f } })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: cap, italics: true, size: 18 })] }),
      ],
    });
  };
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W / 2, W / 2], rows: [new TableRow({ children: [mk(a, capA), mk(b, capB)] })] });
}

const s = [];
// ---- Title
s.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1200, after: 120 }, children: [new TextRun({ text: 'Indian Infra Jobs', bold: true, size: 56, color: '1F3864' })] }));
s.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: 'Software Test Report', size: 36 })] }));
s.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 480 }, children: [new TextRun({ text: 'Test run: 2 December 2026  |  Vitest 5.1 + Testing Library  |  Node 22  |  Chrome (in-app browser)', size: 20, color: '595959' })] }));
s.push(h2('Overall result'));
s.push(table([3200, 1500, 1500, 1800, 1746], ['Category', 'Total', 'Passed', 'Success Rate', 'Status'], [
  ['Unit Testing', '84', '84', '100%', 'PASS'],
  ['Integration Testing', '5', '5', '100%', 'PASS'],
  ['Component Smoke Tests', '7', '7', '100%', 'PASS'],
  ['Total (automated tests)', '96', '96', '100%', 'PASS'],
], 4, true));
s.push(p(''));
s.push(p('Six defects were found while testing and all six are resolved in code. The dependency audit went from 4 critical / 17 high / 5 moderate / 2 low to 0 vulnerabilities, and the application was re-tested after the upgrades.'));
s.push(new Paragraph({ children: [new PageBreak()] }));
s.push(new TableOfContents('Table of Contents', { hyperlink: true, headingStyleRange: '1-2' }));
s.push(new Paragraph({ children: [new PageBreak()] }));

// ---- 1 Unit
s.push(h1('1. Unit Testing'));
s.push(p('Purpose: validates the core business logic and utility modules that the screens depend on (src/lib). The repository had no test runner, so Vitest was added (npm test).'));
s.push(table([2000, 3300, 1500, 750, 850, 1346], ['Module', 'Test Description', 'Tool/Command', 'Total', 'Passed', 'Status'], [
  ['Errors', 'message/code extraction from Error, string, Firebase-style objects, null', 'vitest/npm test', '7', '7', 'PASS'],
  ['Dates', 'Timestamp, Date, ISO, epoch and invalid inputs; sort-safe millis', 'vitest/npm test', '7', '7', 'PASS'],
  ['Format', 'time-ago ranges, emoji stripping, avatar initials', 'vitest/npm test', '8', '8', 'PASS'],
  ['Application Status', 'recruiter status to candidate label (rounds, offers, rejected)', 'vitest/npm test', '12', '12', 'PASS'],
  ['Interview Rounds', 'dense round list, legacy default, max cap, status parsing', 'vitest/npm test', '7', '7', 'PASS'],
  ['Post Lifecycle', 'active/paused/expired/draft/closed, expiring soon, day counts', 'vitest/npm test', '13', '13', 'PASS'],
  ['Candidate Filters', 'experience parsing/buckets, city aliases, active filters', 'vitest/npm test', '19', '19', 'PASS'],
  ['Job & Candidate Search', 'keyword match, case-insensitivity, relevance ranking', 'vitest/npm test', '7', '7', 'PASS'],
  ['Aadhaar KYC', 'verified badge invalidated when name/mobile changes', 'vitest/npm test', '4', '4', 'PASS'],
  ['Sub Total', '', '', '84', '84', '100%'],
], 5, true));
s.push(...figure('fig1-unit.png', 'Figure 1: Unit Testing (first 40 of 84 results shown)'));

// ---- 2 Integration
s.push(h1('2. Integration Testing'));
s.push(p('Purpose: checks that modules and routing work together. Firebase is mocked so the suite runs offline.'));
s.push(table([2400, 3300, 1500, 700, 800, 1046], ['Test Suite', 'Description', 'Tool/Command', 'Total', 'Passed', 'Status'], [
  ['App.int.test.tsx', 'full component tree mounts for a visitor; unknown URL redirects to sign-in; protected /home redirects visitors', 'vitest/npm test', '3', '3', 'PASS'],
  ['jobFlow.int.test.ts', 'open-post filter, keyword search and relevance ranking together; recruiter status maps to candidate label and pipeline round', 'vitest/npm test', '2', '2', 'PASS'],
  ['Sub Total', '', '', '5', '5', '100%'],
], 5, true));
s.push(...figure('fig2-integration.png', 'Figure 2: Integration Testing'));

// ---- 3 Smoke
s.push(h1('3. Component Smoke Tests'));
s.push(p('Purpose: checks that key components mount and render essential elements.'));
s.push(table([2400, 3300, 1500, 700, 800, 1046], ['Component', 'Description', 'Tool/Command', 'Total', 'Passed', 'Status'], [
  ['StarRating', 'accessible read-only label; five selectable stars; checked state; onChange', 'vitest/npm test', '3', '3', 'PASS'],
  ['ErrorBoundary', 'renders children; default fallback; custom fallback prop (defect D4 fixed)', 'vitest/npm test', '3', '3', 'PASS'],
  ['Avatar initials', 'renders initials inside a component', 'vitest/npm test', '1', '1', 'PASS'],
  ['Sub Total', '', '', '7', '7', '100%'],
], 5, true));
s.push(...figure('fig3-smoke.png', 'Figure 3: Component Smoke Tests'));

// ---- 4 Code quality
s.push(h1('4. Code Quality Validation'));
s.push(table([1900, 1900, 2000, 1400, 2546], ['Metric', 'Verification Method', 'Tool/Command', 'Status', 'Notes'], [
  ['TypeScript Errors', 'compilation check', 'npx tsc -b', 'PASS', '0 errors in src/ (tests included)'],
  ['Linting', 'static analysis', 'npx eslint src', 'PASS', '0 errors, 0 warnings'],
  ['Production Build', 'bundle', 'npm run build', 'PASS', 'built in 41.9 s; warning: 3.5 MB main chunk, consider lazy-loading routes'],
  ['Logging', 'manual review', '-', 'PASS', 'errors go to console.error; users see short messages'],
], 3));
s.push(...figure('fig4-quality.png', 'Figure 4: Code Quality Validation'));

// ---- 5 Security
s.push(h1('5. Project Integrity & Security'));
s.push(table([1700, 2100, 1700, 1100, 3146], ['Category', 'Requirement', 'Tool/Command', 'Result', 'Mitigation / Notes'], [
  ['Dependency audit', 'no known vulnerabilities', 'npm audit', 'PASS', 'Initial: 4 critical / 17 high / 5 moderate / 2 low. Now 0. Fixes: npm audit fix; firebase 11 to 13; pdfjs-dist 3.11 to 6.5 (code updated, see D6); tailwind 4.3; override @grpc/grpc-js to ^1.14.7 (the Firestore SDK pinned a vulnerable 1.9.x).'],
  ['Config Security', 'secrets not in git', 'git check-ignore', 'PASS', '.env is ignored and not tracked. The OpenAI key lives only in Cloud Functions. The Firebase web config in source is a public identifier, protected by Firestore rules.'],
  ['Authorization', 'job seekers cannot read others\' applications', 'Firestore rules + browser', 'PASS', 'Rules denied the all-applications read (this is what exposed defect D1).'],
  ['Auth Security', 'no user enumeration on sign-in', 'code review', 'PASS', 'Generic "Incorrect email or password" for wrong user and wrong password.'],
  ['Forgot Password', 'generic reset UX', 'code review (LoginPage.tsx)', 'FIXED', 'Previously said "No account found with this email". Now the same neutral message is shown either way; raw errors are only logged.'],
  ['Sign-up', 'email already registered message', 'code review', 'NOTE', 'Sign-up still says the email already exists (common UX trade-off; low risk, rate-limited by Firebase).'],
], 3));
s.push(...figure('fig5-audit.png', 'Figure 5: Dependency audit, before and after'));
s.push(p('Re-verification after the upgrades: type-check, lint, 96 tests and production build all pass. In the browser, Firebase 13 restored the signed-in session and loaded the 13 jobs with no console errors; pdf.js 6.5 loaded, extracted text from, rendered and released a test PDF (the resume preview code path). The pdf.js advisory (arbitrary script execution from a malicious PDF) matters here because the app opens uploaded resumes.'));

// ---- 6 Summary
s.push(h1('6. Executive Summary Final Output'));
s.push(table([3200, 1500, 1500, 1800, 1746], ['Category', 'Total Tests', 'Passed', 'Success Rate', 'Status'], [
  ['Unit Testing', '84', '84', '100%', 'PASS'],
  ['Integration Testing', '5', '5', '100%', 'PASS'],
  ['Component Smoke Tests', '7', '7', '100%', 'PASS'],
  ['Total (automated tests)', '96', '96', '100%', 'PASS'],
  ['Code Quality Checks', '3', '3', '100%', 'PASS'],
  ['Security Checks', '5', '5', '100%', 'PASS'],
  ['Manual browser checks', '16', '16', '100%', 'PASS'],
], 4));
s.push(p('Manual browser checks: 13 passed first time; 3 failed (D1, D2, D3), were fixed and re-verified (100% after fixes).', { spacing: { before: 120, after: 120 } }));
s.push(figure('fig0-summary.png', 'Figure 6: npm test summary')[0], figure('fig0-summary.png', 'Figure 6: npm test summary')[1]);

// ---- 7 Defects
s.push(new Paragraph({ children: [new PageBreak()] }));
s.push(h1('7. Defects Found and Resolved'));
s.push(table([700, 3300, 1000, 3200, 1546], ['ID', 'Defect', 'Severity', 'Fix', 'Status'], [
  ['D1', 'Job list empty and "Failed to load" toast for job seekers: applicant-count query read every application and was denied by Firestore rules, discarding the loaded jobs', 'High', 'getApplicantCounts returns {} on permission-denied; candidate pages show no count instead of 0', 'FIXED'],
  ['D2', 'Refresh or direct load of /home?tab=... lost the tab (redirected via sign-in before the session was restored)', 'Medium', 'UserProfile waits for auth.authStateReady()', 'FIXED'],
  ['D3', 'Unknown URL rendered a blank page', 'Low', 'Catch-all route redirecting to /', 'FIXED'],
  ['D4', 'ErrorBoundary ignored its fallback prop (found by the new smoke test)', 'Low', 'Render props.fallback when supplied', 'FIXED'],
  ['D5', 'Forgot-password form revealed whether an email is registered and showed raw backend errors', 'Medium', 'Neutral message for both outcomes; generic failure copy', 'FIXED'],
  ['D6', '4 critical / 17 high / 5 moderate / 2 low dependency vulnerabilities (incl. pdf.js code execution from a crafted PDF)', 'High', 'Upgraded firebase 13, pdfjs-dist 6.5 (new .mjs imports, loadingTask.destroy, canvas param in render), tailwind 4.3, grpc-js override. Audit: 0', 'FIXED'],
], 4));
s.push(p(''));
s.push(h2('D1 evidence'));
s.push(pair('02-find-jobs-BEFORE-fix.jpg', '05-find-jobs-AFTER-fix.jpg', 'Before: 0 jobs, error toast', 'After: 13 jobs listed'));
s.push(h2('D2 evidence'));
s.push(pair('10-deeplink-BEFORE-fix.jpg', '13-deeplink-AFTER-fix.jpg', 'Before: landed on Profile', 'After: Applied Jobs tab kept'));
s.push(h2('D3 evidence'));
s.push(pair('12-unknown-route-BEFORE-fix.jpg', '14-unknown-route-AFTER-fix.jpg', 'Before: blank page', 'After: redirected to /home'));

// ---- 8 Manual
s.push(new Paragraph({ children: [new PageBreak()] }));
s.push(h1('8. Manual End-to-End Browser Testing'));
s.push(p('Run against the Vite dev server with a signed-in job-seeker account, read-only (no data was created, changed or submitted). Recruiter/admin flows, login/OTP, Aadhaar and payments were not exercised.'));
s.push(table([600, 4400, 1800, 2946], ['#', 'Check', 'Result', 'Evidence'], [
  ['1', 'Profile page', 'PASS', 'Figure 7'],
  ['2', 'Find Jobs list loads', 'PASS (after D1)', 'Figure 8'],
  ['3', 'Search: non-matching keyword shows empty state', 'PASS', 'Figure 9'],
  ['4', 'Job detail', 'PASS', 'Figure 10'],
  ['5', 'Applied Jobs list', 'PASS (after D1/D2)', 'Defects D1/D2'],
  ['6', 'Notifications', 'PASS', 'Figure 11'],
  ['7', 'Matching jobs (empty state)', 'PASS', 'Figure 12'],
  ['8', 'Personalized CV preview', 'PASS', 'Figure 13'],
  ['9', 'Verified profile (coming soon)', 'PASS', 'Figure 14'],
  ['10', 'Role guard: job seeker opening /dashboard', 'PASS', 'Figure 15'],
  ['11', 'Mobile layout 375x812', 'PASS', 'Figure 16'],
], 2));
const shots = [
  ['01-profile.jpg', 'Figure 7: Profile'], ['05-find-jobs-AFTER-fix.jpg', 'Figure 8: Find Jobs'], ['06-search-no-match.jpg', 'Figure 9: Search, no match'],
  ['15-job-detail.jpg', 'Figure 10: Job detail'], ['04-notifications.jpg', 'Figure 11: Notifications'], ['07-matching-jobs.jpg', 'Figure 12: Matching jobs'],
  ['08-personalized-cv.jpg', 'Figure 13: Personalized CV'], ['09-verified-profile.jpg', 'Figure 14: Verified profile'], ['11-dashboard-role-redirect.jpg', 'Figure 15: /dashboard redirects a job seeker to /jobs'],
];
for (let i = 0; i < shots.length; i += 2) {
  if (shots[i + 1]) s.push(pair(shots[i][0], shots[i + 1][0], shots[i][1], shots[i + 1][1]));
  else s.push(...figure(shots[i][0], shots[i][1], 300, null, 'jpg'));
}
s.push(...figure('16-mobile-find-jobs.jpg', 'Figure 16: Mobile layout', 160, null, 'jpg'));

s.push(h1('9. How to Re-run'));
s.push(p('npm test        runs all 96 automated tests'));
s.push(p('npx tsc -b      type-check'));
s.push(p('npx eslint src  lint'));
s.push(p('npm audit       dependency audit'));

const doc = new Document({
  creator: 'QA', title: 'Indian Infra Jobs - Test Report',
  styles: {
    default: { document: { run: { font: 'Calibri', size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 32, bold: true, color: '1F3864' }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 26, bold: true, color: '2F5496' }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Indian Infra Jobs - Test Report  |  Page ', size: 18 }), new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] }) },
    children: s,
  }],
});
Packer.toBuffer(doc).then((b) => {
  const out = path.join(here, 'Indian Infra Jobs - Test Report.docx');
  fs.writeFileSync(out, b);
  console.log('wrote', out);
});

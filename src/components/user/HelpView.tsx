import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Search, X, ChevronDown, Rocket, Briefcase, ClipboardCheck, UserRound,
    TrendingUp, FileText, Wrench, LifeBuoy, ArrowRight, type LucideIcon,
} from 'lucide-react';
import { useSkin, FOCUS } from '@/styles/skin';

interface HelpTable {
    head: string[];
    rows: string[][];
}

interface HelpEntry {
    id: string;
    title: string;
    summary?: string;
    steps?: string[];
    table?: HelpTable;
}

interface HelpSection {
    id: string;
    label: string;
    intro: string;
    Icon: LucideIcon;
    entries: HelpEntry[];
}

const QUICK_LINKS: { to: string; label: string; Icon: LucideIcon }[] = [
    { to: '/home?tab=jobs', label: 'Find Jobs', Icon: Briefcase },
    { to: '/home?tab=applications', label: 'Applied Jobs', Icon: ClipboardCheck },
    { to: '/home?tab=profile', label: 'Profile', Icon: UserRound },
    { to: '/home?tab=recommendations', label: 'Profile Insights', Icon: TrendingUp },
    { to: '/personalized-cv', label: 'CV Creation', Icon: FileText },
    { to: '/matching-jobs', label: 'Matching Jobs', Icon: ArrowRight },
];

/** The user manual, condensed into the topics a job seeker looks for. */
const HELP_SECTIONS: HelpSection[] = [
    {
        id: 'getting-started',
        label: 'Getting started',
        intro: 'Create your account, sign in and find your way around the portal.',
        Icon: Rocket,
        entries: [
            {
                id: 'sign-up',
                title: 'Sign up (job seekers)',
                steps: [
                    'Open the application URL. The Welcome Back page appears.',
                    'Click "Sign up" below the Sign In button. The page changes to "Join Us".',
                    'Fill in First Name, Last Name, Mobile Number, Email Address and Password, then click "Create Account".',
                    'A 6-digit verification code is emailed to you. Enter it on the "Verify Email" screen.',
                    'Click "Verify & Create Account". If the code has not arrived, wait for the timer and click "Resend code".',
                    'After the account is created you are signed in and taken to your Profile.',
                ],
            },
            {
                id: 'sign-in',
                title: 'Sign in',
                steps: [
                    'Navigate to the login page.',
                    'Enter your registered Email Address and Password.',
                    'Click "Sign In".',
                ],
            },
            {
                id: 'forgot-password',
                title: 'Forgot password',
                steps: [
                    'On the Sign In page, type your registered email in the Email Address field.',
                    'Click "Forgot Password?".',
                    'A confirmation message "Password reset email sent! Check your inbox." appears.',
                    'Open the email and follow the link to choose a new password, then sign in again.',
                ],
            },
            {
                id: 'navigation',
                title: 'Navigation',
                summary: 'Job seekers use the top navigation bar. The items you see depend on your role.',
                table: {
                    head: ['Menu item', 'Opens', 'Purpose'],
                    rows: [
                        ['Profile', '/home?tab=profile', 'Personal details, education, skills, resume'],
                        ['Find Jobs', '/home?tab=jobs', 'Search and filter open jobs'],
                        ['Applied Jobs', '/home?tab=applications', 'Track every application and its status'],
                        ['Profile Insights', '/home?tab=recommendations', 'Recommendations and profile views'],
                        ['CV Creation', '/personalized-cv', 'Auto-generated resume'],
                        ['Help', '/home?tab=help', 'This guide and troubleshooting'],
                        ['Messages / Notifications / Logout', 'Header icons', 'Conversations, alerts, sign out'],
                    ],
                },
            },
            {
                id: 'sign-out',
                title: 'Sign out',
                steps: [
                    'Click the "Logout" button in the header.',
                    'You are returned to the Sign In page.',
                ],
            },
        ],
    },
    {
        id: 'find-jobs',
        label: 'Find jobs',
        intro: 'Search, filter and apply to open posts in the infrastructure and construction industry.',
        Icon: Briefcase,
        entries: [
            {
                id: 'search-filter',
                title: 'Search and filter jobs',
                steps: [
                    'Click "Find Jobs" in the header.',
                    'Type a job title, skill, company or city into the search box ("Search by job title, skill, company or city").',
                    'Use the filters on the left: Job Type (Full Time, Part Time, Contract, Internship), Experience Level, Salary Range, Deadline (closing within 7 days) and Location.',
                    'Use the buttons above the list: "My job alerts", "Saved jobs", "Top companies" and the list / grid layout switch. The count (for example "13 posts") shows how many jobs match.',
                ],
            },
            {
                id: 'browse-company',
                title: 'Browse by company',
                steps: [
                    'Click "Top companies" to see the companies that are hiring.',
                    'Each company card shows its number of open jobs, the roles it is hiring for and its locations.',
                    'Click "View Posts" to see that company\'s jobs, and "Back to posts" to return.',
                ],
            },
            {
                id: 'view-apply',
                title: 'View job details and apply',
                steps: [
                    'Click a job card or row to open the job details.',
                    'Read the Job Details (department, location, work mode, position level, experience, job type, posted date), Requirements, Job Description, Interview Rounds and Required Skills.',
                    'Click "Save" to keep the job under Saved jobs (it then shows "Saved"), or "Share" to share it.',
                    'Click "Apply Now" to submit your application. If you cannot apply (for example the post is closed or its application limit is reached) the reason is shown instead of the button.',
                ],
            },
            {
                id: 'job-alerts',
                title: 'Job alerts',
                summary: 'Save a search and you are notified when a matching job is posted.',
                steps: [
                    'Click "My job alerts" on the Find Jobs page. The Job Alerts panel opens.',
                    'In "New job alert" enter Role or keywords, City and Skills, then click "Save Alert".',
                    'Your alerts are listed below with the number of jobs that match now. Use the switch to turn an alert on or off and the bin icon to delete it.',
                ],
            },
            {
                id: 'matching-jobs',
                title: 'Matching jobs',
                summary: 'The Matching Jobs page (/matching-jobs) ranks open jobs against your profile skills and experience so the best fits appear first. Keep your profile complete for accurate matches.',
            },
        ],
    },
    {
        id: 'applied-jobs',
        label: 'Applied jobs & interviews',
        intro: 'Follow every application from submission to the interview round.',
        Icon: ClipboardCheck,
        entries: [
            {
                id: 'application-status',
                title: 'Track your applications',
                summary: 'Applied Jobs lists every job you have applied for together with its current status, which is updated by the recruiter.',
                table: {
                    head: ['Status', 'Meaning'],
                    rows: [
                        ['Applied', 'Your application has been received'],
                        ['Shortlisted', 'The recruiter has shortlisted you'],
                        ['Interview Round N', 'You have reached interview round N'],
                        ['Selected', 'You have been selected for the role'],
                        ['Not Selected', 'You were not taken forward in this process'],
                    ],
                },
            },
            {
                id: 'interview-invite',
                title: 'Respond to an interview invitation',
                steps: [
                    'Open the interview link in the invitation email or notification (/interview).',
                    'Review the interview details and available slots.',
                    'Choose a slot, fill in the requested details (for example current / expected salary, date of joining, notice, willingness to relocate, laptop availability) and submit.',
                ],
            },
        ],
    },
    {
        id: 'profile',
        label: 'Your profile',
        intro: 'A complete profile improves your job matches and what recruiters see when they search candidates.',
        Icon: UserRound,
        entries: [
            {
                id: 'personal-details',
                title: 'Personal details',
                steps: [
                    'Click "Profile" in the header.',
                    'Click the edit (pencil) icon on the details card ("Edit Profile Info").',
                    'Update First Name, Last Name, Role (for example "Frontend Developer"), Mobile, Years of Experience and Address, then save.',
                    'To change your photo use the photo control; "Remove profile photo" deletes it.',
                ],
            },
            {
                id: 'profile-sections',
                title: 'Education, skills, courses, projects, certifications and experience',
                summary: 'Below the details card, each section has an add button. Entries you add are shown in the profile and used for matching.',
                table: {
                    head: ['Section', 'What you can store'],
                    rows: [
                        ['Education', 'Institution, grade, duration, year of completion, history of arrears, gap in education, marksheet upload / preview'],
                        ['Skills', 'Skills used for job matching and candidate search'],
                        ['Courses Completed', 'Course name and provider'],
                        ['Projects', 'Title, your role, description and a source link ("View Project Source")'],
                        ['Certifications', 'Issued organisation, issued date and credential link ("View Credential")'],
                        ['Experience', 'Company, role and duration'],
                        ['Resume Upload', 'Current resume - PDF or DOCX up to 5 MB'],
                    ],
                },
            },
            {
                id: 'profile-visibility',
                title: 'Profile visibility',
                summary: 'Choose who can see your profile. Where "Available with a subscription plan that includes it" is shown, the option needs a subscription that includes it.',
            },
            {
                id: 'aadhaar',
                title: 'Aadhaar verification',
                summary: 'Verify your identity to earn a verified badge (also reachable at /verified-profile and /verify-details).',
                steps: [
                    'Open the Aadhaar verification section and click "Verify your Aadhaar".',
                    'Tick the consent box. Only the verification result and the last four digits are kept; the picture is not uploaded.',
                    'Scan / upload your Aadhaar QR code as instructed and wait for the result.',
                ],
            },
        ],
    },
    {
        id: 'profile-insights',
        label: 'Profile insights',
        intro: 'Recommendations that match open jobs to your profile and tell you what to do next.',
        Icon: TrendingUp,
        entries: [
            {
                id: 'insights-overview',
                title: 'How Profile Insights works',
                summary: 'The top of the page shows your profile completeness and a suggested next step, and any profile items still missing. Below that, jobs are grouped into four tabs.',
                table: {
                    head: ['Tab', 'What it shows'],
                    rows: [
                        ['Ready to apply', 'Jobs whose requirements you already meet closely'],
                        ['Within reach', 'Jobs where one or two skills are missing; the page tells you which skill would unlock them'],
                        ['Worth exploring', 'Weaker matches that may still interest you'],
                        ['You viewed', 'Jobs you opened but did not apply to'],
                    ],
                },
            },
        ],
    },
    {
        id: 'cv-creation',
        label: 'CV creation',
        intro: 'Generate a professional resume from your latest profile details.',
        Icon: FileText,
        entries: [
            {
                id: 'create-cv',
                title: 'Create and download your CV',
                steps: [
                    'Click "CV Creation" in the header. The Personalized CV page opens.',
                    'In Resume Data, check Section Status - each section (Education, Experience, Courses, Projects, Skills, Certifications) shows its item count. If it shows "Incomplete Profile", add the missing details on the Profile page first.',
                    'Review the Resume Preview on the right.',
                    'Click "Download Resume" to download the CV, or switch on "Use In Your Profile" to use it as your profile resume.',
                ],
            },
        ],
    },
    {
        id: 'troubleshooting',
        label: 'Troubleshooting',
        intro: 'Something not working? Start here before contacting support.',
        Icon: Wrench,
        entries: [
            {
                id: 'common-problems',
                title: 'Common problems',
                table: {
                    head: ['Problem', 'What to do'],
                    rows: [
                        ['Verification code not received', 'Wait for the timer, click Resend code, check the spam folder and confirm the email and mobile are correct.'],
                        ['Cannot apply for a job', 'The post may be closed, expired or at its application limit; the reason is shown on the post.'],
                        ['Forgot password', 'Use "Forgot Password?" on the Sign In page (see Sign in above).'],
                        ['Profile option is locked', 'Options marked "Available with a subscription plan that includes it" need a plan that includes them.'],
                    ],
                },
            },
        ],
    },
];

/** Everything an entry can match against, joined and lower-cased for the filter. */
const haystack = (e: HelpEntry) => [
    e.title,
    e.summary ?? '',
    ...(e.steps ?? []),
    ...(e.table ? [...e.table.head, ...e.table.rows.flat()] : []),
].join(' ').toLowerCase();

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wraps every occurrence of the search term in a mark so the reader can see
 *  why a topic matched without re-reading it. */
function Highlight({ text, query }: { text: string; query: string }) {
    const q = query.trim();
    if (!q) return <>{text}</>;
    const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'ig'));
    return (
        <>
            {parts.map((part, i) => (
                part.toLowerCase() === q.toLowerCase()
                    ? <mark key={i} className="rounded-[3px] bg-brand/20 text-ink">{part}</mark>
                    : <span key={i}>{part}</span>
            ))}
        </>
    );
}

export default function HelpView() {
    const skin = useSkin();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState<Record<string, boolean>>({ 'getting-started:sign-up': true });

    const q = query.trim().toLowerCase();

    const sections = useMemo(() => HELP_SECTIONS
        .map((s) => ({ ...s, entries: q ? s.entries.filter((e) => haystack(e).includes(q)) : s.entries }))
        .filter((s) => s.entries.length > 0), [q]);

    const toggle = (id: string) => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));

    return (
        <div className="space-y-6">
            {/* Masthead: what this page is, plus the search that filters it. */}
            <div className={`${skin.surface} ${skin.radius} ${skin.shadow} border ${skin.edge} overflow-hidden`}>
                <div className={`px-6 py-6 bg-gradient-to-r from-neutral-100 to-transparent`}>
                    <h1 className={`${skin.heading}`}>Help &amp; User Guide</h1>
                    <p className="mt-2 text-sm font-medium text-ink/70">
                        Step-by-step guidance for everything you can do as a job seeker — search and apply for
                        jobs, manage your profile and CV, and follow your applications. Pick a topic below or
                        search for one.
                    </p>
                </div>

                <div className={`flex flex-wrap items-center gap-2 border-t ${skin.edge} px-6 py-4`}>
                    <span className={`${skin.micro} mr-1`}>Jump to</span>
                    {QUICK_LINKS.map(({ to, label, Icon }) => (
                        <Link
                            key={to}
                            to={to}
                            className={`inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-bold text-ink/70 transition-colors hover:border-ink hover:text-ink ${FOCUS}`}
                        >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {label}
                        </Link>
                    ))}
                </div>

                <div className={`border-t ${skin.edge} px-6 py-4`}>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder='Search help, e.g. "job alerts", "verification code"'
                            aria-label="Search help topics"
                            className={`w-full rounded-lg py-2.5 pl-10 pr-10 ${skin.field} ${FOCUS}`}
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label="Clear search"
                                className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink/40 transition-colors hover:text-ink ${FOCUS}`}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {sections.length === 0 && (
                <div className={`${skin.surface} ${skin.radius} border ${skin.edge} px-6 py-12 text-center`}>
                    <LifeBuoy className="mx-auto h-8 w-8 text-ink/30" aria-hidden="true" />
                    <h2 className={`${skin.emptyTitle} mt-3`}>No topics match</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm font-medium text-ink/60">
                        Nothing found for “{query.trim()}”. Try a shorter word — “alerts”, “apply”,
                        “password” — or clear the search to see every topic.
                    </p>
                    <button
                        type="button"
                        onClick={() => setQuery('')}
                        className={`mt-4 rounded-lg ${skin.cta} ${FOCUS}`}
                    >
                        Show all topics
                    </button>
                </div>
            )}

            {sections.map((section) => (
                <section
                    key={section.id}
                    id={section.id}
                    className={`${skin.surface} ${skin.radius} ${skin.shadow} border ${skin.edge} overflow-hidden`}
                >
                    <div className={`flex items-start gap-3 border-b ${skin.edge} px-6 py-4 bg-gradient-to-r from-neutral-100 to-transparent`}>
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${skin.iconTile}`}>
                            <section.Icon className="h-4 w-4 text-orange-700" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-base font-black uppercase leading-none tracking-tight text-ink">
                                {section.label}
                            </h2>
                            <p className="mt-1 text-sm font-medium text-ink/60">{section.intro}</p>
                        </div>
                    </div>

                    <div className="divide-y divide-border">
                        {section.entries.map((entry) => {
                            const id = `${section.id}:${entry.id}`;
                            // Matches found by the search open themselves; otherwise the
                            // reader expands what they need.
                            const isOpen = q ? true : !!open[id];
                            return (
                                <div key={id}>
                                    <button
                                        type="button"
                                        onClick={() => toggle(id)}
                                        aria-expanded={isOpen}
                                        aria-controls={`${id}-panel`}
                                        className={`flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors ${FOCUS} ${isOpen ? 'bg-ink/[0.03]' : 'hover:bg-ink/[0.03]'}`}
                                    >
                                        <span className="text-sm font-bold text-ink">
                                            <Highlight text={entry.title} query={query} />
                                        </span>
                                        <ChevronDown
                                            className={`h-4 w-4 shrink-0 text-ink/40 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                                            aria-hidden="true"
                                        />
                                    </button>

                                    {isOpen && (
                                        <div id={`${id}-panel`} className="space-y-3 px-6 pb-5 pt-1">
                                            {entry.summary && (
                                                <p className="text-sm font-medium leading-relaxed text-ink/70">
                                                    <Highlight text={entry.summary} query={query} />
                                                </p>
                                            )}

                                            {entry.steps && (
                                                <ol className="space-y-2">
                                                    {entry.steps.map((step, i) => (
                                                        <li key={i} className="flex gap-3 text-sm text-ink/70">
                                                            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-border text-[10px] font-black text-ink">
                                                                {i + 1}
                                                            </span>
                                                            <span className="leading-relaxed">
                                                                <Highlight text={step} query={query} />
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ol>
                                            )}

                                            {entry.table && (
                                                <div className="overflow-x-auto rounded-lg border border-border">
                                                    <table className="w-full border-collapse text-left">
                                                        <thead>
                                                            <tr className="bg-ink/[0.03]">
                                                                {entry.table.head.map((head) => (
                                                                    <th key={head} scope="col" className={`${skin.micro} px-4 py-2.5`}>
                                                                        {head}
                                                                    </th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-border">
                                                            {entry.table.rows.map((row, i) => (
                                                                <tr key={i}>
                                                                    {row.map((cell, j) => (
                                                                        <td
                                                                            key={j}
                                                                            className={`px-4 py-2.5 text-sm leading-relaxed ${j === 0 ? 'font-bold text-ink' : 'font-medium text-ink/70'}`}
                                                                        >
                                                                            <Highlight text={cell} query={query} />
                                                                        </td>
                                                                    ))}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
            ))}
        </div>
    );
}

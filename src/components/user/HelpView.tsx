import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Search, X, ChevronDown, Rocket, Briefcase, ClipboardCheck, UserRound,
    TrendingUp, FileText, Wrench, LifeBuoy, type LucideIcon,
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
    points?: string[];
    table?: HelpTable;
}

interface HelpSection {
    id: string;
    label: string;
    intro: string;
    Icon: LucideIcon;
    entries: HelpEntry[];
}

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
                points: [
                    'Profile — Personal details, education, skills, resume',
                    'Find Jobs — Search and filter open jobs',
                    'Applied Jobs — Track every application and its status',
                    'Profile Insights — Recommendations and profile views',
                    'CV Creation — Auto-generated resume',
                    'Help — This guide and troubleshooting',
                    'Messages / Notifications / Logout — Conversations, alerts, sign out',
                ],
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
    ...(e.points ?? []),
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

const entryKey = (sectionId: string, entryId: string) => `${sectionId}:${entryId}`;

function EntryBody({ entry, query }: { entry: HelpEntry; query: string }) {
    const skin = useSkin();
    const { table } = entry;
    return (
        <div className="space-y-4">
            {entry.summary && (
                <p className="max-w-3xl text-sm font-medium leading-relaxed text-ink/70">
                    <Highlight text={entry.summary} query={query} />
                </p>
            )}

            {entry.steps && (
                <ol>
                    {entry.steps.map((step, i) => (
                        <li key={i} className="relative flex gap-3 pb-4 text-sm text-ink/70 last:pb-0">
                            {/* The rail joining one step to the next. */}
                            {i < entry.steps!.length - 1 && (
                                <span className="absolute bottom-0 left-3 top-6 w-px bg-border" aria-hidden="true" />
                            )}
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand/10 text-[11px] font-black text-orange-700">
                                {i + 1}
                            </span>
                            <span className="max-w-3xl pt-0.5 leading-relaxed">
                                <Highlight text={step} query={query} />
                            </span>
                        </li>
                    ))}
                </ol>
            )}

            {/* Numbered points in the same style as steps, without the connecting rail. */}
            {entry.points && (
                <ol>
                    {entry.points.map((point, i) => (
                        <li key={i} className="relative flex gap-3 pb-4 text-sm text-ink/70 last:pb-0">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand/10 text-[11px] font-black text-orange-700">
                                {i + 1}
                            </span>
                            <span className="max-w-3xl pt-0.5 leading-relaxed">
                                <Highlight text={point} query={query} />
                            </span>
                        </li>
                    ))}
                </ol>
            )}

            {/* Two columns read as term + explanation and stack on a phone;
                anything wider stays a real table. */}
            {table && table.head.length === 2 && (
                <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {table.rows.map(([term, detail]) => (
                        <div key={term} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-4">
                            <dt className="text-sm font-bold text-ink"><Highlight text={term} query={query} /></dt>
                            <dd className="text-sm font-medium leading-relaxed text-ink/70"><Highlight text={detail} query={query} /></dd>
                        </div>
                    ))}
                </dl>
            )}

            {table && table.head.length > 2 && (
                <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="bg-ink/[0.03]">
                                {table.head.map((head) => (
                                    <th key={head} scope="col" className={`${skin.micro} px-4 py-2.5`}>{head}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {table.rows.map((row, i) => (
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
    );
}

export default function HelpView() {
    const skin = useSkin();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState<Record<string, boolean>>({ 'getting-started:sign-up': true });
    const [current, setCurrent] = useState(HELP_SECTIONS[0].id);
    // A clicked topic stays highlighted while the page scrolls to it. The last
    // sections can't reach the top, so the observer would pick an earlier one.
    const jumpedAt = useRef(0);

    const q = query.trim().toLowerCase();

    const sections = useMemo(() => HELP_SECTIONS
        .map((s) => ({ ...s, entries: q ? s.entries.filter((e) => haystack(e).includes(q)) : s.entries }))
        .filter((s) => s.entries.length > 0), [q]);

    const matches = sections.reduce((n, s) => n + s.entries.length, 0);

    const toggle = (id: string) => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));

    const setAll = (section: HelpSection, value: boolean) => setOpen((prev) => ({
        ...prev,
        ...Object.fromEntries(section.entries.map((e) => [entryKey(section.id, e.id), value])),
    }));

    const jumpTo = (id: string) => {
        jumpedAt.current = Date.now();
        setCurrent(id);
        document.getElementById(`help-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Keeps the topic menu in step with whichever section is being read.
    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver((records) => {
            if (Date.now() - jumpedAt.current < 1000) return;
            const hit = records.find((r) => r.isIntersecting);
            if (hit) setCurrent(hit.target.id.replace('help-', ''));
        }, { rootMargin: '-100px 0px -65% 0px' });
        sections.forEach((s) => {
            const el = document.getElementById(`help-${s.id}`);
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [sections]);

    // The frame fills the viewport while Help is open, so the window itself
    // never scrolls (and never shows a page scrollbar).
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, []);

    const panel = `${skin.surface} ${skin.radius} ${skin.shadow} border ${skin.edge}`;

    return (
        /* Fixed frame: search + topic menu stay pinned while only the
           topic list scrolls. Height = viewport minus header and main padding. */
        <div className="flex h-[calc(100dvh-6rem)] flex-col gap-6 overflow-hidden md:h-[calc(100dvh-7rem)]">
            {/* Search is the main thing on the page. */}
            <div className="shrink-0 text-center">
                <div className="relative mx-auto max-w-2xl text-left">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search the guide"
                        aria-label="Search help topics"
                        className={`w-full rounded-xl py-3.5 pl-12 pr-12 shadow-sm ${skin.field} ${FOCUS}`}
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Clear search"
                            className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink/40 transition-colors hover:text-ink ${FOCUS}`}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                <p role="status" className="mt-3 text-xs font-bold text-ink/50 empty:mt-0">
                    {q && `${matches} ${matches === 1 ? 'topic' : 'topics'} found`}
                </p>
            </div>

            {sections.length === 0 ? (
                <div className={`${panel} min-h-0 flex-1 overflow-y-auto scrollbar-hide px-6 py-12 text-center`}>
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
            ) : (
                <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-1">
                    {/* Topic menu: a fixed column on desktop, a swipeable row on phones. */}
                    <nav aria-label="Help topics" className="min-w-0 lg:overflow-y-auto scrollbar-hide">
                        <ul className={`flex gap-2 overflow-x-auto scrollbar-hide lg:flex-col lg:gap-1 lg:p-2 ${skin.radius} lg:border lg:bg-surface ${skin.edge}`}>
                            {sections.map((s) => {
                                const active = current === s.id;
                                return (
                                    <li key={s.id} className="shrink-0 lg:shrink">
                                        <button
                                            type="button"
                                            onClick={() => jumpTo(s.id)}
                                            aria-current={active ? 'true' : undefined}
                                            className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg border px-3 py-2 text-left text-xs font-bold transition-colors lg:border-transparent ${FOCUS} ${active ? 'border-brand bg-brand/10 text-ink' : 'border-border text-ink/60 hover:bg-ink/[0.03] hover:text-ink'}`}
                                        >
                                            <s.Icon className={`h-4 w-4 shrink-0 ${active ? 'text-orange-700' : ''}`} aria-hidden="true" />
                                            <span className="flex-1">{s.label}</span>
                                            <span className="hidden text-[10px] text-ink/40 lg:inline" aria-hidden="true">{s.entries.length}</span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="min-h-0 min-w-0 space-y-8 overflow-y-auto scrollbar-hide">
                        {sections.map((section) => {
                            const allOpen = section.entries.every((e) => open[entryKey(section.id, e.id)]);
                            return (
                                <section key={section.id} id={`help-${section.id}`}>
                                    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                                        <div className="min-w-0">
                                            <h2 className="text-lg font-black tracking-tight text-ink">{section.label}</h2>
                                            <p className="text-sm font-medium text-ink/60">{section.intro}</p>
                                        </div>
                                        {!q && section.entries.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => setAll(section, !allOpen)}
                                                className={`rounded-md text-xs font-bold text-orange-700 hover:underline ${FOCUS}`}
                                            >
                                                {allOpen ? 'Collapse all' : 'Expand all'}
                                            </button>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        {section.entries.map((entry) => {
                                            const id = entryKey(section.id, entry.id);
                                            // Matches found by the search open themselves; otherwise
                                            // the reader expands what they need.
                                            const isOpen = q ? true : !!open[id];
                                            return (
                                                <div
                                                    key={id}
                                                    className={`${panel} overflow-hidden transition-colors ${isOpen ? '!border-brand/40' : ''}`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => toggle(id)}
                                                        aria-expanded={isOpen}
                                                        aria-controls={`${id}-panel`}
                                                        className={`flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-ink/[0.03] sm:px-5 ${FOCUS}`}
                                                    >
                                                        <span className="text-sm font-bold text-ink">
                                                            <Highlight text={entry.title} query={query} />
                                                        </span>
                                                        <ChevronDown
                                                            className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-orange-700' : 'text-ink/40'}`}
                                                            aria-hidden="true"
                                                        />
                                                    </button>

                                                    {isOpen && (
                                                        <div id={`${id}-panel`} className="border-t border-border px-4 py-4 sm:px-5">
                                                            <EntryBody entry={entry} query={query} />
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

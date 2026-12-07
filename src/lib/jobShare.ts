import type { RecruitmentRequest } from '@/types';

/**
 * Job sharing, LinkedIn / Naukri style.
 *
 * A shared post gets a readable link that already says what the job is:
 *
 *   https://<site>/share/job/{postId}/site-engineer-at-l-and-t-chennai-3-5-years?ref={uid}
 *
 * `/share/job/**` is served by the `jobSharePreview` Cloud Function (see
 * firebase.json), which answers link-preview crawlers (LinkedIn, WhatsApp,
 * Facebook, X, Slack, Telegram...) with Open Graph tags for the post, so the
 * pasted link unfurls into a card with the title, company and details under the
 * "Indian Infra Jobs" site name. People are forwarded on to `/job/{postId}`,
 * with `?ref=` kept so the referral still counts. In local dev, where there is
 * no function, the SPA route of the same path does the forwarding.
 */

export const SITE_NAME = 'Indian Infra Jobs';

/** Logo mark in front of the site name in share messages (plain text cannot carry an image). */
export const SITE_MARK = '🏗️';

/** Public address of the live site, used when sharing from a dev machine. */
const PUBLIC_SITE_URL = 'https://jobs-indianinfra.web.app';

/**
 * Origin share links are built on. A link to localhost is useless to whoever
 * receives it, and WhatsApp/LinkedIn do not make it clickable (no real domain),
 * so local dev shares the public site instead. VITE_PUBLIC_SITE_URL overrides
 * this everywhere (e.g. for a custom domain).
 */
export function shareOrigin(): string {
    const configured = String(import.meta.env?.VITE_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');
    if (configured) return configured;
    const { hostname, origin } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
        || hostname.endsWith('.localhost') || hostname.endsWith('.test');
    return isLocal ? PUBLIC_SITE_URL : origin;
}

/** The parts of a post a share message and link are built from. */
export type ShareablePost = Pick<
    RecruitmentRequest,
    | 'id'
    | 'jobTitle'
    | 'companyName'
    | 'location'
    | 'yearsExperience'
    | 'modeOfWork'
    | 'candidateType'
    | 'department'
    | 'positionLevel'
    | 'qualification'
    | 'skills'
>;

const clean = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** "site-engineer-at-l-and-t-chennai-3-5-years": lowercase ASCII, hyphen separated, capped. */
export function slugify(text: string, max = 90): string {
    const slug = text
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/\+/g, ' plus ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    if (slug.length <= max) return slug;
    return slug.slice(0, max).replace(/-[^-]*$/, '') || slug.slice(0, max);
}

/** "3-5 Years" / "2 Years" / "" — the experience field is free text on older posts. */
export function experienceLabel(raw?: string): string {
    const v = clean(raw);
    if (!v) return '';
    return /year|yr/i.test(v) ? v : `${v} Years`;
}

/** Naukri-style slug: title, company, location and experience. */
export function jobShareSlug(post: ShareablePost): string {
    const company = clean(post.companyName);
    const parts = [
        clean(post.jobTitle),
        company ? `at ${company}` : '',
        clean(post.location),
        experienceLabel(post.yearsExperience),
    ].filter(Boolean);
    return slugify(parts.join(' ')) || 'job';
}

/** The public share link for a post, carrying the sharer's referral code when there is one. */
export function buildJobShareLink(post: ShareablePost, referralCode?: string | null, origin = shareOrigin()): string {
    const base = `${origin}/share/job/${encodeURIComponent(post.id || '')}/${jobShareSlug(post)}`;
    return referralCode ? `${base}?ref=${encodeURIComponent(referralCode)}` : base;
}

/** "Site Engineer at L&T" (or just the title when the post has no company). */
export function jobHeadline(post: ShareablePost): string {
    const title = clean(post.jobTitle) || 'Job opening';
    const company = clean(post.companyName);
    return company ? `${title} at ${company}` : title;
}

/** Short facts line: "Chennai · 3-5 Years · Office · Permanent". */
export function jobFactsLine(post: ShareablePost): string {
    return [
        clean(post.location),
        experienceLabel(post.yearsExperience),
        clean(post.modeOfWork),
        clean(post.candidateType),
    ].filter(Boolean).join(' · ');
}

export interface JobShareContent {
    url: string;
    headline: string;
    facts: string;
    /** Subject line for email. */
    subject: string;
    /**
     * The short share message, in this order:
     *   🏗️ Indian Infra Jobs
     *   <link>
     *
     *   Job Title: Site Engineer
     *   Company: L&T
     *   Location: Chennai
     *   Experience: 3-5 Years
     */
    message: string;
    /** The same message with WhatsApp's *bold* markup on the site name and labels. */
    whatsappMessage: string;
    /** The message without the link, for platforms that take the link separately. */
    textWithoutLink: string;
}

/** Everything a share sheet needs for one post. */
export function buildJobShareContent(post: ShareablePost, referralCode?: string | null): JobShareContent {
    const url = buildJobShareLink(post, referralCode);
    const headline = jobHeadline(post);
    const fields: [string, string][] = [
        ['Job Title', clean(post.jobTitle) || 'Job opening'],
        ['Company', clean(post.companyName)],
        ['Location', clean(post.location)],
        ['Experience', experienceLabel(post.yearsExperience)],
    ];
    const filled = fields.filter(([, value]) => value);

    const build = (bold: boolean, withLink = true) => {
        const b = (t: string) => (bold ? `*${t}*` : t);
        return [
            `${SITE_MARK} ${b(SITE_NAME)}`,
            ...(withLink ? [url] : []),
            '',
            ...filled.map(([label, value]) => `${b(`${label}:`)} ${value}`),
        ].join('\n');
    };

    return {
        url,
        headline,
        facts: jobFactsLine(post),
        subject: `${headline} | ${SITE_NAME}`,
        message: build(false),
        whatsappMessage: build(true),
        textWithoutLink: build(false, false),
    };
}

export type SharePlatform = 'linkedin' | 'whatsapp' | 'x' | 'facebook' | 'telegram' | 'email';

/** Phones and tablets, where WhatsApp Web does not run and the app is the way in. */
export function isMobileDevice(): boolean {
    if (typeof navigator === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(navigator.userAgent);
}

/**
 * Window name the WhatsApp Web share opens in. Opening with the same name again
 * reuses that tab instead of piling up new ones (browsers only allow this for
 * a tab this site opened itself).
 */
export const WHATSAPP_WINDOW = 'iij-whatsapp-web';

/** The "compose a share" URL each platform opens. */
export function platformShareUrl(platform: SharePlatform, content: JobShareContent): string {
    const u = encodeURIComponent(content.url);
    switch (platform) {
        case 'linkedin':
            // Opens the LinkedIn composer with the message prefilled; the link
            // inside unfurls into the preview card. (share-offsite only takes a URL.)
            return `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(content.message)}`;
        case 'whatsapp': {
            const text = encodeURIComponent(content.whatsappMessage);
            // Desktop goes straight to WhatsApp Web (no "open the app?" landing
            // page); phones have no WhatsApp Web, so they use the app.
            return isMobileDevice()
                ? `https://api.whatsapp.com/send?text=${text}`
                : `https://web.whatsapp.com/send?text=${text}`;
        }
        case 'x':
            return `https://x.com/intent/post?text=${encodeURIComponent(content.textWithoutLink)}&url=${u}`;
        case 'facebook':
            return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
        case 'telegram':
            // Telegram shows the URL above the text, so the text leaves it out.
            return `https://t.me/share/url?url=${u}&text=${encodeURIComponent(content.textWithoutLink)}`;
        case 'email':
            return `mailto:?subject=${encodeURIComponent(content.subject)}&body=${encodeURIComponent(content.message)}`;
    }
}

import { X, Copy, Check, Share2, Mail } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import popup from '@/components/ui/Popup';
import { useSkin, FOCUS } from '@/styles/skin';
import {
    SITE_NAME,
    WHATSAPP_WINDOW,
    buildJobShareContent,
    isMobileDevice,
    experienceLabel,
    platformShareUrl,
    type SharePlatform,
    type ShareablePost,
} from '@/lib/jobShare';

interface ShareJobModalProps {
    job: ShareablePost;
    onClose: () => void;
}

/* Brand marks, drawn inline (lucide no longer ships brand icons). */
const LinkedInIcon = () => (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
);
const WhatsAppIcon = () => (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88Zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.17-1.24-6.16-3.48-8.41Z" />
    </svg>
);
const XIcon = () => (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
        <path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.63 7.58H.48l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3l13.31 17.41Z" />
    </svg>
);
const FacebookIcon = () => (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07Z" />
    </svg>
);
const TelegramIcon = () => (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M11.94 0A12 12 0 1 0 24 12 12 12 0 0 0 11.94 0Zm5.88 8.22-1.97 9.28c-.14.66-.54.82-1.09.51l-3-2.21-1.45 1.39c-.16.16-.3.3-.61.3l.21-3.05 5.56-5.02c.24-.21-.05-.33-.38-.12l-6.87 4.33-2.96-.92c-.64-.2-.66-.64.14-.96l11.57-4.46c.54-.2 1.01.13.85.93Z" />
    </svg>
);

const PLATFORMS: { id: SharePlatform; label: string; icon: ReactNode; tile: string }[] = [
    { id: 'linkedin', label: 'LinkedIn', icon: <LinkedInIcon />, tile: 'bg-[#0A66C2] text-white' },
    { id: 'whatsapp', label: 'WhatsApp', icon: <WhatsAppIcon />, tile: 'bg-[#25D366] text-white' },
    { id: 'x', label: 'X', icon: <XIcon />, tile: 'bg-black text-white' },
    { id: 'facebook', label: 'Facebook', icon: <FacebookIcon />, tile: 'bg-[#1877F2] text-white' },
    { id: 'telegram', label: 'Telegram', icon: <TelegramIcon />, tile: 'bg-[#229ED9] text-white' },
    { id: 'email', label: 'Email', icon: <Mail className="h-5 w-5" aria-hidden="true" />, tile: 'bg-ink/80 text-white' },
];

export default function ShareJobModal({ job, onClose }: ShareJobModalProps) {
    const [copied, setCopied] = useState(false);
    const [sharing, setSharing] = useState(false);
    const skin = useSkin();
    // Plain job link: no referral code while referrals are switched off.
    const content = useMemo(() => buildJobShareContent(job), [job]);

    const exp = experienceLabel(job.yearsExperience);
    const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(content.url);
            setCopied(true);
            popup.success('Link copied to clipboard!');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            popup.error('Failed to copy');
        }
    };

    const openPlatform = (platform: SharePlatform) => {
        const url = platformShareUrl(platform, content);
        if (platform === 'email') {
            window.location.href = url;
        } else if (platform === 'whatsapp' && !isMobileDevice()) {
            // WhatsApp Web in a named tab: the first share opens it, later
            // shares reuse that same tab instead of opening another one.
            // (No 'noopener' here: it would stop the browser finding the tab again.)
            const w = window.open(url, WHATSAPP_WINDOW);
            w?.focus();
        } else {
            window.open(url, '_blank', 'noopener,noreferrer,width=640,height=720');
        }
    };

    const handleNativeShare = async () => {
        if (sharing) return;
        setSharing(true);
        try {
            await navigator.share({
                title: `${content.headline} | ${SITE_NAME}`,
                text: content.textWithoutLink,
                url: content.url,
            });
        } catch (err) {
            // The user closing the native sheet is not an error worth reporting.
            if ((err as { name?: string } | null)?.name !== 'AbortError') popup.error('Failed to share');
        } finally {
            setSharing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="share-job-title"
                className={`flex max-h-[92dvh] w-full max-w-lg flex-col border ${skin.edge} ${skin.surface} ${skin.radius} ${skin.shadow}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className={`flex items-center justify-between border-b ${skin.edge} px-5 py-4`}>
                    <h3 id="share-job-title" className={skin.heading}>Share this job</h3>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className={`p-2 text-ink/60 hover:bg-ink/5 hover:text-ink ${skin.radius} cursor-pointer transition-colors ${FOCUS}`}
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="space-y-5 overflow-y-auto px-5 py-5">
                    {/* Link preview: what the link unfurls into on LinkedIn / WhatsApp. */}
                    <div className={`overflow-hidden rounded-lg border ${skin.edge}`}>
                        <div className="flex items-center gap-3 bg-brand/10 px-4 py-3">
                            <img src="/images/jobslogo.png" alt="" className="h-10 w-10 shrink-0 rounded-md bg-white object-contain p-0.5" />
                            <div className="min-w-0">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-brand">{SITE_NAME}</p>
                                <p className="truncate text-sm font-semibold text-ink" title={content.headline}>{content.headline}</p>
                            </div>
                        </div>
                        {/* Same labelled fields as the shared message. */}
                        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 px-4 py-3 text-xs">
                            {([
                                ['Job Title', job.jobTitle],
                                ['Company', job.companyName],
                                ['Location', job.location],
                                ['Experience', exp],
                            ] as const).filter(([, value]) => value).map(([label, value]) => (
                                <div key={label} className="contents">
                                    <dt className="font-semibold text-ink/60">{label}:</dt>
                                    <dd className="min-w-0 truncate text-ink" title={value}>{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    {/* Link */}
                    <div>
                        <p className={`mb-2 ${skin.micro}`}>Copy link</p>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                value={content.url}
                                readOnly
                                onFocus={(e) => e.currentTarget.select()}
                                aria-label="Share link"
                                className={`min-w-0 flex-1 rounded-lg px-3 py-2.5 text-xs ${skin.field}`}
                            />
                            <button
                                onClick={copyLink}
                                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg ${skin.cta} ${FOCUS}`}
                            >
                                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                <span>{copied ? 'Copied!' : 'Copy'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Platforms */}
                    <div>
                        <p className={`mb-2.5 ${skin.micro}`}>Share on</p>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                            {PLATFORMS.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => openPlatform(p.id)}
                                    className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-lg p-2 transition-colors hover:bg-ink/5 ${FOCUS}`}
                                    aria-label={`Share on ${p.label}`}
                                >
                                    <span className={`flex h-11 w-11 items-center justify-center rounded-full transition-transform group-hover:scale-105 ${p.tile}`}>
                                        {p.icon}
                                    </span>
                                    <span className="text-[11px] font-medium text-ink/70">{p.label}</span>
                                </button>
                            ))}
                        </div>

                        {canNativeShare && (
                            <button
                                type="button"
                                onClick={handleNativeShare}
                                disabled={sharing}
                                className={`mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg ${skin.secondary} ${FOCUS} disabled:opacity-50`}
                            >
                                <Share2 className="h-4 w-4" aria-hidden="true" />
                                {sharing ? 'Sharing…' : 'More options'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

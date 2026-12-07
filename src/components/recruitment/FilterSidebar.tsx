import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Filter, Search, X } from 'lucide-react';
import { useSkin, FOCUS } from '@/styles/skin';

/** Options each section shows inline; the rest live behind "View all". */
const VISIBLE_OPTIONS = 4;

export interface FilterOption {
    label: string;
    value: string;
    /** Shown right-aligned when present (candidate facet counts). */
    count?: number;
}

export interface FilterSection {
    title: string;
    key: string;
    options: FilterOption[];
    /** Allows an "Add ..." row in the "View all" search for values outside the list (jobs cities). */
    allowCustom?: boolean;
    /** Shows at most N options; selected ones are always kept visible. */
    maxOptions?: number;
}

/**
 * Cities that open posts are actually in, busiest first: the first part of each
 * post's location ("Chennai, Tamil Nadu" -> "Chennai"), spelled the way most posts spell it.
 */
export function locationsFromPosts(posts: { location?: string }[]): string[] {
    const counts = new Map<string, { label: string; n: number }>();
    for (const post of posts) {
        const city = String(post.location || '').split(/[,/(|]/)[0].trim();
        if (!city) continue;
        const key = city.toLowerCase();
        const cur = counts.get(key);
        if (cur) cur.n += 1;
        else counts.set(key, { label: city, n: 1 });
    }
    return [...counts.values()]
        .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
        .map(c => c.label);
}

interface FilterSidebarProps {
    /** Sections to render; defaults to the job-post filters when omitted. */
    sections?: FilterSection[];
    selectedFilters: Record<string, string[]>;
    onToggleFilter: (section: string, option: string) => void;
    onClearFilters?: () => void;
    /** Cities for the job-post Location section, taken from the posts on screen (see locationsFromPosts). */
    locations?: string[];
    /**
     * Shown full-height in place of the sections when there is nothing to
     * filter yet (an empty candidate list builds no sections).
     */
    emptyMessage?: string;
}

function FilterCheck({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) {
    const skin = useSkin();
    return (
        <label className="flex w-full items-center group cursor-pointer">
            <div className="relative flex items-center">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={onChange}
                    className={`peer h-4 w-4 md:h-5 md:w-5 cursor-pointer appearance-none rounded border-2 ${skin.edge} transition-all checked:border-brand checked:bg-brand group-hover:border-brand/30 ${FOCUS}`}
                />
                <svg
                    className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 md:h-3.5 md:w-3.5 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="20 6 9 17 4 12" />
                </svg>
            </div>
            <span
                className="ml-3 min-w-0 flex-1 truncate text-[11px] md:text-sm font-medium text-ink/60 group-hover:text-ink transition-colors"
                title={label}
            >
                {label}
            </span>
            {count !== undefined && (
                <span className="shrink-0 pl-2 text-[11px] tabular-nums text-ink/40" aria-hidden="true">{count}</span>
            )}
        </label>
    );
}

export default function FilterSidebar({ sections: customSections, locations = [], selectedFilters, onToggleFilter, onClearFilters, emptyMessage }: FilterSidebarProps) {
    const skin = useSkin();
    // "View all" modal: which section is open, and the search typed inside it.
    const [modalKey, setModalKey] = useState<string | null>(null);
    const [modalQuery, setModalQuery] = useState('');

    const openModal = (key: string) => {
        setModalKey(key);
        setModalQuery('');
    };
    const closeModal = () => setModalKey(null);

    useEffect(() => {
        if (!modalKey) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeModal();
        };
        window.addEventListener('keydown', onKeyDown);
        // Keep the page behind the modal still.
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [modalKey]);

    const baseSections: FilterSection[] = [
        {
            title: "Job Type",
            key: "jobType",
            options: [
                { label: "Full Time", value: "Permanent" },
                { label: "Part Time", value: "Part Time" },
                { label: "Contract", value: "Contract" },
                { label: "Internship", value: "Internship" }
            ]
        },
        {
            title: "Experience Level",
            key: "experience",
            options: [
                { label: "Entry", value: "Entry" },
                { label: "Junior", value: "Junior" },
                { label: "Mid", value: "Mid" },
                { label: "Senior", value: "Senior" },
                { label: "Manager", value: "Manager" }
            ]
        },
        {
            title: "Salary Range",
            key: "salary",
            options: [
                { label: "0-5 LPA", value: "0-5 LPA" },
                { label: "5-10 LPA", value: "5-10 LPA" },
                { label: "10-20 LPA", value: "10-20 LPA" },
                { label: "20+ LPA", value: "20+ LPA" }
            ]
        },
        {
            title: "Deadline",
            key: "closing",
            options: [
                { label: "Closing soon (within 7 days)", value: "soon" }
            ]
        }
    ];

    // Only cities that posts are in, plus any already picked so a choice never
    // vanishes from the list while it is still filtering.
    const selectedCities = selectedFilters.location || [];
    const locationOptions: FilterOption[] = [
        ...locations,
        ...selectedCities.filter(city => !locations.some(known => known.toLowerCase() === city.toLowerCase()))
    ].map(city => ({ label: city, value: city }));

    const defaultSections: FilterSection[] = [
        ...baseSections,
        ...(locationOptions.length > 0 ? [{ title: "Location", key: "location", options: locationOptions }] : [])
    ];

    const filterSections = customSections ?? defaultSections;

    const hasActiveFilters = Object.values(selectedFilters).some(arr => arr.length > 0);

    // An empty list builds no sections, so the panel would collapse to a blank
    // box — take the full height instead and say why there is nothing to pick.
    const showEmpty = filterSections.length === 0 && !!emptyMessage;

    const clearButton = hasActiveFilters && onClearFilters ? (
        <div className="flex justify-end mb-3">
            <button
                onClick={onClearFilters}
                className={`px-3 py-1.5 text-xs font-bold border border-destructive bg-surface text-destructive rounded-lg cursor-pointer transition-colors duration-200 hover:bg-destructive/10 ${FOCUS}`}
                title="Clear all filters"
            >
                Clear
            </button>
        </div>
    ) : null;

    const isChecked = (sectionKey: string, option: FilterOption) =>
        selectedFilters[sectionKey]?.includes(option.value) || false;

    /** Options shown in the main list: the first cap in their usual order, so a
     *  picked option never jumps to the top. A selected option beyond the cap is
     *  appended instead of reordered, keeping every choice visible in place. */
    const visibleMainOptions = (section: FilterSection) => {
        const cap = section.maxOptions ?? VISIBLE_OPTIONS;
        const shown = section.options.slice(0, cap);
        const shownValues = new Set(shown.map(option => option.value));
        const selectedBeyond = section.options.filter(
            option => isChecked(section.key, option) && !shownValues.has(option.value)
        );
        return selectedBeyond.length > 0 ? [...shown, ...selectedBeyond] : shown;
    };

    const modalSection = modalKey ? filterSections.find(section => section.key === modalKey) ?? null : null;
    /** Every option of the section in its usual order, narrowed by the modal's own search (rows never reorder while ticking). */
    const modalOptions: FilterOption[] = (() => {
        if (!modalSection) return [];
        const query = modalQuery.trim().toLowerCase();
        if (!query) return modalSection.options;
        const matches = modalSection.options.filter(option => option.label.toLowerCase().includes(query));
        // A town that is not on the list can still be picked as typed.
        if (matches.length === 0 && modalSection.allowCustom) {
            const typed = modalQuery.trim();
            return [{ label: `Add "${typed}"`, value: typed }];
        }
        return matches;
    })();

    return (
        <div className={showEmpty ? 'h-full' : undefined}>
            <div className={`border ${skin.edge} ${skin.surface} rounded-lg p-4 md:p-5${showEmpty ? ' flex h-full min-h-[16rem] flex-col' : ''}`}>
                {showEmpty ? (
                    <>
                        {clearButton}
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-2 py-8 text-center">
                            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${skin.iconTile}`} aria-hidden="true">
                                <Filter className="h-5 w-5 text-brand" />
                            </span>
                            <p className="text-sm font-semibold text-ink">{emptyMessage}</p>
                            {!hasActiveFilters && (
                                <p className="max-w-[14rem] text-xs leading-relaxed text-ink/50">
                                    Filters appear here as soon as there is a list to narrow down.
                                </p>
                            )}
                        </div>
                    </>
                ) : (
                    <>
                        {clearButton}

                        {filterSections.map((section, idx) => {
                    const mainOptions = visibleMainOptions(section);
                    const cap = section.maxOptions ?? VISIBLE_OPTIONS;
                    const showViewAll = section.options.length > cap;
                    return (
                        <div key={section.key} className={`${idx !== filterSections.length - 1 ? 'mb-5' : ''}`}>
                            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink">{section.title}</h4>
                            {/* About four rows tall; more picks scroll here instead of stretching the panel. */}
                            <div className="-m-1 max-h-32 space-y-2.5 overflow-y-auto p-1 thin-scrollbar">
                                {mainOptions.map((option) => (
                                    <FilterCheck
                                        key={`${section.key}-${option.value}`}
                                        label={option.label}
                                        count={option.count}
                                        checked={isChecked(section.key, option)}
                                        onChange={() => onToggleFilter(section.key, option.value)}
                                    />
                                ))}
                            </div>
                            {showViewAll && (
                                <button
                                    type="button"
                                    onClick={() => openModal(section.key)}
                                    className={`mt-2 cursor-pointer text-xs font-semibold text-brand transition-colors duration-200 hover:underline ${FOCUS}`}
                                >
                                    View all ({section.options.length})
                                </button>
                            )}

                        </div>
                    );
                })}
                    </>
                )}
            </div>

            {/* "View all": every option of one section, with its own search for long lists.
                Portaled to <body> so the sticky sidebar's stacking context can't
                trap the overlay under the results table. */}
            {modalSection && createPortal(
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`All ${modalSection.title} options`}
                >
                    <div className="absolute inset-0 bg-black/40" onClick={closeModal} aria-hidden="true" />
                    <div className={`relative flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-xl border shadow-xl ${skin.edge} ${skin.surface}`}>
                        <div className={`flex shrink-0 items-center justify-between border-b px-4 py-3 ${skin.edge}`}>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">{modalSection.title}</h4>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close"
                                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${skin.subtle} ${skin.subtleHover} ${FOCUS}`}
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        {/* The sidebar carries no search of its own any more, so the
                            modal does whenever the list is longer than the panel shows. */}
                        {modalSection.options.length > (modalSection.maxOptions ?? VISIBLE_OPTIONS) && (
                            <div className="shrink-0 px-4 pt-3">
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink/40" />
                                    <input
                                        type="text"
                                        value={modalQuery}
                                        onChange={(event) => setModalQuery(event.target.value)}
                                        placeholder={`Search ${modalSection.title.toLowerCase()}`}
                                        aria-label={`Search ${modalSection.title.toLowerCase()}`}
                                        className={`w-full rounded-lg border bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink/40 focus:outline-none md:text-sm ${skin.edge} ${FOCUS}`}
                                    />
                                </div>
                            </div>
                        )}
                        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 thin-scrollbar">
                            {modalOptions.length === 0 ? (
                                <p className="text-sm text-ink/50">No options match.</p>
                            ) : (
                                modalOptions.map((option) => (
                                    <FilterCheck
                                        key={`${modalSection.key}-${option.value}`}
                                        label={option.label}
                                        count={option.count}
                                        checked={isChecked(modalSection.key, option)}
                                        onChange={() => onToggleFilter(modalSection.key, option.value)}
                                    />
                                ))
                            )}
                        </div>
                        <div className={`shrink-0 border-t p-3 ${skin.edge}`}>
                            <button
                                type="button"
                                onClick={closeModal}
                                className={`w-full cursor-pointer rounded-lg py-2 text-sm font-semibold ${skin.cta} ${FOCUS}`}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

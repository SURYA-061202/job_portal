import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HelpView from '@/components/user/HelpView';

const renderHelp = () => render(
    <MemoryRouter>
        <HelpView />
    </MemoryRouter>
);

describe('Help tab', () => {
    it('shows the guide masthead, quick links and every manual section', () => {
        renderHelp();
        expect(screen.getByRole('heading', { name: /help & user guide/i })).toBeInTheDocument();
        expect(screen.getByLabelText('Search help topics')).toBeInTheDocument();

        for (const label of ['Getting started', 'Find jobs', 'Applied jobs & interviews', 'Your profile', 'Profile insights', 'CV creation', 'Troubleshooting']) {
            expect(screen.getByRole('heading', { name: label, level: 2 })).toBeInTheDocument();
        }

        const quickLink = screen.getByRole('link', { name: /Find Jobs/ });
        expect(quickLink).toHaveAttribute('href', '/home?tab=jobs');
        expect(screen.getByRole('link', { name: /CV Creation/ })).toHaveAttribute('href', '/personalized-cv');
    });

    it('opens the first topic by default and expands a topic on click', () => {
        renderHelp();
        const signUp = screen.getByRole('button', { name: /Sign up \(job seekers\)/ });
        expect(signUp).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(/taken to your Profile/)).toBeInTheDocument();

        const alerts = screen.getByRole('button', { name: 'Job alerts' });
        expect(alerts).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(alerts);
        expect(alerts).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(/enter Role or keywords, City and Skills/i)).toBeInTheDocument();
    });

    it('filters topics as you type and auto-opens the matches', () => {
        renderHelp();
        const search = screen.getByLabelText('Search help topics');
        fireEvent.change(search, { target: { value: 'job alerts' } });

        const alerts = screen.getByRole('button', { name: 'Job alerts' });
        expect(alerts).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(/enter Role or keywords, City and Skills/i)).toBeInTheDocument();
        // Not a match for that phrase.
        expect(screen.queryByRole('button', { name: /Sign up \(job seekers\)/ })).toBeNull();
        expect(screen.queryByRole('heading', { name: 'Getting started', level: 2 })).toBeNull();
        expect(screen.getByRole('heading', { name: 'Find jobs', level: 2 })).toBeInTheDocument();
    });

    it('marks the matching text so the hit is visible at a glance', () => {
        renderHelp();
        // Nothing is marked while the box is empty.
        expect(document.querySelectorAll('mark')).toHaveLength(0);

        fireEvent.change(screen.getByLabelText('Search help topics'), { target: { value: 'job alerts' } });
        const marks = Array.from(document.querySelectorAll('mark'));
        expect(marks.length).toBeGreaterThan(0);
        expect(marks.some((m) => m.textContent?.toLowerCase() === 'job alerts')).toBe(true);
    });

    it('offers a clear path back when nothing matches', () => {
        renderHelp();
        fireEvent.change(screen.getByLabelText('Search help topics'), { target: { value: 'zzzz-no-such-topic' } });
        expect(screen.getByRole('heading', { name: /no topics match/i })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /show all topics/i }));
        expect(screen.getByRole('heading', { name: 'Getting started', level: 2 })).toBeInTheDocument();
    });
});

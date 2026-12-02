import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import StarRating from '@/components/ui/StarRating';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { initials } from '@/lib/format';

describe('StarRating', () => {
  it('renders a read-only rating with an accessible label', () => {
    render(<StarRating value={3.5} label="Company" />);
    expect(screen.getByRole('img', { name: 'Company: 3.5 out of 5' })).toBeInTheDocument();
  });
  it('renders five selectable stars and reports the pick', () => {
    const onChange = vi.fn();
    render(<StarRating value={2} onChange={onChange} label="Rate" />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });
  it('marks the current rating as checked', () => {
    render(<StarRating value={3} onChange={() => {}} label="Rate" />);
    expect(screen.getByRole('radio', { name: '3 stars' })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('ErrorBoundary', () => {
  const Boom = () => { throw new Error('kaboom'); };
  it('renders children when nothing throws', () => {
    render(<ErrorBoundary><p>fine</p></ErrorBoundary>);
    expect(screen.getByText('fine')).toBeInTheDocument();
  });
  it('shows a fallback instead of a blank screen when a child throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary><Boom /></ErrorBoundary>);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText(/kaboom/)).toBeInTheDocument();
    spy.mockRestore();
  });
  it('uses a custom fallback when provided', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary fallback={<p>custom</p>}><Boom /></ErrorBoundary>);
    expect(screen.getByText('custom')).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('avatar initials', () => {
  it('renders initials inside a component', () => {
    render(<span data-testid="av">{initials('Emma Smith')}</span>);
    expect(screen.getByTestId('av')).toHaveTextContent('ES');
  });
});

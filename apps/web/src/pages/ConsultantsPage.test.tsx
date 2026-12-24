import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ConsultantsPage from './ConsultantsPage';
import { useConsultants } from '../hooks/useConsultants';
import { useSpecialties } from '../hooks/useSpecialties';

vi.mock('../hooks/useSpecialties', () => ({
  useSpecialties: vi.fn(),
}));

vi.mock('../hooks/useConsultants', () => ({
  useConsultants: vi.fn(),
}));

const retry = vi.fn();
const retryConsultants = vi.fn();

function renderPage(initialUrl = '/consultants') {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <ConsultantsPage />
    </MemoryRouter>,
  );
}

function specialtiesSection() {
  return screen.getByRole('region', { name: 'Specialties' });
}

function consultantsSection() {
  return screen.getByRole('region', { name: 'Consultants' });
}

const specialties = [
  { id: '1', name: 'Alpha', slug: 'alpha', description: 'First area.' },
  { id: '2', name: 'Beta', slug: 'beta', description: null },
  { id: '3', name: 'Gamma', slug: 'gamma', description: 'Third area.' },
];

describe('ConsultantsPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(useConsultants).mockReturnValue({
      status: 'success',
      data: [],
      retry: retryConsultants,
    });
  });

  it('shows a loading state', () => {
    vi.mocked(useSpecialties).mockReturnValue({ status: 'loading', retry });

    renderPage();

    expect(within(specialtiesSection()).getByRole('status')).toHaveTextContent(
      'Loading specialties',
    );
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('lists specialties with optional descriptions', () => {
    vi.mocked(useSpecialties).mockReturnValue({
      status: 'success',
      data: specialties,
      retry,
    });

    renderPage();

    expect(within(specialtiesSection()).getAllByRole('listitem')).toHaveLength(
      3,
    );
    expect(screen.getByRole('heading', { name: 'Alpha' })).toBeInTheDocument();
    expect(screen.getByText('First area.')).toBeInTheDocument();
    expect(screen.getByText('3 specialties')).toBeInTheDocument();
  });

  it('shows an empty state when there are no specialties', () => {
    vi.mocked(useSpecialties).mockReturnValue({
      status: 'success',
      data: [],
      retry,
    });

    renderPage();

    expect(screen.getByText('No specialties yet')).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('shows an error state and retries', () => {
    vi.mocked(useSpecialties).mockReturnValue({
      status: 'error',
      message: 'Failed to fetch specialties: 500',
      retry,
    });

    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'We couldn’t load the specialties',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('filters by name and description, then clears the search', () => {
    vi.mocked(useSpecialties).mockReturnValue({
      status: 'success',
      data: specialties,
      retry,
    });

    renderPage();

    const input = screen.getByRole('searchbox', { name: 'Search specialties' });

    fireEvent.change(input, { target: { value: 'third' } });
    expect(within(specialtiesSection()).getAllByRole('listitem')).toHaveLength(
      1,
    );
    expect(screen.getByText('1 specialty')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(
      screen.getByText('No specialties match your search'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(within(specialtiesSection()).getAllByRole('listitem')).toHaveLength(
      3,
    );
  });

  describe('consultant results', () => {
    const consultant = {
      slug: 'ahmed-mohamed',
      displayName: 'Ahmed Mohamed',
      headline: 'Senior Software Engineer',
      shortBio: 'Builds web applications.',
      specialties: [{ slug: 'alpha', name: 'Alpha' }],
    };

    beforeEach(() => {
      vi.mocked(useSpecialties).mockReturnValue({
        status: 'success',
        data: specialties,
        retry,
      });
    });

    it('shows a loading state', () => {
      vi.mocked(useConsultants).mockReturnValue({
        status: 'loading',
        retry: retryConsultants,
      });

      renderPage();

      expect(
        within(consultantsSection()).getByRole('status'),
      ).toHaveTextContent('Loading consultants');
    });

    it('renders consultant cards with their specialties', () => {
      vi.mocked(useConsultants).mockReturnValue({
        status: 'success',
        data: [consultant],
        retry: retryConsultants,
      });

      renderPage();

      const section = consultantsSection();
      expect(
        within(section).getByRole('heading', { name: 'Ahmed Mohamed' }),
      ).toBeInTheDocument();
      expect(
        within(section).getByText('Senior Software Engineer'),
      ).toBeVisible();
      expect(
        within(section).getByRole('list', { name: 'Specialties' }),
      ).toHaveTextContent('Alpha');
      expect(within(section).getByText('1 consultant')).toBeInTheDocument();
    });

    it('shows an empty state when no consultants are published', () => {
      renderPage();

      expect(
        within(consultantsSection()).getByText('No consultants yet'),
      ).toBeInTheDocument();
    });

    it('passes the URL filter to the request and names it in the empty state', () => {
      renderPage('/consultants?specialty=beta');

      expect(useConsultants).toHaveBeenLastCalledWith('beta');
      expect(
        within(consultantsSection()).getByText('No consultants in Beta yet'),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Show consultants in Beta' }),
      ).toHaveAttribute('aria-pressed', 'true');
    });

    it('ignores a malformed filter in the URL', () => {
      renderPage('/consultants?specialty=Not%20A%20Slug');

      expect(useConsultants).toHaveBeenLastCalledWith(undefined);
      expect(screen.queryByText(/Filtered by/)).not.toBeInTheDocument();
    });

    it('shows a retryable error and keeps the specialty catalog usable', () => {
      vi.mocked(useConsultants).mockReturnValue({
        status: 'error',
        message: 'Failed to fetch consultants: 500',
        retry: retryConsultants,
      });

      renderPage();

      expect(within(consultantsSection()).getByRole('alert')).toHaveTextContent(
        'We couldn’t load the consultants',
      );
      expect(
        within(specialtiesSection()).getAllByRole('listitem'),
      ).toHaveLength(3);
      expect(
        screen.getByRole('button', { name: 'Show consultants in Alpha' }),
      ).toBeEnabled();

      fireEvent.click(
        within(consultantsSection()).getByRole('button', { name: 'Try again' }),
      );

      expect(retryConsultants).toHaveBeenCalledTimes(1);
      expect(retry).not.toHaveBeenCalled();
    });

    it('keeps the consultant list when the specialty catalog fails', () => {
      vi.mocked(useSpecialties).mockReturnValue({
        status: 'error',
        message: 'Failed to fetch specialties: 500',
        retry,
      });
      vi.mocked(useConsultants).mockReturnValue({
        status: 'success',
        data: [consultant],
        retry: retryConsultants,
      });

      renderPage('/consultants?specialty=alpha');

      expect(
        within(consultantsSection()).getByRole('heading', {
          name: 'Ahmed Mohamed',
        }),
      ).toBeInTheDocument();
      // Without the catalog the raw slug still labels the active filter.
      expect(screen.getByText(/Filtered by/)).toHaveTextContent(
        'Filtered by alpha',
      );
    });
  });
});

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { useConsultants } from '../hooks/useConsultants';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ConsultantsPage from './ConsultantsPage';
import type { Consultant } from '../services/consultants.types';

const specialties = [
  {
    id: 's1',
    name: 'Cybersecurity',
    slug: 'cybersecurity',
    description: null,
  },
  {
    id: 's2',
    name: 'Web Development',
    slug: 'web-development',
    description: 'Websites and web apps.',
  },
];

const ahmed: Consultant = {
  slug: 'ahmed-mohamed',
  displayName: 'Ahmed Mohamed',
  headline: 'Senior Software Engineer',
  shortBio: 'Builds web applications.',
  specialties: [{ slug: 'web-development', name: 'Web Development' }],
};

const sara: Consultant = {
  slug: 'sara-hassan',
  displayName: 'Sara Hassan',
  headline: 'Security Consultant',
  shortBio: 'Hardens production systems.',
  specialties: [{ slug: 'cybersecurity', name: 'Cybersecurity' }],
};

// Plays the API: the filter is applied server-side from the query string.
const consultantsBySpecialty: Record<string, Consultant[]> = {
  'web-development': [ahmed],
  cybersecurity: [],
};

function jsonResponse(body: unknown): Response {
  return { ok: true, json: async () => body } as Response;
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.search}</output>;
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/consultants"
          element={
            <>
              <ConsultantsPage />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

const consultantsSection = () =>
  screen.getByRole('region', { name: 'Consultants' });
const currentSearch = () => screen.getByTestId('location').textContent;
const consultantRequests = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls
    .map(([input]) => new URL(String(input)))
    .filter((url) => url.pathname === '/api/consultants')
    .map((url) => url.search);

type CommitSnapshot = {
  status: 'loading' | 'success' | 'error';
  names: string[];
};

function ConsultantsRequestProbe({
  specialty,
  onCommit,
}: {
  specialty: string | undefined;
  onCommit: (snapshot: CommitSnapshot) => void;
}) {
  const state = useConsultants(specialty);

  useLayoutEffect(() => {
    onCommit({
      status: state.status,
      names:
        state.status === 'success'
          ? state.data.map((consultant) => consultant.displayName)
          : [],
    });
  }, [state, onCommit]);

  return (
    <div>
      {state.status === 'success'
        ? state.data.map((consultant) => consultant.displayName).join(', ')
        : state.status}
    </div>
  );
}

describe('ConsultantsPage specialty filter flow', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));

      if (url.pathname === '/api/specialties') {
        return jsonResponse({ status: 'ok', data: specialties });
      }

      const specialty = url.searchParams.get('specialty');
      return jsonResponse({
        status: 'ok',
        data: specialty ? consultantsBySpecialty[specialty] : [ahmed, sara],
      });
    });

    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('restores a shared URL, switches, and clears the filter', async () => {
    renderAt('/consultants?specialty=web-development');

    // Shared URL restores the filter on first load.
    expect(
      await within(consultantsSection()).findByText(
        '1 consultant in Web Development',
      ),
    ).toBeInTheDocument();
    expect(consultantRequests(fetchMock)).toEqual([
      '?specialty=web-development',
    ]);
    expect(
      screen.getByRole('button', {
        name: 'Show consultants in Web Development',
      }),
    ).toHaveAttribute('aria-pressed', 'true');

    // Selecting another specialty updates the URL and refetches.
    fireEvent.click(
      screen.getByRole('button', { name: 'Show consultants in Cybersecurity' }),
    );

    expect(currentSearch()).toBe('?specialty=cybersecurity');
    expect(
      await screen.findByText('No consultants in Cybersecurity yet'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Show consultants in Web Development',
      }),
    ).toHaveAttribute('aria-pressed', 'false');

    // Clearing removes the param and lists everyone.
    fireEvent.click(
      screen.getByRole('button', { name: 'Show all consultants' }),
    );

    expect(currentSearch()).toBe('');
    expect(
      await within(consultantsSection()).findByText('2 consultants'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Filtered by/)).not.toBeInTheDocument();

    expect(consultantRequests(fetchMock)).toEqual([
      '?specialty=web-development',
      '?specialty=cybersecurity',
      '',
    ]);
  });

  it('toggles a selected specialty off from its own card', async () => {
    renderAt('/consultants');

    const toggle = await screen.findByRole('button', {
      name: 'Show consultants in Web Development',
    });

    fireEvent.click(toggle);
    expect(currentSearch()).toBe('?specialty=web-development');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(toggle);
    expect(currentSearch()).toBe('');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('clears the filter from the results header', async () => {
    renderAt('/consultants?specialty=web-development');

    fireEvent.click(
      await screen.findByRole('button', { name: 'Clear filter' }),
    );

    expect(currentSearch()).toBe('');
    expect(
      await within(consultantsSection()).findByText('2 consultants'),
    ).toBeInTheDocument();
  });
  it('moves focus to the consultants heading when clearing the filter', async () => {
    renderAt('/consultants?specialty=web-development');

    fireEvent.click(
      await screen.findByRole('button', { name: 'Clear filter' }),
    );

    expect(screen.getByRole('heading', { name: 'Consultants' })).toHaveFocus();
  });

  it('does not commit results from the previous filter on the first render', async () => {
    let resolveCybersecurity!: (response: Response) => void;

    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));

      if (url.searchParams.get('specialty') === 'cybersecurity') {
        return new Promise<Response>((resolve) => {
          resolveCybersecurity = resolve;
        });
      }

      return jsonResponse({ status: 'ok', data: [ahmed] });
    });

    const commits: CommitSnapshot[] = [];
    const onCommit = (snapshot: CommitSnapshot) => {
      commits.push(snapshot);
    };

    const view = render(
      <ConsultantsRequestProbe
        specialty="web-development"
        onCommit={onCommit}
      />,
    );

    // Wait until filter A has successfully loaded.
    expect(await screen.findByText('Ahmed Mohamed')).toBeInTheDocument();

    const previousCommitCount = commits.length;

    // Switch to filter B while its request remains pending.
    view.rerender(
      <ConsultantsRequestProbe specialty="cybersecurity" onCommit={onCommit} />,
    );

    const commitsAfterSwitch = commits.slice(previousCommitCount);

    // The first commit for B must not contain A's results.
    expect(commitsAfterSwitch[0]).toEqual({
      status: 'loading',
      names: [],
    });

    // Resolve B so the test finishes with a completed request.
    await act(async () => {
      resolveCybersecurity(jsonResponse({ status: 'ok', data: [sara] }));
    });

    expect(await screen.findByText('Sara Hassan')).toBeInTheDocument();
  });

  it('ignores a slow response for a filter that is no longer selected', async () => {
    let resolveSlow!: (response: Response) => void;

    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));

      if (url.pathname === '/api/specialties') {
        return jsonResponse({ status: 'ok', data: specialties });
      }

      if (url.searchParams.get('specialty') === 'cybersecurity') {
        return new Promise<Response>((resolve) => {
          resolveSlow = resolve;
        });
      }

      return jsonResponse({ status: 'ok', data: [ahmed] });
    });

    renderAt('/consultants?specialty=cybersecurity');

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Show consultants in Web Development',
      }),
    );

    expect(
      await within(consultantsSection()).findByRole('heading', {
        name: 'Ahmed Mohamed',
      }),
    ).toBeInTheDocument();

    await act(async () => {
      resolveSlow(jsonResponse({ status: 'ok', data: [sara] }));
    });

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Sara Hassan' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole('heading', { name: 'Ahmed Mohamed' }),
    ).toBeInTheDocument();
  });
});

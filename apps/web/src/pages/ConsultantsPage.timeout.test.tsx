import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ConsultantsPage from './ConsultantsPage';

const emptyConsultantsResponse = {
  ok: true,
  json: async () => ({ status: 'ok', data: [] }),
} as Response;

describe('ConsultantsPage timeout and retry', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('cancels a timed-out request and keeps the successful retry result', async () => {
    vi.useFakeTimers();

    let resolveFirstRequest!: (response: Response) => void;
    let firstRequestSignal: AbortSignal | undefined;

    const firstRequest = new Promise<Response>((resolve) => {
      resolveFirstRequest = resolve;
    });

    const successfulResponse = {
      ok: true,
      json: async () => ({
        status: 'ok',
        data: [
          {
            id: '2',
            name: 'Software Engineering',
            slug: 'software-engineering',
            description: 'Build and improve software systems.',
          },
        ],
      }),
    } as Response;

    const fetchMock = vi.fn<typeof fetch>();

    fetchMock
      .mockImplementationOnce((_input, init) => {
        firstRequestSignal = init?.signal as AbortSignal;
        return firstRequest;
      })
      .mockResolvedValueOnce(successfulResponse);

    // The page also loads consultants; answer those separately so the
    // assertions below count specialty requests only.
    vi.stubGlobal('fetch', ((input, init) =>
      String(input).includes('/api/consultants')
        ? Promise.resolve(emptyConsultantsResponse)
        : fetchMock(input, init)) as typeof fetch);

    render(
      <MemoryRouter>
        <ConsultantsPage />
      </MemoryRouter>,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_001);
    });

    expect(firstRequestSignal?.aborted).toBe(true);

    const retryButton = screen.getByRole('button', {
      name: 'Try again',
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'We couldn’t load the specialties',
    );

    await act(async () => {
      fireEvent.click(retryButton);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);

    expect(
      screen.getByRole('heading', {
        name: 'Software Engineering',
      }),
    ).toBeInTheDocument();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    expect(
      screen.getByRole('heading', {
        name: 'Software Engineering',
      }),
    ).toBeInTheDocument();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await act(async () => {
      resolveFirstRequest({
        ok: true,
        json: async () => ({
          status: 'ok',
          data: [
            {
              id: '1',
              name: 'Stale Specialty',
              slug: 'stale-specialty',
              description: null,
            },
          ],
        }),
      } as Response);

      await Promise.resolve();
      await Promise.resolve();
    });

    expect(
      screen.getByRole('heading', {
        name: 'Software Engineering',
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', {
        name: 'Stale Specialty',
      }),
    ).not.toBeInTheDocument();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

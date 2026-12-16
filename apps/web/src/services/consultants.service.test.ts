import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildConsultantsUrl, getConsultants } from './consultants.service';

const consultant = {
  slug: 'ahmed-mohamed',
  displayName: 'Ahmed Mohamed',
  headline: 'Senior Software Engineer',
  shortBio: 'Builds web applications.',
  specialties: [{ slug: 'web-development', name: 'Web Development' }],
};

function mockResponse(body: unknown, ok = true, status = 200) {
  vi.mocked(fetch).mockResolvedValue({
    ok,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response);
}

describe('consultants.service', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('buildConsultantsUrl', () => {
    it('omits the specialty param when there is no filter', () => {
      expect(new URL(buildConsultantsUrl()).search).toBe('');
    });

    it('adds the specialty slug as a query param', () => {
      const url = new URL(
        buildConsultantsUrl({ specialty: 'web-development' }),
      );

      expect(url.pathname).toBe('/api/consultants');
      expect(url.searchParams.get('specialty')).toBe('web-development');
    });
  });

  it('returns consultants for a valid response', async () => {
    const body = { status: 'ok', data: [consultant] };
    mockResponse(body);

    await expect(getConsultants()).resolves.toEqual(body);
  });

  it('throws on a non-OK status', async () => {
    mockResponse({}, false, 500);

    await expect(getConsultants()).rejects.toThrow(
      'Failed to fetch consultants: 500',
    );
  });

  it('rejects a card with missing public fields', async () => {
    mockResponse({ status: 'ok', data: [{ ...consultant, headline: null }] });

    await expect(getConsultants()).rejects.toThrow(
      'Invalid consultants response',
    );
  });

  it('rejects malformed specialty tags', async () => {
    mockResponse({
      status: 'ok',
      data: [{ ...consultant, specialties: [{ slug: 'x' }] }],
    });

    await expect(getConsultants()).rejects.toThrow(
      'Invalid consultants response',
    );
  });
});

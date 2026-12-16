import { ConsultantsService } from './consultants.service';
import { PublishedConsultantsQuery } from './published-consultants.query';

describe('ConsultantsService', () => {
  const consultantsQuery = {
    findProfiles: jest.fn(),
    findActiveSpecialties: jest.fn(),
  };

  const service = new ConsultantsService(
    consultantsQuery as unknown as PublishedConsultantsQuery,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('passes the filter through and maps rows to public cards', async () => {
    consultantsQuery.findProfiles.mockResolvedValue([
      {
        id: 'profile-1',
        slug: 'ahmed-mohamed',
        displayName: 'Ahmed Mohamed',
        headline: 'Senior Software Engineer',
        shortBio: 'Builds web applications.',
      },
    ]);
    consultantsQuery.findActiveSpecialties.mockResolvedValue([
      { profileId: 'profile-1', slug: 'web-development', name: 'Web' },
    ]);

    const result = await service.findPublished({
      specialtySlug: 'web-development',
    });

    expect(consultantsQuery.findProfiles).toHaveBeenCalledWith({
      specialtySlug: 'web-development',
    });
    expect(consultantsQuery.findActiveSpecialties).toHaveBeenCalledWith([
      'profile-1',
    ]);
    expect(result).toEqual({
      status: 'ok',
      data: [
        {
          slug: 'ahmed-mohamed',
          displayName: 'Ahmed Mohamed',
          headline: 'Senior Software Engineer',
          shortBio: 'Builds web applications.',
          specialties: [{ slug: 'web-development', name: 'Web' }],
        },
      ],
    });
  });

  it('returns an empty list when nothing matches', async () => {
    consultantsQuery.findProfiles.mockResolvedValue([]);
    consultantsQuery.findActiveSpecialties.mockResolvedValue([]);

    await expect(service.findPublished({})).resolves.toEqual({
      status: 'ok',
      data: [],
    });
  });
});

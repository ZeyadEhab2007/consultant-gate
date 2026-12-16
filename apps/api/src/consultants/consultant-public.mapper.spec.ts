import { toPublicConsultantCards } from './consultant-public.mapper';
import type { PublishedProfileRow } from './published-consultants.query';

describe('toPublicConsultantCards', () => {
  const profile: PublishedProfileRow = {
    id: 'profile-1',
    slug: 'ahmed-mohamed',
    displayName: 'Ahmed Mohamed',
    headline: 'Senior Software Engineer',
    shortBio: 'Builds web applications.',
  };

  it('attaches each profile its own specialties in the given order', () => {
    const cards = toPublicConsultantCards(
      [profile, { ...profile, id: 'profile-2', slug: 'sara-ali' }],
      [
        { profileId: 'profile-1', slug: 'software-engineering', name: 'SE' },
        { profileId: 'profile-2', slug: 'cybersecurity', name: 'Cyber' },
        { profileId: 'profile-1', slug: 'web-development', name: 'Web' },
      ],
    );

    expect(cards.map((card) => card.specialties)).toEqual([
      [
        { slug: 'software-engineering', name: 'SE' },
        { slug: 'web-development', name: 'Web' },
      ],
      [{ slug: 'cybersecurity', name: 'Cyber' }],
    ]);
  });

  it('returns an empty specialties list for a profile without links', () => {
    expect(toPublicConsultantCards([profile], [])[0].specialties).toEqual([]);
  });

  it('exposes only the public allowlist, even if a row carries extra columns', () => {
    const leakyRow = {
      ...profile,
      publicationStatus: 'draft',
      createdAt: new Date(),
    } as PublishedProfileRow;

    const [card] = toPublicConsultantCards([leakyRow], []);

    expect(Object.keys(card).sort()).toEqual([
      'displayName',
      'headline',
      'shortBio',
      'slug',
      'specialties',
    ]);
  });
});

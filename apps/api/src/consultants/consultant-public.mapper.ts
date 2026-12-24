import { ConsultantCardResponseDto } from './dto/consultant-card-response.dto';
import type {
  ProfileSpecialtyRow,
  PublishedProfileRow,
} from './published-consultants.query';

/**
 * Builds public cards field by field. Nothing is spread from a row, so a
 * column added to a query later cannot reach the response by accident.
 */
export function toPublicConsultantCards(
  profiles: PublishedProfileRow[],
  specialties: ProfileSpecialtyRow[],
): ConsultantCardResponseDto[] {
  const specialtiesByProfile = new Map<string, ProfileSpecialtyRow[]>();

  for (const specialty of specialties) {
    const list = specialtiesByProfile.get(specialty.profileId) ?? [];
    list.push(specialty);
    specialtiesByProfile.set(specialty.profileId, list);
  }

  return profiles.map((profile) => ({
    slug: profile.slug,
    displayName: profile.displayName,
    headline: profile.headline,
    shortBio: profile.shortBio,
    specialties: (specialtiesByProfile.get(profile.id) ?? []).map(
      (specialty) => ({
        slug: specialty.slug,
        name: specialty.name,
      }),
    ),
  }));
}

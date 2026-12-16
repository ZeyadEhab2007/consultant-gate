import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type { PublicationStatus } from './entities/consultant-profile.entity';
import { ListConsultantsQuery } from './dto/list-consultants-query.dto';

const PUBLISHED: PublicationStatus = 'published';

/** Internal row. `id` is needed to stitch specialties and is never exposed. */
export interface PublishedProfileRow {
  id: string;
  slug: string;
  displayName: string;
  // NOT NULL for published rows: ck_published_profile_required_fields.
  headline: string;
  shortBio: string;
}

export interface ProfileSpecialtyRow {
  profileId: string;
  slug: string;
  name: string;
}

/**
 * Read model for public consultant data.
 *
 * This class is the single place where the publication rule is applied for
 * public reads. The status is a constant, not a parameter, so no caller can
 * ask it for drafts. Any new public endpoint that reads consultant profiles
 * must go through here rather than querying `consultant_profiles` directly.
 */
@Injectable()
export class PublishedConsultantsQuery {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Published profiles, optionally limited to one active specialty.
   *
   * The specialty filter is an EXISTS semi-join rather than a JOIN, so a
   * profile appears at most once no matter how many links match, without
   * needing DISTINCT or GROUP BY. Inactive specialties are treated exactly
   * like unknown ones.
   *
   * Order: display name, then slug as a unique tie-breaker, so equal names
   * always come back in the same order.
   */
  findProfiles(query: ListConsultantsQuery): Promise<PublishedProfileRow[]> {
    const params: unknown[] = [PUBLISHED];
    let specialtyFilter = '';

    if (query.specialtySlug !== undefined) {
      params.push(query.specialtySlug);
      specialtyFilter = `
        AND EXISTS (
          SELECT 1
          FROM consultant_profile_specialties link
          INNER JOIN specialties specialty
            ON specialty.id = link.specialty_id
          WHERE link.consultant_profile_id = profile.id
            AND specialty.slug = $2
            AND specialty.is_active = TRUE
        )`;
    }

    return this.dataSource.query(
      `
        SELECT
          profile.id,
          profile.slug,
          profile.display_name AS "displayName",
          profile.headline,
          profile.short_bio AS "shortBio"
        FROM consultant_profiles profile
        WHERE profile.publication_status = $1${specialtyFilter}
        ORDER BY profile.display_name ASC, profile.slug ASC
      `,
      params,
    );
  }

  /**
   * Active specialties for a set of already-published profile ids, in one
   * round trip (no N+1). Uses the (consultant_profile_id, specialty_id)
   * primary key on the link table.
   */
  async findActiveSpecialties(
    profileIds: string[],
  ): Promise<ProfileSpecialtyRow[]> {
    if (profileIds.length === 0) {
      return [];
    }

    return this.dataSource.query(
      `
        SELECT
          link.consultant_profile_id AS "profileId",
          specialty.slug,
          specialty.name
        FROM consultant_profile_specialties link
        INNER JOIN specialties specialty
          ON specialty.id = link.specialty_id
        WHERE link.consultant_profile_id = ANY($1::uuid[])
          AND specialty.is_active = TRUE
        ORDER BY specialty.name ASC, specialty.slug ASC
      `,
      [profileIds],
    );
  }
}

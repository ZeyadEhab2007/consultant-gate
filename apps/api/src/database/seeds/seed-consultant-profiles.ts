import { DataSource } from 'typeorm';

const requiredSpecialtySlugs = ['software-engineering', 'web-development'];

export async function seedConsultantProfiles(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const specialties: { slug: string; is_active: boolean }[] =
      await manager.query(
        `
          SELECT slug, is_active
          FROM specialties
          WHERE slug = ANY($1::varchar[])
        `,
        [requiredSpecialtySlugs],
      );

    const activeSlugs = new Set(
      specialties.filter(({ is_active }) => is_active).map(({ slug }) => slug),
    );

    const unavailableSlugs = requiredSpecialtySlugs.filter(
      (slug) => !activeSlugs.has(slug),
    );

    if (unavailableSlugs.length > 0) {
      throw new Error(
        `Missing or inactive required seed specialties: ${unavailableSlugs.join(', ')}`,
      );
    }

    await manager.query(`
      INSERT INTO consultant_profiles (
        slug, display_name, headline, short_bio, publication_status
      )
      VALUES
        (
          'ahmed-mohamed',
          'Ahmed Mohamed',
          'Senior Software Engineer',
          'Software engineer with experience in building web applications.',
          'published'
        ),
        ('mohamed-ali', 'Mohamed Ali', NULL, NULL, 'draft')
      ON CONFLICT (slug)
      DO UPDATE SET
        display_name = EXCLUDED.display_name,
        headline = EXCLUDED.headline,
        short_bio = EXCLUDED.short_bio,
        publication_status = EXCLUDED.publication_status;
    `);

    await manager.query(
      `
        INSERT INTO consultant_profile_specialties (
          consultant_profile_id,
          specialty_id
        )
        SELECT profiles.id, specialties.id
        FROM consultant_profiles profiles
        CROSS JOIN specialties
        WHERE profiles.slug = 'ahmed-mohamed'
          AND specialties.slug = ANY($1::varchar[])
        ON CONFLICT (consultant_profile_id, specialty_id) DO NOTHING;
      `,
      [requiredSpecialtySlugs],
    );
  });
}

import { DataSource } from 'typeorm';

export async function seedConsultantProfiles(
  dataSource: DataSource,
): Promise<void> {
  await dataSource.query(`
    INSERT INTO consultant_profiles (
      slug,
      display_name,
      headline,
      short_bio,
      publication_status
    )
    VALUES
      (
        'ahmed-mohamed',
        'Ahmed Mohamed',
        'Senior Software Engineer',
        'Software engineer with experience in building web applications.',
        'published'
      ),
      (
        'mohamed-ali',
        'Mohamed Ali',
        NULL,
        NULL,
        'draft'
      )
    ON CONFLICT (slug)
    DO UPDATE SET
      display_name = EXCLUDED.display_name,
      headline = EXCLUDED.headline,
      short_bio = EXCLUDED.short_bio,
      publication_status = EXCLUDED.publication_status;
  `);

  await dataSource.query(`
    INSERT INTO consultant_profile_specialties (
      consultant_profile_id,
      specialty_id
    )
    SELECT
      profiles.id,
      specialties.id
    FROM consultant_profiles profiles
    CROSS JOIN specialties
    WHERE
      profiles.slug = 'ahmed-mohamed'
      AND specialties.slug IN (
        'software-engineering',
        'web-development'
      )
    ON CONFLICT (consultant_profile_id, specialty_id)
    DO NOTHING;
  `);
}

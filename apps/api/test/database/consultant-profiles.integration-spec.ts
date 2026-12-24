import { DataSource } from 'typeorm';

import { createTestDataSource } from './helpers/test-data-source';

describe('Consultant Profiles Integration Tests', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = createTestDataSource();

    await dataSource.initialize();
    await dataSource.runMigrations();
  });

  beforeEach(async () => {
    await dataSource.query(`
      TRUNCATE TABLE
        consultant_profile_specialties,
        consultant_profiles,
        specialties;
    `);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  async function insertSpecialty(name: string, slug: string) {
    const [specialty] = await dataSource.query(
      `
        INSERT INTO specialties (name, slug)
        VALUES ($1, $2)
        RETURNING id;
      `,
      [name, slug],
    );

    return specialty.id as string;
  }

  async function insertConsultantProfile(slug: string) {
    const [profile] = await dataSource.query(
      `
        INSERT INTO consultant_profiles (
          slug,
          display_name,
          headline,
          short_bio,
          publication_status
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id;
      `,
      [
        slug,
        'Test Consultant',
        'Senior Software Engineer',
        'Experienced software engineer.',
        'published',
      ],
    );

    return profile.id as string;
  }

  it('should allow a consultant to have multiple specialties', async () => {
    const profileId = await insertConsultantProfile('test-consultant');

    const softwareId = await insertSpecialty(
      'Software Engineering',
      'software-engineering',
    );

    const webId = await insertSpecialty('Web Development', 'web-development');

    await dataSource.query(
      `
        INSERT INTO consultant_profile_specialties (
          consultant_profile_id,
          specialty_id
        )
        VALUES ($1, $2), ($1, $3);
      `,
      [profileId, softwareId, webId],
    );

    const relationships = await dataSource.query(
      `
        SELECT specialty_id
        FROM consultant_profile_specialties
        WHERE consultant_profile_id = $1;
      `,
      [profileId],
    );

    expect(relationships).toHaveLength(2);
  });

  it('should reject duplicate consultant-specialty relationships', async () => {
    const profileId = await insertConsultantProfile('test-consultant');
    const specialtyId = await insertSpecialty(
      'Software Engineering',
      'software-engineering',
    );

    await dataSource.query(
      `
        INSERT INTO consultant_profile_specialties (
          consultant_profile_id,
          specialty_id
        )
        VALUES ($1, $2);
      `,
      [profileId, specialtyId],
    );

    await expect(
      dataSource.query(
        `
          INSERT INTO consultant_profile_specialties (
            consultant_profile_id,
            specialty_id
          )
          VALUES ($1, $2);
        `,
        [profileId, specialtyId],
      ),
    ).rejects.toHaveProperty('code', '23505');
  });

  it('should reject a relationship with a non-existing specialty', async () => {
    const profileId = await insertConsultantProfile('test-consultant');

    await expect(
      dataSource.query(
        `
          INSERT INTO consultant_profile_specialties (
            consultant_profile_id,
            specialty_id
          )
          VALUES ($1, $2);
        `,
        [profileId, '00000000-0000-4000-8000-000000000001'],
      ),
    ).rejects.toHaveProperty('code', '23503');
  });

  it('should reject a relationship with a non-existing consultant', async () => {
    const specialtyId = await insertSpecialty(
      'Software Engineering',
      'software-engineering',
    );

    await expect(
      dataSource.query(
        `
          INSERT INTO consultant_profile_specialties (
            consultant_profile_id,
            specialty_id
          )
          VALUES ($1, $2);
        `,
        ['00000000-0000-4000-8000-000000000001', specialtyId],
      ),
    ).rejects.toHaveProperty('code', '23503');
  });

  it('should delete relationships when a consultant is deleted', async () => {
    const profileId = await insertConsultantProfile('test-consultant');
    const specialtyId = await insertSpecialty(
      'Software Engineering',
      'software-engineering',
    );

    await dataSource.query(
      `
        INSERT INTO consultant_profile_specialties (
          consultant_profile_id,
          specialty_id
        )
        VALUES ($1, $2);
      `,
      [profileId, specialtyId],
    );

    await dataSource.query(`DELETE FROM consultant_profiles WHERE id = $1;`, [
      profileId,
    ]);

    const relationships = await dataSource.query(
      `
        SELECT *
        FROM consultant_profile_specialties
        WHERE consultant_profile_id = $1;
      `,
      [profileId],
    );

    expect(relationships).toHaveLength(0);
  });

  it('should prevent deleting a specialty that is assigned to a consultant', async () => {
    const profileId = await insertConsultantProfile('test-consultant');
    const specialtyId = await insertSpecialty(
      'Software Engineering',
      'software-engineering',
    );

    await dataSource.query(
      `
        INSERT INTO consultant_profile_specialties (
          consultant_profile_id,
          specialty_id
        )
        VALUES ($1, $2);
      `,
      [profileId, specialtyId],
    );

    await expect(
      dataSource.query(`DELETE FROM specialties WHERE id = $1;`, [specialtyId]),
    ).rejects.toHaveProperty('code', '23503');
  });

  it('should reject duplicate consultant profile slugs', async () => {
    await insertConsultantProfile('test-consultant');

    await expect(
      insertConsultantProfile('test-consultant'),
    ).rejects.toHaveProperty('code', '23505');
  });

  it('should reject invalid consultant profile slugs', async () => {
    await expect(
      dataSource.query(
        `
          INSERT INTO consultant_profiles (
            slug,
            display_name
          )
          VALUES ($1, $2);
        `,
        ['Invalid Slug!', 'Test Consultant'],
      ),
    ).rejects.toHaveProperty('code', '23514');
  });

  it('should reject publishing a profile without required fields', async () => {
    await expect(
      dataSource.query(
        `
          INSERT INTO consultant_profiles (
            slug,
            display_name,
            publication_status
          )
          VALUES ($1, $2, $3);
        `,
        ['incomplete-profile', 'Test Consultant', 'published'],
      ),
    ).rejects.toHaveProperty('code', '23514');
  });

  it('should allow draft profiles without headline and short bio', async () => {
    const [profile] = await dataSource.query(
      `
        INSERT INTO consultant_profiles (
          slug,
          display_name,
          publication_status
        )
        VALUES ($1, $2, $3)
        RETURNING id, publication_status;
      `,
      ['draft-profile', 'Draft Consultant', 'draft'],
    );

    expect(profile.publication_status).toBe('draft');
  });
});

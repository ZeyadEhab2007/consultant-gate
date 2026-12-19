import { DataSource } from 'typeorm';

import { createTestDataSource } from './helpers/test-data-source';
import { cleanupSpecialties } from './helpers/cleanup';

import { seedSpecialties } from '../../src/database/seeds/seed-specialties';
import { seedConsultantProfiles } from '../../src/database/seeds/seed-consultant-profiles';

describe('Consultant Profiles Seed Integration Tests', () => {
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
        consultant_profiles
      RESTART IDENTITY CASCADE;
    `);

    await cleanupSpecialties(dataSource);
  });

  afterAll(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('should seed the expected fixtures when run twice', async () => {
    await seedSpecialties(dataSource);
    await seedConsultantProfiles(dataSource);

    await seedSpecialties(dataSource);
    await seedConsultantProfiles(dataSource);

    const profiles = await dataSource.query(`
      SELECT slug, publication_status
      FROM consultant_profiles
      ORDER BY slug;
    `);

    expect(profiles).toEqual([
      { slug: 'ahmed-mohamed', publication_status: 'published' },
      { slug: 'mohamed-ali', publication_status: 'draft' },
    ]);

    const links = await dataSource.query(`
      SELECT specialties.slug
      FROM consultant_profile_specialties
      INNER JOIN consultant_profiles
        ON consultant_profiles.id =
           consultant_profile_specialties.consultant_profile_id
      INNER JOIN specialties
        ON specialties.id =
           consultant_profile_specialties.specialty_id
      WHERE consultant_profiles.slug = 'ahmed-mohamed'
      ORDER BY specialties.slug;
    `);

    expect(links).toEqual([
      { slug: 'software-engineering' },
      { slug: 'web-development' },
    ]);

    const cybersecurity = await dataSource.query(`
      SELECT COUNT(*)::int AS count
      FROM consultant_profiles
      INNER JOIN consultant_profile_specialties
        ON consultant_profiles.id =
           consultant_profile_specialties.consultant_profile_id
      INNER JOIN specialties
        ON specialties.id =
           consultant_profile_specialties.specialty_id
      WHERE specialties.slug = 'cybersecurity'
        AND consultant_profiles.publication_status = 'published';
    `);

    expect(cybersecurity[0].count).toBe(0);

    const linkCount = await dataSource.query(`
      SELECT COUNT(*)::int AS count
      FROM consultant_profile_specialties;
    `);

    expect(linkCount[0].count).toBe(2);
  });

  it('should reject a draft profile with a whitespace-only display name', async () => {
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
        ['blank-name', '\t\n', 'draft'],
      ),
    ).rejects.toMatchObject({
      code: '23514',
    });
  });

  it('should reject a published profile with a whitespace-only headline', async () => {
    await expect(
      dataSource.query(
        `
        INSERT INTO consultant_profiles (
          slug,
          display_name,
          headline,
          short_bio,
          publication_status
        )
        VALUES ($1, $2, $3, $4, $5);
      `,
        ['blank-headline', 'Ahmed Mohamed', '\t\n', 'Valid bio', 'published'],
      ),
    ).rejects.toMatchObject({
      code: '23514',
    });
  });

  it('should reject a published profile with a whitespace-only short bio', async () => {
    await expect(
      dataSource.query(
        `
        INSERT INTO consultant_profiles (
          slug,
          display_name,
          headline,
          short_bio,
          publication_status
        )
        VALUES ($1, $2, $3, $4, $5);
      `,
        ['blank-bio', 'Ahmed Mohamed', 'Valid headline', '\t\n', 'published'],
      ),
    ).rejects.toMatchObject({
      code: '23514',
    });
  });

  it('should reject inactive required specialties without reactivating them', async () => {
    await seedSpecialties(dataSource);

    await dataSource.query(
      `
        UPDATE specialties
        SET is_active = false
        WHERE slug = $1;
      `,
      ['web-development'],
    );

    await expect(seedConsultantProfiles(dataSource)).rejects.toThrow(
      'Missing or inactive required seed specialties: web-development',
    );

    const [specialty] = await dataSource.query(
      `
        SELECT is_active
        FROM specialties
        WHERE slug = $1;
      `,
      ['web-development'],
    );

    expect(specialty.is_active).toBe(false);
  });
});

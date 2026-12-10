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

  it('should reject a draft profile with a blank display name', async () => {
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
        ['blank-name', '   ', 'draft'],
      ),
    ).rejects.toMatchObject({
      code: '23514',
    });
  });
});

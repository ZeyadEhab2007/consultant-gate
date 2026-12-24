import { DataSource } from 'typeorm';

export async function cleanupSpecialties(dataSource: DataSource) {
  await dataSource.query(`
    TRUNCATE TABLE
      consultant_profile_specialties,
      specialties;
  `);
}

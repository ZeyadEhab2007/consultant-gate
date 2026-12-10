import { AppDataSource } from '../data-source';
import { seedConsultantProfiles } from './seed-consultant-profiles';
import { seedSpecialties } from './seed-specialties';
import { assertSeedTargetAllowed } from './seed-target.guard';

async function seed() {
  assertSeedTargetAllowed();

  await AppDataSource.initialize();

  try {
    await seedSpecialties(AppDataSource);
    console.log('Specialties seeded successfully');

    await seedConsultantProfiles(AppDataSource);
    console.log('Consultant profiles seeded successfully');
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exitCode = 1;
});

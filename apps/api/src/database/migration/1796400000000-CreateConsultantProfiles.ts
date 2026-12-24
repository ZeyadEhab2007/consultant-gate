import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateConsultantProfiles1796400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE consultant_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        slug VARCHAR(150) NOT NULL,
        display_name VARCHAR(150) NOT NULL,
        headline VARCHAR(200),
        short_bio TEXT,
        publication_status VARCHAR(20) NOT NULL DEFAULT 'draft',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT uq_consultant_profiles_slug UNIQUE (slug),

        CONSTRAINT ck_consultant_profiles_slug_format
          CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),

        CONSTRAINT ck_consultant_profiles_publication_status
          CHECK (publication_status IN ('draft', 'published')),

        CONSTRAINT ck_consultant_profiles_display_name_not_blank
          CHECK (display_name ~ '[^[:space:]]'),
        CONSTRAINT ck_published_profile_required_fields
          CHECK (
            publication_status = 'draft'
            OR (
              headline IS NOT NULL
              AND headline ~ '[^[:space:]]'
              AND short_bio IS NOT NULL
              AND short_bio ~ '[^[:space:]]'
            )
          )
    );
    `);

    await queryRunner.query(`
      CREATE TABLE consultant_profile_specialties (
        consultant_profile_id UUID NOT NULL,
        specialty_id UUID NOT NULL,

        CONSTRAINT pk_consultant_profile_specialties
          PRIMARY KEY (consultant_profile_id, specialty_id),

        CONSTRAINT fk_profile_specialties_profile
          FOREIGN KEY (consultant_profile_id)
          REFERENCES consultant_profiles (id)
          ON DELETE CASCADE,

        CONSTRAINT fk_profile_specialties_specialty
          FOREIGN KEY (specialty_id)
          REFERENCES specialties (id)
          ON DELETE RESTRICT
      );
    `);

    await queryRunner.query(`
      CREATE INDEX idx_profile_specialties_specialty
      ON consultant_profile_specialties (specialty_id, consultant_profile_id);
    `);

    await queryRunner.query(`
      CREATE INDEX idx_consultant_profiles_published
      ON consultant_profiles (slug)
      WHERE publication_status = 'published';
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION set_consultant_profiles_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryRunner.query(`
      CREATE TRIGGER trg_consultant_profiles_updated_at
      BEFORE UPDATE ON consultant_profiles
      FOR EACH ROW
      EXECUTE FUNCTION set_consultant_profiles_updated_at();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS trg_consultant_profiles_updated_at
      ON consultant_profiles;
    `);

    await queryRunner.query(`
      DROP FUNCTION IF EXISTS set_consultant_profiles_updated_at();
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS consultant_profile_specialties;
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS consultant_profiles;
    `);
  }
}

import 'reflect-metadata';

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';

import { AppModule } from './../src/app.module';
import { buildDataSourceOptions } from '../src/database/data-source-options';

describe('GET /api/consultants (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  beforeAll(async () => {
    if (
      process.env.NODE_ENV !== 'test' ||
      process.env.DB_NAME !== 'consultant_gate_test'
    ) {
      throw new Error('E2E tests must use consultant_gate_test');
    }

    dataSource = new DataSource({
      ...buildDataSourceOptions({
        host: process.env.DB_HOST!,
        port: Number(process.env.DB_PORT),
        username: process.env.DB_USERNAME!,
        password: process.env.DB_PASSWORD!,
        database: process.env.DB_NAME!,
        nodeEnv: process.env.NODE_ENV,
      }),
      logging: false,
    });

    await dataSource.initialize();
    await dataSource.runMigrations();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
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
    if (app) {
      await app.close();
    }

    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  async function insertSpecialty(
    slug: string,
    name: string,
    isActive = true,
  ): Promise<string> {
    const [row] = await dataSource.query(
      `
        INSERT INTO specialties (name, slug, is_active)
        VALUES ($1, $2, $3)
        RETURNING id;
      `,
      [name, slug, isActive],
    );

    return row.id as string;
  }

  async function insertProfile(
    slug: string,
    displayName: string,
    status: 'draft' | 'published',
    specialtyIds: string[] = [],
  ): Promise<void> {
    const [row] = await dataSource.query(
      `
        INSERT INTO consultant_profiles (
          slug, display_name, headline, short_bio, publication_status
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id;
      `,
      [slug, displayName, `${displayName} headline`, 'Short bio.', status],
    );

    for (const specialtyId of specialtyIds) {
      await dataSource.query(
        `
          INSERT INTO consultant_profile_specialties (
            consultant_profile_id, specialty_id
          )
          VALUES ($1, $2);
        `,
        [row.id, specialtyId],
      );
    }
  }

  const get = (query = '') =>
    request(app.getHttpServer()).get(`/api/consultants${query}`);

  const slugsOf = (body: { data: { slug: string }[] }) =>
    body.data.map((consultant) => consultant.slug);

  describe('listing', () => {
    it('returns published profiles with only public fields', async () => {
      const web = await insertSpecialty('web-development', 'Web Development');
      const software = await insertSpecialty(
        'software-engineering',
        'Software Engineering',
      );
      await insertProfile('ahmed-mohamed', 'Ahmed Mohamed', 'published', [
        web,
        software,
      ]);

      const response = await get().expect(200);

      expect(response.body).toEqual({
        status: 'ok',
        data: [
          {
            slug: 'ahmed-mohamed',
            displayName: 'Ahmed Mohamed',
            headline: 'Ahmed Mohamed headline',
            shortBio: 'Short bio.',
            specialties: [
              { slug: 'software-engineering', name: 'Software Engineering' },
              { slug: 'web-development', name: 'Web Development' },
            ],
          },
        ],
      });
    });

    it('excludes draft profiles', async () => {
      const web = await insertSpecialty('web-development', 'Web Development');
      await insertProfile('published-one', 'Published One', 'published', [web]);
      await insertProfile('draft-one', 'Draft One', 'draft', [web]);

      const all = await get().expect(200);
      const filtered = await get('?specialty=web-development').expect(200);

      expect(slugsOf(all.body)).toEqual(['published-one']);
      expect(slugsOf(filtered.body)).toEqual(['published-one']);
    });

    it('returns each consultant once even with several specialties', async () => {
      const a = await insertSpecialty('alpha', 'Alpha');
      const b = await insertSpecialty('beta', 'Beta');
      const c = await insertSpecialty('gamma', 'Gamma');
      await insertProfile('multi', 'Multi Specialty', 'published', [a, b, c]);

      const response = await get().expect(200);

      expect(slugsOf(response.body)).toEqual(['multi']);
      expect(response.body.data[0].specialties).toHaveLength(3);
    });

    it('orders by display name, then slug as tie-breaker', async () => {
      await insertProfile('sara-b', 'Sara', 'published');
      await insertProfile('omar', 'Omar', 'published');
      await insertProfile('sara-a', 'Sara', 'published');

      const response = await get().expect(200);

      expect(slugsOf(response.body)).toEqual(['omar', 'sara-a', 'sara-b']);
    });

    it('hides inactive specialties from cards', async () => {
      const active = await insertSpecialty('active', 'Active');
      const retired = await insertSpecialty('retired', 'Retired', false);
      await insertProfile('consultant', 'Consultant', 'published', [
        active,
        retired,
      ]);

      const response = await get().expect(200);

      expect(response.body.data[0].specialties).toEqual([
        { slug: 'active', name: 'Active' },
      ]);
    });
  });

  describe('specialty filter', () => {
    it('returns only consultants linked to the specialty', async () => {
      const web = await insertSpecialty('web-development', 'Web Development');
      const cyber = await insertSpecialty('cybersecurity', 'Cybersecurity');
      await insertProfile('web-dev', 'Web Dev', 'published', [web]);
      await insertProfile('both', 'Both', 'published', [web, cyber]);
      await insertProfile('cyber-only', 'Cyber Only', 'published', [cyber]);

      const response = await get('?specialty=web-development').expect(200);

      expect(slugsOf(response.body)).toEqual(['both', 'web-dev']);
      // A filtered card still lists all of the consultant's specialties.
      expect(response.body.data[0].specialties).toHaveLength(2);
    });

    it('returns an empty list when the specialty has no published consultants', async () => {
      const web = await insertSpecialty('web-development', 'Web Development');
      await insertSpecialty('cybersecurity', 'Cybersecurity');
      await insertProfile('web-dev', 'Web Dev', 'published', [web]);

      const response = await get('?specialty=cybersecurity').expect(200);

      expect(response.body).toEqual({ status: 'ok', data: [] });
    });

    it('returns an empty list for an unknown but well-formed slug', async () => {
      const web = await insertSpecialty('web-development', 'Web Development');
      await insertProfile('web-dev', 'Web Dev', 'published', [web]);

      const response = await get('?specialty=does-not-exist').expect(200);

      expect(response.body).toEqual({ status: 'ok', data: [] });
    });

    it('treats an inactive specialty like an unknown one', async () => {
      const retired = await insertSpecialty('retired', 'Retired', false);
      await insertProfile('consultant', 'Consultant', 'published', [retired]);

      const response = await get('?specialty=retired').expect(200);

      expect(response.body.data).toEqual([]);
    });
  });

  describe('validation', () => {
    it.each([
      ['an empty slug', '?specialty='],
      ['a malformed slug', '?specialty=Web%20Development'],
      ['a repeated param', '?specialty=a&specialty=b'],
      ['an unsupported param', '?speciality=web-development'],
    ])('rejects %s with 400', async (_label, query) => {
      const response = await get(query).expect(400);

      expect(response.body).toMatchObject({ statusCode: 400 });
    });
  });
});

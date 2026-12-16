import { DataSource } from 'typeorm';

import { PublishedConsultantsQuery } from './published-consultants.query';

describe('PublishedConsultantsQuery', () => {
  const dataSource = {
    query: jest.fn().mockResolvedValue([]),
  };

  const consultantsQuery = new PublishedConsultantsQuery(
    dataSource as unknown as DataSource,
  );

  const lastCall = () => {
    const [sql, params] = dataSource.query.mock.lastCall as [string, unknown[]];
    return { sql: sql.replace(/\s+/g, ' '), params };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findProfiles', () => {
    it('always restricts to published profiles', async () => {
      await consultantsQuery.findProfiles({});

      const { sql, params } = lastCall();

      expect(sql).toContain('WHERE profile.publication_status = $1');
      expect(params).toEqual(['published']);
    });

    it('keeps the publication rule when a specialty filter is applied', async () => {
      await consultantsQuery.findProfiles({ specialtySlug: 'web-development' });

      const { sql, params } = lastCall();

      expect(sql).toContain('WHERE profile.publication_status = $1');
      expect(sql).toContain('AND EXISTS (');
      expect(sql).toContain('specialty.slug = $2');
      expect(sql).toContain('specialty.is_active = TRUE');
      expect(params).toEqual(['published', 'web-development']);
    });

    it('orders by display name with the unique slug as tie-breaker', async () => {
      await consultantsQuery.findProfiles({});

      expect(lastCall().sql).toContain(
        'ORDER BY profile.display_name ASC, profile.slug ASC',
      );
    });

    it('never selects publication status or timestamps', async () => {
      await consultantsQuery.findProfiles({});

      const selectList = lastCall().sql.split(' FROM ')[0];

      expect(selectList).not.toMatch(
        /publication_status|created_at|updated_at/,
      );
    });
  });

  describe('findActiveSpecialties', () => {
    it('skips the database when there are no profiles', async () => {
      await expect(consultantsQuery.findActiveSpecialties([])).resolves.toEqual(
        [],
      );

      expect(dataSource.query).not.toHaveBeenCalled();
    });

    it('loads active specialties for all profiles in one query', async () => {
      await consultantsQuery.findActiveSpecialties(['p1', 'p2']);

      const { sql, params } = lastCall();

      expect(dataSource.query).toHaveBeenCalledTimes(1);
      expect(sql).toContain('link.consultant_profile_id = ANY($1::uuid[])');
      expect(sql).toContain('specialty.is_active = TRUE');
      expect(params).toEqual([['p1', 'p2']]);
    });
  });
});

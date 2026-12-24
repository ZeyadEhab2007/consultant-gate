import { assertSeedTargetAllowed } from './seed-target.guard';

describe('assertSeedTargetAllowed', () => {
  it('allows the local development database', () => {
    expect(() =>
      assertSeedTargetAllowed({
        nodeEnv: 'development',
        dbHost: 'localhost',
        dbName: 'consultant_gate',
      }),
    ).not.toThrow();
  });

  it('allows the local test database', () => {
    expect(() =>
      assertSeedTargetAllowed({
        nodeEnv: 'test',
        dbHost: '127.0.0.1',
        dbName: 'consultant_gate_test',
      }),
    ).not.toThrow();
  });

  it.each([
    { nodeEnv: 'production', dbHost: 'localhost', dbName: 'consultant_gate' },
    {
      nodeEnv: 'development',
      dbHost: 'db.example.com',
      dbName: 'consultant_gate',
    },
    { nodeEnv: 'development', dbHost: 'localhost', dbName: 'production' },
    { nodeEnv: 'test', dbHost: 'localhost', dbName: 'consultant_gate' },
  ])('rejects a disallowed target: %o', (config) => {
    expect(() => assertSeedTargetAllowed(config)).toThrow(
      'Seeding is only allowed against the designated local development or test database.',
    );
  });
});

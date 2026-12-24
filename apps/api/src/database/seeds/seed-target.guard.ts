interface SeedTargetConfig {
  nodeEnv?: string;
  dbHost?: string;
  dbName?: string;
}

const allowedHosts = new Set(['localhost', '127.0.0.1', '::1']);

const allowedTargets = {
  development: 'consultant_gate',
  test: 'consultant_gate_test',
};

export function assertSeedTargetAllowed(
  config: SeedTargetConfig = {
    nodeEnv: process.env.NODE_ENV,
    dbHost: process.env.DB_HOST,
    dbName: process.env.DB_NAME,
  },
): void {
  const expectedDatabase =
    config.nodeEnv === 'development'
      ? allowedTargets.development
      : config.nodeEnv === 'test'
        ? allowedTargets.test
        : undefined;

  if (
    !expectedDatabase ||
    config.dbName !== expectedDatabase ||
    !allowedHosts.has(config.dbHost ?? '')
  ) {
    throw new Error(
      'Seeding is only allowed against the designated local development or test database.',
    );
  }
}

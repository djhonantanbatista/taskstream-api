import { registerAs } from '@nestjs/config';
import { config as dotenvConfig } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';

dotenvConfig({ path: '.env' });

function buildTypeOrmConfig(): DataSourceOptions {
  const useSsl =
    process.env.DB_SSL === 'true' ||
    process.env.DATABASE_URL?.includes('sslmode=require');

  const base: DataSourceOptions = {
    type: 'postgres',
    schema: 'public',
    entities: ['dist/**/*.entity.js'],
    migrations: ['dist/migrations/*.js'],
    synchronize: false,
    migrationsRun: true,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  };

  if (process.env.DATABASE_URL) {
    // node-pg does not need channel_binding; Neon may append it in dashboard URLs
    const url = process.env.DATABASE_URL.replace(
      /([?&])channel_binding=require&?/g,
      '$1',
    ).replace(/[?&]$/, '');

    return {
      ...base,
      url,
    };
  }

  return {
    ...base,
    host: process.env.DB_HOST ?? 'localhost',
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432,
    username: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'tasksdb',
  };
}

const config = buildTypeOrmConfig();

export default registerAs('typeorm', () => config);
export const connectionSource = new DataSource(config);

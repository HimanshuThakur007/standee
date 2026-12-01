import dotenv from 'dotenv';
import path from 'path';

// Load .env relative to current file directory (__dirname is dist/config or src/config)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config();

export const ENV = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',

  // MS SQL Server Configuration
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_USER: process.env.DB_USER || 'sa',
  DB_PASS: process.env.DB_PASS || process.env.DB_PASSWORD || 'YourPassword123!',
  DB_NAME: process.env.DB_NAME || 'standee_db',
  DB_PORT: process.env.DB_PORT || 1433,

  // Calculated Prisma DB URL (MSSQL syntax matching latest-pos backend)
  get DATABASE_URL(): string {
    return (
      process.env.DATABASE_URL ||
      `sqlserver://${this.DB_HOST}:${this.DB_PORT};database=${this.DB_NAME};user=${this.DB_USER};password=${this.DB_PASS};encrypt=false;trustServerCertificate=true;`
    );
  },
};

process.env.DATABASE_URL = ENV.DATABASE_URL;

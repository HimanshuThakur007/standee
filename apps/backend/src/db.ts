import { PrismaClient } from '@prisma/client';
import { ENV } from './config/env.js';

export const prisma = new PrismaClient({
  log: ['warn', 'error'],
});

export async function connectDb() {
  let connected = false;
  let attempts = 0;
  while (!connected && attempts < 5) {
    attempts++;
    try {
      await prisma.$connect();
      connected = true;
      console.log('✅ Connected to MS SQL Server database via Prisma ORM successfully');
    } catch (error: any) {
      console.error(`❌ Prisma DB connection attempt ${attempts} failed: ${error.message}`);
      if (attempts < 5) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }
}

export default prisma;

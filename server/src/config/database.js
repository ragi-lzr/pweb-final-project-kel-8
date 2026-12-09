// Satu PrismaClient dipakai bersama oleh seluruh modul.
// Prisma 7 tersambung ke PostgreSQL lewat "driver adapter" (@prisma/adapter-pg).
// Client hasil `npx prisma generate` ada di server/generated/prisma (berformat .ts),
// karena itu server dijalankan dengan flag --experimental-strip-types (lihat package.json).
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.ts';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

const prisma = new PrismaClient({ adapter });

export default prisma;

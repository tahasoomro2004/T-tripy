// src/lib/prisma.js
import { PrismaClient } from '@prisma/client';


// This function creates a new Prisma Client instance.
const prismaClientSingleton = () => {
  return new PrismaClient();
};

// In development, Next.js's hot-reloading can create many Prisma Client instances,
// exhausting your database connections. This code stores the client on a global
// object to ensure only one instance is created.
const globalForPrisma = globalThis;
const prisma = globalForPrisma.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
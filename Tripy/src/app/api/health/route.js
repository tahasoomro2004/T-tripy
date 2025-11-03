// src/app/api/health/route.js
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Using '@/' alias to point to the 'src' folder

/**
 * This function handles GET requests to /api/health.
 * It's an async function because database queries are asynchronous.
 */
export async function GET(request) {
  try {
    // We'll run a very simple, raw SQL query to the database.
    // 'SELECT 1' is a standard way to "ping" a database to check if it's alive.
    // If this query succeeds, we know our connection is working.
    await prisma.$queryRaw`SELECT 1`;

    // If the query was successful, return a JSON response with a 200 OK status.
    return NextResponse.json({
      success: true,
      message: 'API is healthy and database connection is successful! 🎉',
    }, { status: 200 });

  } catch (error) {
    // If the prisma query fails, it will throw an error which we catch here.
    console.error('Database connection failed:', error);

    // Return a JSON response with a 500 Internal Server Error status.
    return NextResponse.json({
      success: false,
      error: {
        message: 'API is down or cannot connect to the database.',
        code: 'DATABASE_CONNECTION_ERROR',
      },
    }, { status: 500 });
  }
}
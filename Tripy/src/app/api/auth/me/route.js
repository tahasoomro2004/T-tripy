// src/app/api/auth/me/route.js

import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware/auth';
import prisma from '@/lib/prisma';

/**
 * This is the base handler for our route.
 * It's wrapped by 'withAuth' which provides the 'context.user' object.
 */
async function getMeHandler(request, context) {
  try {
    // 1. Get the user payload from the context (provided by withAuth)
    const { user } = request;

    // 2. Fetch the user from the database to get fresh, full data
    const userFromDb = await prisma.user.findUnique({
      where: {
        id: user.userId, // 'userId' comes from the JWT payload
      },
      include: {
        profile: true, // Include the user's profile data
      },
    });

    // 3. Handle case where user might not exist in DB (e.g., deleted)
    if (!userFromDb) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'User not found.' },
      }, { status: 404 });
    }

    // 4. Remove the password hash before sending the response
    const { password_hash: _, ...userWithoutPassword } = userFromDb;

    // 5. Return the user data
    return NextResponse.json({
      success: true,
      data: userWithoutPassword,
    }, { status: 200 });

  } catch (error) {
    console.error('Error fetching user profile:', error);
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred.' },
    }, { status: 500 });
  }
}

// --- This is the key part! ---
// We export the 'GET' method, wrapping our handler with the 'withAuth' middleware.
// 'withAuth' runs first, then 'getMeHandler' runs only if auth is successful.
export const GET = withAuth(getMeHandler);
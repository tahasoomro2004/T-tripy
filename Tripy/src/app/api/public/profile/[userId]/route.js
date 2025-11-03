// src/app/api/profile/[userId]/route.js

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// --- GET Handler ---
// @desc:   Get a user's public profile
// @route:  GET /api/profile/[userId]
// @access: Public
export async function GET(request, { params }) {
  try {
    // 1. Get the 'userId' from the URL parameters
    const { userId } = await params; // ✅ FIX: 'params' must be awaited in Next.js 15+

    if (!userId) {
      return NextResponse.json({
        success: false, error: { code: 'BAD_REQUEST', message: 'User ID is required.' }
      }, { status: 400 });
    }

    // 2. Fetch the profile from the database
    const profile = await prisma.profile.findUnique({
      where: {
        userId: userId,
      },
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        bio: true,
        userId: true, 
        agencyProfile: {
          select: {
            companyName: true,
            description: true,
            verificationStatus: true,
          }
        },
      }
    });

    // 3. Check if the profile was found
    if (!profile) {
      return NextResponse.json({
        success: false, error: { code: 'NOT_FOUND', message: 'Profile not found.' }
      }, { status: 404 });
    }

    // 4. Return the public profile data
    return NextResponse.json({ success: true, data: profile }, { status: 200 });

  } catch (error) {
    console.error('Error fetching public profile:', error);
    if (error.code === 'P2023') {
       return NextResponse.json({
        success: false, error: { code: 'BAD_REQUEST', message: 'Invalid User ID format.' }
      }, { status: 400 });
    }
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch profile.' }
    }, { status: 500 });
  }
}
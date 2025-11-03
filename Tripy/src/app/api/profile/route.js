// src/app/api/profile/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withAuth } from '@/lib/middleware/auth';

// --- Validation Schema for PUT request ---
// All fields are optional. The user can update one, some, or all.
const profileUpdateSchema = z.object({
  fullName: z.string().min(3, 'Full name must be at least 3 characters').optional(),
  phone: z.string().optional(),
  avatarUrl: z.string().url('Must be a valid URL').optional(),
  bio: z.string().max(500, 'Bio must be 500 characters or less').optional(),
});

// --- GET Handler ---
// @desc:   Get the logged-in user's own profile
// @route:  GET /api/profile
// @access: Private (Requires login)
async function getProfile(request, context) {
  try {
    const { user } = request; // 'user' is attached by withAuth

    // Find the profile linked to the logged-in user
    const profile = await prisma.profile.findUnique({
      where: {
        userId: user.userId,
      },
      include: {
        // Also include the user's email and role from the User table
        user: {
          select: {
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });

    if (!profile) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Profile not found.' },
      }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: profile }, { status: 200 });

  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to fetch profile.' },
    }, { status: 500 });
  }
}

// --- PUT Handler ---
// @desc:   Update the logged-in user's own profile
// @route:  PUT /api/profile
// @access: Private (Requires login)
async function updateProfile(request, context) {
  try {
    const { user } = request; // 'user' is attached by withAuth
    const body = await request.json();

    // 1. Validate the incoming data
    const validation = profileUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: validation.error.flatten().fieldErrors,
        },
      }, { status: 400 });
    }

    // 2. Update the profile in the database
    const updatedProfile = await prisma.profile.update({
      where: {
        userId: user.userId,
      },
      data: validation.data, // 'data' contains only the validated fields
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully.',
      data: updatedProfile,
    }, { status: 200 });

  } catch (error) {
    console.error('Error updating profile:', error);
    // P2025 is the code for "Record to update not found"
    if (error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Profile not found.' },
      }, { status: 404 });
    }
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to update profile.' },
    }, { status: 500 });
  }
}

// --- Export the wrapped handlers ---
export const GET = withAuth(getProfile);
export const PUT = withAuth(updateProfile);
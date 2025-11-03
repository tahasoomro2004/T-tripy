// src/app/api/profile/admin/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';

// Validation schema for admin-specific data
const adminProfileSchema = z.object({
  permissions: z.string().max(1000, 'Permissions string is too long').optional(),
});

/**
 * Helper function to get the main profileId from the logged-in user's context
 */
async function getMainProfileId(userId) {
  const profile = await prisma.profile.findUnique({
    where: { userId: userId },
    select: { id: true },
  });
  return profile?.id;
}

// --- GET Handler ---
// @desc:   Get the logged-in admin's specific profile
// @route:  GET /api/profile/admin
// @access: Private (ADMIN role only)
async function getAdminProfile(request, context) {
  try {
    const { user } = request; // 'user' is from withAuth (inside withRole)
    
    // 1. Get the user's main profile ID
    const profileId = await getMainProfileId(user.userId);
    if (!profileId) {
      return NextResponse.json({
        success: false, error: { code: 'NOT_FOUND', message: 'Main profile not found.' }
      }, { status: 404 });
    }

    // 2. Find the admin-specific profile
    const adminProfile = await prisma.adminProfile.findUnique({
      where: { profileId: profileId },
    });

    // Returns the profile or `null` if it doesn't exist
    return NextResponse.json({ success: true, data: adminProfile }, { status: 200 });

  } catch (error) {
    console.error('Error fetching admin profile:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch admin profile.' }
    }, { status: 500 });
  }
}

// --- PUT Handler ---
// @desc:   Create or update the logged-in admin's specific profile
// @route:  PUT /api/profile/admin
// @access: Private (ADMIN role only)
async function updateAdminProfile(request, context) {
  try {
    const { user } = request;
    const body = await request.json();

    // 1. Validate input
    const validation = adminProfileSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }

    // 2. Get the user's main profile ID
    const profileId = await getMainProfileId(user.userId);
    if (!profileId) {
      return NextResponse.json({
        success: false, error: { code: 'NOT_FOUND', message: 'Main profile not found.' }
      }, { status: 404 });
    }

    // 3. Use 'upsert' to create or update the profile
    const adminProfile = await prisma.adminProfile.upsert({
      where: { profileId: profileId },
      update: validation.data,
      create: {
        ...validation.data,
        profileId: profileId, // Link to the main profile
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Admin profile updated successfully.',
      data: adminProfile,
    }, { status: 200 });

  } catch (error) {
    console.error('Error updating admin profile:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update admin profile.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handlers ---
// Only users with the 'ADMIN' role can access these.
export const GET = withRole(['ADMIN'])(getAdminProfile);
export const PUT = withRole(['ADMIN'])(updateAdminProfile);

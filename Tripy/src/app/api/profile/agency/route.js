// src/app/api/profile/agency/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';

// Validation schema for agency-specific data
const agencyProfileSchema = z.object({
  companyName: z.string().min(3, 'Company name must be at least 3 characters'),
  description: z.string().max(1000, 'Description must be 1000 characters or less').optional(),
  businessLicense: z.string().max(255, 'Business license info is too long').optional(),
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
// @desc:   Get the logged-in agency's specific profile
// @route:  GET /api/profile/agency
// @access: Private (AGENCY role only)
async function getAgencyProfile(request, context) {
  try {
    const { user } = request; // 'user' is from withAuth (inside withRole)
    
    // 1. Get the user's main profile ID
    const profileId = await getMainProfileId(user.userId);
    if (!profileId) {
      return NextResponse.json({
        success: false, error: { code: 'NOT_FOUND', message: 'Main profile not found.' }
      }, { status: 404 });
    }

    // 2. Find the agency-specific profile
    const agencyProfile = await prisma.agencyProfile.findUnique({
      where: { profileId: profileId },
    });

    // Returns the profile or `null` if it doesn't exist
    return NextResponse.json({ success: true, data: agencyProfile }, { status: 200 });

  } catch (error) {
    console.error('Error fetching agency profile:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch agency profile.' }
    }, { status: 500 });
  }
}

// --- PUT Handler ---
// @desc:   Create or update the logged-in agency's specific profile
// @route:  PUT /api/profile/agency
// @access: Private (AGENCY role only)
async function updateAgencyProfile(request, context) {
  try {
    const { user } = request;
    const body = await request.json();

    // 1. Validate input
    const validation = agencyProfileSchema.safeParse(body);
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
    const agencyProfile = await prisma.agencyProfile.upsert({
      where: { profileId: profileId },
      update: validation.data,
      create: {
        ...validation.data,
        profileId: profileId, // Link to the main profile
        // verificationStatus defaults to PENDING per your schema
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Agency profile updated successfully.',
      data: agencyProfile,
    }, { status: 200 });

  } catch (error)
 {
    console.error('Error updating agency profile:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update agency profile.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handlers ---
// Only users with the 'AGENCY' role can access these.
export const GET = withRole(['AGENCY'])(getAgencyProfile);
export const PUT = withRole(['AGENCY'])(updateAgencyProfile);
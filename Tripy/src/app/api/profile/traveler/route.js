// src/app/api/profile/traveler/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';

// Validation schema for traveler-specific data
const travelerProfileSchema = z.object({
  preferences: z.string().max(500, 'Preferences must be 500 characters or less').optional(),
  emergencyContact: z.string().max(100, 'Emergency contact must be 100 characters or less').optional(),
});

/**
 * Helper function to get the main profileId from the logged-in user's context
 */
async function getMainProfileId(userId) {
  const profile = await prisma.profile.findUnique({
    where: { userId: userId },
    select: { id: true }, // We only need the ID
  });
  return profile?.id;
}

// --- GET Handler ---
// @desc:   Get the logged-in traveler's specific profile
// @route:  GET /api/profile/traveler
// @access: Private (TRAVELER role only)
async function getTravelerProfile(request, context) {
  try {
    const { user } = request; // 'user' is from withAuth (inside withRole)
    
    // 1. Get the user's main profile ID
    const profileId = await getMainProfileId(user.userId);
    if (!profileId) {
      return NextResponse.json({
        success: false, error: { code: 'NOT_FOUND', message: 'Main profile not found.' }
      }, { status: 404 });
    }

    // 2. Find the traveler-specific profile linked to the main profile
    const travelerProfile = await prisma.travelerProfile.findUnique({
      where: { profileId: profileId },
    });

    // It's not an error if it's not found; it just means they haven't created one.
    // We return the data (which will be `null` if not found).
    return NextResponse.json({ success: true, data: travelerProfile }, { status: 200 });

  } catch (error) {
    console.error('Error fetching traveler profile:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch traveler profile.' }
    }, { status: 500 });
  }
}

// --- PUT Handler ---
// @desc:   Create or update the logged-in traveler's specific profile
// @route:  PUT /api/profile/traveler
// @access: Private (TRAVELER role only)
async function updateTravelerProfile(request, context) {
  try {
    const { user } = request;
    const body = await request.json();

    // 1. Validate input
    const validation = travelerProfileSchema.safeParse(body);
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
    // - where: How to find the record
    // - update: What to do if found
    // - create: What to do if not found
    const travelerProfile = await prisma.travelerProfile.upsert({
      where: { profileId: profileId },
      update: validation.data,
      create: {
        ...validation.data,
        profileId: profileId, // Link it to the main profile
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Traveler profile updated successfully.',
      data: travelerProfile,
    }, { status: 200 });

  } catch (error) {
    console.error('Error updating traveler profile:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update traveler profile.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handlers ---
// Only users with the 'TRAVELER' role can access these.
export const GET = withRole(['TRAVELER'])(getTravelerProfile);
export const PUT = withRole(['TRAVELER'])(updateTravelerProfile);
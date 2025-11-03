// src/app/api/tours/[tourId]/inclusions/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { Prisma } from '@prisma/client';

// Zod schema for inclusions/exclusions (arrays of strings)
const inclusionsSchema = z.object({
  inclusions: z.array(z.string()).optional().default([]),
  exclusions: z.array(z.string()).optional().default([]),
});

// --- PUT Handler ---
// @desc:   Create or update the inclusions for a tour
// @route:  PUT /api/tours/[tourId]/inclusions
// @access: Private (AGENCY owner only)
async function upsertInclusions(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = inclusionsSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }
    
    // 3. Check Ownership
    // Verify the tour exists and belongs to the logged-in agency.
    const tour = await prisma.tourPackage.findFirst({
      where: {
        id: tourId,
        agencyId: user.userId, // <-- OWNERSHIP CHECK!
      },
      select: { id: true }
    });

    if (!tour) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found or you do not have permission.' },
      }, { status: 404 });
    }

    // 4. Use 'upsert' to create or update the inclusions
    // This will find the TourInclusions by its unique tourPackageId
    // If it finds it, it updates it.
    // If it doesn't find it, it creates it.
    const { inclusions, exclusions } = validation.data;
    
    const upsertedInclusions = await prisma.tourInclusions.upsert({
      where: {
        tourPackageId: tourId, // Find by the unique relation
      },
      update: {
        inclusions: inclusions,
        exclusions: exclusions,
      },
      create: {
        inclusions: inclusions,
        exclusions: exclusions,
        tourPackageId: tourId, // Link to the tour
      }
    });

    // 5. Return success
    return NextResponse.json({
      success: true,
      message: 'Tour inclusions updated successfully.',
      data: upsertedInclusions
    }, { status: 200 });

  } catch (error) {
    console.error('Update inclusions error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update inclusions.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const PUT = withRole(['AGENCY'])(upsertInclusions);
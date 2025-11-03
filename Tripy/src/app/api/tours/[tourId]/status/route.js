// src/app/api/tours/[tourId]/status/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { Prisma, TourStatus } from '@prisma/client';

// Zod schema to validate the new status
// It must be one of the values from the TourStatus enum
const statusSchema = z.object({
  status: z.nativeEnum(TourStatus),
});

// --- PUT Handler ---
// @desc:   Update the status of a tour (e.g., DRAFT -> PUBLISHED)
// @route:  PUT /api/tours/[tourId]/status
// @access: Private (AGENCY owner only)
async function updateTourStatus(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = statusSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }
    
    // 3. Update the tour *and* verify ownership
    const updatedTour = await prisma.tourPackage.update({
      where: {
        id: tourId,
        agencyId: user.userId, // <-- OWNERSHIP CHECK!
      },
      data: {
        status: validation.data.status, // Set the new status
      },
    });

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: `Tour status updated to ${updatedTour.status}.`,
      data: updatedTour
    }, { status: 200 });

  } catch (error) {
    console.error('Update tour status error:', error);
    
    // Handle "Record not found" (wrong ID or not owner)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found or you do not have permission.' }
      }, { status: 404 });
    }

    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update tour status.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const PUT = withRole(['AGENCY'])(updateTourStatus);
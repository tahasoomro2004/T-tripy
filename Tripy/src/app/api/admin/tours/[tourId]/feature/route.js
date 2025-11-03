// src/app/api/admin/tours/[tourId]/feature/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { Prisma } from '@prisma/client';

// Zod schema to validate the new status
const featureSchema = z.object({
  isFeatured: z.boolean(),
});

// --- PUT Handler ---
// @desc:   Update a tour's 'isFeatured' status
// @route:  PUT /api/admin/tours/[tourId]/feature
// @access: Private (ADMIN only)
async function updateFeatureStatus(request, context) {
  try {
    // 1. Get user (for middleware) and params
    const { user } = request; // To confirm role
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = featureSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }
    
    // 3. Update the tour
    // No ownership check needed, as ADMIN has universal permission
    const updatedTour = await prisma.tourPackage.update({
      where: {
        id: tourId,
      },
      data: {
        isFeatured: validation.data.isFeatured,
      },
    });

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: `Tour feature status updated to ${updatedTour.isFeatured}.`,
      data: updatedTour
    }, { status: 200 });

  } catch (error) {
    console.error('Update feature status error:', error);
    
    // Handle "Record not found"
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found.' }
      }, { status: 404 });
    }

    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update tour status.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const PUT = withRole(['ADMIN'])(updateFeatureStatus);
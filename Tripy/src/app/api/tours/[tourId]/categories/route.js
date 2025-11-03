// src/app/api/tours/[tourId]/categories/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { Prisma } from '@prisma/client';

// Zod schema for updating categories
const categoriesSchema = z.object({
  categories: z.array(z.string()).optional().default([]),
});

// --- PUT Handler ---
// @desc:   Update the categories for a tour
// @route:  PUT /api/tours/[tourId]/categories
// @access: Private (AGENCY owner only)
async function updateCategories(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = categoriesSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }
    
    // 3. Update the tour *and* verify ownership
    // We can do this in one atomic operation
    const updatedTour = await prisma.tourPackage.update({
      where: {
        id: tourId,
        agencyId: user.userId, // <-- OWNERSHIP CHECK!
      },
      data: {
        categories: validation.data.categories, // Set the new array
      },
    });

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: 'Tour categories updated successfully.',
      data: updatedTour
    }, { status: 200 });

  } catch (error) {
    console.error('Update categories error:', error);
    
    // Prisma's "Record to update not found"
    // Triggers if the tourId is wrong OR the user is not the owner.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found or you do not have permission.' }
      }, { status: 404 });
    }

    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update categories.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const PUT = withRole(['AGENCY'])(updateCategories);
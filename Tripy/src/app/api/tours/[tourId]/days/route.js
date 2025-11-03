// src/app/api/tours/[tourId]/days/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';

// Zod schema for creating a new itinerary day
const daySchema = z.object({
  dayNumber: z.number().int().positive('Day number must be a positive integer'),
  title: z.string().min(3, 'Title is required'),
  description: z.string().max(1000, 'Description is too long').optional(),
});

// --- POST Handler ---
// @desc:   Add an itinerary day to a specific tour
// @route:  POST /api/tours/[tourId]/days
// @access: Private (AGENCY owner only)
async function addItineraryDay(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = daySchema.safeParse(body);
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
      select: { id: true } // We only need to know if it exists
    });

    if (!tour) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found or you do not have permission.' },
      }, { status: 404 });
    }

    // 4. Create the new itinerary day
    const { dayNumber, title, description } = validation.data;

    const newDay = await prisma.tourItineraryDay.create({
      data: {
        dayNumber: dayNumber,
        title: title,
        description: description,
        tourPackageId: tourId, // Link to the tour
      }
    });

    // 5. Return success
    return NextResponse.json({
      success: true,
      message: `Day ${dayNumber} added to tour.`,
      data: newDay
    }, { status: 201 });

  } catch (error) {
    console.error('Add itinerary day error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to add itinerary day.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const POST = withRole(['AGENCY'])(addItineraryDay);
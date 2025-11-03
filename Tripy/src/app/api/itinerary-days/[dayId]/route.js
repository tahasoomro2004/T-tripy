// src/app/api/itinerary-days/[dayId]/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { Prisma } from '@prisma/client';

// Zod schema for *updating* a day. All fields are optional.
const dayUpdateSchema = z.object({
  dayNumber: z.number().int().positive('Day number must be a positive integer').optional(),
  title: z.string().min(3, 'Title is required').optional(),
  description: z.string().max(1000, 'Description is too long').optional(),
});

// --- PUT Handler ---
// @desc:   Update a specific itinerary day
// @route:  PUT /api/itinerary-days/[dayId]
// @access: Private (AGENCY owner only)
async function updateItineraryDay(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { dayId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = dayUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }

    // 3. Update the day *and* verify ownership atomically
    // This single query is faster and more secure.
    const updatedDay = await prisma.tourItineraryDay.update({
      where: {
        id: dayId,
        tourPackage: {
          agencyId: user.userId, // <-- OWNERSHIP CHECK!
        },
      },
      data: validation.data,
    });

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: `Day ${updatedDay.dayNumber} updated successfully.`,
      data: updatedDay
    }, { status: 200 });

  } catch (error) {
    console.error('Update itinerary day error:', error);

    // Prisma's "Record to update not found"
    // This triggers if the dayId is wrong OR the user doesn't own the tour.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Itinerary day not found or you do not have permission to edit it.' }
      }, { status: 404 });
    }

    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update itinerary day.' }
    }, { status: 500 });
  }
}
 
// --- DELETE Handler ---
// @desc:   Delete a specific itinerary day
// @route:  DELETE /api/itinerary-days/[dayId]
// @access: Private (AGENCY owner only)
async function deleteItineraryDay(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { dayId } = await params; // Next.js 15+

    // 2. Delete the day *and* verify ownership atomically
    const deleteResult = await prisma.tourItineraryDay.deleteMany({
      where: {
        id: dayId,
        tourPackage: {
          agencyId: user.userId, // <-- OWNERSHIP CHECK!
        },
      },
    });

    // 3. Check if anything was actually deleted
    if (deleteResult.count === 0) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Itinerary day not found or you do not have permission to delete it.' }
      }, { status: 404 });
    }

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: 'Itinerary day deleted successfully.',
    }, { status: 200 });

  } catch (error) {
    console.error('Delete itinerary day error:', error);
    
    // Handle specific errors like an invalid ID format
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2023') {
       return NextResponse.json({
        success: false, error: { code: 'BAD_REQUEST', message: 'Invalid Itinerary Day ID format.' }
      }, { status: 400 });
    }

    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to delete itinerary day.' }
    }, { status: 500 });
  }
}
 
// --- Export the wrapped handlers ---
export const PUT = withRole(['AGENCY'])(updateItineraryDay);
export const DELETE = withRole(['AGENCY'])(deleteItineraryDay);
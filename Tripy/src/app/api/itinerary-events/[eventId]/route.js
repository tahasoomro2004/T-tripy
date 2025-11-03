// src/app/api/itinerary-events/[eventId]/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { EventType, Prisma } from '@prisma/client';

// Zod schema for updating an event (all fields optional)
const eventUpdateSchema = z.object({
  title: z.string().min(3, 'Title is required').optional(),
  description: z.string().max(1000, 'Description is too long').optional(),
  startTime: z.string().max(10, 'Start time is invalid').optional(),
  eventType: z.nativeEnum(EventType).optional(),
  eventData: z.any().optional(),
});

// --- PUT Handler ---
// @desc:   Update a specific itinerary event
// @route:  PUT /api/itinerary-events/[eventId]
// @access: Private (AGENCY owner only)
async function updateItineraryEvent(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { eventId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = eventUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }

    // 3. Update the event *and* verify ownership
    const updatedEvent = await prisma.itineraryEvent.update({
      where: {
        id: eventId,
        day: { // Check the parent day
          tourPackage: { // Check the day's parent tour
            agencyId: user.userId, // <-- OWNERSHIP CHECK!
          },
        },
      },
      data: validation.data,
    });

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: 'Itinerary event updated successfully.',
      data: updatedEvent
    }, { status: 200 });

  } catch (error) {
    console.error('Update itinerary event error:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Event not found or you do not have permission to edit it.' }
      }, { status: 404 });
    }
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update itinerary event.' }
    }, { status: 500 });
  }
}

// --- DELETE Handler ---
// @desc:   Delete a specific itinerary event
// @route:  DELETE /api/itinerary-events/[eventId]
// @access: Private (AGENCY owner only)
async function deleteItineraryEvent(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { eventId } = await params; // Next.js 15+

    // 2. Delete the event *and* verify ownership atomically
    const deleteResult = await prisma.itineraryEvent.deleteMany({
      where: {
        id: eventId,
        day: { // Check the parent day
          tourPackage: { // Check the day's parent tour
            agencyId: user.userId, // <-- OWNERSHIP CHECK!
          },
        },
      },
    });

    // 3. Check if anything was actually deleted
    if (deleteResult.count === 0) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Event not found or you do not have permission to delete it.' }
      }, { status: 404 });
    }

    // 4. Return success
    return NextResponse.json({
      success: true,
      message: 'Itinerary event deleted successfully.',
    }, { status: 200 });

  } catch (error) {
    console.error('Delete itinerary event error:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2023') {
       return NextResponse.json({
        success: false, error: { code: 'BAD_REQUEST', message: 'Invalid Event ID format.' }
      }, { status: 400 });
    }
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to delete itinerary event.' }
    }, { status: 500 });
  }
}
 
// --- Export the wrapped handlers ---
export const PUT = withRole(['AGENCY'])(updateItineraryEvent);
export const DELETE = withRole(['AGENCY'])(deleteItineraryEvent);
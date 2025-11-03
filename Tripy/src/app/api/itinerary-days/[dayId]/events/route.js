// src/app/api/itinerary-days/[dayId]/events/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { EventType } from '@prisma/client';

// Zod schema for creating a new event
const eventSchema = z.object({
  title: z.string().min(3, 'Title is required'),
  description: z.string().max(1000, 'Description is too long').optional(),
  startTime: z.string().max(10, 'Start time is invalid').optional(),
  eventType: z.nativeEnum(EventType), // Use the enum from Prisma
  eventData: z.any().optional(), // For JSON data like hotel info
});

// --- POST Handler ---
// @desc:   Add an event to a specific itinerary day
// @route:  POST /api/itinerary-days/[dayId]/events
// @access: Private (AGENCY owner only)
async function addItineraryEvent(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { dayId } = await params; // Next.js 15+

    // 2. Validate input
    const body = await request.json();
    const validation = eventSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }

    // 3. Check Ownership
    // Find the parent day *and* check that its parent tour belongs to the user
    const parentDay = await prisma.tourItineraryDay.findFirst({
      where: {
        id: dayId,
        tourPackage: {
          agencyId: user.userId, // <-- OWNERSHIP CHECK!
        },
      },
      select: { id: true } // We only need to know if it exists
    });

    if (!parentDay) {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Itinerary day not found or you do not have permission.' },
      }, { status: 404 });
    }

    // 4. Create the new itinerary event
    const { title, description, startTime, eventType, eventData } = validation.data;

    const newEvent = await prisma.itineraryEvent.create({
      data: {
        title,
        description,
        startTime,
        eventType,
        eventData,
        dayId: dayId, // Link to the parent day
      }
    });

    // 5. Return success
    return NextResponse.json({
      success: true,
      message: 'Itinerary event added successfully.',
      data: newEvent
    }, { status: 201 });

  } catch (error) {
    console.error('Add itinerary event error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to add itinerary event.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const POST = withRole(['AGENCY'])(addItineraryEvent);
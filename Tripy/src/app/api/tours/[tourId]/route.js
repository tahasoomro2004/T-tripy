// src/app/api/tours/[tourId]/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { Prisma, TourStatus } from '@prisma/client';

// --- Zod schema for PUT (Update Tour) ---
const tourUpdateSchema = z.object({
  title: z.string().min(5).optional(),
  description: z.string().min(20).optional(),
  destination: z.string().min(3).optional(),
  price: z.number().positive().optional(),
  durationDays: z.number().int().positive().optional(),
  maxTravelers: z.number().int().positive().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
}).refine(data => {
  if (data.startDate && data.endDate) {
    return new Date(data.endDate) > new Date(data.startDate);
  }
  return true;
}, {
  message: 'End date must be after start date',
  path: ['endDate'],
});

// --- 🌟 NEW 🌟 GET Handler ---
// @desc:   Get a single public tour's details
// @route:  GET /api/tours/[tourId]
// @access: Public
async function getPublicTour(request, context) {
  try {
    // 1. Get params
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Fetch the tour from the database
    const tour = await prisma.tourPackage.findFirst({
      where: {
        id: tourId,
        status: TourStatus.PUBLISHED, // CRITICAL: Only show published tours
      },
      include: {
        // Include the agency's public profile
        agency: {
          select: {
            profile: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                bio: true,
                agencyProfile: {
                  select: {
                    companyName: true,
                    description: true,
                    verificationStatus: true,
                  }
                }
              }
            }
          }
        },
        // Include the inclusions/exclusions
        inclusions: true,
        // Include the full, structured itinerary
        itinerary: {
          orderBy: { dayNumber: 'asc' }, // Order days 1, 2, 3...
          include: {
            events: {
              orderBy: { startTime: 'asc' }, // Order events by time
            }
          }
        }
      }
    });

    // 3. Check if tour was found
    if (!tour) {
      return NextResponse.json({
        success: false, error: { code: 'NOT_FOUND', message: 'Published tour not found.' }
      }, { status: 404 });
    }

    // 4. Return the complete tour object
    return NextResponse.json({ success: true, data: tour }, { status: 200 });

  } catch (error) {
    console.error('Get public tour error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch tour.' }
    }, { status: 500 });
  }
}

// --- PUT Handler (Existing) ---
// @desc:   Update a specific tour package
// @route:  PUT /api/tours/[tourId]
// @access: Private (AGENCY owner only)
async function updateTour(request, context) {
  try {
    const { params } = context;
    const { tourId } = await params; // Next.js 15+
    const { user } = request;         // Get user from request
    const body = await request.json();

    const validation = tourUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors }
      }, { status: 400 });
    }

    const updatedTour = await prisma.tourPackage.update({
      where: {
        id: tourId,
        agencyId: user.userId, // <-- OWNERSHIP CHECK!
      },
      data: validation.data,
    });

    return NextResponse.json({
      success: true,
      message: 'Tour updated successfully.',
      data: updatedTour
    }, { status: 200 });

  } catch (error) {
    console.error('Tour update error:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Tour not found or you do not have permission to edit it.' }
      }, { status: 404 });
    }
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to update tour.' }
    }, { status: 500 });
  }
}

// --- Export BOTH handlers ---
export const GET = getPublicTour;
export const PUT = withRole(['AGENCY'])(updateTour);
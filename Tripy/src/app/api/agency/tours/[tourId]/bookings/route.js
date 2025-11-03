// src/app/api/agency/tours/[tourId]/bookings/route.js

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';

// --- GET Handler ---
// @desc:   Get all bookings for a specific tour owned by the agency
// @route:  GET /api/agency/tours/[tourId]/bookings
// @access: Private (AGENCY owner only)
async function getTourBookings(request, context) {
  try {
    // 1. Get user and params
    const { user } = request;
    const { params } = context;
    const { tourId } = await params; // Next.js 15+

    // 2. Check Ownership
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

    // 3. Fetch all bookings for this tour
    const bookings = await prisma.booking.findMany({
      where: {
        tourPackageId: tourId,
      },
      // Include the traveler's profile data with the booking!
      include: {
        traveler: {
          select: {
            email: true,
            profile: {
              select: {
                fullName: true,
                phone: true,
                avatarUrl: true,
              }
            }
          }
        }
      },
      orderBy: {
        bookingDate: 'asc', // Show the earliest bookings first
      }
    });

    // 4. Return the list of bookings (guest list)
    return NextResponse.json({
      success: true,
      data: bookings
    }, { status: 200 });

  } catch (error) {
    console.error('Get tour bookings error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch tour bookings.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const GET = withRole(['AGENCY'])(getTourBookings);
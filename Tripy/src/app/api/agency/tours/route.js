// src/app/api/agency/tours/route.js

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { withRole } from '@/lib/middleware/rbac';
import { TourStatus } from '@prisma/client';

// --- GET Handler ---
// @desc:   Get all tours for the logged-in agency
// @route:  GET /api/agency/tours
// @access: Private (AGENCY only)
async function getAgencyTours(request, context) {
  try {
    // 1. Get user
    const { user } = request;
    
    // 2. Get query params from the URL (for filtering)
    // We use request.nextUrl.searchParams to get URL params in the App Router
    const { searchParams } = request.nextUrl;
    const status = searchParams.get('status');

    // 3. Build the 'where' clause for Prisma
    const whereClause = {
      agencyId: user.userId, // <-- The main security filter
    };

    // 4. Add status to the filter *only if* it was provided and is valid
    if (status && TourStatus[status]) {
      whereClause.status = status;
    }

    // 5. Fetch the tours from the database
    const tours = await prisma.tourPackage.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc', // Show newest tours first
      },
      // Optionally include related data if you need it for the dashboard
      include: {
        _count: {
          select: { bookings: true }, // Get a count of bookings for each tour
        },
      },
    });

    // 6. Return the list of tours
    return NextResponse.json({
      success: true,
      data: tours
    }, { status: 200 });

  } catch (error) {
    console.error('Get agency tours error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch tours.' }
    }, { status: 500 });
  }
}

// --- Export the wrapped handler ---
export const GET = withRole(['AGENCY'])(getAgencyTours);
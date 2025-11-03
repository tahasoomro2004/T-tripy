// src/app/api/tours/featured/route.js

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { TourStatus } from '@prisma/client';

// --- GET Handler ---
// @desc:   Get all featured tours
// @route:  GET /api/tours/featured
// @access: Public
export async function GET(request) {
  try {
    // 1. Get query params for limiting
    const { searchParams } = request.nextUrl;
    const limit = parseInt(searchParams.get('limit') || '5');

    // 2. Fetch featured tours
    const featuredTours = await prisma.tourPackage.findMany({
      where: {
        isFeatured: true,
        status: TourStatus.PUBLISHED, // Only show PUBLISHED featured tours
      },
      take: limit, // Only take the top 5 (or as specified)
      orderBy: {
        updatedAt: 'desc', // Show the most recently featured
      },
      include: {
        agency: { // Include basic agency info
          select: {
            profile: {
              select: {
                agencyProfile: {
                  select: { companyName: true }
                }
              }
            }
          }
        }
      }
    });

    // 3. Return the list
    return NextResponse.json({
      success: true,
      data: featuredTours
    }, { status: 200 });

  } catch (error) {
    console.error('Get featured tours error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch featured tours.' }
    }, { status: 500 });
  }
}
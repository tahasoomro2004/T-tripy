// src/app/api/search/route.js

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { TourStatus } from '@prisma/client';

// --- GET Handler ---
// @desc:   Search for tours using a 'contains' filter
// @route:  GET /api/search
// @access: Public
export async function GET(request) {
  try {
    // 1. Get the search query from the URL
    const { searchParams } = request.nextUrl;
    const query = searchParams.get('q'); // e.g., /api/search?q=naran

    if (!query) {
      return NextResponse.json({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Search query (q) is required.' },
      }, { status: 400 });
    }

    // 2. Fetch tours that match the search query
    const tours = await prisma.tourPackage.findMany({
      where: {
        // CRITICAL: Only search published tours
        status: TourStatus.PUBLISHED, 
        
        // ✅ FIX: This is the new search logic for PostgreSQL.
        // It's a case-insensitive "contains" search.
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ],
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

    // 3. Return the list of matching tours
    return NextResponse.json({
      success: true,
      data: tours
    }, { status: 200 });

  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'Failed to perform search.' }
    }, { status: 500 });
  }
}
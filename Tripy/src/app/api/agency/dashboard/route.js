// src/app/api/agency/dashboard/route.js
import { NextResponse } from 'next/server';
import { withRole } from '@/lib/middleware/rbac';

// A simple handler for agencies
async function agencyDashboardHandler(request, context) {
  const { user } = request;

  return NextResponse.json({
    success: true,
    message: `Welcome, ${user.email}! You have accessed an AGENCY-only route.`,
    data: user,
  }, { status: 200 });
}

// --- THIS IS THE CRITICAL LINE ---
// Make sure 'export const GET' is written exactly like this.
export const GET = withRole(['AGENCY'])(agencyDashboardHandler);
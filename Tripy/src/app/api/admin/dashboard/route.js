// src/app/api/admin/dashboard/route.js
import { NextResponse } from 'next/server';
import { withRole } from '@/lib/middleware/rbac';

// This is our simple, protected handler
async function adminDashboardHandler(request, context) {
  // 'context.user' is provided by the middleware
  const { user } = request;

  return NextResponse.json({
    success: true,
    message: `Welcome, ${user.email}! You have accessed an ADMIN-only route.`,
    data: user,
  }, { status: 200 });
}

// --- This is the key part ---
// We wrap our handler with 'withRole' and pass it an array of allowed roles.
// Only 'ADMIN' is allowed.
export const GET = withRole(['ADMIN'])(adminDashboardHandler);
// src/lib/middleware/rbac.js

import { NextResponse } from 'next/server';
import { withAuth } from './auth.js'; // Import our existing authentication guard

/**
 * A Higher-Order Function (HOF) to protect routes based on user roles.
 * It automatically includes 'withAuth' to ensure the user is logged in.
 *
 * @param {string[]} allowedRoles - An array of roles allowed to access this route (e.g., ['ADMIN', 'AGENCY']).
 * @returns {function} A function that takes your original handler and returns a new, fully protected handler.
 */
export function withRole(allowedRoles) {
  /**
   * @param {function} handler - The original API route handler (e.g., getAgencyDashboard).
   */
  return function (handler) {
    
    // 1. First, we wrap the handler with 'withAuth'.
    // This ensures the user is authenticated BEFORE we check their role.
    const authenticatedHandler = withAuth(async (request, context) => {
      
      // 2. 'withAuth' has run, so 'context.user' is guaranteed to be present.
      const { user } = request;

      // 3. Now we do our new check: is the user's role in our allowed list?
      if (!allowedRoles.includes(user.role)) {
        // 401 is "Unauthorized" (you're not logged in).
        // 403 is "Forbidden" (you're logged in, but you don't have permission).
        return NextResponse.json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You do not have permission to access this resource.',
          },
        }, { status: 403 });
      }

      // 4. Success! The user is authenticated AND authorized.
      // We can now run the original handler they were trying to access.
      return handler(request, context);
    });

    // 5. Return the new handler, which is now wrapped in BOTH auth and role checks.
    return authenticatedHandler;
  };
}
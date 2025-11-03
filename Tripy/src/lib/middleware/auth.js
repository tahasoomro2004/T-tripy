// src/lib/middleware/auth.js

import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth/jwtUtils';

/**
 * A Higher-Order Function (HOF) to protect API routes.
 * It verifies the JWT and attaches the user payload to the request context.
 * * @param {function(Request, object)} handler - The original API route handler.
 * @returns {function(Request, object)} - The wrapped, protected route handler.
 */
export function withAuth(handler) {
  return async function (request, context) {
    // 1. Get the Authorization header
    const authHeader = request.headers.get('Authorization');

    // 2. Check if the header exists and is a "Bearer" token
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Missing or invalid authorization token.' },
      }, { status: 401 });
    }

    // 3. Extract the token
    const token = authHeader.split(' ')[1];
    if (!token) {
      return NextResponse.json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Missing or invalid authorization token.' },
      }, { status: 401 });
    }

    // 4. Verify the token using our JWT utility
    const decoded = verifyToken(token);
    
    if (!decoded) {
      return NextResponse.json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token.' },
      }, { status: 401 });
    }

    // 5. Success! Attach the user payload to the context object
    // The 'context' object is passed to the handler (e.g., for dynamic routes)
    request.user = decoded; // 'decoded' contains { userId, email, role }

    // 6. Call the original, "protected" route handler
    return handler(request, context);
  };
}
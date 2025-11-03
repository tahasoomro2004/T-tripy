// src/app/api/auth/forgot-password/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { sendPasswordResetEmail } from '@/lib/emailUtils';
import crypto from 'node:crypto'; // Built-in Node.js module for secure tokens

// Validation schema for the email
const emailSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
});

export async function POST(request) {
  try {
    // 1. Validate the incoming email
    const body = await request.json();
    const validation = emailSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors },
      }, { status: 400 });
    }

    const { email } = validation.data;

    // 2. Find the user, but only if they are verified
    const user = await prisma.user.findFirst({
      where: {
        email: email,
        emailVerified: { not: null }, // CRITICAL: Only allow verified users
      },
    });

    // 3. IMPORTANT: Security Best Practice
    // If no user is found, or the user isn't verified, we do NOT return an error.
    // We send a generic success message to prevent "email enumeration,"
    // which is when attackers guess emails to see which ones are registered.
    if (!user) {
      console.log(`Password reset attempt for non-existent or unverified user: ${email}`);
      return NextResponse.json({
        success: true,
        message: 'If an account with that email exists, a reset link has been sent.',
      }, { status: 200 });
    }

    // 4. Generate a secure, random token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 3600 * 1000); // 1 hour from now

    // 5. Store the token in the database
    await prisma.passwordResetToken.create({
      data: {
        email: email,
        token: resetToken,
        expiresAt: tokenExpires,
      },
    });

    // 6. Create the full reset link for the email
    // The frontend will be at '/reset-password'
    const resetLink = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;

    // 7. Send the email
    await sendPasswordResetEmail(email, resetLink);

    // 8. Send the same generic success response
    return NextResponse.json({
      success: true,
      message: 'If an account with that email exists, a reset link has been sent.',
    }, { status: 200 });

  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred.' },
    }, { status: 500 });
  }
}
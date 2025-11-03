// src/app/api/auth/reset-password/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth/passwordUtils';

// Validation schema for the reset form
const resetSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export async function POST(request) {
  try {
    // 1. Validate the incoming body
    const body = await request.json();
    const validation = resetSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors },
      }, { status: 400 });
    }

    const { token, password } = validation.data;

    // 2. Find the token in the database
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token: token },
    });

    // 3. Check if the token is invalid or expired
    if (!resetToken || new Date() > resetToken.expiresAt) {
      // If it's expired, delete it
      if (resetToken) {
        await prisma.passwordResetToken.delete({ where: { id: resetToken.id } });
      }
      return NextResponse.json({
        success: false,
        error: { code: 'INVALID_TOKEN', message: 'Invalid or expired password reset token.' },
      }, { status: 400 });
    }

    // 4. Hash the new password
    const hashedPassword = await hashPassword(password);

    // 5. Update the user's password in the database
    await prisma.user.update({
      where: { email: resetToken.email },
      data: { password_hash: hashedPassword },
    });

    // 6. Delete the token so it cannot be used again
    await prisma.passwordResetToken.delete({
      where: { id: resetToken.id },
    });

    // 7. Send a success response
    return NextResponse.json({
      success: true,
      message: 'Password has been reset successfully.',
    }, { status: 200 });

  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred.' },
    }, { status: 500 });
  }
}
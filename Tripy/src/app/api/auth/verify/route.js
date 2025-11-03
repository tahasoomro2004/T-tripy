// src/app/api/auth/verify/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { generateToken } from '@/lib/auth/jwtUtils';

const verifySchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = verifySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid email or OTP format.' },
      }, { status: 400 });
    }

    const { email, otp } = validation.data;

    // 1. Find the most recent OTP for this email
    const otpRecord = await prisma.otp.findFirst({
      where: { email },
      orderBy: { expiresAt: 'desc' }, // Get the newest one
    });

    // 2. Check if OTP is valid, not used, and not expired
    if (!otpRecord || otpRecord.code !== otp || new Date() > otpRecord.expiresAt) {
      return NextResponse.json({
        success: false, error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP.' },
      }, { status: 400 });
    }

    // 3. Find the user and mark them as verified
    const user = await prisma.user.update({
      where: { email },
      data: { emailVerified: new Date() },
      include: { profile: true },
    });

    // 4. Delete the OTP so it can't be used again
    await prisma.otp.delete({ where: { id: otpRecord.id } });

    // 5. Generate the JWT token (The final prize!)
    const tokenPayload = { userId: user.id, email: user.email, role: user.role };
    const token = generateToken(tokenPayload);

    const { password_hash: _, ...userWithoutPassword } = user;

    return NextResponse.json({
      success: true,
      message: 'Email verified successfully! You are now logged in.',
      data: {
        user: userWithoutPassword,
        token,
      },
    }, { status: 200 });

  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred.' },
    }, { status: 500 });
  }
}
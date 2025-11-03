// src/app/api/auth/register/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/auth/passwordUtils';
import { sendVerificationEmail } from '@/lib/emailUtils'; // <-- IMPORT a new tool
import { Prisma } from '@prisma/client';

const userSchema = z.object({
  fullName: z.string().min(3, { message: 'Full name must be at least 3 characters long' }),
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters long' }),
  role: z.enum(['TRAVELER', 'AGENCY']),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = userSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        success: false, error: { code: 'VALIDATION_ERROR', message: validation.error.flatten().fieldErrors },
      }, { status: 400 });
    }

    const { fullName, email, password, role } = validation.data;

    // --- MODIFIED LOGIC ---
    // Check if a VERIFIED user exists. If an unverified one exists, we can allow a re-registration attempt.
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser && existingUser.emailVerified) {
      return NextResponse.json({
        success: false, error: { code: 'CONFLICT_ERROR', message: 'This email is already registered and verified.' },
      }, { status: 409 });
    }

    // If an unverified user exists, delete it before creating a new one.
    if (existingUser && !existingUser.emailVerified) {
      await prisma.user.delete({ where: { email } });
    }
    // --- END MODIFIED LOGIC ---

    const hashedPassword = await hashPassword(password);

    const newUser = await prisma.user.create({
      data: {
        email,
        password_hash: hashedPassword,
        role,
        profile: { create: { fullName: fullName } },
      },
    });

    // --- NEW OTP LOGIC ---
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit code
    const otpExpires = new Date(new Date().getTime() + 10 * 60 * 1000); // 10 minutes from now

    await prisma.otp.create({
      data: {
        email: email,
        code: otpCode,
        expiresAt: otpExpires,
      },
    });

    // Send the email
    await sendVerificationEmail(email, otpCode);

    // --- IMPORTANT: DO NOT RETURN A TOKEN! ---
    return NextResponse.json({
      success: true,
      message: 'Registration successful. Please check your email for a verification code.',
      data: { email: newUser.email }, // Only return the email for the next step
    }, { status: 201 });

  } catch (error) {
    console.error('Registration error:', error);
    // Generic server error
    return NextResponse.json({
      success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred.' },
    }, { status: 500 });
  }
}
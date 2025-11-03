// src/app/api/auth/login/route.js

import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { comparePassword } from '@/lib/auth/passwordUtils';
import { generateToken } from '@/lib/auth/jwtUtils';

// Define a simpler schema for login
const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(1, { message: 'Password is required' }),
});

export async function POST(request) {
  try {
    // 1. Validate the request body
    const body = await request.json();
    const validation = loginSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: validation.error.flatten().fieldErrors,
        },
      }, { status: 400 });
    }

    const { email, password } = validation.data;

    // 2. Find the user by their unique email
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true }, // Also fetch the profile data
    });

    // 3. If no user is found, return a generic error.
    // We don't want to tell an attacker "this email exists".
    if (!user) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password.',
        },
      }, { status: 401 }); // Unauthorized
    }

    // 4. Compare the submitted password with the stored hash
    const isPasswordValid = await comparePassword(password, user.password_hash);

    // If passwords don't match, return the same generic error.
    if (!isPasswordValid) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid email or password.',
        },
      }, { status: 401 });
    }

    // 5. If credentials are correct, generate a JWT
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };
    const token = generateToken(tokenPayload);

    // Remove the password hash from the user object before sending it
    const { password_hash: _, ...userWithoutPassword } = user;

    // 6. Return a success response with the user data and token
    return NextResponse.json({
      success: true,
      message: 'Login successful!',
      data: {
        user: userWithoutPassword,
        token,
      },
    }, { status: 200 }); // OK

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({
      success: false,
      error: {
        code: 'SERVER_ERROR',
        message: 'An unexpected error occurred.',
      },
    }, { status: 500 });
  }
}
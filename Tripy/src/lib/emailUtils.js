// src/lib/emailUtils.js
import nodemailer from 'nodemailer';

const user = process.env.EMAIL_SERVER_USER;
const pass = process.env.EMAIL_SERVER_PASSWORD;

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: user,
    pass: pass,
  },
});

export async function sendVerificationEmail(to, code) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: to,
      subject: 'Your Verification Code for Tripy',
      html: `
        <h1>Welcome to Tripy!</h1>
        <p>Thank you for registering. Please use the following code to verify your email address:</p>
        <h2><strong>${code}</strong></h2>
        <p>This code will expire in 10 minutes.</p>
      `,
    });
    console.log(`Verification email sent to ${to}`);
    return { success: true };
  } catch (error) {
    console.error('Failed to send verification email:', error);
    return { success: false, error: 'Failed to send email.' };
  }
}

/**
 * Sends a password reset link to the user's email.
 * @param {string} to - The recipient's email address.
 * @param {string} link - The unique password reset link.
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function sendPasswordResetEmail(to, link) {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: to,
      subject: 'Your Password Reset Request for Tripy',
      html: `
        <h1>Tripy Password Reset</h1>
        <p>You are receiving this email because you (or someone else) requested a password reset for your account.</p>
        <p>Please click the link below to reset your password:</p>
        <a href="${link}" style="background-color: #007bff; color: white; padding: 10px 15px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Your Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
      `,
    });
    console.log(`Password reset email sent to ${to}`);
    return { success: true };
  } catch (error) {
    console.error('Failed to send password reset email:', error);
    return { success: false, error: 'Failed to send email.' };
  }
}
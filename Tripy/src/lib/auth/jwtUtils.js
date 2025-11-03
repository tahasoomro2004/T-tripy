// src/lib/auth/jwtUtils.js
import jwt from 'jsonwebtoken';

// It's crucial this secret is NOT in the code. We'll get it from environment variables.
const secretKey = process.env.JWT_SECRET;

if (!secretKey) {
  throw new Error('JWT_SECRET is not defined in the environment variables');
}

/**
 * Generates a JWT for a user.
 * The payload contains the user's information that we want to encode in the token.
 * @param {object} payload - The data to include in the token (e.g., userId, email, role).
 * @returns {string} The generated JSON Web Token.
 */
export function generateToken(payload) {
  // 'expiresIn' sets how long the token is valid for. '1d' means one day.
  const token = jwt.sign(payload, secretKey, { expiresIn: '1d' });
  return token;
}

/**
 * Verifies a JWT.
 * This function will check if the token is valid and hasn't expired.
 * @param {string} token - The JWT from the client's request.
 * @returns {object | null} The decoded payload if the token is valid, otherwise null.
 */
export function verifyToken(token) {
  try {
    // This will throw an error if the token is invalid (e.g., tampered with or expired).
    const decoded = jwt.verify(token, secretKey);
    return decoded;
  } catch (error) {
    // If verification fails, we return null.
    console.error('Invalid token:', error.message);
    return null;
  }
}
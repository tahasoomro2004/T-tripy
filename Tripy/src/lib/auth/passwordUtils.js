// src/lib/auth/passwordUtils.js
import bcrypt from 'bcryptjs';

/**
 * Hashes a plain-text password using bcrypt.
 * @param {string} password The plain-text password to hash.
 * @returns {Promise<string>} A promise that resolves to the hashed password.
 */
export async function hashPassword(password) {
  // The 'salt' is random data added to the password before hashing to make it more secure.
  // 10 is the 'cost factor' - a higher number is more secure but slower. 10 is a good default.
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);
  return hashedPassword;
}

/**
 * Compares a plain-text password with a hashed password.
 * @param {string} password The plain-text password from the user's login attempt.
 * @param {string} hashedPassword The stored hashed password from the database.
 * @returns {Promise<boolean>} A promise that resolves to true if the passwords match, false otherwise.
 */
export async function comparePassword(password, hashedPassword) {
  const isMatch = await bcrypt.compare(password, hashedPassword);
  return isMatch;
}
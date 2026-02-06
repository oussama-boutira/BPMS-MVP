import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { query, queryOne, queryAll } from "../config/database.js";
import { AppError } from "../middleware/errorHandler.js";

// Generate JWT tokens
const generateTokens = (userId) => {
  const accessToken = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

  const refreshToken = jwt.sign(
    { userId, type: "refresh" },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d" },
  );

  return { accessToken, refreshToken };
};

// Register new user
export const registerUser = async ({
  email,
  password,
  firstName,
  lastName,
}) => {
  // Check if user exists
  const existingUser = await queryOne("SELECT id FROM users WHERE email = $1", [
    email.toLowerCase(),
  ]);

  if (existingUser) {
    throw new AppError("Email already registered", 400);
  }

  // Hash password
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  // Create user
  const userId = uuidv4();
  const user = await queryOne(
    `INSERT INTO users (id, email, password_hash, first_name, last_name)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, first_name, last_name, created_at`,
    [userId, email.toLowerCase(), passwordHash, firstName, lastName],
  );

  if (!user) {
    throw new AppError("Failed to create user", 500);
  }

  const tokens = generateTokens(user.id);

  return {
    user,
    ...tokens,
  };
};

// Login user
export const loginUser = async ({ email, password }) => {
  // Get user with password
  const user = await queryOne(
    "SELECT id, email, first_name, last_name, password_hash, created_at FROM users WHERE email = $1",
    [email.toLowerCase()],
  );

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password_hash);
  if (!isValidPassword) {
    throw new AppError("Invalid email or password", 401);
  }

  // Remove password from response
  const { password_hash, ...userWithoutPassword } = user;

  const tokens = generateTokens(user.id);

  return {
    user: userWithoutPassword,
    ...tokens,
  };
};

// Refresh access token
export const refreshAccessToken = async (refreshToken) => {
  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    if (decoded.type !== "refresh") {
      throw new AppError("Invalid refresh token", 401);
    }

    // Verify user still exists
    const user = await queryOne("SELECT id FROM users WHERE id = $1", [
      decoded.userId,
    ]);

    if (!user) {
      throw new AppError("User not found", 401);
    }

    return generateTokens(decoded.userId);
  } catch (error) {
    throw new AppError("Invalid refresh token", 401);
  }
};

// Get user profile
export const getUserProfile = async (userId) => {
  const user = await queryOne(
    "SELECT id, email, first_name, last_name, created_at FROM users WHERE id = $1",
    [userId],
  );

  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Get user's organizations
  const organizations = await queryAll(
    `SELECT uo.role, uo.joined_at, o.id, o.name, o.slug
     FROM user_organizations uo
     JOIN organizations o ON o.id = uo.organization_id
     WHERE uo.user_id = $1`,
    [userId],
  );

  return {
    ...user,
    organizations: organizations || [],
  };
};

// Update user profile
export const updateUserProfile = async (userId, updates) => {
  const allowedUpdates = ["first_name", "last_name"];
  const filteredUpdates = {};

  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) {
      filteredUpdates[key] = updates[key];
    }
  }

  if (Object.keys(filteredUpdates).length === 0) {
    throw new AppError("No valid fields to update", 400);
  }

  // Build dynamic update query
  const setClause = Object.keys(filteredUpdates)
    .map((key, i) => `${key} = $${i + 2}`)
    .join(", ");

  const values = [userId, ...Object.values(filteredUpdates)];

  const user = await queryOne(
    `UPDATE users SET ${setClause}, updated_at = NOW()
     WHERE id = $1
     RETURNING id, email, first_name, last_name, created_at, updated_at`,
    values,
  );

  if (!user) {
    throw new AppError("Failed to update profile", 500);
  }

  return user;
};

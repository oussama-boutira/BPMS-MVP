import jwt from "jsonwebtoken";
import { AppError } from "./errorHandler.js";
import { queryOne } from "../config/database.js";

// Verify JWT token and attach user to request
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("No token provided", 401);
    }

    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database
    const user = await queryOne(
      "SELECT id, email, first_name, last_name, created_at FROM users WHERE id = $1",
      [decoded.userId],
    );

    if (!user) {
      throw new AppError("User not found", 401);
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return next(new AppError("Invalid or expired token", 401));
    }
    next(error);
  }
};

// Check if user has required role in organization
export const authorize = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const organizationId =
        req.params.organizationId ||
        req.body.organization_id ||
        req.query.organization_id;

      if (!organizationId) {
        throw new AppError("Organization ID required", 400);
      }

      // Get user's role in the organization
      const membership = await queryOne(
        "SELECT role FROM user_organizations WHERE user_id = $1 AND organization_id = $2",
        [req.user.id, organizationId],
      );

      if (!membership) {
        throw new AppError("Not a member of this organization", 403);
      }

      if (!allowedRoles.includes(membership.role)) {
        throw new AppError("Insufficient permissions", 403);
      }

      req.userRole = membership.role;
      req.organizationId = organizationId;
      next();
    } catch (error) {
      next(error);
    }
  };
};

// Middleware to ensure user belongs to organization (any role)
export const ensureOrgMember = async (req, res, next) => {
  try {
    const organizationId =
      req.params.organizationId ||
      req.body.organization_id ||
      req.query.organization_id;

    if (!organizationId) {
      throw new AppError("Organization ID required", 400);
    }

    const membership = await queryOne(
      "SELECT role FROM user_organizations WHERE user_id = $1 AND organization_id = $2",
      [req.user.id, organizationId],
    );

    if (!membership) {
      throw new AppError("Not a member of this organization", 403);
    }

    req.userRole = membership.role;
    req.organizationId = organizationId;
    next();
  } catch (error) {
    next(error);
  }
};

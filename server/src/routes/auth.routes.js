import { Router } from "express";
import { body, validationResult } from "express-validator";
import * as authService from "../services/auth.service.js";
import { authenticate } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
    });
  }
  next();
};

// POST /api/auth/register
router.post(
  "/register",
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
    body("firstName").trim().notEmpty().withMessage("First name required"),
    body("lastName").trim().notEmpty().withMessage("Last name required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      const { email, password, firstName, lastName } = req.body;
      const result = await authService.registerUser({
        email,
        password,
        firstName,
        lastName,
      });

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/auth/login
router.post(
  "/login",
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email required"),
    body("password").notEmpty().withMessage("Password required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await authService.loginUser({ email, password });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/auth/refresh
router.post(
  "/refresh",
  [
    body("refreshToken").notEmpty().withMessage("Refresh token required"),
    validate,
  ],
  async (req, res, next) => {
    try {
      const { refreshToken } = req.body;
      const tokens = await authService.refreshAccessToken(refreshToken);

      res.json({
        success: true,
        data: tokens,
      });
    } catch (error) {
      next(error);
    }
  },
);

// GET /api/auth/me
router.get("/me", authenticate, async (req, res, next) => {
  try {
    const profile = await authService.getUserProfile(req.user.id);

    res.json({
      success: true,
      data: profile,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/auth/me
router.put(
  "/me",
  authenticate,
  [
    body("firstName").optional().trim().notEmpty(),
    body("lastName").optional().trim().notEmpty(),
    validate,
  ],
  async (req, res, next) => {
    try {
      const updates = {
        first_name: req.body.firstName,
        last_name: req.body.lastName,
      };
      const user = await authService.updateUserProfile(req.user.id, updates);

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },
);

// POST /api/auth/logout
router.post("/logout", authenticate, (req, res) => {
  // JWT is stateless, client should discard token
  res.json({
    success: true,
    message: "Logged out successfully",
  });
});

export default router;

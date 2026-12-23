import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  register,
  login,
  getMe
} from "../controllers/auth.controller.js";

import {
  registerSchema,
  loginSchema
} from "../validators/auth.validator.js";

import {
  validate
} from "../middleware/validate.middleware.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Limit repeated authentication attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again later."
  }
});

// Public routes
router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

// Protected route
router.get(
  "/me",
  authenticate,
  getMe
);

export default router;
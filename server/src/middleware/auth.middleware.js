import mongoose from "mongoose";
import User from "../models/User.js";
import { verifyToken } from "../utils/jwt.js";

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Check whether the token is provided
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is missing"
    });
  }

  let decoded;

  // Verify token signature and expiration
  try {
    decoded = verifyToken(token);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message:
        error.name === "TokenExpiredError"
          ? "Session expired. Please log in again"
          : "Invalid authentication token"
    });
  }

  // Validate user ID from JWT
  if (!mongoose.isObjectIdOrHexString(decoded.sub)) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token"
    });
  }

  try {
    // Retrieve authenticated user
    const user = await User.findById(decoded.sub);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account no longer exists"
      });
    }

    // Make user available to protected controllers
    req.user = user;

    next();

  } catch (error) {
    console.error("Authentication failed:", error.name);

    return res.status(500).json({
      success: false,
      message: "Authentication service unavailable"
    });
  }
};
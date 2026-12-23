import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import teamRoutes from "./routes/team.routes.js";
import projectRoutes from "./routes/project.routes.js";
import activityRoutes from "./routes/activity.routes.js";
import githubRoutes from "./routes/github.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import reportRoutes from "./routes/report.routes.js";

const app = express();

// Global middleware
app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// General API rate limit (excludes health probe)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
  message: {
    success: false,
    message: "Too many requests. Please try again later."
  }
});

app.use("/api", apiLimiter);

// Health check
app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "VerifyLog API is running",
    timestamp: new Date().toISOString()
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Activity routes
app.use(
  "/api/teams/:teamId/projects/:projectId/activities",
  activityRoutes
);

// GitHub integration routes
app.use(
  "/api/teams/:teamId/projects/:projectId/github",
  githubRoutes
);

// Analytics routes
app.use(
  "/api/teams/:teamId/analytics",
  analyticsRoutes
);

// Report routes
app.use(
  "/api/teams/:teamId/reports",
  reportRoutes
);

// Project routes
app.use(
  "/api/teams/:teamId/projects",
  projectRoutes
);

// Team routes
app.use("/api/teams", teamRoutes);

// 404 handler
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "API endpoint not found"
  });
});

// Global error handler
app.use((error, req, res, next) => {

  console.error("API error:", error.name);

  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request"
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large"
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

export default app;
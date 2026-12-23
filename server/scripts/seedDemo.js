/**
 * Non-destructive synthetic demonstration dataset seeder for local DEVELOPMENT databases ONLY.
 *
 * Safeguards:
 * - Refuses to run when NODE_ENV === "production".
 * - Requires explicit `--confirm-dev-seed` flag AND `ALLOW_DEMO_SEED=true`.
 * - Never deletes or drops existing collections or user records.
 * - Uses caller-provided DEMO_USER_PASSWORD or generates random passwords per run (never hardcoded weak credentials).
 *
 * Usage (PowerShell):
 *   $env:ALLOW_DEMO_SEED="true"
 *   $env:DEMO_USER_PASSWORD="YourStrongLocalPassword123!"
 *   node scripts/seedDemo.js --confirm-dev-seed
 */
import "dotenv/config";
import crypto from "node:crypto";
import mongoose from "mongoose";

import { connectDB } from "../src/config/db.js";
import User from "../src/models/User.js";
import Team, { TEAM_ROLES } from "../src/models/Team.js";
import Project from "../src/models/Project.js";
import Activity from "../src/models/Activity.js";
import AuditLog from "../src/models/AuditLog.js";
import { AUDIT_ACTIONS } from "../src/config/audit.config.js";
import { buildActivityAssessment } from "../src/services/activity.service.js";
import {
  updateVerificationCheck,
  completeIndependentReview
} from "../src/services/verificationWorkflow.service.js";

const DEMO_TEAM_NAME = "VerifyLog Synthetic Demo Team";
const DEMO_PROJECT_NAME = "Synthetic Auth & Billing Sandbox";

async function runSeed() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to seed demo data when NODE_ENV=production.");
    process.exit(1);
  }

  if (
    !process.argv.includes("--confirm-dev-seed") ||
    process.env.ALLOW_DEMO_SEED !== "true"
  ) {
    console.error(
      "Safety guard: pass --confirm-dev-seed and set ALLOW_DEMO_SEED=true to seed a development database."
    );
    process.exit(1);
  }

  await connectDB();

  const existingTeam = await Team.findOne({ name: DEMO_TEAM_NAME });
  if (existingTeam) {
    console.log(`Synthetic demo team "${DEMO_TEAM_NAME}" already exists. No records modified.`);
    await mongoose.disconnect();
    return;
  }

  const demoPassword =
    process.env.DEMO_USER_PASSWORD?.trim() ||
    `Demo-${crypto.randomBytes(12).toString("base64url")}`;

  const upsertUser = async ({ name, email }) => {
    const found = await User.findOne({ email });
    if (found) return found;
    return User.create({ name, email, password: demoPassword });
  };

  const owner = await upsertUser({
    name: "Synthetic Demo Owner",
    email: "demo.owner@verifylog.local"
  });
  const developer = await upsertUser({
    name: "Synthetic Demo Developer",
    email: "demo.dev@verifylog.local"
  });
  const reviewer = await upsertUser({
    name: "Synthetic Demo Reviewer",
    email: "demo.reviewer@verifylog.local"
  });

  const team = await Team.create({
    name: DEMO_TEAM_NAME,
    description: "Clearly labeled synthetic records for local VerifyLog demonstration only.",
    owner: owner._id,
    members: [
      { user: owner._id, role: TEAM_ROLES.OWNER },
      { user: developer._id, role: TEAM_ROLES.DEVELOPER },
      { user: reviewer._id, role: TEAM_ROLES.REVIEWER }
    ]
  });

  const project = await Project.create({
    name: DEMO_PROJECT_NAME,
    description: "Synthetic sandbox project demonstrating all risk levels, lifecycle states, and outcomes.",
    team: team._id,
    createdBy: owner._id,
    repositoryUrl: ""
  });

  const createSample = async ({
    title,
    aiTool,
    customToolName = "",
    category,
    promptSummary,
    aiContribution,
    manualChanges = "",
    filesTouched = [],
    indicators = {},
    creator = developer,
    mode = "draft",
    outcome = "pending",
    reviewComments = ""
  }) => {
    const assessment = buildActivityAssessment({ category, filesTouched, indicators });
    const activity = new Activity({
      title: `[DEMO] ${title}`,
      team: team._id,
      project: project._id,
      createdBy: creator._id,
      aiTool,
      customToolName,
      promptSummary,
      aiContribution,
      manualChanges,
      category,
      filesTouched,
      indicators,
      ...assessment,
      status: "draft",
      outcome: "pending"
    });

    if (mode !== "draft") {
      for (const check of activity.verification.checklist) {
        if (check.checkId === "independent_review") continue;
        if (mode === "in_verification" && check.checkId !== "supporting_evidence") {
          continue;
        }
        updateVerificationCheck({
          activity,
          checkId: check.checkId,
          completed: true,
          evidence: "[SYNTHETIC DEMO EVIDENCE] Not actual production verification.",
          userId: creator._id
        });
      }
      activity.status = "in_verification";
    }

    if (mode === "pending_review" || mode === "completed") {
      activity.status = "pending_review";
      activity.submittedAt = new Date(Date.now() - 3 * 3600 * 1000);
    }

    if (mode === "completed") {
      if (outcome !== "rejected") {
        completeIndependentReview({
          activity,
          reviewerId: reviewer._id,
          comments: reviewComments
        });
      }
      activity.review = {
        reviewer: reviewer._id,
        comments: reviewComments,
        reviewedAt: new Date()
      };
      activity.status = "completed";
      activity.outcome = outcome;
      activity.completedAt = new Date();
    }

    await activity.save();

    await AuditLog.create({
      team: team._id,
      project: project._id,
      activity: activity._id,
      actor: creator._id,
      actorRole: creator._id.equals(owner._id) ? "owner" : "developer",
      action: AUDIT_ACTIONS.ACTIVITY_CREATED,
      metadata: {
        riskLevel: activity.riskAssessment.riskLevel,
        category: activity.category,
        aiTool: activity.aiTool
      }
    });

    if (mode === "completed") {
      await AuditLog.create({
        team: team._id,
        project: project._id,
        activity: activity._id,
        actor: reviewer._id,
        actorRole: "reviewer",
        action: AUDIT_ACTIONS.REVIEW_COMPLETED,
        metadata: {
          outcome: activity.outcome,
          coverage: activity.coverage,
          status: activity.status
        }
      });
    }
  };

  await createSample({
    title: "Update onboarding README notes",
    aiTool: "ChatGPT",
    category: "documentation",
    promptSummary: "Synthetic prompt to draft onboarding documentation outline.",
    aiContribution: "Generated draft markdown section headings.",
    filesTouched: ["README.md"],
    mode: "draft"
  });

  await createSample({
    title: "Refine responsive card spacing",
    aiTool: "Cursor",
    category: "ui_styling",
    promptSummary: "Synthetic prompt to adjust dashboard card padding on mobile.",
    aiContribution: "Adjusted Tailwind CSS spacing utility classes.",
    filesTouched: ["client/src/components/ui/Card.jsx"],
    mode: "in_verification"
  });

  await createSample({
    title: "Add billing webhook signature check",
    aiTool: "Claude",
    category: "api",
    promptSummary: "Synthetic prompt to validate incoming webhook HMAC signatures.",
    aiContribution: "Generated signature comparison middleware draft.",
    manualChanges: "Replaced loose equality with constant-time comparison.",
    filesTouched: ["server/src/middleware/webhook.js"],
    indicators: { changesBusinessLogic: true },
    mode: "pending_review"
  });

  await createSample({
    title: "Implement pagination helper",
    aiTool: "GitHub Copilot",
    category: "frontend",
    promptSummary: "Synthetic prompt to implement bounded list pagination controls.",
    aiContribution: "Generated React pagination component.",
    filesTouched: ["client/src/components/Pagination.jsx"],
    mode: "completed",
    outcome: "accepted",
    reviewComments: "[SYNTHETIC DEMO REVIEW] Verified boundary conditions and disabled states."
  });

  await createSample({
    title: "Harden JWT verification options",
    aiTool: "Other",
    customToolName: "Antigravity",
    category: "authentication",
    promptSummary: "Synthetic prompt to enforce HS256 algorithm, issuer, and audience.",
    aiContribution: "Updated JWT helper options.",
    manualChanges: "Added explicit 32-character secret length guard before verify.",
    filesTouched: ["server/src/utils/jwt.js"],
    indicators: { modifiesAccessControl: true },
    mode: "completed",
    outcome: "modified_accepted",
    reviewComments: "[SYNTHETIC DEMO REVIEW] Accepted with documented manual secret-length guard."
  });

  await createSample({
    title: "Draft dynamic query filter helper",
    aiTool: "Gemini",
    category: "database",
    promptSummary: "Synthetic prompt to build MongoDB filter criteria from query params.",
    aiContribution: "Drafted unvalidated filter object passthrough.",
    filesTouched: ["server/src/services/filter.js"],
    indicators: { handlesSensitiveData: true },
    mode: "completed",
    outcome: "rejected",
    reviewComments: "[SYNTHETIC DEMO REVIEW] Rejected due to unvalidated query operator passthrough."
  });

  console.log("Synthetic demo dataset seeded successfully:");
  console.log(`- Team: ${DEMO_TEAM_NAME}`);
  console.log(`- Project: ${DEMO_PROJECT_NAME}`);
  console.log("- Synthetic accounts: demo.owner@verifylog.local, demo.dev@verifylog.local, demo.reviewer@verifylog.local");
  if (!process.env.DEMO_USER_PASSWORD) {
    console.log("- Random password generated for newly created demo accounts (set DEMO_USER_PASSWORD to specify your own).");
  }

  await mongoose.disconnect();
}

runSeed().catch(async (error) => {
  console.error("Demo seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

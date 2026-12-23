import {
  describe,
  it,
  expect,
  beforeEach,
  vi
} from "vitest";
import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";
import User from "../src/models/User.js";
import Team from "../src/models/Team.js";
import Project from "../src/models/Project.js";
import Activity from "../src/models/Activity.js";
import AuditLog from "../src/models/AuditLog.js";
import Recommendation from "../src/models/Recommendation.js";
import { generateToken } from "../src/utils/jwt.js";
import { buildActivityAssessment } from "../src/services/activity.service.js";
import { updateVerificationCheck } from "../src/services/verificationWorkflow.service.js";

const id = () => new mongoose.Types.ObjectId();

// Synthetic Team Alpha & Team Beta fixtures
const alphaOwnerId = id();
const alphaTeamId = id();
const alphaProjectId = id();
const alphaActivityId = id();

const betaOwnerId = id();
const betaReviewerId = id();
const betaTeamId = id();
const betaProjectId = id();
const betaActivityId = id();

const alphaOwner = { _id: alphaOwnerId, name: "Alpha Owner", email: "alpha@example.com" };
const betaOwner = { _id: betaOwnerId, name: "Beta Owner", email: "beta@example.com" };
const betaReviewer = { _id: betaReviewerId, name: "Beta Reviewer", email: "beta-rev@example.com" };

const makeLean = (value) => {
  const promise = Promise.resolve(value);
  promise.select = vi.fn().mockReturnValue(promise);
  promise.sort = vi.fn().mockReturnValue(promise);
  promise.limit = vi.fn().mockReturnValue(promise);
  promise.populate = vi.fn().mockReturnValue(promise);
  promise.lean = vi.fn().mockResolvedValue(value);
  return promise;
};

let alphaToken;
let betaOwnerToken;
let betaReviewerToken;
let betaActivity;

beforeEach(() => {
  vi.restoreAllMocks();
  process.env.JWT_SECRET = "verifylog-phase9-security-test-secret-at-least-32-chars";
  process.env.JWT_EXPIRES_IN = "1h";

  alphaToken = generateToken(alphaOwnerId.toString());
  betaOwnerToken = generateToken(betaOwnerId.toString());
  betaReviewerToken = generateToken(betaReviewerId.toString());

  betaActivity = {
    _id: betaActivityId,
    team: betaTeamId,
    project: betaProjectId,
    createdBy: betaOwnerId,
    title: "Beta secret activity",
    aiTool: "Claude",
    promptSummary: "Synthetic beta team activity for isolation testing",
    aiContribution: "Synthetic code change",
    manualChanges: "",
    category: "api",
    filesTouched: ["server/src/routes/api.js"],
    indicators: {},
    ...buildActivityAssessment({ category: "api", filesTouched: ["server/src/routes/api.js"], indicators: {} }),
    status: "draft",
    outcome: "pending",
    archived: false,
    save: vi.fn().mockResolvedValue(true)
  };

  vi.spyOn(User, "findById").mockImplementation(userId => {
    const str = userId.toString();
    if (str === alphaOwnerId.toString()) return Promise.resolve(alphaOwner);
    if (str === betaOwnerId.toString()) return Promise.resolve(betaOwner);
    if (str === betaReviewerId.toString()) return Promise.resolve(betaReviewer);
    return Promise.resolve(null);
  });

  // Strict multi-tenant Team.findOne mock
  vi.spyOn(Team, "findOne").mockImplementation(async (query) => {
    const qTeam = query._id?.toString();
    const qMember = query["members.user"]?.toString();

    if (qTeam === alphaTeamId.toString() && qMember === alphaOwnerId.toString()) {
      return {
        _id: alphaTeamId,
        name: "Team Alpha",
        getMemberRole: () => "owner",
        populate: vi.fn().mockResolvedValue(true)
      };
    }

    if (qTeam === betaTeamId.toString()) {
      if (qMember === betaOwnerId.toString()) {
        return {
          _id: betaTeamId,
          name: "Team Beta",
          getMemberRole: () => "owner",
          populate: vi.fn().mockResolvedValue(true)
        };
      }
      if (qMember === betaReviewerId.toString()) {
        return {
          _id: betaTeamId,
          name: "Team Beta",
          getMemberRole: () => "reviewer",
          populate: vi.fn().mockResolvedValue(true)
        };
      }
    }

    return null;
  });

  vi.spyOn(Project, "findOne").mockImplementation((query) => {
    const qTeam = query.team?.toString();
    const qProj = query._id?.toString();
    if (qTeam === betaTeamId.toString() && qProj === betaProjectId.toString()) {
      return makeLean({ _id: betaProjectId, team: betaTeamId, name: "Beta Project", status: "active", repositoryUrl: "" });
    }
    if (qTeam === alphaTeamId.toString() && qProj === alphaProjectId.toString()) {
      return makeLean({ _id: alphaProjectId, team: alphaTeamId, name: "Alpha Project", status: "active", repositoryUrl: "" });
    }
    return makeLean(null);
  });

  vi.spyOn(Activity, "findOne").mockImplementation((query) => {
    if (
      query._id?.toString() === betaActivityId.toString() &&
      query.team?.toString() === betaTeamId.toString() &&
      query.project?.toString() === betaProjectId.toString()
    ) {
      return makeLean(betaActivity);
    }
    return makeLean(null);
  });

  vi.spyOn(Activity, "find").mockReturnValue(makeLean([]));
  vi.spyOn(AuditLog, "create").mockResolvedValue({});
  vi.spyOn(AuditLog, "find").mockReturnValue(makeLean([]));
  vi.spyOn(Recommendation, "findOne").mockReturnValue({
    sort: vi.fn().mockResolvedValue(null)
  });
});

describe("Multi-tenant data isolation (Team Alpha vs Team Beta)", () => {
  it("prevents Team Alpha owner from accessing every Team Beta endpoint", async () => {
    const betaChecks = [
      request(app).get(`/api/teams/${betaTeamId}`),
      request(app).get(`/api/teams/${betaTeamId}/projects`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities/${betaActivityId}`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities/${betaActivityId}/audit`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/github/repository`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities/${betaActivityId}/recommendations`),
      request(app).get(`/api/teams/${betaTeamId}/analytics/overview`),
      request(app).get(`/api/teams/${betaTeamId}/analytics/trends`),
      request(app).get(`/api/teams/${betaTeamId}/analytics/insights`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/report`),
      request(app).get(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities/${betaActivityId}/report`),
      request(app)
        .post(`/api/teams/${betaTeamId}/reports/ai-usage`)
        .send({ activityIds: [betaActivityId.toString()] })
    ];

    const responses = await Promise.all(
      betaChecks.map(req => req.set("Authorization", `Bearer ${alphaToken}`))
    );

    for (const res of responses) {
      expect(res.status).toBe(404);
    }
  });

  it("blocks mismatched team/project identifiers", async () => {
    const res = await request(app)
      .get(`/api/teams/${alphaTeamId}/projects/${betaProjectId}/activities`)
      .set("Authorization", `Bearer ${alphaToken}`);

    expect(res.status).toBe(404);
  });
});

describe("Lifecycle, mass-assignment, and approval gate regression tests", () => {
  it("blocks client mass-assignment of riskAssessment, status, and outcome", async () => {
    const res = await request(app)
      .post(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities`)
      .set("Authorization", `Bearer ${betaOwnerToken}`)
      .send({
        title: "Mass assignment attempt",
        aiTool: "Claude",
        promptSummary: "Testing strict Zod schema rejection",
        category: "authentication",
        status: "completed",
        outcome: "accepted"
      });

    expect(res.status).toBe(400);
  });

  it("blocks repeated submission when activity is already pending_review", async () => {
    betaActivity.status = "pending_review";

    const res = await request(app)
      .post(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities/${betaActivityId}/submit`)
      .set("Authorization", `Bearer ${betaOwnerToken}`)
      .send({});

    expect(res.status).toBe(409);
  });

  it("blocks modified_accepted review when manualChanges is empty", async () => {
    for (const check of betaActivity.verification.checklist) {
      if (check.checkId === "independent_review") continue;
      updateVerificationCheck({
        activity: betaActivity,
        checkId: check.checkId,
        completed: true,
        evidence: "Synthetic evidence",
        userId: betaOwnerId
      });
    }
    betaActivity.status = "pending_review";
    betaActivity.manualChanges = "   ";

    const res = await request(app)
      .post(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities/${betaActivityId}/review`)
      .set("Authorization", `Bearer ${betaReviewerToken}`)
      .send({
        outcome: "modified_accepted",
        comments: "Attempting modified acceptance without documented manual changes"
      });

    expect(res.status).toBe(409);
    expect(betaActivity.save).not.toHaveBeenCalled();
  });

  it("preserves best-effort audit behavior when AuditLog.create fails", async () => {
    AuditLog.create.mockRejectedValueOnce(new Error("Simulated audit outage"));
    vi.spyOn(Activity, "create").mockResolvedValueOnce({
      ...betaActivity,
      _id: alphaActivityId
    });

    const res = await request(app)
      .post(`/api/teams/${betaTeamId}/projects/${betaProjectId}/activities`)
      .set("Authorization", `Bearer ${betaOwnerToken}`)
      .send({
        title: "Audit resilience test",
        aiTool: "Claude",
        promptSummary: "Verify best-effort audit failure does not crash request",
        category: "documentation"
      });

    expect(res.status).toBe(201);
  });
});

describe("HTTP security headers and request limits", () => {
  it("sets Helmet security headers and hides X-Powered-By on health endpoint", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("rejects malformed JSON bodies cleanly with 400", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{invalid-json");

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("rejects oversized request bodies (>100kb) with 413", async () => {
    const largePayload = JSON.stringify({ data: "x".repeat(120 * 1024) });
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send(largePayload);

    expect(res.status).toBe(413);
  });
});

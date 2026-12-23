import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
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
import * as githubService from "../src/services/github.service.js";
import * as geminiService from "../src/services/gemini.service.js";
import { computeContextFingerprint } from "../src/services/recommendation.service.js";

const id = () => new mongoose.Types.ObjectId();

const ownerId = id();
const reviewerId = id();
const teamId = id();
const projectId = id();
const activityId = id();
const sha = "d".repeat(40);

const owner = { _id: ownerId, name: "Owner User", email: "owner@example.com" };
const reviewer = { _id: reviewerId, name: "Reviewer User", email: "reviewer@example.com" };

const githubBase = `/api/teams/${teamId}/projects/${projectId}/github`;
const activityBase = `/api/teams/${teamId}/projects/${projectId}/activities/${activityId}`;

const validAiOutput = {
  summary: "Check role boundaries and input validation.",
  potentialRisks: [
    { title: "Role bypass", severity: "high", explanation: "Missing guard check." }
  ],
  recommendedTests: [
    {
      title: "Verify 403 for unauthorized role",
      type: "automated",
      priority: "high",
      expectedResult: "Returns 403."
    }
  ],
  edgeCases: ["Empty payload"],
  securityConsiderations: ["Enforce RBAC"],
  evidenceSuggestions: ["Vitest output"],
  limitations: ["Advisory only"]
};

let ownerToken;
let reviewerToken;
let project;
let activity;

const originalGeminiKey = process.env.GEMINI_API_KEY;

beforeEach(() => {
  vi.restoreAllMocks();

  process.env.JWT_SECRET = "verifylog-phase7-test-secret-at-least-32-characters";
  process.env.JWT_EXPIRES_IN = "1h";

  ownerToken = generateToken(ownerId.toString());
  reviewerToken = generateToken(reviewerId.toString());

  project = {
    _id: projectId,
    team: teamId,
    name: "VerifyLog Demo",
    repositoryUrl: "https://github.com/acme/verifylog",
    status: "active"
  };

  activity = {
    _id: activityId,
    team: teamId,
    project: projectId,
    createdBy: ownerId,
    title: "UI style update",
    aiTool: "Claude",
    promptSummary: "Adjust card spacing and border radius in dashboard",
    aiContribution: "Updated CSS utility classes",
    manualChanges: "",
    category: "ui_styling",
    filesTouched: ["client/src/components/ui/Card.jsx"],
    indicators: {
      handlesSensitiveData: false,
      modifiesAccessControl: false,
      affectsProduction: false,
      modifiesDatabaseSchema: false,
      changesBusinessLogic: false,
      introducesDependency: false
    },
    ...buildActivityAssessment({
      category: "ui_styling",
      filesTouched: ["client/src/components/ui/Card.jsx"],
      indicators: {}
    }),
    status: "in_verification",
    outcome: "pending",
    archived: false,
    githubCommit: null,
    save: vi.fn().mockResolvedValue(true)
  };
  activity.coverage = 25;

  vi.spyOn(User, "findById").mockImplementation(userId =>
    Promise.resolve(userId.toString() === ownerId.toString() ? owner : reviewer)
  );

  vi.spyOn(Team, "findOne").mockResolvedValue({
    _id: teamId,
    getMemberRole: userId =>
      userId.toString() === ownerId.toString() ? "owner" : "reviewer"
  });

  vi.spyOn(Project, "findOne").mockImplementation(async () => project);
  vi.spyOn(Activity, "findOne").mockImplementation(async () => activity);
  vi.spyOn(AuditLog, "create").mockResolvedValue({});
});

afterEach(() => {
  if (originalGeminiKey === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = originalGeminiKey;
  }
});

describe("GitHub API endpoints", () => {
  it("returns configured:false gracefully when project has no repository URL", async () => {
    project.repositoryUrl = "";

    const res = await request(app)
      .get(`${githubBase}/repository`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.configured).toBe(false);
    expect(res.body.data.repository).toBeNull();
  });

  it("returns normalized repository metadata", async () => {
    vi.spyOn(githubService, "getRepositoryMetadata").mockResolvedValue({
      name: "verifylog",
      fullName: "acme/verifylog",
      defaultBranch: "main",
      language: "JavaScript",
      visibility: "public",
      url: "https://github.com/acme/verifylog",
      updatedAt: "2026-12-01T00:00:00Z",
      archived: false
    });

    const res = await request(app)
      .get(`${githubBase}/repository`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.configured).toBe(true);
    expect(res.body.data.repository.fullName).toBe("acme/verifylog");
  });

  it("blocks cross-team access to GitHub endpoints", async () => {
    Team.findOne.mockResolvedValue(null);

    const res = await request(app)
      .get(`${githubBase}/commits`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(404);
  });

  it("rejects invalid commit SHA when linking", async () => {
    const res = await request(app)
      .post(`${activityBase}/github/commit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ sha: "bad-sha!" });

    expect(res.status).toBe(400);
  });

  it("blocks non-creator/reviewer from linking commits", async () => {
    const res = await request(app)
      .post(`${activityBase}/github/commit`)
      .set("Authorization", `Bearer ${reviewerToken}`)
      .send({ sha });

    expect(res.status).toBe(403);
  });

  it("blocks linking commits to submitted or completed activities", async () => {
    activity.status = "pending_review";

    const res = await request(app)
      .post(`${activityBase}/github/commit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ sha });

    expect(res.status).toBe(409);
  });

  it("links verified commit and resets verification when syncFiles changes filesTouched", async () => {
    vi.spyOn(githubService, "getCommitDetails").mockResolvedValue({
      sha,
      shortSha: "ddddddd",
      message: "Modify auth middleware",
      url: `https://github.com/acme/verifylog/commit/${sha}`,
      authorName: "Dev",
      committedAt: "2026-12-10T10:00:00Z",
      repositoryFullName: "acme/verifylog",
      repositoryUrl: "https://github.com/acme/verifylog",
      changedFiles: [
        {
          filename: "server/src/middleware/auth.middleware.js",
          status: "modified",
          additions: 10,
          deletions: 2,
          changes: 12
        }
      ]
    });

    const res = await request(app)
      .post(`${activityBase}/github/commit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ sha, syncFiles: true });

    expect(res.status).toBe(200);
    expect(res.body.data.filesSynced).toBe(true);
    expect(res.body.data.verificationReset).toBe(true);
    expect(activity.githubCommit.sha).toBe(sha);
    expect(activity.riskAssessment.riskLevel).toBe("critical");
    expect(activity.coverage).toBe(0);
    expect(activity.status).toBe("draft");
    expect(AuditLog.create).toHaveBeenCalledTimes(1);
  });

  it("preserves existing coverage when linking commit without syncFiles", async () => {
    vi.spyOn(githubService, "getCommitDetails").mockResolvedValue({
      sha,
      shortSha: "ddddddd",
      message: "Document styling",
      url: `https://github.com/acme/verifylog/commit/${sha}`,
      authorName: "Dev",
      committedAt: "2026-12-10T10:00:00Z",
      repositoryFullName: "acme/verifylog",
      repositoryUrl: "https://github.com/acme/verifylog",
      changedFiles: [
        { filename: "README.md", status: "modified", additions: 3, deletions: 0, changes: 3 }
      ]
    });

    const res = await request(app)
      .post(`${activityBase}/github/commit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ sha, syncFiles: false });

    expect(res.status).toBe(200);
    expect(res.body.data.verificationReset).toBe(false);
    expect(activity.coverage).toBe(25);
  });
});

describe("Gemini recommendation API endpoints", () => {
  it("reports configured:false gracefully on GET when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    vi.spyOn(Recommendation, "findOne").mockReturnValue({
      sort: vi.fn().mockResolvedValue(null)
    });

    const res = await request(app)
      .get(`${activityBase}/recommendations`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.configured).toBe(false);
    expect(res.body.data.recommendation).toBeNull();
  });

  it("returns 503 on POST when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    vi.spyOn(Recommendation, "findOne").mockReturnValue({
      sort: vi.fn().mockResolvedValue(null)
    });

    const res = await request(app)
      .post(`${activityBase}/recommendations`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({});

    expect(res.status).toBe(503);
    expect(res.body.code).toBe("GEMINI_NOT_CONFIGURED");
  });

  it("generates and stores recommendations without modifying activity coverage or status", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.spyOn(Recommendation, "findOne").mockReturnValue({
      sort: vi.fn().mockResolvedValue(null)
    });
    vi.spyOn(geminiService, "generateVerificationRecommendations").mockResolvedValue({
      provider: "gemini",
      model: "gemini-2.5-flash",
      promptVersion: "1.0.0",
      output: validAiOutput
    });
    vi.spyOn(Recommendation, "create").mockImplementation(async data => ({
      _id: id(),
      createdAt: new Date("2026-12-10T10:00:00Z"),
      ...data
    }));

    const res = await request(app)
      .post(`${activityBase}/recommendations`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({});

    expect(res.status).toBe(201);
    expect(res.body.data.cached).toBe(false);
    expect(res.body.data.recommendation.stale).toBe(false);
    expect(activity.coverage).toBe(25);
    expect(activity.status).toBe("in_verification");
    expect(activity.save).not.toHaveBeenCalled();
    expect(AuditLog.create).toHaveBeenCalledTimes(1);
  });

  it("returns cached recommendation when context fingerprint matches", async () => {
    const fp = computeContextFingerprint(activity);
    vi.spyOn(Recommendation, "findOne").mockReturnValue({
      sort: vi.fn().mockResolvedValue({
        _id: id(),
        provider: "gemini",
        model: "gemini-2.5-flash",
        promptVersion: "1.0.0",
        contextFingerprint: fp,
        createdAt: new Date("2026-12-10T10:00:00Z"),
        output: validAiOutput
      })
    });
    const spy = vi.spyOn(geminiService, "generateVerificationRecommendations");

    const res = await request(app)
      .post(`${activityBase}/recommendations`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.data.cached).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });

  it("marks previously stored recommendation as stale on GET when activity changed", async () => {
    vi.spyOn(Recommendation, "findOne").mockReturnValue({
      sort: vi.fn().mockResolvedValue({
        _id: id(),
        provider: "gemini",
        model: "gemini-2.5-flash",
        promptVersion: "1.0.0",
        contextFingerprint: "old-fingerprint",
        createdAt: new Date("2026-12-10T10:00:00Z"),
        output: validAiOutput
      })
    });

    const res = await request(app)
      .get(`${activityBase}/recommendations`)
      .set("Authorization", `Bearer ${reviewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.recommendation.stale).toBe(true);
  });
});

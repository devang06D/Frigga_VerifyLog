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
import { generateToken } from "../src/utils/jwt.js";

const id = () => new mongoose.Types.ObjectId();

const ownerId = id();
const teamId = id();
const projectId = id();
const activityId = id();

const owner = { _id: ownerId, name: "Owner User", email: "owner@example.com" };

const makeLeanQuery = (resolvedValue) => ({
  select: vi.fn().mockReturnThis(),
  sort: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  populate: vi.fn().mockReturnThis(),
  lean: vi.fn().mockResolvedValue(resolvedValue)
});

let ownerToken;
let activity;

beforeEach(() => {
  vi.restoreAllMocks();
  process.env.JWT_SECRET = "verifylog-phase8-test-secret-at-least-32-characters";
  process.env.JWT_EXPIRES_IN = "1h";
  ownerToken = generateToken(ownerId.toString());

  activity = {
    _id: activityId,
    team: teamId,
    project: { _id: projectId, name: "VerifyLog Core" },
    createdBy: { _id: ownerId, name: "Owner User" },
    title: "Add analytics endpoint",
    aiTool: "Claude",
    category: "api",
    status: "draft",
    outcome: "pending",
    coverage: 0,
    promptSummary: "Build overview aggregation endpoint",
    aiContribution: "Drafted MongoDB $facet pipeline",
    manualChanges: "",
    filesTouched: ["server/src/services/analytics.service.js"],
    riskAssessment: {
      baseRisk: "high",
      riskLevel: "high",
      riskScore: 3,
      escalated: false,
      policyVersion: "1.0.0",
      reasons: [{ source: "category", risk: "high", message: "Category: api" }]
    },
    verification: {
      minimumCoverage: 85,
      checklist: [
        { checkId: "independent_review", label: "Independent review", required: true, weight: 20, completed: false, evidence: "" }
      ]
    },
    createdAt: new Date("2026-12-01T10:00:00Z"),
    archived: false
  };

  vi.spyOn(User, "findById").mockResolvedValue(owner);
  vi.spyOn(Team, "findOne").mockResolvedValue({
    _id: teamId,
    name: "Engineering Team",
    getMemberRole: () => "owner"
  });
  vi.spyOn(Project, "findOne").mockImplementation(() => {
    const doc = { _id: projectId, team: teamId, name: "VerifyLog Core", status: "active", repositoryUrl: "" };
    const promise = Promise.resolve(doc);
    promise.lean = vi.fn().mockResolvedValue(doc);
    return promise;
  });
  vi.spyOn(Project, "countDocuments").mockResolvedValue(1);
  vi.spyOn(Project, "find").mockReturnValue(
    makeLeanQuery([{ _id: projectId, name: "VerifyLog Core" }])
  );
  vi.spyOn(Activity, "aggregate").mockResolvedValue([{
    summary: [{ totalActivities: 1, coverageSum: 0, draft: 1 }],
    turnaround: [],
    byRisk: [{ _id: "high", count: 1 }],
    byTool: [{ _id: "Claude", count: 1, accepted: 0, modifiedAccepted: 0, rejected: 0, pending: 1 }],
    byCategory: [{ _id: "api", count: 1, accepted: 0, modifiedAccepted: 0, rejected: 0, coverageSum: 0 }],
    mandatoryChecks: [{ totalMandatory: 1, completedMandatory: 0 }]
  }]);
  vi.spyOn(Activity, "find").mockReturnValue(makeLeanQuery([activity]));
  vi.spyOn(Activity, "findOne").mockReturnValue(makeLeanQuery(activity));
  vi.spyOn(AuditLog, "find").mockReturnValue(makeLeanQuery([]));
});

describe("Analytics API integration", () => {
  it("returns team-scoped overview metrics with coverage explanation", async () => {
    const res = await request(app)
      .get(`/api/teams/${teamId}/analytics/overview`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.metrics.totalActivities).toBe(1);
    expect(res.body.data.coverageNote).toContain("not AI correctness");
  });

  it("rejects invalid analytics date ranges with 400", async () => {
    const res = await request(app)
      .get(`/api/teams/${teamId}/analytics/overview?startDate=2026-12-10&endDate=2026-12-01`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(400);
  });

  it("blocks cross-team access to analytics endpoints", async () => {
    Team.findOne.mockResolvedValue(null);

    const res = await request(app)
      .get(`/api/teams/${teamId}/analytics/insights`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(404);
  });

  it("returns trends and insights", async () => {
    const [trendsRes, insightsRes] = await Promise.all([
      request(app)
        .get(`/api/teams/${teamId}/analytics/trends?interval=day`)
        .set("Authorization", `Bearer ${ownerToken}`),
      request(app)
        .get(`/api/teams/${teamId}/analytics/insights`)
        .set("Authorization", `Bearer ${ownerToken}`)
    ]);

    expect(trendsRes.status).toBe(200);
    expect(trendsRes.body.data.series).toHaveLength(1);
    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.data.insights.sampleSize).toBe(1);
  });
});

describe("Report API integration", () => {
  it("returns downloadable Markdown for individual activity report", async () => {
    const res = await request(app)
      .get(`/api/teams/${teamId}/projects/${projectId}/activities/${activityId}/report`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/markdown");
    expect(res.headers["content-disposition"]).toContain("attachment; filename=");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.text).toContain("# VerifyLog Activity Report:");
    expect(res.text).toContain("Pending Verification Notice");
  });

  it("returns downloadable Markdown for project verification report", async () => {
    const res = await request(app)
      .get(`/api/teams/${teamId}/projects/${projectId}/report`)
      .set("Authorization", `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/markdown");
    expect(res.text).toContain("# VerifyLog Project Verification Report:");
  });

  it("generates AI usage disclosure report scoped to authorized team", async () => {
    const res = await request(app)
      .post(`/api/teams/${teamId}/reports/ai-usage`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        activityIds: [activityId.toString()],
        title: "Internship Disclosure",
        notes: "Synthetic verification demo"
      });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/markdown");
    expect(res.text).toContain("# Internship Disclosure");
    expect(res.text).toContain("Claude");
    expect(res.text).toContain("Pending / Not yet completed.");
  });

  it("rejects empty activityIds on AI usage report", async () => {
    const res = await request(app)
      .post(`/api/teams/${teamId}/reports/ai-usage`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ activityIds: [] });

    expect(res.status).toBe(400);
  });

  it("blocks cross-team report access", async () => {
    Team.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post(`/api/teams/${teamId}/reports/ai-usage`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ activityIds: [activityId.toString()] });

    expect(res.status).toBe(404);
  });
});

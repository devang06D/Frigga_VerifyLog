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

import {
  generateToken
} from "../src/utils/jwt.js";

import {
  buildActivityAssessment
} from "../src/services/activity.service.js";

import {
  updateVerificationCheck
} from "../src/services/verificationWorkflow.service.js";

const id = () => new mongoose.Types.ObjectId();

const ownerId = id();
const reviewerId = id();
const teamId = id();
const projectId = id();
const activityId = id();

const owner = {
  _id: ownerId,
  name: "Test Owner",
  email: "owner@example.com"
};

const reviewer = {
  _id: reviewerId,
  name: "Test Reviewer",
  email: "reviewer@example.com"
};

const validBody = {
  title: "Authentication integration test",
  aiTool: "ChatGPT",
  promptSummary: "Synthetic integration test activity",
  category: "authentication",
  filesTouched: ["src/auth.js"]
};

const baseUrl =
  `/api/teams/${teamId}/projects/${projectId}/activities`;

let ownerToken;
let reviewerToken;
let activity;

const makeActivity = () => ({
  _id: activityId,
  team: teamId,
  project: projectId,
  createdBy: ownerId,

  ...validBody,
  ...buildActivityAssessment(validBody),

  status: "draft",
  outcome: "pending",
  archived: false,
  manualChanges: "",

  save: vi.fn().mockResolvedValue(true)
});

const completeDeveloperChecks = activity => {

  for (const check of activity.verification.checklist) {

    if (check.checkId === "independent_review") {
      continue;
    }

    updateVerificationCheck({
      activity,
      checkId: check.checkId,
      completed: true,
      evidence: "Synthetic integration test evidence",
      userId: ownerId
    });
  }
};

beforeEach(() => {

  vi.restoreAllMocks();

  process.env.JWT_SECRET =
    "verifylog-integration-test-secret-at-least-32-characters";

  process.env.JWT_EXPIRES_IN = "1h";

  ownerToken = generateToken(ownerId.toString());

  reviewerToken = generateToken(
    reviewerId.toString()
  );

  activity = makeActivity();

  vi.spyOn(User, "findById")
    .mockImplementation(userId => {

      const user =
        userId.toString() === ownerId.toString()
          ? owner
          : reviewer;

      return Promise.resolve(user);
    });

  vi.spyOn(Team, "findOne")
    .mockResolvedValue({
      _id: teamId,

      getMemberRole: userId =>
        userId.toString() === ownerId.toString()
          ? "owner"
          : "reviewer"
    });

  vi.spyOn(Project, "findOne")
    .mockResolvedValue({
      _id: projectId,
      team: teamId,
      status: "active"
    });

  vi.spyOn(Activity, "findOne")
    .mockResolvedValue(activity);

  vi.spyOn(Activity, "create")
    .mockImplementation(async data => ({
      _id: activityId,
      ...data
    }));

  vi.spyOn(AuditLog, "create")
    .mockResolvedValue({});
});

describe("Activity API integration", () => {

  it("rejects unauthenticated requests", async () => {

    const res = await request(app)
      .post(baseUrl)
      .send(validBody);

    expect(res.status).toBe(401);
  });

  it("blocks non-team members", async () => {

    Team.findOne.mockResolvedValue(null);

    const res = await request(app)
      .post(baseUrl)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(validBody);

    expect(res.status).toBe(404);
  });

  it("rejects invalid project IDs", async () => {

    const res = await request(app)
      .post(`/api/teams/${teamId}/projects/invalid/activities`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(validBody);

    expect(res.status).toBe(400);
  });

  it("blocks reviewer activity creation", async () => {

    const res = await request(app)
      .post(baseUrl)
      .set("Authorization", `Bearer ${reviewerToken}`)
      .send(validBody);

    expect(res.status).toBe(403);
  });

  it("rejects client-controlled coverage", async () => {

    const res = await request(app)
      .post(baseUrl)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        ...validBody,
        coverage: 100
      });

    expect(res.status).toBe(400);
    expect(Activity.create).not.toHaveBeenCalled();
  });

  it("creates activity with server-generated assessment", async () => {

    const res = await request(app)
      .post(baseUrl)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(validBody);

    expect(res.status).toBe(201);

    expect(
      res.body.data.activity.riskAssessment.riskLevel
    ).toBe("critical");

    expect(
      res.body.data.activity.coverage
    ).toBe(0);

    expect(AuditLog.create).toHaveBeenCalledTimes(1);
  });

  it("blocks creation in archived projects", async () => {

    Project.findOne.mockResolvedValue({
      _id: projectId,
      team: teamId,
      status: "archived"
    });

    const res = await request(app)
      .post(baseUrl)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send(validBody);

    expect(res.status).toBe(409);
  });

  it("blocks creator completing independent review", async () => {

    const res = await request(app)
      .patch(`${baseUrl}/${activityId}/checks/independent_review`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        completed: true,
        evidence: "Synthetic evidence"
      });

    expect(res.status).toBe(403);
    expect(activity.save).not.toHaveBeenCalled();
  });

  it("blocks incomplete verification submission", async () => {

    const res = await request(app)
      .post(`${baseUrl}/${activityId}/submit`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({});

    expect(res.status).toBe(409);
    expect(activity.save).not.toHaveBeenCalled();
  });

  it("blocks creator self-review", async () => {

    completeDeveloperChecks(activity);

    activity.status = "pending_review";

    const res = await request(app)
      .post(`${baseUrl}/${activityId}/review`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        outcome: "accepted",
        comments: "Synthetic review comments"
      });

    expect(res.status).toBe(403);
    expect(activity.save).not.toHaveBeenCalled();
  });

  it("allows independent reviewer acceptance", async () => {

    completeDeveloperChecks(activity);

    activity.status = "pending_review";

    const res = await request(app)
      .post(`${baseUrl}/${activityId}/review`)
      .set("Authorization", `Bearer ${reviewerToken}`)
      .send({
        outcome: "accepted",
        comments: "Synthetic independent review evidence"
      });

    expect(res.status).toBe(200);

    expect(
      res.body.data.activity.status
    ).toBe("completed");

    expect(
      res.body.data.activity.outcome
    ).toBe("accepted");

    expect(
      res.body.data.activity.coverage
    ).toBe(100);

    expect(activity.save).toHaveBeenCalledTimes(1);
    expect(AuditLog.create).toHaveBeenCalledTimes(1);
  });

  it("blocks modification after completion", async () => {

    activity.status = "completed";
    activity.outcome = "accepted";

    const res = await request(app)
      .patch(`${baseUrl}/${activityId}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({
        title: "Modified after approval"
      });

    expect(res.status).toBe(409);
    expect(activity.save).not.toHaveBeenCalled();
  });

});
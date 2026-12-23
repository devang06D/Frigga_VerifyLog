import { describe, it, expect } from "vitest";
import mongoose from "mongoose";

import Activity from "../src/models/Activity.js";

import {
  classifyRisk
} from "../src/services/risk.service.js";

import {
  generateVerificationPolicy
} from "../src/services/verificationPolicy.service.js";

const teamId = new mongoose.Types.ObjectId();
const projectId = new mongoose.Types.ObjectId();
const creatorId = new mongoose.Types.ObjectId();
const reviewerId = new mongoose.Types.ObjectId();

const createActivity = () => {

  const category = "authentication";

  const filesTouched = [
    "src/middleware/auth.middleware.js"
  ];

  const riskAssessment = classifyRisk({
    category,
    filesTouched
  });

  const verification = generateVerificationPolicy(
    riskAssessment.riskLevel
  );

  return new Activity({
    title: "JWT authentication implementation",
    team: teamId,
    project: projectId,
    createdBy: creatorId,

    aiTool: "ChatGPT",

    promptSummary:
      "Generate JWT authentication middleware",

    aiContribution:
      "Suggested middleware implementation",

    category,
    filesTouched,
    riskAssessment,
    verification
  });
};

describe("Activity model", () => {

  it("accepts a valid activity", async () => {
    await expect(
      createActivity().validate()
    ).resolves.toBeUndefined();
  });

  it("defaults to draft status", () => {
    expect(createActivity().status)
      .toBe("draft");
  });

  it("defaults to pending outcome", () => {
    expect(createActivity().outcome)
      .toBe("pending");
  });

  it("defaults to zero coverage", () => {
    expect(createActivity().coverage)
      .toBe(0);
  });

  it("stores the correct risk classification", () => {
    expect(
      createActivity().riskAssessment.riskLevel
    ).toBe("critical");
  });

  it("stores all critical verification checks", () => {
    expect(
      createActivity().verification.checklist.length
    ).toBe(6);
  });

  it("rejects missing project references", async () => {
    const activity = createActivity();
    activity.project = undefined;

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects invalid AI tools", async () => {
    const activity = createActivity();
    activity.aiTool = "Invalid Tool";

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("requires a name for custom AI tools", async () => {
    const activity = createActivity();
    activity.aiTool = "Other";

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects coverage above 100", async () => {
    const activity = createActivity();
    activity.coverage = 101;

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects mismatched risk and policy", async () => {
    const activity = createActivity();
    activity.verification.riskLevel = "low";

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects duplicate verification checks", async () => {
    const activity = createActivity();

    activity.verification.checklist.push(
      activity.verification.checklist[0].toObject()
    );

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects completed activities without outcomes", async () => {
    const activity = createActivity();
    activity.status = "completed";

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects final outcomes on draft activities", async () => {
    const activity = createActivity();
    activity.outcome = "accepted";

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("rejects self-review", async () => {
    const activity = createActivity();
    activity.review.reviewer = creatorId;

    await expect(
      activity.validate()
    ).rejects.toThrow();
  });

  it("accepts an independently reviewed rejection", async () => {
    const activity = createActivity();

    activity.status = "completed";
    activity.outcome = "rejected";

    activity.review.reviewer = reviewerId;
    activity.review.comments = "Verification failed";
    activity.review.reviewedAt = new Date();

    activity.completedAt = new Date();

    await expect(
      activity.validate()
    ).resolves.toBeUndefined();
  });

});
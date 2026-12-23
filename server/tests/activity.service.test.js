import { describe, it, expect } from "vitest";

import {
  buildActivityAssessment,
  resetActivityVerification
} from "../src/services/activity.service.js";

import {
  createActivitySchema,
  updateActivitySchema
} from "../src/validators/activity.validator.js";

const validActivity = {
  title: "JWT authentication implementation",
  aiTool: "ChatGPT",
  promptSummary: "Implement JWT authentication middleware",
  category: "authentication",
  filesTouched: ["src/utils/jwt.js"]
};

describe("Activity service", () => {

  it("generates risk assessment", () => {

    const result =
      buildActivityAssessment(validActivity);

    expect(result.riskAssessment.riskLevel)
      .toBe("critical");
  });

  it("generates matching verification policy", () => {

    const result =
      buildActivityAssessment(validActivity);

    expect(result.verification.riskLevel)
      .toBe("critical");

    expect(result.verification.checklist.length)
      .toBe(6);
  });

  it("initializes zero coverage", () => {

    expect(
      buildActivityAssessment(validActivity).coverage
    ).toBe(0);
  });

  it("automatically escalates risky files", () => {

    const result = buildActivityAssessment({
      category: "documentation",
      filesTouched: ["src/utils/jwt.js"]
    });

    expect(result.riskAssessment.riskLevel)
      .toBe("critical");
  });

  it("resets previous verification", () => {

    const activity = {
      ...validActivity,
      coverage: 100,
      status: "in_verification"
    };

    resetActivityVerification(activity);

    expect(activity.coverage).toBe(0);
    expect(activity.status).toBe("draft");
    expect(activity.outcome).toBe("pending");

    expect(
      activity.verification.checklist.every(
        check => !check.completed
      )
    ).toBe(true);
  });

});

describe("Activity validators", () => {

  it("accepts valid activity data", () => {

    expect(
      createActivitySchema.safeParse(
        validActivity
      ).success
    ).toBe(true);
  });

  it("rejects client-supplied coverage", () => {

    expect(
      createActivitySchema.safeParse({
        ...validActivity,
        coverage: 100
      }).success
    ).toBe(false);
  });

  it("rejects client-supplied risk assessment", () => {

    expect(
      createActivitySchema.safeParse({
        ...validActivity,
        riskAssessment: {
          riskLevel: "low"
        }
      }).success
    ).toBe(false);
  });

  it("rejects direct outcome modification", () => {

    expect(
      updateActivitySchema.safeParse({
        outcome: "accepted"
      }).success
    ).toBe(false);
  });

  it("rejects empty update requests", () => {

    expect(
      updateActivitySchema.safeParse({}).success
    ).toBe(false);
  });

  it("requires custom AI tool names", () => {

    expect(
      createActivitySchema.safeParse({
        ...validActivity,
        aiTool: "Other"
      }).success
    ).toBe(false);
  });

  it("rejects verification manipulation", () => {

    expect(
      updateActivitySchema.safeParse({
        verification: {
          minimumCoverage: 0
        }
      }).success
    ).toBe(false);
  });

  it("accepts partial indicator updates", () => {

    expect(
      updateActivitySchema.safeParse({
        indicators: {
          handlesSensitiveData: true
        }
      }).success
    ).toBe(true);
  });

});
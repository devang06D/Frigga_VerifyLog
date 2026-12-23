import { describe, it, expect } from "vitest";

import {
  generateVerificationPolicy
} from "../src/services/verificationPolicy.service.js";

import {
  updateVerificationCheck,
  evaluateSubmissionReadiness,
  completeIndependentReview
} from "../src/services/verificationWorkflow.service.js";

const creatorId = "507f1f77bcf86cd799439011";
const reviewerId = "507f1f77bcf86cd799439012";

const createActivity = () => ({
  createdBy: creatorId,
  coverage: 0,
  verification: generateVerificationPolicy("critical")
});

const completeDeveloperChecks = activity => {

  activity.verification.checklist
    .filter(c => c.checkId !== "independent_review")
    .forEach(check => {

      updateVerificationCheck({
        activity,
        checkId: check.checkId,
        completed: true,
        evidence: "Test evidence fixture",
        userId: creatorId
      });
    });

  return activity;
};

describe("Verification workflow", () => {

  it("updates coverage after completing a check", () => {

    const activity = createActivity();

    updateVerificationCheck({
      activity,
      checkId: "automated_testing",
      completed: true,
      evidence: "Automated test fixture",
      userId: creatorId
    });

    expect(activity.coverage).toBe(25);
  });

  it("blocks creator completing independent review", () => {

    expect(() => updateVerificationCheck({
      activity: createActivity(),
      checkId: "independent_review",
      completed: true,
      evidence: "Review fixture",
      userId: creatorId
    })).toThrow();
  });

  it("requires evidence for mandatory checks", () => {

    expect(() => updateVerificationCheck({
      activity: createActivity(),
      checkId: "manual_testing",
      completed: true,
      evidence: "",
      userId: creatorId
    })).toThrow();
  });

  it("blocks incomplete submission", () => {

    const activity = createActivity();

    expect(
      evaluateSubmissionReadiness(
        activity.verification
      ).eligible
    ).toBe(false);
  });

  it("allows submission at 80 percent critical coverage", () => {

    const activity = completeDeveloperChecks(
      createActivity()
    );

    expect(activity.coverage).toBe(80);

    expect(
      evaluateSubmissionReadiness(
        activity.verification
      ).eligible
    ).toBe(true);
  });

  it("does not persist simulated review", () => {

    const activity = completeDeveloperChecks(
      createActivity()
    );

    evaluateSubmissionReadiness(activity.verification);

    expect(
      activity.verification.checklist.find(
        c => c.checkId === "independent_review"
      ).completed
    ).toBe(false);

    expect(activity.coverage).toBe(80);
  });

  it("blocks self-review", () => {

    expect(() => completeIndependentReview({
      activity: createActivity(),
      reviewerId: creatorId,
      comments: "Review fixture"
    })).toThrow("Self-review is not allowed");
  });

  it("reaches full coverage after independent review", () => {

    const activity = completeDeveloperChecks(
      createActivity()
    );

    const result = completeIndependentReview({
      activity,
      reviewerId,
      comments: "Independent review fixture"
    });

    expect(activity.coverage).toBe(100);
    expect(result.eligible).toBe(true);
  });

  it("reduces coverage when a check is reopened", () => {

    const activity = completeDeveloperChecks(
      createActivity()
    );

    updateVerificationCheck({
      activity,
      checkId: "automated_testing",
      completed: false,
      evidence: "",
      userId: creatorId
    });

    expect(activity.coverage).toBe(55);
  });

  it("rejects unknown verification checks", () => {

    expect(() => updateVerificationCheck({
      activity: createActivity(),
      checkId: "unknown",
      completed: true,
      evidence: "Test fixture",
      userId: creatorId
    })).toThrow("Verification check not found");
  });

});
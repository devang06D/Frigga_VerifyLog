import {
  describe,
  it,
  expect
} from "vitest";

import {
  calculateCoverage,
  isCheckSatisfied
} from "../src/services/coverage.service.js";

import {
  evaluateApprovalGate
} from "../src/services/approvalGate.service.js";

import {
  generateVerificationPolicy
} from "../src/services/verificationPolicy.service.js";

const completeCheck = (check) => {

  check.completed = true;

  check.evidence =
    "Verification completed successfully";

  check.completedBy =
    "507f1f77bcf86cd799439011";

  check.completedAt = new Date();

  return check;
};

const completeRequired = (policy) => {

  policy.checklist
    .filter(check => check.required)
    .forEach(completeCheck);

  return policy;
};

describe("Weighted coverage calculator", () => {

  it("returns zero for an empty checklist", () => {

    expect(
      calculateCoverage([]).coverage
    ).toBe(0);
  });

  it("returns zero for incomplete checks", () => {

    const policy =
      generateVerificationPolicy("critical");

    expect(
      calculateCoverage(policy.checklist).coverage
    ).toBe(0);
  });

  it("calculates full coverage", () => {

    const policy =
      generateVerificationPolicy("critical");

    policy.checklist.forEach(completeCheck);

    expect(
      calculateCoverage(policy.checklist).coverage
    ).toBe(100);
  });

  it("calculates weighted partial coverage", () => {

    const policy =
      generateVerificationPolicy("critical");

    completeCheck(
      policy.checklist.find(
        c => c.checkId === "automated_testing"
      )
    );

    expect(
      calculateCoverage(policy.checklist).coverage
    ).toBe(25);
  });

  it("normalizes applicable low-risk weights", () => {

    const policy =
      generateVerificationPolicy("low");

    completeRequired(policy);

    expect(
      calculateCoverage(policy.checklist).coverage
    ).toBe(66.67);
  });

  it("does not count missing required evidence", () => {

    const policy =
      generateVerificationPolicy("critical");

    const check = policy.checklist[0];

    completeCheck(check);

    check.evidence = "";

    expect(
      isCheckSatisfied(check)
    ).toBe(false);
  });

  it("rejects whitespace-only evidence", () => {

    const policy =
      generateVerificationPolicy("critical");

    const check = policy.checklist[0];

    completeCheck(check);

    check.evidence = "   ";

    expect(
      isCheckSatisfied(check)
    ).toBe(false);
  });

  it("requires completion identity", () => {

    const policy =
      generateVerificationPolicy("high");

    const check = policy.checklist[0];

    completeCheck(check);

    check.completedBy = null;

    expect(
      isCheckSatisfied(check)
    ).toBe(false);
  });

  it("requires completion timestamp", () => {

    const policy =
      generateVerificationPolicy("high");

    const check = policy.checklist[0];

    completeCheck(check);

    check.completedAt = null;

    expect(
      isCheckSatisfied(check)
    ).toBe(false);
  });

  it("identifies missing mandatory checks", () => {

    const policy =
      generateVerificationPolicy("critical");

    const result =
      calculateCoverage(policy.checklist);

    expect(
      result.missingRequiredChecks.length
    ).toBe(6);
  });

  it("rejects invalid verification weights", () => {

    const policy =
      generateVerificationPolicy("high");

    policy.checklist[0].weight = -10;

    expect(() =>
      calculateCoverage(policy.checklist)
    ).toThrow("Invalid verification weight");
  });

  it("rejects duplicate check IDs", () => {

    const policy =
      generateVerificationPolicy("high");

    policy.checklist.push({
      ...policy.checklist[0]
    });

    expect(() =>
      calculateCoverage(policy.checklist)
    ).toThrow("Invalid or duplicate check ID");
  });

});

describe("Approval gate", () => {

  it("allows low-risk mandatory completion", () => {

    const policy = completeRequired(
      generateVerificationPolicy("low")
    );

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(true);
  });

  it("blocks insufficient medium-risk coverage", () => {

    const policy = completeRequired(
      generateVerificationPolicy("medium")
    );

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(false);
  });

  it("allows high-risk mandatory completion", () => {

    const policy = completeRequired(
      generateVerificationPolicy("high")
    );

    const result =
      evaluateApprovalGate(policy);

    expect(result.coverage).toBe(85);

    expect(result.eligible).toBe(true);
  });

  it("blocks incomplete critical activities", () => {

    const policy =
      generateVerificationPolicy("critical");

    policy.checklist
      .slice(0, 5)
      .forEach(completeCheck);

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(false);
  });

  it("allows fully verified critical activities", () => {

    const policy = completeRequired(
      generateVerificationPolicy("critical")
    );

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(true);
  });

  it("blocks missing mandatory checks despite high coverage", () => {

    const policy =
      generateVerificationPolicy("high");

    policy.checklist
      .filter(c =>
        c.checkId !== "supporting_evidence"
      )
      .forEach(completeCheck);

    const result =
      evaluateApprovalGate(policy);

    expect(result.coverage).toBe(90);

    expect(result.eligible).toBe(false);
  });

  it("blocks missing evidence", () => {

    const policy = completeRequired(
      generateVerificationPolicy("high")
    );

    policy.checklist[0].evidence = "";

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(false);
  });

  it("blocks inconsistent policy weights", () => {

    const policy = completeRequired(
      generateVerificationPolicy("critical")
    );

    policy.totalApplicableWeight = 90;

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(false);
  });

  it("blocks missing verification policies", () => {

    expect(
      evaluateApprovalGate(null).eligible
    ).toBe(false);
  });

  it("blocks disabled independent review", () => {

    const policy = completeRequired(
      generateVerificationPolicy("critical")
    );

    policy.independentReviewRequired = false;

    expect(
      evaluateApprovalGate(policy).eligible
    ).toBe(false);
  });

});
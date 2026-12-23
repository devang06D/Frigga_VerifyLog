import { describe, it, expect } from "vitest";

import {
  generateVerificationPolicy
} from "../src/services/verificationPolicy.service.js";

describe("Verification policy engine", () => {

  it("generates low-risk policy", () => {
    const policy = generateVerificationPolicy("low");

    expect(policy.minimumCoverage).toBe(60);
    expect(policy.requiredCheckCount).toBe(2);
    expect(policy.optionalCheckCount).toBe(1);
  });

  it("generates medium-risk policy", () => {
    const policy = generateVerificationPolicy("medium");

    expect(policy.minimumCoverage).toBe(75);
    expect(policy.requiredCheckCount).toBe(3);
  });

  it("generates high-risk policy", () => {
    const policy = generateVerificationPolicy("high");

    expect(policy.minimumCoverage).toBe(85);
    expect(policy.requiredCheckCount).toBe(5);
  });

  it("generates critical-risk policy", () => {
    const policy = generateVerificationPolicy("critical");

    expect(policy.minimumCoverage).toBe(100);
    expect(policy.requiredCheckCount).toBe(6);
    expect(policy.optionalCheckCount).toBe(0);
  });

  it("rejects invalid risk levels", () => {
    expect(() =>
      generateVerificationPolicy("unknown")
    ).toThrow("Invalid risk level");
  });

  it("initializes all checks as incomplete", () => {
    const policy = generateVerificationPolicy("critical");

    expect(
      policy.checklist.every(
        check => check.completed === false
      )
    ).toBe(true);
  });

  it("requires evidence for mandatory checks", () => {
    const policy = generateVerificationPolicy("high");

    expect(
      policy.checklist
        .filter(check => check.required)
        .every(check => check.evidenceRequired)
    ).toBe(true);
  });

  it("calculates applicable low-risk weight", () => {
    const policy = generateVerificationPolicy("low");

    expect(policy.totalApplicableWeight).toBe(45);
  });

  it("calculates applicable medium-risk weight", () => {
    const policy = generateVerificationPolicy("medium");

    expect(policy.totalApplicableWeight).toBe(85);
  });

  it("calculates critical-risk total weight", () => {
    const policy = generateVerificationPolicy("critical");

    expect(policy.totalApplicableWeight).toBe(100);
  });

  it("requires independent review at every risk level", () => {
    for (const risk of [
      "low", "medium", "high", "critical"
    ]) {

      const policy = generateVerificationPolicy(risk);

      expect(policy.independentReviewRequired)
        .toBe(true);

      expect(
        policy.checklist.find(
          check => check.checkId === "independent_review"
        ).required
      ).toBe(true);
    }
  });

  it("generates independent checklist instances", () => {
    const first = generateVerificationPolicy("high");
    const second = generateVerificationPolicy("high");

    first.checklist[0].completed = true;

    expect(second.checklist[0].completed).toBe(false);
  });

  it("includes the policy version", () => {
    const policy = generateVerificationPolicy("high");

    expect(policy.policyVersion).toBe("1.0.0");
  });

  it("requires security review for critical activities", () => {
    const policy = generateVerificationPolicy("critical");

    const securityCheck = policy.checklist.find(
      check => check.checkId === "security_review"
    );

    expect(securityCheck.required).toBe(true);
    expect(securityCheck.evidenceRequired).toBe(true);
  });

});
import { describe, it, expect } from "vitest";

import {
  classifyRisk
} from "../src/services/risk.service.js";

describe("Risk classification engine", () => {

  it("classifies documentation as low risk", () => {
    const result = classifyRisk({
      category: "documentation"
    });

    expect(result.riskLevel).toBe("low");
  });

  it("classifies frontend logic as medium risk", () => {
    expect(
      classifyRisk({
        category: "frontend"
      }).riskLevel
    ).toBe("medium");
  });

  it("classifies backend logic as high risk", () => {
    expect(
      classifyRisk({
        category: "backend"
      }).riskLevel
    ).toBe("high");
  });

  it("classifies authentication as critical", () => {
    expect(
      classifyRisk({
        category: "authentication"
      }).riskLevel
    ).toBe("critical");
  });

  it("escalates security-related files", () => {
    const result = classifyRisk({
      category: "documentation",
      filesTouched: [
        "src/middleware/auth.middleware.js"
      ]
    });

    expect(result.riskLevel).toBe("critical");
    expect(result.escalated).toBe(true);
  });

  it("escalates database files", () => {
    expect(
      classifyRisk({
        category: "frontend",
        filesTouched: ["src/models/User.js"]
      }).riskLevel
    ).toBe("high");
  });

  it("handles Windows file paths", () => {
    expect(
      classifyRisk({
        category: "documentation",
        filesTouched: [
          "server\\src\\utils\\jwt.js"
        ]
      }).riskLevel
    ).toBe("critical");
  });

  it("detects environment configuration files", () => {
    expect(
      classifyRisk({
        category: "documentation",
        filesTouched: ["server/.env.example"]
      }).riskLevel
    ).toBe("critical");
  });

  it("escalates sensitive data operations", () => {
    expect(
      classifyRisk({
        category: "frontend",
        indicators: {
          handlesSensitiveData: true
        }
      }).riskLevel
    ).toBe("critical");
  });

  it("escalates database schema changes", () => {
    expect(
      classifyRisk({
        category: "documentation",
        indicators: {
          modifiesDatabaseSchema: true
        }
      }).riskLevel
    ).toBe("high");
  });

  it("never reduces the category risk", () => {
    expect(
      classifyRisk({
        category: "security",
        filesTouched: ["README.md"]
      }).riskLevel
    ).toBe("critical");
  });

  it("uses the highest applicable risk", () => {
    expect(
      classifyRisk({
        category: "frontend",
        filesTouched: [
          "src/models/User.js",
          "src/utils/jwt.js"
        ]
      }).riskLevel
    ).toBe("critical");
  });

  it("handles unknown categories conservatively", () => {
    const result = classifyRisk({
      category: "unknown"
    });

    expect(result.category).toBe("other");
    expect(result.riskLevel).toBe("high");
  });

  it("returns explainable classification reasons", () => {
    const result = classifyRisk({
      category: "documentation",
      filesTouched: ["src/utils/jwt.js"]
    });

    expect(result.reasons.length)
      .toBeGreaterThan(1);

    expect(result.policyVersion)
      .toBe("1.0.0");
  });

  it("detects dependency modifications", () => {
    expect(
      classifyRisk({
        category: "documentation",
        filesTouched: ["server/package.json"]
      }).riskLevel
    ).toBe("high");
  });

});
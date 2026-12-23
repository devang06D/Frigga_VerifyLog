import { describe, it, expect } from "vitest";
import mongoose from "mongoose";

import AuditLog from "../src/models/AuditLog.js";

import {
  sanitizeAuditMetadata
} from "../src/services/audit.service.js";

import {
  AUDIT_ACTIONS
} from "../src/config/audit.config.js";

const createLog = () => new AuditLog({
  team: new mongoose.Types.ObjectId(),
  project: new mongoose.Types.ObjectId(),
  activity: new mongoose.Types.ObjectId(),
  actor: new mongoose.Types.ObjectId(),
  actorRole: "developer",
  action: AUDIT_ACTIONS.ACTIVITY_CREATED,

  metadata: {
    riskLevel: "critical"
  }
});

describe("Audit logging", () => {

  it("accepts a valid audit record", async () => {

    await expect(
      createLog().validate()
    ).resolves.toBeUndefined();
  });

  it("requires actor identity", async () => {

    const log = createLog();
    log.actor = undefined;

    await expect(
      log.validate()
    ).rejects.toThrow();
  });

  it("rejects invalid audit actions", async () => {

    const log = createLog();
    log.action = "unknown.action";

    await expect(
      log.validate()
    ).rejects.toThrow();
  });

  it("rejects invalid actor roles", async () => {

    const log = createLog();
    log.actorRole = "unknown";

    await expect(
      log.validate()
    ).rejects.toThrow();
  });

  it("preserves allowed metadata", () => {

    const result = sanitizeAuditMetadata(
      AUDIT_ACTIONS.ACTIVITY_CREATED,
      {
        riskLevel: "critical",
        category: "authentication"
      }
    );

    expect(result).toEqual({
      riskLevel: "critical",
      category: "authentication"
    });
  });

  it("removes sensitive metadata fields", () => {

    const result = sanitizeAuditMetadata(
      AUDIT_ACTIONS.ACTIVITY_CREATED,
      {
        riskLevel: "critical",
        password: "test-password",
        token: "test-token",
        apiKey: "test-key"
      }
    );

    expect(result).toEqual({
      riskLevel: "critical"
    });
  });

  it("removes unapproved prompt content", () => {

    const result = sanitizeAuditMetadata(
      AUDIT_ACTIONS.CHECK_UPDATED,
      {
        checkId: "manual_testing",
        coverage: 15,
        promptSummary: "Private content"
      }
    );

    expect(result).toEqual({
      checkId: "manual_testing",
      coverage: 15
    });
  });

  it("returns empty metadata for unknown actions", () => {

    expect(
      sanitizeAuditMetadata("unknown", {
        coverage: 100
      })
    ).toEqual({});
  });

  it("preserves review outcome metadata", () => {

    const result = sanitizeAuditMetadata(
      AUDIT_ACTIONS.REVIEW_COMPLETED,
      {
        outcome: "accepted",
        coverage: 100,
        status: "completed"
      }
    );

    expect(result.coverage).toBe(100);
    expect(result.outcome).toBe("accepted");
  });

  it("marks actor and action as immutable", () => {

    expect(
      AuditLog.schema.path("actor").options.immutable
    ).toBe(true);

    expect(
      AuditLog.schema.path("action").options.immutable
    ).toBe(true);
  });

});
import { describe, it, expect } from "vitest";

import {
  PERMISSIONS,
  hasPermission
} from "../src/config/permissions.js";

import {
  evaluateReviewPermission
} from "../src/services/reviewPolicy.js";

describe("Role-based permissions", () => {

  it("allows owners to manage members", () => {
    expect(
      hasPermission("owner", PERMISSIONS.MEMBER_MANAGE)
    ).toBe(true);
  });

  it("allows owners to create projects", () => {
    expect(
      hasPermission("owner", PERMISSIONS.PROJECT_CREATE)
    ).toBe(true);
  });

  it("allows developers to create activities", () => {
    expect(
      hasPermission("developer", PERMISSIONS.ACTIVITY_CREATE)
    ).toBe(true);
  });

  it("prevents developers from managing members", () => {
    expect(
      hasPermission("developer", PERMISSIONS.MEMBER_MANAGE)
    ).toBe(false);
  });

  it("prevents developers from approving activities", () => {
    expect(
      hasPermission("developer", PERMISSIONS.ACTIVITY_REVIEW)
    ).toBe(false);
  });

  it("allows reviewers to review activities", () => {
    expect(
      hasPermission("reviewer", PERMISSIONS.ACTIVITY_REVIEW)
    ).toBe(true);
  });

  it("prevents reviewers from creating activities", () => {
    expect(
      hasPermission("reviewer", PERMISSIONS.ACTIVITY_CREATE)
    ).toBe(false);
  });

  it("rejects unknown roles", () => {
    expect(
      hasPermission("admin", PERMISSIONS.PROJECT_READ)
    ).toBe(false);
  });

  it("rejects unknown permissions", () => {
    expect(
      hasPermission("owner", "unknown:permission")
    ).toBe(false);
  });

});

describe("Independent review policy", () => {

  it("allows independent reviewers", () => {
    const result = evaluateReviewPermission({
      reviewerId: "user-2",
      creatorId: "user-1",
      reviewerRole: "reviewer"
    });

    expect(result.allowed).toBe(true);
  });

  it("prevents owners from reviewing their own work", () => {
    const result = evaluateReviewPermission({
      reviewerId: "user-1",
      creatorId: "user-1",
      reviewerRole: "owner"
    });

    expect(result.allowed).toBe(false);
  });

  it("prevents reviewers from reviewing their own work", () => {
    const result = evaluateReviewPermission({
      reviewerId: "user-1",
      creatorId: "user-1",
      reviewerRole: "reviewer"
    });

    expect(result.allowed).toBe(false);
  });

  it("prevents unauthorized developers from reviewing", () => {
    const result = evaluateReviewPermission({
      reviewerId: "user-2",
      creatorId: "user-1",
      reviewerRole: "developer"
    });

    expect(result.allowed).toBe(false);
  });

  it("rejects missing identities", () => {
    const result = evaluateReviewPermission({
      reviewerId: null,
      creatorId: "user-1",
      reviewerRole: "owner"
    });

    expect(result.allowed).toBe(false);
  });

});
import { describe, it, expect } from "vitest";
import mongoose from "mongoose";

import Project from "../src/models/Project.js";

import {
  createProjectSchema,
  updateProjectSchema
} from "../src/validators/project.validator.js";

const teamId = new mongoose.Types.ObjectId();
const userId = new mongoose.Types.ObjectId();

const createProject = () => new Project({
  name: "VerifyLog Backend",
  team: teamId,
  createdBy: userId,
  description: "Backend development"
});

describe("Project model", () => {

  it("accepts a valid project", async () => {
    await expect(
      createProject().validate()
    ).resolves.toBeUndefined();
  });

  it("defaults to active status", () => {
    expect(createProject().status).toBe("active");
  });

  it("requires a team reference", async () => {
    const project = createProject();
    project.team = undefined;

    await expect(
      project.validate()
    ).rejects.toThrow();
  });

  it("requires a creator reference", async () => {
    const project = createProject();
    project.createdBy = undefined;

    await expect(
      project.validate()
    ).rejects.toThrow();
  });

  it("rejects invalid project status", async () => {
    const project = createProject();
    project.status = "deleted";

    await expect(
      project.validate()
    ).rejects.toThrow();
  });

  it("accepts valid GitHub repository URLs", async () => {
    const project = createProject();

    project.repositoryUrl =
      "https://github.com/example/verifylog";

    await expect(
      project.validate()
    ).resolves.toBeUndefined();
  });

  it("rejects unsupported repository URLs", async () => {
    const project = createProject();

    project.repositoryUrl =
      "https://example.com/repository";

    await expect(
      project.validate()
    ).rejects.toThrow();
  });

});

describe("Project validators", () => {

  it("accepts valid project creation", () => {
    expect(
      createProjectSchema.safeParse({
        name: "VerifyLog Backend"
      }).success
    ).toBe(true);
  });

  it("rejects client-supplied team identity", () => {
    expect(
      createProjectSchema.safeParse({
        name: "VerifyLog Backend",
        team: teamId.toString()
      }).success
    ).toBe(false);
  });

  it("rejects empty update requests", () => {
    expect(
      updateProjectSchema.safeParse({}).success
    ).toBe(false);
  });

  it("accepts project archiving", () => {
    expect(
      updateProjectSchema.safeParse({
        status: "archived"
      }).success
    ).toBe(true);
  });

  it("rejects creator modification", () => {
    expect(
      updateProjectSchema.safeParse({
        createdBy: userId.toString()
      }).success
    ).toBe(false);
  });

});
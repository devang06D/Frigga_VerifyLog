import { describe, it, expect } from "vitest";
import mongoose from "mongoose";

import Team, {
  TEAM_ROLES
} from "../src/models/Team.js";

describe("Team model", () => {

  const ownerId = new mongoose.Types.ObjectId();
  const developerId = new mongoose.Types.ObjectId();
  const reviewerId = new mongoose.Types.ObjectId();

  const createTeam = () => new Team({
    name: "VerifyLog Engineering",
    owner: ownerId,
    members: [
      {
        user: ownerId,
        role: TEAM_ROLES.OWNER
      },
      {
        user: developerId,
        role: TEAM_ROLES.DEVELOPER
      },
      {
        user: reviewerId,
        role: TEAM_ROLES.REVIEWER
      }
    ]
  });

  it("accepts a valid team", async () => {
    const team = createTeam();

    await expect(team.validate())
      .resolves.toBeUndefined();
  });

  it("rejects a missing team name", async () => {
    const team = createTeam();
    team.name = "";

    await expect(team.validate()).rejects.toThrow();
  });

  it("rejects invalid member roles", async () => {
    const team = createTeam();
    team.members[1].role = "admin";

    await expect(team.validate()).rejects.toThrow();
  });

  it("rejects duplicate team members", async () => {
    const team = createTeam();

    team.members.push({
      user: developerId,
      role: TEAM_ROLES.DEVELOPER
    });

    await expect(team.validate()).rejects.toThrow();
  });

  it("rejects teams without an owner member", async () => {
    const team = createTeam();
    team.members.shift();

    await expect(team.validate()).rejects.toThrow();
  });

  it("rejects multiple owners", async () => {
    const team = createTeam();
    team.members[1].role = TEAM_ROLES.OWNER;

    await expect(team.validate()).rejects.toThrow();
  });

  it("rejects mismatched owner references", async () => {
    const team = createTeam();
    team.owner = new mongoose.Types.ObjectId();

    await expect(team.validate()).rejects.toThrow();
  });

  it("returns the correct member role", () => {
    const team = createTeam();

    expect(team.getMemberRole(developerId))
      .toBe(TEAM_ROLES.DEVELOPER);

    expect(team.getMemberRole(reviewerId))
      .toBe(TEAM_ROLES.REVIEWER);
  });

  it("identifies existing team members", () => {
    const team = createTeam();

    expect(team.isMember(ownerId)).toBe(true);
    expect(team.isMember(developerId)).toBe(true);
  });

  it("rejects non-member access checks", () => {
    const team = createTeam();
    const outsiderId = new mongoose.Types.ObjectId();

    expect(team.isMember(outsiderId)).toBe(false);
    expect(team.getMemberRole(outsiderId)).toBeNull();
  });
});
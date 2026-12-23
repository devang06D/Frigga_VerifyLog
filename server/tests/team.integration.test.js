import request from "supertest";
import mongoose from "mongoose";

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach
} from "vitest";

import app from "../src/app.js";
import User from "../src/models/User.js";
import Team from "../src/models/Team.js";
import { generateToken } from "../src/utils/jwt.js";

const ownerId = new mongoose.Types.ObjectId();
const developerId = new mongoose.Types.ObjectId();
const outsiderId = new mongoose.Types.ObjectId();
const teamId = new mongoose.Types.ObjectId();

const createMockTeam = () => {
  const team = new Team({
    _id: teamId,
    name: "Integration Test Team",
    owner: ownerId,
    members: [
      {
        user: ownerId,
        role: "owner"
      },
      {
        user: developerId,
        role: "developer"
      }
    ]
  });

  vi.spyOn(team, "save").mockResolvedValue(team);
  vi.spyOn(team, "populate").mockResolvedValue(team);

  return team;
};

const authHeader = (userId) =>
  `Bearer ${generateToken(userId)}`;

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", "a".repeat(64));
  vi.stubEnv("JWT_EXPIRES_IN", "1h");

  vi.spyOn(User, "findById").mockImplementation(
    async (id) => ({
      _id: id,
      name: "Test User"
    })
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("Team API integration", () => {

  it("rejects unauthenticated team creation", async () => {
    const response = await request(app)
      .post("/api/teams")
      .send({ name: "Test Team" });

    expect(response.status).toBe(401);
  });

  it("rejects invalid team data", async () => {
    const response = await request(app)
      .post("/api/teams")
      .set("Authorization", authHeader(ownerId))
      .send({ name: "" });

    expect(response.status).toBe(400);
  });

  it("creates a team for an authenticated user", async () => {
    const team = createMockTeam();

    vi.spyOn(Team, "create").mockResolvedValue(team);

    const response = await request(app)
      .post("/api/teams")
      .set("Authorization", authHeader(ownerId))
      .send({ name: "Integration Test Team" });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(Team.create).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: ownerId.toString(),
        members: [
          {
            user: ownerId.toString(),
            role: "owner"
          }
        ]
      })
    );
  });

  it("allows members to retrieve team details", async () => {
    vi.spyOn(Team, "findOne")
      .mockResolvedValue(createMockTeam());

    const response = await request(app)
      .get(`/api/teams/${teamId}`)
      .set("Authorization", authHeader(developerId));

    expect(response.status).toBe(200);
    expect(response.body.data.myRole).toBe("developer");
  });

  it("denies access to non-members", async () => {
    vi.spyOn(Team, "findOne").mockResolvedValue(null);

    const response = await request(app)
      .get(`/api/teams/${teamId}`)
      .set("Authorization", authHeader(outsiderId));

    expect(response.status).toBe(404);

    expect(Team.findOne).toHaveBeenCalledWith({
      _id: teamId.toString(),
      "members.user": outsiderId.toString()
    });
  });

  it("allows owners to add members", async () => {
    const team = createMockTeam();

    vi.spyOn(Team, "findOne").mockResolvedValue(team);

    vi.spyOn(User, "findOne").mockResolvedValue({
      _id: outsiderId
    });

    const response = await request(app)
      .post(`/api/teams/${teamId}/members`)
      .set("Authorization", authHeader(ownerId))
      .send({
        email: "reviewer@verifylog.example",
        role: "reviewer"
      });

    expect(response.status).toBe(201);
    expect(team.getMemberRole(outsiderId))
      .toBe("reviewer");
  });

  it("prevents developers from adding members", async () => {
    vi.spyOn(Team, "findOne")
      .mockResolvedValue(createMockTeam());

    const response = await request(app)
      .post(`/api/teams/${teamId}/members`)
      .set("Authorization", authHeader(developerId))
      .send({
        email: "reviewer@verifylog.example",
        role: "reviewer"
      });

    expect(response.status).toBe(403);
  });

  it("rejects duplicate members", async () => {
    vi.spyOn(Team, "findOne")
      .mockResolvedValue(createMockTeam());

    vi.spyOn(User, "findOne").mockResolvedValue({
      _id: developerId
    });

    const response = await request(app)
      .post(`/api/teams/${teamId}/members`)
      .set("Authorization", authHeader(ownerId))
      .send({
        email: "developer@verifylog.example",
        role: "developer"
      });

    expect(response.status).toBe(409);
  });

  it("rejects attempts to assign the owner role", async () => {
    const response = await request(app)
      .post(`/api/teams/${teamId}/members`)
      .set("Authorization", authHeader(ownerId))
      .send({
        email: "reviewer@verifylog.example",
        role: "owner"
      });

    expect(response.status).toBe(400);
  });

  it("prevents removal of the team owner", async () => {
    vi.spyOn(Team, "findOne")
      .mockResolvedValue(createMockTeam());

    const response = await request(app)
      .delete(`/api/teams/${teamId}/members/${ownerId}`)
      .set("Authorization", authHeader(ownerId));

    expect(response.status).toBe(403);
  });

  it("allows owners to change member roles", async () => {
    const team = createMockTeam();

    vi.spyOn(Team, "findOne").mockResolvedValue(team);

    const response = await request(app)
      .patch(`/api/teams/${teamId}/members/${developerId}`)
      .set("Authorization", authHeader(ownerId))
      .send({ role: "reviewer" });

    expect(response.status).toBe(200);
    expect(team.getMemberRole(developerId))
      .toBe("reviewer");
  });

  it("allows owners to remove members", async () => {
    const team = createMockTeam();

    vi.spyOn(Team, "findOne").mockResolvedValue(team);

    const response = await request(app)
      .delete(`/api/teams/${teamId}/members/${developerId}`)
      .set("Authorization", authHeader(ownerId));

    expect(response.status).toBe(200);
    expect(team.isMember(developerId)).toBe(false);
  });

  it("denies access after membership removal", async () => {
    const team = createMockTeam();

    vi.spyOn(Team, "findOne").mockImplementation(
      async (query) =>
        team.isMember(query["members.user"])
          ? team
          : null
    );

    const removal = await request(app)
      .delete(`/api/teams/${teamId}/members/${developerId}`)
      .set("Authorization", authHeader(ownerId));

    expect(removal.status).toBe(200);

    const response = await request(app)
      .get(`/api/teams/${teamId}`)
      .set("Authorization", authHeader(developerId));

    expect(response.status).toBe(404);
  });

});
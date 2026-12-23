import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach
} from "vitest";

import mongoose from "mongoose";
import User from "../src/models/User.js";

import {
  authenticate
} from "../src/middleware/auth.middleware.js";

import {
  generateToken
} from "../src/utils/jwt.js";

describe("Authentication middleware", () => {

  let req;
  let res;
  let next;

  const userId = new mongoose.Types.ObjectId();

  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "a".repeat(64));
    vi.stubEnv("JWT_EXPIRES_IN", "1h");

    req = {
      headers: {}
    };

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis()
    };

    next = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("rejects requests without a token", async () => {
    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects an invalid token", async () => {
    req.headers.authorization = "Bearer invalid-token";

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects expired tokens", async () => {
    vi.stubEnv("JWT_EXPIRES_IN", "-1s");

    req.headers.authorization =
      `Bearer ${generateToken(userId)}`;

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects an invalid user ID", async () => {
    req.headers.authorization =
      `Bearer ${generateToken("invalid-id")}`;

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects deleted or nonexistent users", async () => {
    vi.spyOn(User, "findById").mockResolvedValue(null);

    req.headers.authorization =
      `Bearer ${generateToken(userId)}`;

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("allows authenticated users", async () => {
    const mockUser = {
      _id: userId,
      name: "Test User",
      email: "test@example.com"
    };

    vi.spyOn(User, "findById")
      .mockResolvedValue(mockUser);

    req.headers.authorization =
      `Bearer ${generateToken(userId)}`;

    await authenticate(req, res, next);

    expect(req.user).toEqual(mockUser);
    expect(next).toHaveBeenCalledOnce();
  });

  it("handles database failures", async () => {
    vi.spyOn(User, "findById")
      .mockRejectedValue(new Error("Database unavailable"));

    req.headers.authorization =
      `Bearer ${generateToken(userId)}`;

    await authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(next).not.toHaveBeenCalled();
  });
});
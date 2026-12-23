import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from "vitest";

import {
  generateToken,
  verifyToken
} from "../src/utils/jwt.js";

describe("JWT utility", () => {

  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", "a".repeat(64));
    vi.stubEnv("JWT_EXPIRES_IN", "1h");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("generates a valid JWT", () => {
    const token = generateToken("test-user-id");

    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("verifies a valid token", () => {
    const token = generateToken("test-user-id");
    const decoded = verifyToken(token);

    expect(decoded.sub).toBe("test-user-id");
    expect(decoded.iss).toBe("verifylog");
    expect(decoded.aud).toBe("verifylog-api");
  });

  it("rejects an invalid token", () => {
    expect(() => {
      verifyToken("invalid-token");
    }).toThrow();
  });

  it("rejects tokens signed with another secret", () => {
    const token = generateToken("test-user-id");

    vi.stubEnv("JWT_SECRET", "b".repeat(64));

    expect(() => verifyToken(token)).toThrow();
  });

  it("rejects expired tokens", () => {
    vi.stubEnv("JWT_EXPIRES_IN", "-1s");

    const token = generateToken("test-user-id");

    expect(() => verifyToken(token)).toThrow();
  });

  it("rejects missing JWT secret", () => {
    vi.stubEnv("JWT_SECRET", "");

    expect(() => {
      generateToken("test-user-id");
    }).toThrow();
  });
});
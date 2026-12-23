import { describe, it, expect } from "vitest";

import {
  registerSchema,
  loginSchema
} from "../src/validators/auth.validator.js";

describe("Registration validation", () => {

  const validUser = {
    name: "Test User",
    email: "test@example.com",
    password: "ExamplePassword123"
  };

  it("accepts valid registration data", () => {
    const result = registerSchema.safeParse(validUser);
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      email: "invalid-email"
    });

    expect(result.success).toBe(false);
  });

  it("rejects short passwords", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      password: "123"
    });

    expect(result.success).toBe(false);
  });

  it("rejects missing name", () => {
    const result = registerSchema.safeParse({
      email: validUser.email,
      password: validUser.password
    });

    expect(result.success).toBe(false);
  });

  it("rejects unauthorized role fields", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      role: "admin"
    });

    expect(result.success).toBe(false);
  });

  it("rejects passwords exceeding 72 bytes", () => {
    const result = registerSchema.safeParse({
      ...validUser,
      password: "é".repeat(37)
    });

    expect(result.success).toBe(false);
  });

  it("normalizes email addresses", () => {
    const result = registerSchema.parse({
      ...validUser,
      email: " TEST@EXAMPLE.COM "
    });

    expect(result.email).toBe("test@example.com");
  });
});

describe("Login validation", () => {

  it("accepts valid login data", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: "ExamplePassword123"
    });

    expect(result.success).toBe(true);
  });

  it("rejects empty passwords", () => {
    const result = loginSchema.safeParse({
      email: "test@example.com",
      password: ""
    });

    expect(result.success).toBe(false);
  });
});
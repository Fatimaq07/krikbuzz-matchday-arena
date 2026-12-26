import { describe, expect, it } from "vitest";
import {
  loginSchema,
  signupSchema,
  profileNameSchema,
  authErrorMessage,
} from "@/lib/auth-validation";
describe("Authentication rules", () => {
  it("rejects an empty full name on signup", () =>
    expect(
      signupSchema.safeParse({ name: "  ", email: "fan@example.com", password: "long-password" })
        .success,
    ).toBe(false));
  it("validates email on both forms", () => {
    for (const schema of [loginSchema, signupSchema])
      expect(
        schema.safeParse({ name: "Fan", email: "not-email", password: "long-password" }).success,
      ).toBe(false);
  });
  it("requires eight characters for new passwords", () =>
    expect(
      signupSchema.safeParse({ name: "Fan", email: "fan@example.com", password: "short" }).success,
    ).toBe(false));
  it("never accepts a role field from signup or profile edits", () => {
    expect(
      signupSchema.parse({
        name: "Fan",
        email: "fan@example.com",
        password: "long-password",
        role: "admin",
      }),
    ).not.toHaveProperty("role");
    expect(
      profileNameSchema.parse({ name: "Fan", role: "admin", email: "changed@example.com" }),
    ).toEqual({ name: "Fan" });
  });
  it("explains invalid credentials and duplicate accounts", () => {
    expect(authErrorMessage("invalid_credentials")).toContain("Incorrect email or password");
    expect(authErrorMessage("user_already_exists")).toContain("already exists");
  });
});

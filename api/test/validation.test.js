import { describe, it, expect } from "vitest";
import { registerSchema, loginSchema } from "../src/schemas/auth.js";
import { createFolderSchema } from "../src/schemas/folders.js";
import { updateFileSchema, ALLOWED_MIME_TYPES } from "../src/schemas/files.js";

describe("registerSchema", () => {
  it("accepts valid input and lowercases email", () => {
    const r = registerSchema.safeParse({ name: "A", email: "  A@B.com ", password: "12345678" });
    expect(r.success).toBe(true);
    expect(r.data.email).toBe("a@b.com");
  });
  it("rejects short password", () => {
    expect(registerSchema.safeParse({ name: "A", email: "a@b.com", password: "123" }).success).toBe(false);
  });
  it("rejects bad email", () => {
    expect(registerSchema.safeParse({ name: "A", email: "nope", password: "12345678" }).success).toBe(false);
  });
  it("rejects empty name", () => {
    expect(registerSchema.safeParse({ name: "  ", email: "a@b.com", password: "12345678" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires email and password", () => {
    expect(loginSchema.safeParse({ email: "a@b.com" }).success).toBe(false);
  });
});

describe("createFolderSchema", () => {
  it("rejects names over 100 chars", () => {
    expect(createFolderSchema.safeParse({ name: "x".repeat(101) }).success).toBe(false);
  });
  it("rejects malformed parentId", () => {
    expect(createFolderSchema.safeParse({ name: "ok", parentId: "zzz" }).success).toBe(false);
  });
});

describe("updateFileSchema", () => {
  it("allows null folderId (move to root)", () => {
    expect(updateFileSchema.safeParse({ folderId: null }).success).toBe(true);
  });
});

describe("ALLOWED_MIME_TYPES", () => {
  it("blocks executables", () => {
    expect(ALLOWED_MIME_TYPES.includes("application/x-msdownload")).toBe(false);
  });
});
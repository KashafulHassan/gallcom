import { beforeAll, afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import { app, prisma, makeUser, cleanupUser, uniqEmail } from "./helpers.js";

let ctx;

beforeAll(async () => { ctx = await makeUser("AuthTest"); });
afterAll(async () => { await cleanupUser(ctx.user.id); await prisma.$disconnect(); });

describe("POST /api/auth/register", () => {
  it("rejects duplicate email with 409", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Dup", email: ctx.email, password: "supersecret1" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("rejects invalid payload with 400 and details", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "", email: "bad", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });
});

describe("POST /api/auth/login", () => {
  it("returns 401 for wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: ctx.email, password: "wrongpassword" });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Invalid email or password");
  });

  it("sets an httpOnly cookie and /me works", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: ctx.email, password: "supersecret1" });
    expect(login.status).toBe(200);
    const cookie = login.headers["set-cookie"][0];
    expect(cookie).toContain("HttpOnly");

    const me = await request(app).get("/api/auth/me").set("Cookie", cookie);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(ctx.email);
  });

  it("rejects tampered cookie", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", "gallcom_token=fake.token.value");
    expect(res.status).toBe(401);
  });
});

describe("GET /api/health", () => {
  it("reports db connectivity", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.db).toBe(true);
  });
});
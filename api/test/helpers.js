import { loadEnv } from "vite";

// Load .env.test into process.env before anything imports config/env.js
loadEnv("test", process.cwd(), "");

import request from "supertest";
import { createApp } from "../src/index.js";
import { prisma } from "../src/lib/prisma.js";

export { prisma };

export const app = createApp();

export function uniqEmail(prefix = "test") {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

// Register a user and return an agent that keeps its auth cookie.
export async function makeUser(name = "Test") {
  const email = uniqEmail(name.toLowerCase());
  const agent = request.agent(app);
  const res = await agent
    .post("/api/auth/register")
    .send({ name, email, password: "supersecret1" });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return { user: res.body.user, email, agent };
}

export async function cleanupUser(userId) {
  await prisma.user.delete({ where: { id: userId } }).catch(() => {});
}

// vi.mock factory used by files tests to avoid real Blob calls.
export const blobMocks = (vi) => ({
  uploadToBlob: vi.fn().mockResolvedValue({ url: "https://fake.blob.example/file" }),
  deleteFromBlob: vi.fn().mockResolvedValue(undefined),
});
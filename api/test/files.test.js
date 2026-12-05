import { beforeAll, afterAll, describe, it, expect, vi } from "vitest";

// Mock Blob before importing anything that pulls it in
vi.mock("../src/lib/blob.js", () => ({
  uploadToBlob: vi.fn().mockResolvedValue({ url: "https://fake.blob.example/uploaded" }),
  deleteFromBlob: vi.fn().mockResolvedValue(undefined),
}));

import { prisma, makeUser, cleanupUser } from "./helpers.js";

let a, b;

beforeAll(async () => {
  a = await makeUser("FileA");
  b = await makeUser("FileB");
});

afterAll(async () => {
  await cleanupUser(a.user.id);
  await cleanupUser(b.user.id);
  await prisma.$disconnect();
});

describe("files", () => {
  let fileId;

  it("uploads an allowed file (201)", async () => {
    const res = await a.agent
      .post("/api/files")
      .attach("file", Buffer.from("hello gallcom"), {
        filename: "test.txt",
        contentType: "text/plain",
      });
    expect(res.status).toBe(201);
    expect(res.body.file.name).toBe("test.txt");
    fileId = res.body.file.id;
  });

  it("rejects disallowed type (400)", async () => {
    const res = await a.agent
      .post("/api/files")
      .attach("file", Buffer.from("MZ..."), {
        filename: "evil.exe",
        contentType: "application/x-msdownload",
      });
    expect(res.status).toBe(400);
  });

  it("rejects missing file field (400)", async () => {
    const res = await a.agent.post("/api/files");
    expect(res.status).toBe(400);
  });

  it("lists files at root", async () => {
    const res = await a.agent.get("/api/files");
    expect(res.status).toBe(200);
    expect(res.body.files.some((f) => f.id === fileId)).toBe(true);
  });

  it("renames a file (200)", async () => {
    const res = await a.agent
      .patch(`/api/files/${fileId}`)
      .send({ name: "renamed.txt" });
    expect(res.status).toBe(200);
    expect(res.body.file.name).toBe("renamed.txt");
  });

  it("blocks cross-user read and delete (404)", async () => {
    const read = await b.agent.get(`/api/files/${fileId}/download`);
    expect(read.status).toBe(404);
    const del = await b.agent.delete(`/api/files/${fileId}`);
    expect(del.status).toBe(404);
  });

  it("deletes a file (200)", async () => {
    const res = await a.agent.delete(`/api/files/${fileId}`);
    expect(res.status).toBe(200);
    const gone = await prisma.file.findUnique({ where: { id: fileId } });
    expect(gone).toBeNull();
  });
});
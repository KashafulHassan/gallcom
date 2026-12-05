import { beforeAll, afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import { app, prisma, makeUser, cleanupUser } from "./helpers.js";

let a, b; // two users to test isolation

beforeAll(async () => {
  a = await makeUser("FolderA");
  b = await makeUser("FolderB");
});

afterAll(async () => {
  await cleanupUser(a.user.id);
  await cleanupUser(b.user.id);
  await prisma.$disconnect();
});

describe("folders", () => {
  let folderId, childId;

  it("creates a root folder (201)", async () => {
    const res = await a.agent.post("/api/folders").send({ name: "Photos" });
    expect(res.status).toBe(201);
    folderId = res.body.folder.id;
  });

  it("rejects duplicate name in same parent (409)", async () => {
    const res = await a.agent.post("/api/folders").send({ name: "Photos" });
    expect(res.status).toBe(409);
  });

  it("creates a nested folder (201)", async () => {
    const res = await a.agent
      .post("/api/folders")
      .send({ name: "2026", parentId: folderId });
    expect(res.status).toBe(201);
    childId = res.body.folder.id;
  });

  it("rejects unknown parentId (404)", async () => {
    const res = await a.agent
      .post("/api/folders")
      .send({ name: "X", parentId: "czzzzzzzzzzzzzzzzzzzzz" });
    expect(res.status).toBe(404);
  });

  it("lists only child folders under a parent", async () => {
    const res = await a.agent.get(`/api/folders?parentId=${folderId}`);
    expect(res.status).toBe(200);
    expect(res.body.folders.map((f) => f.name)).toEqual(["2026"]);
  });

  it("blocks cross-user access (404)", async () => {
    const res = await b.agent
      .patch(`/api/folders/${folderId}`)
      .send({ name: "Stolen" });
    expect(res.status).toBe(404);
  });

  it("renames a folder (200)", async () => {
    const res = await a.agent
      .patch(`/api/folders/${childId}`)
      .send({ name: "2027" });
    expect(res.status).toBe(200);
    expect(res.body.folder.name).toBe("2027");
  });

  it("requires auth (401)", async () => {
    const res = await request(app).get("/api/folders");
    expect(res.status).toBe(401);
  });

  it("deletes tree: folder, child, and their files (200)", async () => {
    // Put a file row inside the child folder directly (blob mocked away by not using upload route)
    await prisma.file.create({
      data: {
        name: "inner.txt",
        mimeType: "text/plain",
        sizeBytes: 1,
        blobUrl: "https://fake.blob.example/x",
        userId: a.user.id,
        folderId: childId,
      },
    });
    const res = await a.agent.delete(`/api/folders/${folderId}`);
    expect(res.status).toBe(200);

    const remaining = await prisma.folder.findMany({ where: { userId: a.user.id } });
    const filesLeft = await prisma.file.findMany({ where: { userId: a.user.id } });
    expect(remaining).toHaveLength(0);
    expect(filesLeft).toHaveLength(0);
  });
});
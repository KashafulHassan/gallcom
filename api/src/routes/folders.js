import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errors.js";
import { requireAuth } from "../middleware/auth.js";
import { createFolderSchema, updateFolderSchema } from "../schemas/folders.js";

const router = Router();
router.use(requireAuth);

async function getOwnedFolder(id, userId) {
  const folder = await prisma.folder.findUnique({ where: { id } });
  if (!folder || folder.userId !== userId) {
    throw new AppError(404, "NOT_FOUND", "Folder not found");
  }
  return folder;
}

// Collect a folder and all descendant ids.
async function deleteFolderTree(folderId, userId) {
  const folders = await prisma.folder.findMany({
    where: { userId },
    select: { id: true, parentId: true },
  });

  const queue = [folderId];
  const ids = new Set(queue);

  for (const currentId of queue) {
    for (const f of folders) {
      if (f.parentId === currentId && !ids.has(f.id)) {
        ids.add(f.id);
        queue.push(f.id);
      }
    }
  }

  return [...ids];
}

router.get("/folders", async (req, res, next) => {
  try {
    const parentId =
      req.query.parentId === "root" || req.query.parentId === undefined
        ? null
        : req.query.parentId;
    if (parentId !== null) await getOwnedFolder(parentId, req.userId);

    const folders = await prisma.folder.findMany({
      where: { userId: req.userId, parentId },
      orderBy: { name: "asc" },
    });
    res.json({ folders });
  } catch (err) {
    next(err);
  }
});

router.post("/folders", async (req, res, next) => {
  try {
    const data = createFolderSchema.parse(req.body);
    if (data.parentId) await getOwnedFolder(data.parentId, req.userId);

    const duplicate = await prisma.folder.findFirst({
      where: { userId: req.userId, parentId: data.parentId ?? null, name: data.name },
    });
    if (duplicate) {
      throw new AppError(409, "CONFLICT", "A folder with this name already exists here");
    }

    const folder = await prisma.folder.create({
      data: { name: data.name, userId: req.userId, parentId: data.parentId ?? null },
    });
    res.status(201).json({ folder });
  } catch (err) {
    next(err);
  }
});

router.patch("/folders/:id", async (req, res, next) => {
  try {
    const data = updateFolderSchema.parse(req.body);
    const folder = await getOwnedFolder(req.params.id, req.userId);

    if (data.parentId !== undefined && data.parentId !== null) {
      if (data.parentId === folder.id) {
        throw new AppError(400, "VALIDATION_ERROR", "A folder cannot be its own parent");
      }
      await getOwnedFolder(data.parentId, req.userId);
    }

    if (data.name !== undefined) {
      const duplicate = await prisma.folder.findFirst({
        where: {
          userId: req.userId,
          parentId: data.parentId !== undefined ? data.parentId : folder.parentId,
          name: data.name,
          id: { not: folder.id },
        },
      });
      if (duplicate) {
        throw new AppError(409, "CONFLICT", "A folder with this name already exists here");
      }
    }

    const updated = await prisma.folder.update({
      where: { id: folder.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.parentId !== undefined ? { parentId: data.parentId } : {}),
      },
    });
    res.json({ folder: updated });
  } catch (err) {
    next(err);
  }
});

router.delete("/folders/:id", async (req, res, next) => {
  try {
    const folder = await getOwnedFolder(req.params.id, req.userId);
    const ids = await deleteFolderTree(folder.id, req.userId);

    await prisma.file.deleteMany({ where: { userId: req.userId, folderId: { in: ids } } });
    await prisma.folder.deleteMany({ where: { userId: req.userId, id: { in: ids } } });
    res.json({ ok: true, deletedFolders: ids.length });
  } catch (err) {
    next(err);
  }
});

export default router;
import { Router } from "express";
import multer from "multer";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errors.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadToBlob, deleteFromBlob } from "../lib/blob.js";
import { updateFileSchema, ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "../schemas/files.js";

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new AppError(400, "VALIDATION_ERROR", `File type ${file.mimetype} is not allowed`));
    }
    cb(null, true);
  },
});

async function getOwnedFile(id, userId) {
  const file = await prisma.file.findUnique({ where: { id } });
  if (!file || file.userId !== userId) {
    throw new AppError(404, "NOT_FOUND", "File not found");
  }
  return file;
}

async function getOwnedFolderIfSet(folderId, userId) {
  if (folderId === null || folderId === undefined) return;
  const folder = await prisma.folder.findUnique({ where: { id: folderId } });
  if (!folder || folder.userId !== userId) {
    throw new AppError(404, "NOT_FOUND", "Target folder not found");
  }
}

router.get("/files", async (req, res, next) => {
  try {
    const folderId = req.query.folderId === undefined || req.query.folderId === "root"
      ? null
      : req.query.folderId;
    if (folderId !== null) await getOwnedFolderIfSet(folderId, req.userId);

    const files = await prisma.file.findMany({
      where: { userId: req.userId, folderId },
      orderBy: { createdAt: "desc" },
    });
    res.json({ files });
  } catch (err) {
    next(err);
  }
});

router.post("/files", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) throw new AppError(400, "VALIDATION_ERROR", "No file provided (field name must be 'file')");

    const folderId = req.body.folderId || null;
    await getOwnedFolderIfSet(folderId, req.userId);

    const blob = await uploadToBlob(req.file, req.userId);
    const file = await prisma.file.create({
      data: {
        name: req.file.originalname.slice(0, 255),
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        blobUrl: blob.url,
        userId: req.userId,
        folderId,
      },
    });
    res.status(201).json({ file });
  } catch (err) {
    next(err);
  }
});

router.patch("/files/:id", async (req, res, next) => {
  try {
    const data = updateFileSchema.parse(req.body);
    const file = await getOwnedFile(req.params.id, req.userId);
    if (data.folderId !== undefined) await getOwnedFolderIfSet(data.folderId, req.userId);

    const updated = await prisma.file.update({
      where: { id: file.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.folderId !== undefined ? { folderId: data.folderId } : {}),
      },
    });
    res.json({ file: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/files/:id/download", async (req, res, next) => {
  try {
    const file = await getOwnedFile(req.params.id, req.userId);
    const response = await fetch(file.blobUrl);
    if (!response.ok) throw new AppError(502, "INTERNAL", "Stored file is no longer reachable");
    const body = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.name)}"`);
    res.send(body);
  } catch (err) {
    next(err);
  }
});

router.delete("/files/:id", async (req, res, next) => {
  try {
    const file = await getOwnedFile(req.params.id, req.userId);
    await deleteFromBlob(file.blobUrl);
    await prisma.file.delete({ where: { id: file.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
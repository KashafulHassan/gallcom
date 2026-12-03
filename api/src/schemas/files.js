import { z } from "zod";

export const updateFileSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  folderId: z.string().regex(/^c[a-z0-9]{20,}$/).nullable().optional(),
});

export const ALLOWED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
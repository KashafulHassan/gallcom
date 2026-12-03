import { z } from "zod";

export const createFolderSchema = z.object({
  name: z.string().trim().min(1, "Folder name is required").max(100),
  parentId: z.string().regex(/^c[a-z0-9]{20,}$/, "Invalid parent folder id").optional(),
});

export const updateFolderSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  parentId: z.string().regex(/^c[a-z0-9]{20,}$/).nullable().optional(),
});
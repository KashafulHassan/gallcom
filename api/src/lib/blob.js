import { put, del } from "@vercel/blob";
import { AppError } from "../middleware/errors.js";

export async function uploadToBlob(file, userId) {
  const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 255);
  const pathname = `users/${userId}/${Date.now()}-${safeName}`;
  try {
    const blob = await put(pathname, file.buffer, {
      access: "public",
      contentType: file.mimetype,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob;
  } catch (err) {
    throw new AppError(500, "INTERNAL", "File upload to storage failed");
  }
}

export async function deleteFromBlob(url) {
  try {
    await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN });
  } catch (err) {
    // Blob already gone is fine; the DB row is the source of truth.
    console.warn("Blob delete failed (ignored):", err?.message);
  }
}
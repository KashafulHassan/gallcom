import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import healthRouter from "./routes/health.js";
import { notFoundHandler, errorHandler } from "./middleware/errors.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.use("/api", healthRouter);
  // Auth router mounted in Phase 2, folders/files in Phase 3.

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
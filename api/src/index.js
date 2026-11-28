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

  // Mount auth/folders/files routers here in Phases 2 and 3.

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../middleware/errors.js";
import { requireAuth, signToken, COOKIE_NAME } from "../middleware/auth.js";
import { registerSchema, loginSchema } from "../schemas/auth.js";

const router = Router();
const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
};

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

router.post("/auth/register", async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) throw new AppError(409, "CONFLICT", "An account with this email already exists");

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: { name: data.name, email: data.email, passwordHash },
    });

    res.cookie(COOKIE_NAME, signToken(user.id), COOKIE_OPTS);
    res.status(201).json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/auth/login", async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    // Identical error for unknown email and wrong password: prevents user enumeration.
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid email or password");
    }

    res.cookie(COOKIE_NAME, signToken(user.id), COOKIE_OPTS);
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/auth/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { path: "/" });
  res.json({ ok: true });
});

router.get("/auth/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) throw new AppError(401, "UNAUTHORIZED", "Account no longer exists");
    res.json({ user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

export default router;
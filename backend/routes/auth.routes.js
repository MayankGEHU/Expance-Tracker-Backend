import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validate, schemas } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { loginLimiter, registerLimiter } from "../middleware/rateLimit.js";
import { authService } from "../services/auth.service.js";
import { userService } from "../services/user.service.js";

const router = Router();

router.post(
  "/register",
  registerLimiter,
  validate(schemas.register),
  asyncHandler(async (req, res) => {
    const user = await userService.create(req.body);
    res.status(201).json({ data: { user } });
  }),
);

router.post(
  "/login",
  loginLimiter,
  validate(schemas.login),
  asyncHandler(async (req, res) => {
    const { token, user } = await authService.login(req.body.email, req.body.password);
    res.json({ data: { token, user } });
  }),
);

router.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    await authService.logout(req.user._id);
    res.status(204).end();
  }),
);

export default router;

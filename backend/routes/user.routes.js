import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validate, schemas } from "../middleware/validate.js";
import { userService } from "../services/user.service.js";

const router = Router();

router.get("/me", (req, res) => res.json({ data: req.user }));

router.patch(
  "/me",
  validate(schemas.updateProfile),
  asyncHandler(async (req, res) => {
    res.json({ data: await userService.updateProfile(req.user._id, req.body) });
  }),
);

export default router;

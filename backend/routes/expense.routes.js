import { Router } from "express";
import { createResourceRouter } from "./createResourceRouter.js";
import { schemas } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { unprocessable } from "../utils/AppError.js";
import { expenseService } from "../services/expense.service.js";

const router = Router();

router.get(
  "/daily",
  asyncHandler(async (req, res) => {
    const month = req.query.month;
    if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw unprocessable("Validation failed", { month: "Must be YYYY-MM" });
    }

    res.json({ data: await expenseService.dailyByMonth(req.user._id, month) });
  }),
);

router.use(createResourceRouter(expenseService, schemas.expense));

export default router;

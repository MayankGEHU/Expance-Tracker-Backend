import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import incomeRoutes from "./income.routes.js";
import expenseRoutes from "./expense.routes.js";
import budgetRoutes from "./budget.routes.js";
import goalRoutes from "./goal.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ data: { status: "ok" } }));
router.use("/auth", authRoutes);
router.use("/users", requireAuth, userRoutes);
router.use("/incomes", requireAuth, incomeRoutes);
router.use("/expenses", requireAuth, expenseRoutes);
router.use("/budgets", requireAuth, budgetRoutes);
router.use("/goals", requireAuth, goalRoutes);

export default router;

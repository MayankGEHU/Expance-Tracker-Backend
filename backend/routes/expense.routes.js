import { createResourceRouter } from "./createResourceRouter.js";
import { schemas } from "../middleware/validate.js";
import { expenseService } from "../services/expense.service.js";

export default createResourceRouter(expenseService, schemas.expense);

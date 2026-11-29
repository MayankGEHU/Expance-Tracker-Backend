import { createResourceRouter } from "./createResourceRouter.js";
import { schemas } from "../middleware/validate.js";
import { budgetService } from "../services/budget.service.js";

export default createResourceRouter(budgetService, schemas.budget);

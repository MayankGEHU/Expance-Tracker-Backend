import { createResourceRouter } from "./createResourceRouter.js";
import { schemas } from "../middleware/validate.js";
import { incomeService } from "../services/income.service.js";

export default createResourceRouter(incomeService, schemas.income);

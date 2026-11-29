import { asyncHandler } from "../utils/asyncHandler.js";
import { validate, schemas } from "../middleware/validate.js";
import { createResourceRouter } from "./createResourceRouter.js";
import { goalService } from "../services/goal.service.js";

// The frontend never edits a goal after creation, so there is no PUT /goals/:id.
const router = createResourceRouter(goalService, schemas.goal, { update: false });

router.post(
  "/:id/contributions",
  validate(schemas.contribution),
  asyncHandler(async (req, res) => {
    res.json({ data: await goalService.contribute(req.user._id, req.params.id, req.body.amount) });
  }),
);

export default router;

import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validate } from "../middleware/validate.js";

/** Standard list/create/update/delete router; `service` follows services/crud.service.js. */
export function createResourceRouter(service, schema, { update = true } = {}) {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      res.json({ data: await service.list(req.user._id) });
    }),
  );

  router.post(
    "/",
    validate(schema),
    asyncHandler(async (req, res) => {
      res.status(201).json({ data: await service.create(req.user._id, req.body) });
    }),
  );

  if (update) {
    router.put(
      "/:id",
      validate(schema),
      asyncHandler(async (req, res) => {
        res.json({ data: await service.update(req.user._id, req.params.id, req.body) });
      }),
    );
  }

  router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      await service.remove(req.user._id, req.params.id);
      res.status(204).end();
    }),
  );

  return router;
}

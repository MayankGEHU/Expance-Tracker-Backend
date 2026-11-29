import { Goal } from "../models/Goal.js";
import { notFound } from "../utils/AppError.js";
import { isValidId } from "../utils/mongoose.js";
import { createCrudService } from "./crud.service.js";

const crud = createCrudService(Goal, { label: "Goal", sort: { createdAt: 1, _id: 1 } });

export const goalService = {
  list: crud.list,
  create: crud.create,
  remove: crud.remove,

  /** Atomically adds `amount` (may be negative); savedAmount never drops below 0. */
  async contribute(userId, id, amount) {
    if (!isValidId(id)) throw notFound("Goal not found");
    const goal = await Goal.findOneAndUpdate(
      { _id: id, user: userId },
      [{ $set: { savedAmount: { $max: [0, { $add: ["$savedAmount", amount] }] } } }],
      { new: true, updatePipeline: true },
    );
    if (!goal) throw notFound("Goal not found");
    return goal;
  },
};

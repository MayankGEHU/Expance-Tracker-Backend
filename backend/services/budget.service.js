import { Budget } from "../models/Budget.js";
import { conflict } from "../utils/AppError.js";
import { createCrudService } from "./crud.service.js";

const crud = createCrudService(Budget, { label: "Budget", sort: { createdAt: 1, _id: 1 } });
const DUPLICATE = "A budget for this category already exists";

// The unique (user, category) index guarantees one budget per category.
async function guardDuplicate(op) {
  try {
    return await op();
  } catch (err) {
    if (err.code === 11000) throw conflict(DUPLICATE);
    throw err;
  }
}

export const budgetService = {
  ...crud,
  create: (userId, data) => guardDuplicate(() => crud.create(userId, data)),
  update: (userId, id, data) => guardDuplicate(() => crud.update(userId, id, data)),
};

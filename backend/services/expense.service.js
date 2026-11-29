import { Expense } from "../models/Expense.js";
import { createCrudService } from "./crud.service.js";

export const expenseService = createCrudService(Expense, { label: "Expense", sort: { date: -1, _id: -1 } });

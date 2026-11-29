import { Income } from "../models/Income.js";
import { createCrudService } from "./crud.service.js";

export const incomeService = createCrudService(Income, { label: "Income", sort: { date: -1, _id: -1 } });

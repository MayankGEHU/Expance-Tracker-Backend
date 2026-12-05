import { Expense } from "../models/Expense.js";
import { createCrudService } from "./crud.service.js";

const crudService = createCrudService(Expense, {
  label: "Expense",
  sort: { date: -1, _id: -1 },
});

export const expenseService = {
  ...crudService,
  dailyByMonth(userId, month) {
    const start = new Date(`${month}-01T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    return Expense.aggregate([
      { $match: { user: userId, date: { $gte: start, $lt: end } } },
      { $sort: { date: -1, _id: -1 } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$date", timezone: "UTC" },
          },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
          expenses: {
            $push: {
              id: { $toString: "$_id" },
              category: "$category",
              amount: "$amount",
              description: "$description",
              date: {
                $dateToString: {
                  format: "%Y-%m-%dT%H:%M:%S.%LZ",
                  date: "$date",
                  timezone: "UTC",
                },
              },
              paymentMethod: "$paymentMethod",
              recurring: { $ifNull: ["$recurring", false] },
            },
          },
        },
      },
      { $sort: { _id: -1 } },
      { $project: { _id: 0, date: "$_id", total: 1, count: 1, expenses: 1 } },
    ]).exec();
  },
};

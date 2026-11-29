import mongoose from "mongoose";
import { CATEGORIES, PAYMENT_METHODS } from "../utils/constants.js";
import { applyJsonTransform } from "../utils/mongoose.js";

const expenseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: String, enum: CATEGORIES, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    description: { type: String, required: true, trim: true, maxlength: 300 },
    date: { type: Date, required: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    recurring: { type: Boolean, default: false },
  },
  { timestamps: true },
);
expenseSchema.index({ user: 1, date: -1 });
applyJsonTransform(expenseSchema);

export const Expense = mongoose.model("Expense", expenseSchema);

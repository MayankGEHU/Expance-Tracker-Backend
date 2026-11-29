import mongoose from "mongoose";
import { CATEGORIES } from "../utils/constants.js";
import { applyJsonTransform } from "../utils/mongoose.js";

const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    amount: { type: Number, required: true, min: 0.01 },
  },
  { timestamps: true },
);
budgetSchema.index({ user: 1, category: 1 }, { unique: true });
applyJsonTransform(budgetSchema);

export const Budget = mongoose.model("Budget", budgetSchema);

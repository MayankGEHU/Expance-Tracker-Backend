import mongoose from "mongoose";
import { applyJsonTransform } from "../utils/mongoose.js";

const incomeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    source: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    date: { type: Date, required: true },
  },
  { timestamps: true },
);
incomeSchema.index({ user: 1, date: -1 });
applyJsonTransform(incomeSchema);

export const Income = mongoose.model("Income", incomeSchema);

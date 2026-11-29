import mongoose from "mongoose";
import { applyJsonTransform } from "../utils/mongoose.js";

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    emoji: { type: String, default: "🎯", maxlength: 16 },
    targetAmount: { type: Number, required: true, min: 0.01 },
    savedAmount: { type: Number, default: 0, min: 0 },
    deadline: { type: Date },
  },
  { timestamps: true },
);
applyJsonTransform(goalSchema);

export const Goal = mongoose.model("Goal", goalSchema);

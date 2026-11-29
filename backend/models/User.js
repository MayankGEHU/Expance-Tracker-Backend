import mongoose from "mongoose";
import { THEMES } from "../utils/constants.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    theme: { type: String, enum: THEMES, default: "dark" },
    // Incremented on logout; tokens carrying an older value are rejected.
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

userSchema.set("toJSON", {
  versionKey: false,
  transform: (_doc, ret) => ({ id: String(ret._id), name: ret.name, email: ret.email, theme: ret.theme }),
});

export const User = mongoose.model("User", userSchema);

import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { conflict } from "../utils/AppError.js";

export const userService = {
  updateProfile: (userId, changes) => User.findByIdAndUpdate(userId, changes, { new: true, runValidators: true }),

  async create({ name, email, password, theme }) {
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      return await User.create({ name, email, passwordHash, theme });
    } catch (err) {
      if (err.code === 11000) throw conflict("An account with this email already exists");
      throw err;
    }
  },
};

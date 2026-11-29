import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { unauthorized } from "../utils/AppError.js";

// Compared against when the email is unknown so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);
const INVALID = "Invalid email or password";

export const authService = {
  async login(email, password) {
    const user = await User.findOne({ email }).select("+passwordHash +tokenVersion");
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw unauthorized(INVALID);
    return { token: await signToken(user._id, user.tokenVersion), user };
  },

  /** Revokes every token issued so far for this user. */
  async logout(userId) {
    await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
  },
};

import { User } from "../models/User.js";
import { verifyToken } from "../utils/jwt.js";
import { unauthorized } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isValidId } from "../utils/mongoose.js";

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw unauthorized();

  let claims;
  try {
    claims = await verifyToken(token);
  } catch {
    throw unauthorized("Token is invalid or has expired");
  }
  if (!isValidId(claims.userId)) throw unauthorized();

  const user = await User.findById(claims.userId).select("+tokenVersion");
  if (!user || user.tokenVersion !== claims.version) throw unauthorized("Session is no longer valid");

  req.user = user;
  next();
});

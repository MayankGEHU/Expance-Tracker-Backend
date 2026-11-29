import rateLimit from "express-rate-limit";

const limit = (max, windowMs, message, extra = {}) =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message },
    ...extra,
  });

export const apiLimiter = limit(600, 15 * 60 * 1000, "Too many requests. Please slow down.");
// Only failed attempts count, so normal sign-ins are never throttled.
export const loginLimiter = limit(10, 15 * 60 * 1000, "Too many login attempts. Try again in 15 minutes.", {
  skipSuccessfulRequests: true,
});
export const registerLimiter = limit(20, 60 * 60 * 1000, "Too many sign-up attempts. Try again later.");

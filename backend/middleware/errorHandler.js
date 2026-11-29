import { AppError } from "../utils/AppError.js";
import { config } from "../utils/config.js";

export const notFoundHandler = (req, _res, next) =>
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, ...(err.errors && { errors: err.errors }) });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body too large" });
  }
  if (err.name === "ValidationError" && err.errors) {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(422).json({ message: "Validation failed", errors });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "Duplicate value" });
  }
  if (err.name === "CastError") {
    return res.status(404).json({ message: "Not found" });
  }
  if (err.message?.startsWith("CORS:")) {
    return res.status(403).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({
    message: "Internal server error",
    ...(config.env !== "production" && { detail: err.message }),
  });
}

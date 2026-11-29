export class AppError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} message user-facing message
   * @param {Record<string,string>} [errors] per-field messages
   */
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const badRequest = (m, e) => new AppError(400, m, e);
export const unauthorized = (m = "Unauthorized") => new AppError(401, m);
export const notFound = (m = "Not found") => new AppError(404, m);
export const conflict = (m) => new AppError(409, m);
export const unprocessable = (m = "Validation failed", e) => new AppError(422, m, e);

import { z } from "zod";
import { CATEGORIES, PAYMENT_METHODS, THEMES } from "../utils/constants.js";
import { unprocessable } from "../utils/AppError.js";

const positive = z.number({ error: "Must be a number" }).finite().gt(0, "Must be greater than 0");
const isoDate = z.iso
  .datetime({ offset: true, error: "Must be an ISO 8601 date" })
  .transform((v) => new Date(v));
const text = (max) => z.string({ error: "Required" }).trim().min(1, "Required").max(max, `Max ${max} characters`);

export const schemas = {
  register: z.object({
    name: text(80),
    email: z.string({ error: "Required" }).trim().toLowerCase().email("Enter a valid email address"),
    password: z
      .string({ error: "Required" })
      .min(8, "Must be at least 8 characters")
      .max(72, "Must be at most 72 characters"),
  }),
  login: z.object({
    email: z.string({ error: "Required" }).trim().toLowerCase().email("Enter a valid email address"),
    password: z.string({ error: "Required" }).min(1, "Required"),
  }),
  updateProfile: z
    .object({ name: text(80).optional(), theme: z.enum(THEMES).optional() })
    .refine((v) => v.name !== undefined || v.theme !== undefined, "Provide name or theme"),
  income: z.object({
    source: text(100),
    amount: positive,
    month: z.string({ error: "Required" }).regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Must be YYYY-MM"),
    date: isoDate,
  }),
  expense: z.object({
    category: z.enum(CATEGORIES),
    amount: positive,
    description: text(300),
    date: isoDate,
    paymentMethod: z.enum(PAYMENT_METHODS),
    recurring: z.boolean().default(false),
  }),
  budget: z.object({ category: z.enum(CATEGORIES), amount: positive }),
  goal: z.object({
    title: text(100),
    emoji: z.string().trim().max(16).default("🎯"),
    targetAmount: positive,
    savedAmount: z.number().finite().min(0, "Must be 0 or more").default(0),
    deadline: isoDate.optional(),
  }),
  contribution: z.object({
    amount: z
      .number({ error: "Must be a number" })
      .finite()
      .refine((n) => n !== 0, "Must not be 0"),
  }),
};

/** Validates req.body against a schema; replaces it with the parsed (trimmed/coerced) value. */
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const errors = {};
    for (const issue of result.error.issues) {
      const field = issue.path.join(".") || "body";
      errors[field] ??= issue.message;
    }
    return next(unprocessable("Validation failed", errors));
  }
  req.body = result.data;
  next();
};

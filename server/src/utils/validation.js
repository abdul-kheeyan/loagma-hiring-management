// Shares MongoDB ID validation and regular-expression escaping.
import mongoose from "mongoose";
import { z } from "zod";

export const mongoIdSchema = z
  .string()
  .refine((value) => mongoose.isValidObjectId(value), "Invalid MongoDB identifier");
export const idParamsSchema = z.object({ id: mongoIdSchema });

/** Escapes search text before constructing a case-insensitive MongoDB regex. */
export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

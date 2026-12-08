import { ZodError } from "zod";
import { HttpError } from "../utils/httpError.js";

export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return res.end();
  if (err instanceof ZodError)
    return res
      .status(400)
      .json({ error: "Invalid input", details: err.issues });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res
    .status(status)
    .json({
      error: err.message,
      code: err instanceof HttpError ? err.code : undefined,
    });
}

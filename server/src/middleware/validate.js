// Validates request bodies, parameters, and query strings with Zod.
import { AppError } from "../utils/errors.js";

export function validate(schema, source = "body") {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source]);
    if (!result.success) {
      return next(new AppError(400, "VALIDATION_ERROR", "Invalid request", result.error.flatten()));
    }
    // Express 5 exposes request.query as a getter, so validated values are
    // stored separately instead of attempting to overwrite framework properties.
    request.validated = result.data;
    next();
  };
}

// Returns a structured 404 for unknown API routes.
export function notFoundHandler(request, response) {
  response.status(404).json({
    success: false,
    error: { code: "ROUTE_NOT_FOUND", message: `Route ${request.method} ${request.originalUrl} was not found` },
  });
}

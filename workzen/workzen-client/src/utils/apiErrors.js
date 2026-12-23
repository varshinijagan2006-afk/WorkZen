/**
 * Extract a user-friendly message and per-field Laravel 422 validation errors
 * from an Axios error response.
 */
export function parseApiError(error, fallback = 'Something went wrong. Please try again.') {
  const response = error?.response;
  if (!response) {
    return { message: 'Unable to reach the WorkZen server.', errors: {} };
  }

  const data = response.data || {};
  return {
    message: data.message || fallback,
    errors: data.errors || {},
  };
}

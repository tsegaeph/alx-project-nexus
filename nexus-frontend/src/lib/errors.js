/**
 * Turn an axios/DRF error into one human-readable sentence.
 * DRF returns {detail: "..."} or {field: ["msg", ...], ...}.
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (!error.response) {
    return error.code === "ECONNABORTED"
      ? "The request timed out. Please try again."
      : "Can't reach the server. Check your connection and try again.";
  }
  const { status, data } = error.response;
  if (status >= 500) return "The server had a problem. Please try again in a moment.";
  if (typeof data === "string" && data.length < 200) return data;
  if (data && typeof data === "object") {
    if (typeof data.detail === "string") return data.detail;
    for (const value of Object.values(data)) {
      if (Array.isArray(value) && typeof value[0] === "string") return value[0];
      if (typeof value === "string") return value;
    }
  }
  return fallback;
}

/** Map DRF field errors ({field: ["msg"]}) to {field: "msg"} for inline display. */
export function getFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return {};
  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => key !== "detail" && key !== "non_field_errors")
      .map(([key, value]) => [key, Array.isArray(value) ? String(value[0]) : String(value)])
  );
}

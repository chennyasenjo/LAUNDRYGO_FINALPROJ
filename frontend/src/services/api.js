const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export function resolveApiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const apiPath = normalizedPath === "/api" || normalizedPath.startsWith("/api/")
    ? normalizedPath
    : `/api${normalizedPath}`;
  return `${API_BASE}${apiPath}`;
}

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function isDeveloperExceptionPage(text) {
  return /DeveloperExceptionPage|Microsoft\.AspNetCore\.Diagnostics|^\s*at\s+[\w.]+/im.test(text);
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const hasBody = options.body !== undefined && options.body !== null;
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (hasBody && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(resolveApiUrl(path), {
      ...options,
      headers,
      credentials: "include",
      body: hasBody && !isFormData && typeof options.body !== "string"
        ? JSON.stringify(options.body)
        : options.body,
    });
  } catch {
    throw new ApiError("LaundryGo could not reach the server. Check that the API is running and try again.", 0);
  }
  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const fieldErrors = payload?.errors || {};
    const validationMessage = Object.values(fieldErrors).flat().join(" ");

    const isServerError = response.status >= 500;
    const isDeveloperError = isDeveloperExceptionPage(text);
    const responseMessage = payload?.error || payload?.detail || payload?.title || (!payload ? text.trim() : "");
    const message = isServerError
      ? `Server error (${response.status}): The request could not be completed. Please try again.`
      : isDeveloperError
        ? `Request failed (${response.status}). Please try again.`
        : validationMessage || responseMessage || `Request failed (${response.status}).`;

    const serverMessage = validationMessage || payload?.error || payload?.detail || payload?.title || `Request failed (${response.status}).`;
    const containsServerDiagnostics = /SqlException|Invalid column name|stack trace|(?:^|\n)\s*at (?:System|Microsoft)\.|EntityFrameworkCore|0x[0-9a-f]{8}/i.test(String(serverMessage));
    const message = response.status >= 500 || containsServerDiagnostics
      ? "We couldn't load this information right now. Please try again in a moment."
      : serverMessage;

    throw new ApiError(message, response.status, fieldErrors);
  }

  return payload;
}
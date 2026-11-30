const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function readError(payload, fallback) {
  if (!payload || typeof payload !== "object") return fallback;
  if (payload.error || payload.message || payload.detail || payload.title) {
    return payload.error || payload.message || payload.detail || payload.title;
  }
  if (payload.errors && typeof payload.errors === "object") {
    return Object.values(payload.errors).flat().join(" ") || fallback;
  }
  return fallback;
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const hasBody = options.body !== undefined && options.body !== null;
  if (hasBody && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers,
      credentials: "include",
      body: hasBody && typeof options.body !== "string" && !(options.body instanceof FormData)
        ? JSON.stringify(options.body)
        : options.body,
    });
  } catch {
    throw new Error("LaundryGo could not reach the server. Check that the API is running and try again.");
  }

  const text = await response.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); }
    catch { payload = text; }
  }
  if (!response.ok) {
    const error = new Error(readError(payload, `Request failed (${response.status}).`));
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

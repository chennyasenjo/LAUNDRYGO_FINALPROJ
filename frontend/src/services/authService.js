async function authRequest(path, { method = "POST", payload } = {}) {
  let response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method,
      credentials: "include",
      ...(payload
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        : {}),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot connect to the account server. Make sure the backend is running.",
        { cause: error },
      );
    }
    throw error;
  }

  const responseText = await response.text();
  let result;
  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    throw new Error("The account server returned an invalid response.");
  }
  if (!response.ok) {
    const error = new Error(result.message || "The request could not be completed. Try again.");
    error.status = response.status;
    throw error;
  }
  return result;
}

function postAuth(path, payload) {
  return authRequest(path, { method: "POST", payload });
}

export function registerCustomer(account) {
  return postAuth("register", account);
}

export function loginCustomer(identifier, password, rememberMe) {
  return postAuth("login", { identifier, password, rememberMe });
}

export async function getCurrentCustomer() {
  try {
    return await authRequest("me", { method: "GET" });
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export function logoutCustomer() {
  return postAuth("logout");
}

export function requestPasswordReset(identifier, channel) {
  return postAuth("password-reset/request", { identifier, channel });
}

export function completePasswordReset(identifier, channel, code, newPassword) {
  return postAuth("password-reset/complete", {
    identifier,
    channel,
    code,
    newPassword,
  });
}
const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = "teamup_token";
const RATE_LIMIT_MESSAGE =
  "Too many requests. Please wait a moment and try again.";
const inFlightGets = new Map();
let refreshPromise = null;

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function logout() {
  clearToken();
  if (window.location.pathname !== "/login") {
    window.location.assign("/login");
  }
}

function refreshToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.token) {
          throw new Error("Session refresh failed");
        }
        setToken(data.token);
        return data.token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function executeRequest(
  method,
  path,
  body,
  isRetry = false,
  tokenOverride,
  options = {},
) {
  const headers = {};
  const token = tokenOverride ?? getToken();
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  if (body && !isFormData) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Network error");
  }

  const responseText = await response.text();
  let data = {};
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      const missingRoute =
        response.status === 404
          ? responseText.match(/Cannot GET\s+([^<\r\n]+)/i)?.[1]?.trim()
          : "";
      if (missingRoute) data.message = `Cannot GET ${missingRoute}`;
    }
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      token &&
      !options.skipAuthRefresh &&
      !path.startsWith("/api/auth/login") &&
      !path.startsWith("/api/auth/signup") &&
      !path.startsWith("/api/auth/refresh")
    ) {
      if (isRetry) {
        logout();
      } else {
        let newToken;
        try {
          newToken = await refreshToken();
        } catch {
          logout();
          const error = new Error("Session expired");
          error.status = 401;
          throw error;
        }
        return request(method, path, body, true, newToken, options);
      }
    }

    const fallbackMessage =
      response.status === 429 ? RATE_LIMIT_MESSAGE : "Something went wrong";
    const error = new Error(data.message || fallbackMessage);
    error.status = response.status;
    error.errors = data.errors;
    error.data = data;
    if (Array.isArray(data.checks)) error.checks = data.checks;
    throw error;
  }

  return data;
}

function request(
  method,
  path,
  body,
  isRetry = false,
  tokenOverride,
  options = {},
) {
  if (method === "GET" && !isRetry) {
    const token = tokenOverride ?? getToken() ?? "";
    const key = `${token}::${path}`;
    const existing = inFlightGets.get(key);
    if (existing) return existing;

    const promise = executeRequest(
      method,
      path,
      body,
      isRetry,
      tokenOverride,
      options,
    ).finally(() => {
      inFlightGets.delete(key);
    });

    inFlightGets.set(key, promise);
    return promise;
  }

  return executeRequest(method, path, body, isRetry, tokenOverride, options);
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path, options) =>
    request("DELETE", path, undefined, false, undefined, options),
};

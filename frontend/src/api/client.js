export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const TOKEN_KEY = "qf_auth_token";
const USER_KEY = "qf_auth_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAuth(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  constructor(status, data) {
    const message =
      data?.detail ||
      Object.values(data || {})
        .flat()
        .find((v) => typeof v === "string") ||
      "Request failed.";
    super(message);
    this.status = status;
    this.code = data?.code;
    this.fieldErrors = data;
    this.response = { status, data }; // Backward-compatible page error extraction.
  }
}

async function request(method, path, body, options = {}) {
  const url = new URL(BASE_URL.replace(/\/$/, "") + path);
  Object.entries(options.params || {}).forEach(([key, value]) =>
    url.searchParams.set(key, value),
  );
  const headers = {};
  const token = getStoredToken();
  if (token) headers.Authorization = `Token ${token}`;
  if (body !== undefined && !(body instanceof FormData))
    headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, {
      detail: "Unable to connect. Check your connection and try again.",
    });
  }
  const data =
    response.status === 204
      ? null
      : await response.json().catch(() => ({
          detail: "The server returned an unreadable response.",
        }));
  if (!response.ok) {
    if (response.status === 401) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent("qf:unauthorized"));
    }
    throw new ApiError(response.status, data);
  }
  return { data };
}

const apiClient = {
  get: (path, options) => request("GET", path, undefined, options),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};
export default apiClient;

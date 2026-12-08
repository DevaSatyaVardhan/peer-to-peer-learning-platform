export const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem("token");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok || (result && typeof result === "object" && result.success === false)) {
    const message =
      typeof result === "object" && result !== null
        ? result.message || result.error
        : result;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return result;
}

export function getStoredUser() {
  try {
    const value = localStorage.getItem("user");
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function normalizeUser(user) {
  return {
    ...user,
    id: user?.id ?? user?.studentId,
    studentId: user?.studentId ?? user?.id,
    fullName: user?.fullName ?? user?.name ?? user?.username ?? "Student",
    role: user?.role || "ROLE_STUDENT",
  };
}

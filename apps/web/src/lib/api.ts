const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export function getWorkspaceId() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("workspaceId") || "";
}

export function setWorkspaceId(id: string) {
  localStorage.setItem("workspaceId", id);
}

export async function api<T = any>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("content-type") && init.body) headers.set("content-type", "application/json");
  const ws = getWorkspaceId();
  if (ws) headers.set("x-workspace-id", ws);
  const res = await fetch(`${API}/v1${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  if (res.status === 401 && retry && path !== "/auth/refresh" && path !== "/auth/login") {
    const r = await fetch(`${API}/v1/auth/refresh`, { method: "POST", credentials: "include" });
    if (r.ok) return api<T>(path, init, false);
    if (typeof window !== "undefined" && !path.startsWith("/auth")) window.location.href = "/login";
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = data?.message || data?.error || res.statusText;
    throw new Error(Array.isArray(msg) ? msg.join(", ") : msg);
  }
  return data as T;
}

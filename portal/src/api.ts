// Small fetch wrapper for the AMATYA Node.js API.
// Every request carries the X-Amatya header (the server's CSRF check).
// A 401 means the session ended: we broadcast it so the app returns to sign-in.

export const SIGNED_OUT_EVENT = "amatya:signed-out";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch("api" + url, {
    method,
    credentials: "same-origin",
    headers: { "X-Amatya": "1", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const msg = await res.json().then((j) => j.error as string).catch(() => res.statusText);
    if (res.status === 401 && !url.startsWith("/auth/")) window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    throw new ApiError(msg || `Request failed (${res.status})`, res.status);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

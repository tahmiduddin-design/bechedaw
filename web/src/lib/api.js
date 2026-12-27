import { authClient } from "./auth-client";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_SERVER_URL ||
  "https://pizzahub-server-new-git-main-hello-game.vercel.app";

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

async function parseError(res) {
  const body = await res.json().catch(() => ({}));
  return new Error(body.message || `Request failed (${res.status})`);
}

export async function publicFetch(path, options = {}) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${API_BASE_URL}${cleanPath}`, options);
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function authFetch(path, options = {}) {
  const { data, error } = await authClient.token();
  if (error || !data?.token) {
    throw new Error("Your session has expired. Please sign in again.");
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${API_BASE_URL}${cleanPath}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "content-type": "application/json" }),
      Authorization: `Bearer ${data.token}`,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

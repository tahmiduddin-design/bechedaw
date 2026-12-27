
import { createAuthClient } from "better-auth/react";

const envUrl = process.env.NEXT_PUBLIC_BETTER_AUTH_URL;

const baseURL =
  envUrl && envUrl.startsWith("http")
    ? envUrl.replace(/\/+$/, "")
    : "https://bechedaw-two.vercel.app";

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: "include",
  },
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
} = authClient;

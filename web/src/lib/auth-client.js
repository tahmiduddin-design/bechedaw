import { createAuthClient } from "better-auth/react";

const baseURL = (
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
  "https://bechedaw-two.vercel.app"
).replace(/\/+$/, "");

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
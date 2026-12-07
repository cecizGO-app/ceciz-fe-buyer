import { createAuthClient } from "better-auth/react";

const baseURL = (
  import.meta.env.VITE_AUTH_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? "http://localhost:3005" : window.location.origin)
).replace(/\/$/, "");

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: "include",
  },
});

export const { signIn, signUp, signOut, useSession } = authClient;

import { createAuthClient } from "better-auth/react";

export const AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "https://ceciz-backend.vercel.app";

export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  fetchOptions: {
    credentials: "include",
  },
});

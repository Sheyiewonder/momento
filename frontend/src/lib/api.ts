
import axios, { AxiosHeaders } from "axios";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    Accept: "application/json",
  },
});

/**
 * Returns the JWT expiration time in milliseconds.
 * Returns null if the token has no readable exp claim.
 */
export function getJwtExpirationTime(token: string): number | null {
  try {
    const payload = token.split(".")[1];

    if (!payload) return null;

    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const decoded = JSON.parse(atob(padded));

    if (typeof decoded.exp !== "number") {
      return null;
    }

    return decoded.exp * 1000;
  } catch {
    return null;
  }
}

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;

    if (typeof detail === "string") {
      return detail;
    }

    if (Array.isArray(detail)) {
      return detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join(", ");
    }

    if (detail?.message) {
      return detail.message;
    }

    if (error.code === "ECONNABORTED") {
      return "The request took too long. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to Momento. Please check your connection.";
    }
  }

  return "Something went wrong. Please try again.";
}

// Detect expired sessions returned by protected backend endpoints.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== "undefined" &&
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config
    ) {
      const headers = AxiosHeaders.from(error.config.headers);
      const authorization = headers.get("Authorization");

      // Only expire sessions for authenticated requests.
      // Failed login and registration requests should not trigger this.
      if (
        typeof authorization === "string" &&
        authorization.startsWith("Bearer ")
      ) {
        window.dispatchEvent(
          new Event("momento:session-expired")
        );
      }
    }

    return Promise.reject(error);
  }
);

export default api;

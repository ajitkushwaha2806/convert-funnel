import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";

export interface ApiErrorPayload {
  error?: string;
  message?: string;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient = axios.create({
  baseURL: "",
  timeout: 20_000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  },
});

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const serverMsg = error.response?.data?.error || error.response?.data?.message;
    if (serverMsg && typeof serverMsg === "string") {
      return serverMsg;
    }
    if (error.response?.status) {
      return `${fallback} (${error.response.status})`;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

const NON_REFRESHABLE_AUTH_PREFIXES = [
  "/api/auth/refresh",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/otp/",
  "/api/auth/check-email",
] as const;

type RefreshOutcome = "refreshed" | "unauthorized" | "transient_error";

let refreshPromise: Promise<RefreshOutcome> | null = null;

async function refreshAccessToken(): Promise<RefreshOutcome> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post("/api/auth/refresh", undefined, {
        withCredentials: true,
        timeout: 15_000,
      })
      .then((): RefreshOutcome => "refreshed")
      .catch((err: unknown): RefreshOutcome => {
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          return "unauthorized";
        }
        return "transient_error";
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorPayload>) => {
    const originalConfig = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const url = originalConfig?.url || "";
    const skipRefresh = NON_REFRESHABLE_AUTH_PREFIXES.some((prefix) =>
      url.startsWith(prefix)
    );

    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !skipRefresh &&
      typeof window !== "undefined"
    ) {
      originalConfig._retry = true;
      const outcome = await refreshAccessToken();
      if (outcome === "refreshed") {
        return apiClient(originalConfig);
      }

      // Only redirect to /sign-in when the server explicitly confirmed 401.
      // Never log users out on a transient 5xx / deploy restart / network blip.
      if (
        outcome === "unauthorized" &&
        !window.location.pathname.startsWith("/sign-in") &&
        !window.location.pathname.startsWith("/sign-up")
      ) {
        const redirect = `${window.location.pathname}${window.location.search}`;
        window.location.replace(
          `/sign-in?redirect=${encodeURIComponent(redirect)}`
        );
      }
    }

    const serverMsg = error.response?.data?.error || error.response?.data?.message;
    const message =
      (typeof serverMsg === "string" && serverMsg) ||
      error.message ||
      "Request failed";
    return Promise.reject(new Error(message));
  }
);

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.get<T>(url, config);
  return data;
}

export async function apiPost<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<T> {
  const { data } = await apiClient.post<T>(url, body, config);
  return data;
}

export async function apiPatch<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<T> {
  const { data } = await apiClient.patch<T>(url, body, config);
  return data;
}

export async function apiDelete<T = void>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const { data } = await apiClient.delete<T>(url, config);
  return data;
}

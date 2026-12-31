import { OfflineError } from "@/shared/core/OfflineError";
import { env } from "@/shared/config/env";
import { isBrowserOnline } from "@/shared/hooks/useNetworkStatus";
import { fetchWithOfflineGuard } from "@/shared/http/fetchWithOfflineGuard";
import { parseApiErrorBody } from "@/shared/http/parseApiError";
import { refreshAccessToken } from "@/shared/http/refreshAccessToken";
import { tokenStorage } from "@/modules/auth/services/tokenStorage.service";

export async function authorizedFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!isBrowserOnline()) {
    throw new OfflineError();
  }

  const token = tokenStorage.getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const alreadyRetried =
    typeof (options.headers as Record<string, string> | undefined)?.["x-auth-retried"] ===
    "string";

  const wireHeaders = { ...headers };
  delete wireHeaders["x-auth-retried"];

  let response: Response;
  try {
    response = await fetchWithOfflineGuard(`${env.apiBaseUrl}${path}`, {
      ...options,
      headers: wireHeaders,
    });
  } catch (err) {
    if (
      env.apiBaseUrl !== "/api/backend" &&
      typeof window !== "undefined" &&
      err instanceof OfflineError
    ) {
      try {
        response = await fetchWithOfflineGuard(`/api/backend${path}`, {
          ...options,
          headers: wireHeaders,
        });
      } catch {
        throw err;
      }
    } else {
      throw err;
    }
  }

  if (response.status === 401 && path !== "/auth/refresh" && !alreadyRetried) {
    // Vérifier immédiatement si la session a été remplacée par un autre appareil (1 seul device par compte)
    const cloned = response.clone();
    const errBody = (await cloned.json().catch(() => ({}))) as {
      code?: string;
      message?: string;
    };
    const isSessionReplaced =
      errBody?.code === "SESSION_REPLACED_OTHER_DEVICE" ||
      (typeof errBody?.message === "string" &&
        errBody.message.includes("autre appareil"));

    if (isSessionReplaced) {
      tokenStorage.clearTokens();
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/signin") &&
        !window.location.pathname.startsWith("/platform/login")
      ) {
        window.location.replace("/signin?reason=session_replaced");
      }
      throw parseApiErrorBody(errBody, 401);
    }

    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return authorizedFetch<T>(path, {
        ...options,
        headers: {
          ...(options.headers as Record<string, string>),
          "x-auth-retried": "1",
        },
      });
    }
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Parameters<
      typeof parseApiErrorBody
    >[0];
    throw parseApiErrorBody(body, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text || !text.trim()) {
    return null as T;
  }
  return JSON.parse(text) as T;
}
